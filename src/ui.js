import { scene } from './art.js'
import { estimate, ranks, summarize, modelClass } from './core.js'
const $ = (s) => document.querySelector(s)
const demo = new URLSearchParams(location.search).get('demo') === '1'
let mode = 'Science',
  period = 'Live',
  compact = true,
  stats = {},
  power = 0,
  level = 0,
  card
const quips = [
  'Hydrating the hallucinations.',
  'AGI requires irrigation.',
  'Water-cooled spaghetti code.',
  'Evaporating the context window.',
  'The cloud is leaking.',
  'Downloading the Pacific Ocean.',
  'One more prompt. Then we dry out.',
  'Your regex has a splash radius.',
  'Somewhere, a radiator sighs.',
  'Please stop asking it to center a div.',
  'All this for a missing comma.',
  'The cache is moist.',
  'git push --fjord',
  'Your code review is now a water feature.',
  'Deploying to the rain cloud.',
  'The tests are thirsty too.',
  'Another drop in the backlog.',
  'You had me at hydro.',
  'Draining the talent pool.',
  'Flushing the build cache.',
  'A fine day for a cold start.',
  'The server has requested a towel.',
  'My other IDE is a sprinkler.',
  'So this is a stream of tokens.',
]
const fmt = (n) => n.toLocaleString('en-US', { maximumSignificantDigits: 3 })
const volume = (n) => (n >= 1000 ? fmt(n / 1000) + ' L' : fmt(n) + ' mL')
function controls(id, choices, select) {
  const nav = $(id)
  for (const name of choices) {
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => {
      for (const b of nav.children) b.classList.toggle('active', b === button)
      select(name)
      render()
    }
    nav.append(button)
  }
  nav.firstChild.className = 'active'
}
controls('#modes', ['Science', 'Doomer', 'Garden'], (s) => (mode = s))
controls(
  '#periods',
  ['Live', 'Session', 'Today', 'Lifetime'],
  (s) => (period = s),
)
$('select').onchange = render
for (const a of ['min', 'quit'])
  $('#' + a).onclick = () => window.water.action(a)
$('#compact').onclick = () => {
  compact = !compact
  render()
}
const fake = ['Claude Code', 'Codex', 'Grok Build'].map((agent, i) => ({
  agent,
  at: 0,
  input: 1200 + i * 600,
  cache: 600,
  output: 800,
  model: ['claude-sonnet-4', 'gpt-5-mini', 'grok-4'][i],
  reasoning: 200,
  events: 1,
  unknown: 0,
}))
const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0)
let last = 0,
  layout
