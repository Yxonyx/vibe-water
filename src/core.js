export const ranks = [
  [1, 'First Drop'],
  [5, 'Teaspoon Engineer'],
  [250, 'Glass of Intelligence'],
  [1000, 'Certified Hydrologist'],
  [10000, 'Aquatic Developer'],
  [100000, 'Ocean Architect'],
  [1000000, 'AGI Irrigation Department'],
]
export const profiles = { Small: 0.072, Mid: 0.2357, Frontier: 0.8777 }
export function estimate(
  { input, cache, output, model, reasoning = 0 },
  profile = 'Mid',
) {
  if (profile === 'Auto') profile = modelClass(model) || 'Mid'
  const units = (output + 0.3 * input + 0.05 * cache) / 1339
  const wh = units * profiles[profile]
  const onsite = (wh * 0.97) / 2.9,
    grid = (wh * 11) / 2.9
  const factor = (units * 11.97) / 2.9
  return {
    reasoningWh: (reasoning * profiles[profile]) / 1339,
    wh,
    onsite,
    grid,
    ml: onsite + grid,
    low: factor * profiles.Small,
    high: factor * profiles.Frontier,
  }
}
export const agents = [
  'Codex',
  'Claude Code',
  'Grok Build',
  'OpenCode',
  'Gemini CLI',
  'Cursor',
  'Other',
]
export function normalize(agent, x, context = {}) {
  if (!agents.includes(agent) || !x) return
  let model = x.model,
    effort = x.effort
  let id,
    input,
    output,
    cache = 0,
    reasoning = 0,
    activity = false
  if (agent === 'Codex') {
    const p = x.payload,
      u = p?.info?.last_token_usage,
      t = p?.info?.total_token_usage
    if (x.type !== 'event_msg' || p?.type !== 'token_count' || !t || !u) return
    model = context.model
    effort = context.effort
    id = t.total_tokens
    cache = u.cached_input_tokens ?? 0
    input = u.input_tokens - cache
    output = u.output_tokens
    reasoning = u.reasoning_output_tokens ?? 0
  } else if (agent === 'Claude Code') {
    const m = x.message,
      u = m?.usage
    if (x.type !== 'assistant' || !u || m.model === '<synthetic>') return
    model = m.model
    reasoning = u.output_tokens_details?.thinking_tokens ?? 0
    id = m.id
    input = u.input_tokens + (u.cache_creation_input_tokens ?? 0)
    cache = u.cache_read_input_tokens ?? 0
    output = u.output_tokens
  } else if (agent === 'Grok Build') {
    const p = x.params?.update,
      u = p?.usage
    if (!u) return
    const names = Object.keys(u.modelUsage || {})
    model = names.length === 1 ? names[0] : undefined
    id = p.prompt_id
    cache = u.cachedReadTokens ?? 0
    input = u.inputTokens - cache
    output = u.outputTokens
    reasoning = u.reasoningTokens ?? 0
  } else if (agent === 'Gemini CLI' && x.llm_response) {
    const u = x.llm_response.usageMetadata
    if (!u) return
    model = x.llm_response.modelVersion || x.llm_request?.model
    id = x.llm_response.responseId || x.timestamp
    cache = u.cachedContentTokenCount ?? 0
    input = u.promptTokenCount - cache
    reasoning = u.thoughtsTokenCount ?? 0
    output = (u.candidatesTokenCount ?? 0) + reasoning
  } else if (agent === 'Cursor' && x.hook_event_name) {
    id = x.generation_id || x.timestamp
    input = output = 0
    activity = true
  } else {
    id = x.id
    input = x.input
    output = x.output
    cache = x.cache ?? 0
    reasoning = x.reasoning ?? 0
    activity = agent === 'Cursor' && x.activity === true
  }
  if (
    !['number', 'string'].includes(typeof id) ||
    !String(id).length ||
    String(id).length > 256
  )
    return
  if (
    ![input, output, cache, reasoning].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e10,
    )
  )
    return
  if (reasoning > output || (!activity && !input && !output && !cache)) return
  const row = { agent, id, input, output, cache, reasoning, activity }
  if (typeof model === 'string' && /^[a-z0-9][a-z0-9._:/-]{0,95}$/i.test(model))
    row.model = model
  if (
    ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].includes(
      effort,
    )
  )
    row.effort = effort
  return row
}

export function modelClass(model = '') {
  const name = (model || '').toLowerCase().split('/').pop()
  if (/^haiku(?:-|$)/.test(name)) return 'Small'
  if (/^sonnet(?:-|$)/.test(name)) return 'Mid'
  if (/^(opus|astra)(?:-|$)/.test(name)) return 'Frontier'
  if (/^(gpt-|o[134]|claude-|gemini-|grok-)/.test(name)) {
    if (/(^|[-.])(mini|nano|haiku|lite)(-|$)/.test(name)) return 'Small'
    if (/sonnet|flash|fast/.test(name)) return 'Mid'
    if (/opus|^gpt-[56]|^o[134]|^grok-[4-9]|^gemini-.*-pro/.test(name))
      return 'Frontier'
  }
  return null
}
export function summarize(rows, profile) {
  const total = estimate({ input: 0, cache: 0, output: 0 })
  for (const row of rows) {
    const part = estimate(row, profile)
    for (const k of Object.keys(total)) total[k] += part[k]
  }
  return total
}
