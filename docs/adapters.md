# Connect an agent

## Local watchers

The desktop process polls every 1.8 seconds and starts at the end of existing JSONL files. It observes new files from byte zero. Counts are dated when observed. A missed session while the overlay is closed stays missed.

| Agent | Default root | Accepted record |
| --- | --- | --- |
| Claude Code | `~/.claude/projects` | assistant message with message.id and usage |
| Codex | `~/.codex/sessions` | event_msg with token_count and last/total usage |
| Grok Build | `~/.grok/sessions` | updates.jsonl with params.update.prompt_id and usage |

CLAUDE_CONFIG_DIR and CODEX_HOME override their respective base directories. If you see “Log gaps”, some lines could not be read or parsed. Unsupported schemas are skipped. The overlay never writes to agent logs.

## Optional integrations

Use a permanent checkout and an absolute path to cli.cjs for command hooks. Start Vibe Water first. These adapters are experimental and may need changes for newer event formats.

**OpenCode** — Copy [opencode.js](../adapters/opencode.js) into your OpenCode plugins directory, typically `~/.config/opencode/plugins/`. Restart OpenCode. It reads completed assistant message.updated events and assumes separate reasoning and output counts.

**Gemini CLI** — Add a command to your [AfterModel hooks](https://geminicli.com/docs/hooks/reference/). The command reads JSON from standard input. It expects llm_response.usageMetadata with promptTokenCount and candidatesTokenCount or thoughtsTokenCount. Total-only responses are skipped. Streaming chunks may be incomplete.

```sh
node "/absolute/path/to/vibe-water/cli.cjs" --hook "Gemini CLI"
```

**Cursor** — Register this command as a stop hook. It requires hook_event_name plus generation_id or timestamp. It only animates the hose. Token totals and water remain unknown.

```sh
node "/absolute/path/to/vibe-water/cli.cjs" --hook Cursor
```

## Bring your own agent

Pipe one JSON object per completed call into the command from the repo root. This example adds a real entry to your local totals if live mode is running.

```sh
echo '{"id":"call-001","input":1130,"cache":0,"output":1000,"reasoning":250}' | node cli.cjs --hook Other
```

Use a unique stable ID for each call. Input excludes cache reads. Output includes reasoning. All counts are nonnegative integers. The hook hashes the ID and appends the normalized event to `~/.vibe-water/inbox/events.jsonl`. Only send usage metadata. To remove an integration, remove its hook or plugin and restart the agent.
