import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { openSync, readSync, closeSync, statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { normalize } from './core.js'
const hash = (s) => createHash('sha256').update(s).digest('hex')
export function store(path) {
  const db = new DatabaseSync(path)
  db.exec(`CREATE TABLE IF NOT EXISTS events (
    key TEXT PRIMARY KEY, agent TEXT, at INTEGER, input INTEGER, output INTEGER,
    cache INTEGER, reasoning INTEGER, activity INTEGER)`)
  const columns = db.prepare('PRAGMA table_info(events)').all()
  for (const name of ['model', 'effort']) {
    if (!columns.some((c) => c.name === name))
      db.exec('ALTER TABLE events ADD COLUMN ' + name + ' TEXT')
  }
  const insert = db.prepare(
    'INSERT OR IGNORE INTO events (key,agent,at,input,output,cache,reasoning,activity,model,effort) VALUES(?,?,?,?,?,?,?,?,?,?)',
  )
  const query =
    db.prepare(`SELECT agent, model, effort, max(at) AS at, sum(input) AS input,
    sum(output) AS output, sum(cache) AS cache, sum(reasoning) AS reasoning,
    count(*) AS events, sum(activity) AS unknown FROM events WHERE at>=? GROUP BY agent, model, effort ORDER BY at DESC`)
  return {
    add(e, file = '', at = Date.now()) {
      if (!e) return false
      const key = hash(
        JSON.stringify([e.agent, e.agent === 'Codex' ? file : '', e.id]),
      )
      return !!insert.run(
        key,
        e.agent,
        at,
        e.input,
        e.output,
        e.cache,
        e.reasoning,
        +e.activity,
        e.model ?? null,
        e.effort ?? null,
      ).changes
    },
    rows: (since) => query.all(since),
    close: () => db.close(),
  }
}
export function roots(home = homedir()) {
  return [
    [
      'Claude Code',
      join(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects'),
    ],
    ['Codex', join(process.env.CODEX_HOME || join(home, '.codex'), 'sessions')],
    ['Grok Build', join(home, '.grok', 'sessions')],
    ['bridge', join(home, '.vibe-water', 'inbox')],
  ]
}
function* files(dir, agent, depth = 0) {
  if (depth > 12) return
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* files(path, agent, depth + 1)
    if (
      entry.isFile() &&
      entry.name.endsWith('.jsonl') &&
      (agent !== 'Grok Build' || entry.name === 'updates.jsonl')
    )
      yield path
  }
}
// Read only complete lines. Skip existing history on first scan.
export function watcher(db, sources = roots()) {
  const cursors = new Map()
  let initial = true
  return function poll() {
    let changed = false,
      errors = 0
    for (const [agent, dir] of sources)
      for (const path of files(dir, agent)) {
        try {
          const { size, ino } = statSync(path)
          let c = cursors.get(path)
          if (!c || ino !== c.ino || size < c.offset) {
            c = { ino, offset: initial ? size : 0, carry: Buffer.alloc(0) }
            cursors.set(path, c)
          }
          if (c.offset === size) continue
          const fd = openSync(path, 'r')
          try {
            const buf = Buffer.alloc(Math.min(4 * 1024 * 1024, size - c.offset))
            const n = readSync(fd, buf, 0, buf.length, c.offset)
            c.offset += n
            const bytes = Buffer.concat([c.carry, buf.subarray(0, n)])
            let start = 0,
              end
            while ((end = bytes.indexOf(10, start)) !== -1) {
              if (!c.skip) {
                try {
                  const x = JSON.parse(bytes.toString('utf8', start, end))
                  if (agent === 'Codex' && x.type === 'turn_context') {
                    c.context = {
                      model: x.payload?.model,
                      effort: x.payload?.effort,
                    }
                  }
                  const e = normalize(
                    agent === 'bridge' ? x.agent : agent,
                    x,
                    c.context,
                  )
                  if (db.add(e, path)) changed = true
                } catch {
                  errors++
                }
              }
              c.skip = false
              start = end + 1
            }
            if (bytes.length - start > 16 * 1024 * 1024) c.skip = true
            c.carry = c.skip
              ? Buffer.alloc(0)
              : Buffer.from(bytes.subarray(start))
          } finally {
            closeSync(fd)
          }
        } catch {
          errors++
        }
      }
    initial = false
    return { changed, errors }
  }
}