function render() {
  const names = stats.active || []
  const active = names.length > 0
  const nextLayout = compact ? (active ? 'compact' : 'idle') : 'expand'
  if (layout !== nextLayout) {
    layout = nextLayout
    document.body.classList.toggle('mini', compact)
    window.water.action(layout)
  }
  $('#live').textContent = names
    .map((n) => n.replace(' Code', '').replace(' Build', ''))
    .join(' + ')
  const rows =
    period === 'Live'
      ? (stats.session || []).filter((r) => names.includes(r.agent))
      : stats[period.toLowerCase()] || []
  const profile = $('select').value
  const calc = (r) => estimate(r, profile)
  const e = summarize(rows, profile),
    parody = mode === 'Doomer'
  const life = (stats.lifetime || []).reduce((s, r) => s + calc(r).ml, 0)
  const rank = ranks.filter(([goal]) => goal <= life).at(-1)
  const next = ranks.find(([goal]) => goal > life)
  level = Math.min(1, Math.log10(1 + life) / 3)
  const current = stats.session || []

  const wh = current.reduce((s, r) => s + calc(r).wh, 0)
  if (wh !== last || !active)
    power = active ? Math.min(1, 0.25 + Math.sqrt(Math.abs(wh - last))) : 0
  if (active && !power) power = 0.35
  updateScene()
  last = wh
  $('#status').textContent = demo
    ? '● DEMO'
    : stats.errors
      ? '⚠ Log gaps'
      : active
        ? '● Live'
        : '● Hose off'
  $('#label').textContent = parody
    ? 'PARODY ×1000'
    : period + ' · est. ' + profile
  $('#total').textContent =
    rows.length && sum(rows, 'unknown') === sum(rows, 'events')
      ? 'Unknown'
      : volume(e.ml * (parody ? 1000 : 1))
  $('#quip').textContent = active
    ? quips[Math.floor(Date.now() / 5500) % quips.length]
    : 'No tokens burning. The hose is off.'
  $('#details').textContent =
    'Small–frontier: ' +
    volume(e.low) +
    ' – ' +
    volume(e.high) +
    ' · ' +
    fmt(e.wh) +
    ' Wh'
  $('#details').append(
    document.createElement('br'),
    'Cooling ' +
      volume(e.onsite) +
      ' + US grid ' +
      volume(e.grid) +
      ' · scenario',
  )
  const box = $('#agents')
  box.replaceChildren()
  if (period === 'Live')
    for (const name of names)
      if (!rows.some((r) => r.agent === name)) {
        const pending = document.createElement('div')
        pending.className = 'agent'
        pending.textContent = name + ' · Waiting for usage'
        box.append(pending)
      }
  if (!box.children.length)
    box.textContent =
      period === 'Live' ? 'All quiet. Waiting for the next prompt.' : 'No usage recorded for this period.'
  for (const row of rows) {
    const el = document.createElement('div')
    el.className = 'agent'
    const tier =
      profile === 'Auto' ? modelClass(row.model) || 'Mid fallback' : profile
    el.title =
      (row.model || 'Unknown model') +
      ' · ' +
      tier +
      ' · ' +
      (row.effort || 'unspecified') +
      ' effort · ' +
      fmt(calc(row).reasoningWh) +
      ' Wh from reported reasoning · ' +
      row.input +
      ' uncached input · ' +
      row.cache +
      ' cached · ' +
      row.output +
      ' output (' +
      row.reasoning +
      ' reported reasoning) · ' +
      row.events +
      ' events'
    const tokens = document.createElement('small'),
      amount = document.createElement('span')
    tokens.textContent = row.unknown
      ? 'Activity only'
      : (row.input + row.cache + row.output).toLocaleString('en-US') + ' tokens'
    amount.textContent = row.unknown ? 'Unknown' : volume(calc(row).ml)
    const label = document.createElement('div')
    label.textContent = row.agent
    const sub = document.createElement('small')
    sub.textContent = row.unknown
      ? 'Activity only'
      : (row.model || 'Unknown') +
        ' · ' +
        tier +
        (row.effort ? ' · ' + row.effort : '')
    label.append(sub)
    if (row.reasoning)
      tokens.append(
        document.createElement('br'),
        row.reasoning.toLocaleString('en-US') + ' reasoning',
      )
    el.append(label, tokens, amount)
    box.append(el)
  }
  $('#rank').textContent = rank?.[1] || 'First Drop at 1 mL'
  $('progress').value = next ? life / next[0] : 1
  $('progress').title = next
    ? next[1] + ' at ' + volume(next[0])
    : 'All unlocked'
  card = { title: rank?.[1] || 'On hose duty', value: volume(life), profile }
}
async function refresh() {
  if (demo) {
    const index = Math.floor(performance.now() / 6000) % 3
    const r = fake[index]
    r.at = Date.now()
    r.input += 600
    r.output += 200
    r.cache += 1250
    r.events++
    stats = { active: [r.agent], session: fake, today: fake, lifetime: fake }
  } else stats = await window.water.stats()
  render()
}
const canvas = $('canvas')
let animation, idleFrame
function updateScene() {
  if (power) {
    if (!animation) {
      idleFrame = null
      const draw = () => scene(canvas, performance.now() / 1000, power, mode, level)
      draw()
      animation = setInterval(draw, 80)
    }
    return
  }
  clearInterval(animation)
  animation = null
  const key = mode + ':' + level
  if (key !== idleFrame) {
    scene(canvas, 0, 0, mode, level)
    idleFrame = key
  }
}
refresh()
setInterval(refresh, 1000)
$('#share').onclick = () => {
  const out = document.createElement('canvas')
  out.width = 1000
  out.height = 600
  const c = out.getContext('2d')
  c.fillStyle = '#101224'
  c.fillRect(0, 0, 1000, 600)
  c.imageSmoothingEnabled = false
  c.drawImage(canvas, 0, 78, 1000, 325)
  c.fillStyle = '#69e8ff'
  c.font = 'bold 34px monospace'
  c.fillText('VIBE WATER' + (demo ? '  /  DEMO' : ''), 40, 52)
  c.fillStyle = '#ffdc81'
  c.font = '900 48px system-ui'
  c.fillText(card.title, 40, 472)
  c.fillStyle = '#fff'
  c.font = '26px monospace'
  c.fillText(
    card.value + ' estimated · lifetime · ' + card.profile + ' scenario',
    40,
    532,
  )
  c.fillStyle = '#acbadf'
  c.font = '20px monospace'
  c.fillText('Cooling + US grid proxy. No provider measurements.', 40, 573)
  window.water.save(out.toDataURL())
}
