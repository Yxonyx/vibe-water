import test from 'node:test'
import assert from 'node:assert/strict'
import { normalize, estimate } from '../src/core.js'
import { store, watcher } from '../src/store.js'
import {
  mkdtempSync,
  writeFileSync,
  appendFileSync,
  rmSync,
  readFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'vw-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const codex = {
  type: 'event_msg',
  payload: {
    type: 'token_count',
    info: {
      last_token_usage: {
        input_tokens: 100,
        cached_input_tokens: 75,
        output_tokens: 20,
        reasoning_output_tokens: 15,
      },
      total_token_usage: { total_tokens: 9034 },
    },
  },
}
test('Codex uses increments and counts reasoning only once', () => {
  assert.deepEqual(normalize('Codex', codex), {
    id: 9034,
    agent: 'Codex',
    input: 25,
    cache: 75,
    output: 20,
    reasoning: 15,
    activity: false,
  })
})
test('Claude cache creation counts as fresh input and duplicate blocks collapse', () => {
  const e = normalize('Claude Code', {
    type: 'assistant',
    message: {
      id: 'm',
      usage: {
        input_tokens: 12,
        cache_creation_input_tokens: 7,
        cache_read_input_tokens: 4,
        output_tokens: 2,
      },
    },
  })
  assert.equal(e.input, 19)
  const db = store(':memory:')
  db.add(e, 'a', 1)
  db.add(e, 'b', 2)
  assert.equal(db.rows(0)[0].events, 1)
  assert.deepEqual(db.rows(2), [])
  db.close()
})
test('Grok prompt usage includes cache hits in the input count', () => {
  const e = normalize('Grok Build', {
    params: {
      update: {
        prompt_id: 'p',
        usage: {
          inputTokens: 50,
          cachedReadTokens: 43,
          outputTokens: 20,
          reasoningTokens: 16,
        },
      },
    },
  })
  assert.equal(e.input, 7)
  assert.equal(e.output, 20)
})
test('Cursor activity stays unpriced', () => {
  const e = normalize('Cursor', {
    hook_event_name: 'stop',
    generation_id: 'gen',
  })
  assert(e.activity)
  assert.equal(estimate(e).ml, 0)
})
test('Gemini handles separate thought tokens', () => {
  const e = normalize('Gemini CLI', {
    timestamp: 't',
    llm_response: {
      usageMetadata: {
        promptTokenCount: 11,
        candidatesTokenCount: 9,
        thoughtsTokenCount: 2,
      },
    },
  })
  assert.equal(e.output, 11)
})
test('rejects invalid numbers and unrelated log rows', () => {
  for (const input of [-1, 1.1, 'x', Infinity, 1e15])
    assert.equal(normalize('Other', { input, output: 1, id: 'a' }), undefined)
  assert.equal(normalize('Codex', { type: 'assistant' }), undefined)
})
test('reference mix, water components and sensitivity', () => {
  const e = estimate({ input: 1130, output: 1000, cache: 0 })
  assert.equal(e.wh, 0.2357)
  assert.equal(e.ml, e.grid + e.onsite)
  assert(e.low < e.ml && e.high > e.ml)
  assert(estimate({ input: 0, output: 1000, cache: 1130 }).ml < e.ml)
})
test('tail skips old lines, preserves fragments, recovers after bad JSON and deduplicates replay', (t) => {
  const dir = temp(t),
    f = join(dir, 'a.jsonl')
  const db = store(':memory:'),
    poll = watcher(db, [['Codex', dir]])
  writeFileSync(f, JSON.stringify(codex) + '\n')
  poll()
  assert.equal(db.rows(0).length, 0)
  const row = JSON.stringify(codex)
  appendFileSync(f, 'oops\n' + row.slice(0, 20))
  assert.equal(poll().errors, 1)
  assert.equal(db.rows(0).length, 0)
  appendFileSync(f, row.slice(20) + '\n' + row + '\n')
  poll()
  assert.equal(db.rows(0)[0].events, 1)
  db.close()
})
test('bridge persists counters and a digest only', (t) => {
  const home = temp(t)
  execFileSync(process.execPath, ['cli.cjs', '--hook', 'Other'], {
    env: { ...process.env, HOME: home, USERPROFILE: home },
    input: JSON.stringify({
      input: 22,
      output: 33,
      id: 'private-id',
      prompt: 'private-prompt',
    }),
  })
  const raw = readFileSync(
    join(home, '.vibe-water', 'inbox', 'events.jsonl'),
    'utf8',
  )
  assert(!raw.includes('private'))
  assert.equal(JSON.parse(raw).output, 33)
})
test('lifetime survives restart with no raw keys', (t) => {
  const file = join(temp(t), 'db')
  let db = store(file)
  db.add(normalize('Other', { id: 'private-session', input: 1, output: 2 }))
  db.close()
  assert(!readFileSync(file).includes('private-session'))
  db = store(file)
  assert.equal(db.rows(0)[0].output, 2)
  db.close()
})

