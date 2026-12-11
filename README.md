![Three tiny firefighters cool down Claude Code, Codex and Grok Build. The div is still on the left. Simulated demo.](assets/demo.gif)

# Vibe Water 💧

I asked three AI agents to center a div. Now I have a fire department.

Vibe Water puts a tiny pixel firefighter above your editor. When a coding agent logs token usage, the hose kicks on. The bigger the burst, the harder it sprays.

**Real token counts. Estimated water. Extremely qualified firefighter.**

[How the math works](docs/method.md) · [Connect an agent](docs/adapters.md) · [MIT](LICENSE)

## Dispatch a firefighter

With Node.js 22.13+ and npm, try the simulation from GitHub:

```sh
npx --yes github:Yxonyx/vibe-water --demo
```

Quit the demo with **×**, then run the same command without `--demo` for live tracking. The first launch downloads Electron. No AI account, API key or extra model calls required.

Prefer a checkout?

```sh
git clone https://github.com/Yxonyx/vibe-water.git
cd vibe-water
npm ci
npm start
```

On macOS you can also double-click **Vibe Water.command** in the checkout with Node installed. The desktop overlay has been smoke-tested on Apple Silicon. Windows and Linux desktop behavior still needs field testing.

## On hose duty

Drag the title bar to park it over your editor. Mini mode stays at 264 × 96. When work stops, the firefighter stays visible and the hose shuts off. Click **▣** for details or to return to mini mode. Live shows session totals for currently active agents. Session, Today and Lifetime include finished work. Starts and stops come from log events. Without a stop signal, a turn expires after two minutes of silence. Usage-only integrations flash briefly. Hover an agent for token details. The GIF above uses three simulated views side by side.

| Agent | How it connects |
| --- | --- |
| Claude Code | Automatic · local assistant messages |
| Codex | Automatic · local token-count events |
| Grok Build | Automatic · local prompt usage |
| OpenCode | Optional plugin · experimental |
| Gemini CLI | Optional AfterModel hook · experimental, requires split token counts |
| Cursor | Optional stop hook · activity only, water unknown |
| Anything else | [Send a JSON event](docs/adapters.md) |

Start Vibe Water **before** your next prompt. Existing log history is skipped. Some agents report usage only after a response finishes. Session means this run of Vibe Water, Today starts at local midnight and Lifetime covers all recorded runs.

## Pick your coping mechanism

- **Science** shows a model-class scenario, cooling and electricity estimates, and a small-to-frontier comparison. Auto groups events by reported model and effort and uses [heuristic class assignments](docs/method.md). Unknown models show Mid fallback. Hover for reasoning energy. Manual class selection recalculates every period.
- **Doomer** multiplies the headline by 1,000 for dramatic effect. The breakdown and milestones stay sober.
- **Garden** grows a tiny rooftop garden as the lifetime estimate climbs.

Unlock seven titles from **First Drop** to **AGI Irrigation Department**. Save a PNG brag card locally. You decide whether the group chat needs to know.

## The fine print, in regular size

A token log cannot tell you where a request ran or how a facility was cooled. The [calculation](docs/method.md) combines published benchmark assumptions with water proxies. The range compares scenarios. Actual consumption could fall outside it.

Live mode parses new log lines locally. Vibe Water stores counters, timestamps, agent names, model IDs, effort levels and hashed event identifiers in `~/.vibe-water/`. It does not save prompts or code. Optional adapters append usage records there too. Quit and remove that folder to reset your data. Disable any installed hooks or plugins first. Demo mode never opens the usage database.

## Join the fire department

Run `npm test` and `npm run demo`. A good first PR adds a one-liner to [the joke rotation](src/ui.js) or a synthetic fixture for a new adapter. Keep raw conversation logs and personal paths out of issues and pull requests.

Next up: more agent adapters, desktop testing on Wayland and Windows, and packaged releases.

[MIT licensed](LICENSE). Bring your own hose.
