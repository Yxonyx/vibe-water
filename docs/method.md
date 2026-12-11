# How thirsty is a token?

The log gives us tokens. Everything after that is a scenario.

## 1. Count once

Use fresh input I (including cache writes), cache reads C, and generated output O (including reasoning once). Count each message or prompt ID once. Codex uses the file and cumulative total as a deduplication key and charges only the last increment. If the agent drops an update, rolls over a counter, revises a message, or replays history in a new file, counts can be incomplete or duplicated. Missing cache detail is treated as uncached. Activity events contribute no estimate.

## 2. Choose a compute scenario

Following [Llopis-Garcia, 2026, §3.3 and Table 4](https://arxiv.org/pdf/2606.10660), calculate effective tokens and facility energy for an H100 benchmark scenario.

```text
effective tokens = (O + 0.30 × I + 0.05 × C) / 1.339
facility Wh      = effective tokens × class factor / 1,000
```

| Assumed class | Wh per 1,000 effective tokens |
| --- | ---: |
| Small | 0.0720 |
| Mid (fallback) | 0.2357 |
| Frontier | 0.8777 |

The divisor corrects for input already included in the benchmark. Auto (default) estimates each model group separately before summing. The name mapping is a project heuristic, without provider calibration. Mini, nano, Haiku and Lite suggest Small. Sonnet, Flash and Fast suggest Mid. Opus, Astra, GPT-5/6, selected o-series, Grok 4–9 and Gemini Pro suggest Frontier. See modelClass in core.js for precedence. Unknown models, older records and mixed Grok reports fall back to Mid. Manual selection overrides all rows.

Codex uses the latest observed turn_context in each log. Starting mid-turn can leave the model unknown until the next turn. The effort label describes a setting. It never multiplies measured tokens. Claude thinking tokens and Codex reasoning tokens are subsets of output. Hover a row for the energy share attributed to reported reasoning at the same per-output weight. Missing breakdowns contribute no separately attributed reasoning. Total output still counts. We do not infer a provider's hardware or model class from the name of an app.

## 3. Model two water components

[Chun et al., Inference Water and Energy Use, Table 1](https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf) reports July 2026 means of 2.9 Wh and 0.97 mL onsite per query, plus 11 mL indirect for the US subset. Vibe Water uses these ratios of rounded means as illustrative intensity proxies.

```text
onsite mL = Wh × 0.97 / 2.9
US grid mL = Wh × 11 / 2.9
total mL = onsite mL + US grid mL
```

For 1,130 fresh input and 1,000 output tokens with zero cache reads, Mid gives 0.2357 Wh, about 0.079 mL onsite and 0.894 mL indirect.

**Limits.** The electricity denominator covers a broader population than the US indirect numerator. The two papers cover different systems. Combining them is an extrapolation by this project. The display spans model classes with fixed water assumptions, not a statistical confidence interval. Geography, batch size, hardware, context length, weather and grid mix can change the result substantially. Local inference needs different inputs. Training, hardware production and the user's device are excluded. Do not use these estimates for environmental reporting.

[Read the implementation](../src/core.js) · [Check the examples](../test/core.test.js)
