#!/usr/bin/env node
const args = process.argv.slice(2)
if (args[0] === '--help') {
  console.log(
    'vibe-water [--demo] | --hook "Gemini CLI" | --hook Cursor | --hook Other',
  )
} else if (args[0] === '--hook') {
  const fs = require('node:fs'),
    path = require('node:path')
  import('./src/core.js')
    .then(({ normalize }) => {
      const agent = args[1]
      if (!['Gemini CLI', 'Cursor', 'Other'].includes(agent)) throw Error()
      const e = normalize(agent, JSON.parse(fs.readFileSync(0, 'utf8')))
      if (e) {
        e.id = require('node:crypto')
          .createHash('sha256')
          .update(String(e.id))
          .digest('hex')
        const dir = path.join(
          require('node:os').homedir(),
          '.vibe-water',
          'inbox',
        )
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
        fs.appendFileSync(
          path.join(dir, 'events.jsonl'),
          JSON.stringify(e) + '\n',
          { mode: 0o600 },
        )
      }
      console.log('{}')
    })
    .catch(() => {
      console.error('Invalid hook input')
      process.exitCode = 1
    })
} else {
  const child = require('node:child_process').spawn(
    require('electron'),
    [__dirname, ...args.filter((a) => a === '--demo')],
    { stdio: 'inherit' },
  )
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => child.kill(signal))
  child.on('exit', (code) => (process.exitCode = code ?? 0))
}