import { summarize, modelClass } from '../src/core.js'
test('Auto sums individual model estimates, including thinking once', () => {
  const a = normalize('Claude Code', {
    type: 'assistant',
    message: {
      id: 'a',
      model: 'claude-opus-4',
      usage: {
        input_tokens: 0,
        output_tokens: 1339,
        output_tokens_details: { thinking_tokens: 500 },
      },
    },
  })
  const b = { ...a, model: 'gpt-5-mini' }
  const e = summarize([a, b], 'Auto')
  assert.equal(e.wh, 0.8777 + 0.072)
  assert.equal(a.reasoning, 500)
  assert(Math.abs(e.reasoningWh - (e.wh * 500) / 1339) < 1e-10)
  assert.equal(modelClass('unknown'), null)
  assert.equal(estimate({ ...a, model: null }, 'Auto').wh, 0.2357)
})
test('Codex tracks model changes per turn without multiplying effort', (t) => {
  const dir = temp(t),
    db = store(':memory:'),
    poll = watcher(db, [['Codex', dir]])
  poll()
  for (const [i, model] of ['gpt-5-mini', 'gpt-5'].entries()) {
    const x = structuredClone(codex)
    x.payload.info.total_token_usage.total_tokens += i
    appendFileSync(
      join(dir, 'a.jsonl'),
      [{ type: 'turn_context', payload: { model, effort: 'high' } }, x]
        .map((v) => JSON.stringify(v))
        .join('\n') + '\n',
    )
    poll()
  }
  const rows = db.rows(0)
  assert.equal(rows.length, 2)
  assert(rows.every((r) => r.effort === 'high'))
  assert.equal(summarize(rows, 'Mid').wh, 2 * estimate(rows[0]).wh)
  db.close()
})

import { activityTracker } from '../src/store.js'
test('live agents overlap and finish independently', () => {
  const t = activityTracker()
  t.observe('Codex', 'a', { payload: { type: 'task_started' } }, false, 0)
  t.observe(
    'Grok Build',
    'b',
    { params: { update: { sessionUpdate: 'agent_thought_chunk' } } },
    false,
    10,
  )
  assert.deepEqual(t.active(20), ['Codex', 'Grok Build'])
  t.observe('Codex', 'a', { payload: { type: 'task_complete' } }, false, 30)
  assert.deepEqual(t.active(40), ['Grok Build'])
  assert.deepEqual(t.active(121000), [])
})

import { scene } from '../src/art.js'
test('idle scenes have no hose water or flames in any mode', () => {
  for (const mode of ['Science', 'Doomer', 'Garden']) {
    const colors = new Set()
    const ctx = { fillRect() { colors.add(this.fillStyle) } }
    scene({ getContext: () => ctx }, 1, 0, mode)
    assert(!colors.has('#4de0ff'))
    assert(!colors.has('#ff553c'))
  }
})

test('Auto maps short names and provider IDs consistently for identical workloads', () => {
  const ml = model => estimate({model, input:1130, cache:0, output:1000}, 'Auto').ml
  for (const [tier, models] of [
    ['Small', ['Haiku','anthropic/claude-haiku-4','gpt-5-mini','gemini-2.5-flash-lite']],
    ['Mid', ['Sonnet','claude-sonnet-4','gemini-2.5-flash','grok-4-fast']],
    ['Frontier', ['Opus','claude-opus-5-5','Astra','gpt-6.3-astra','gemini-2.5-pro','grok-4']],
  ]) {
    for (const model of models) assert.equal(modelClass(model),tier,model)
  }
  assert(ml('Haiku') < ml('Sonnet') && ml('Sonnet') < ml('Opus'))
  assert.equal(ml('Astra'),ml('gpt-6.3-astra'))
})
