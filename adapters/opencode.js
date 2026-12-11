import { appendFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

export const VibeWater = async () => ({
  event: async ({ event }) => {
    const m = event.properties?.info
    if (
      event.type !== 'message.updated' ||
      m?.role !== 'assistant' ||
      !m.time?.completed ||
      !m.tokens
    )
      return
    const t = m.tokens
    const row = {
      agent: 'OpenCode',
      model: m.modelID,
      id: createHash('sha256').update(m.id).digest('hex'),
      input: t.input + (t.cache?.write || 0),
      cache: t.cache?.read || 0,
      output: t.output + (t.reasoning || 0),
      reasoning: t.reasoning || 0,
    }
    const dir = join(homedir(), '.vibe-water', 'inbox')
    await mkdir(dir, { recursive: true, mode: 0o700 })
    await appendFile(join(dir, 'opencode.jsonl'), JSON.stringify(row) + '\n', {
      mode: 0o600,
    })
  },
})
