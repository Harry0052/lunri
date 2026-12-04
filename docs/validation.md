# Validation

The public demo is a projection of a measured study. The offline invoice path is a fixture. Those two are not interchangeable.

## Published measurements, rechecked 2026-12-04

The browser loads `demo/data/belebele.json`, produced from the pinned CSV named in [data-sources](data-sources.md).

| Check | Result |
| --- | --- |
| CSV SHA-256 | `824c47bbc6a4f0f928daf4d101913ac0a7b77eced3beeabf82b6d3049ae3b5d7` (matches the pin; 21,611 bytes; 122 data rows) |
| Language runs | 122, ids unique |
| Scored responses | 109,800 (900 each) |
| Strict-correct answers, all languages | 31,307 |
| Lenient-correct answers, all languages | 67,573 |
| Lowest device-0 energy | English, 20,293.579999923706 J (5.64 Wh), 851 strict-correct and 851 lenient-correct |
| Highest device-0 energy | Southern Pashto, 3,377,773.0939998627 J (938.27 Wh), 1 strict-correct and 364 lenient-correct |
| Energy ratio, high / low | 166.445 (displayed as 166.4×) |
| Joules per strict-correct answer | English 23.85 J; Southern Pashto 3,377,773.09 J; ratio 141,645 |
| Languages with zero strict-correct answers | 12, including Japanese (0 strict, 704 lenient) and Thai (0 strict, 743 lenient) |

English strict accuracy is 851/900 = 0.9456. The same Wilson formula the demo uses, with z = 1.96, gives a 95% interval of 0.9287 to 0.9586. Southern Pashto strict accuracy is 1/900 = 0.001111, interval 0.000196 to 0.00627. Lenient accuracy there is 364/900 = 0.4044, interval 0.3729 to 0.4368. The interval is about the observed accuracy only. It is not an interval for the joules, and it is not a test that one language model is better than another. There is one model here.

Strict and lenient scoring never change the joule numerator. When the correct count is zero, joules per correct answer is undefined. The demo shows a dash, not 0 J.

`tests/web.test.mjs` locks the English and Southern Pashto joules, the two correct counts, the 122 × 900 shape, the checksum string, and the twelve zero-strict languages that include Japanese and Thai. A silent edit of the JSON fails that test.

## What this does not validate

- Lunri did not remeasure the GPU. The study’s ML.ENERGY / vLLM / Zeus setup is not installed here.
- A comparison across languages describes that workload. It is not a universal efficiency ranking, and strict exact-match can score a language at zero while lenient scoring still marks many answers correct.
- The fixture provider is not a calibrated model and not a predictor of physical energy. `lunri eval --backend mock` runs a line parser that only understands `Invoice number:` and `Total:` lines. On the held-out split that parser misses the block and gap families. A mock score is evidence about the parser, not about Qwen.
- Cited watt-hour assumptions in the prompt command (`a100-output-marginal`, `h100-llama31-8b-batch64`) are literature figures. The report text says they are not a measurement of this computer.
- A scripted meter in tests is labeled `SIMULATED`. Missing, partial, reset, or simulated traces are excluded from a measured comparison. The report viewer requires equal ordered ids, unique ids, a correct count that matches the row flags, and one shared measured boundary before it calls two arms comparable.

## Local energy on the 2026-12-04 machine

No local energy measurement was run, because none could be run honestly:

| Check | Result |
| --- | --- |
| Host | Linux 6.12.115+ x86_64 |
| `command -v ollama` | absent |
| `command -v nvidia-smi` | absent |
| `command -v powermetrics` | absent (it is a macOS tool) |
| `command -v sensors` | absent |
| `/sys/class/powercap` | absent, so no Intel RAPL interface |
| `/sys/class/power_supply` | empty |

`reading_from_cumulative_microjoules` can integrate a RAPL-style counter in tests. `lunri eval` does not sample RAPL. The only meter `lunri eval --energy powermetrics` starts is macOS `powermetrics`, and only when `uname` reports Darwin.

## Reproduce a measurement on a Mac

These commands were not run on the check machine. They are the commands the code actually issues.

1. Install Python 3.11 or newer and follow [MACOS.md](MACOS.md) so Ollama has the tags `lunri hardware` prints. At least 8 GiB of RAM suggests `qwen2.5:0.5b` and `qwen2.5:1.5b`.
2. Confirm inference without pretending to have joules:

```bash
lunri eval --backend ollama --split smoke
```

The quality line is `inconclusive` because the predeclared minimum is 30 attempts. Energy stays `UNAVAILABLE` until a meter is requested.

3. Cache a sudo credential yourself, then:

```bash
sudo -v
lunri eval --backend ollama --split heldout --energy powermetrics
```

Lunri starts `sudo -n powermetrics --samplers cpu_power,gpu_power,ane_power -i 1000 -n 5`. It does not prompt for a password. If the cache is empty, the host is not macOS, or the combined sample count is short, joules stay null. The combined CPU+GPU+ANE line is labeled `apple-silicon-soc-cpu-gpu-ane`. A CPU-only fallback is labeled `cpu-power-sampler-only` and is not whole-machine energy. Neither figure is wall-plug energy.

A savings claim still needs that measured trace, the same boundary on every arm, and the predeclared quality target in `src/lunri/data/eval_config.json` (0.8 accuracy, at least 30 attempts). Overhead of prompt rewriting is not inside that window, so break-even stays unavailable.

## Fixture behavior checked with the unit tests

The mock smoke split is three attempts. The report says `inference SIMULATED`, `provider fixture`, and `insufficient evidence`. Cascade energy is `UNAVAILABLE` and aggregate joules are null.

The prompt demo says `provider fixture: MockProvider` and that the figures are not a measurement of this computer.

Local run on the 2026-12-04 check machine, with `PYTHONPATH=src`:

```text
python -m unittest discover -s tests
Ran 61 tests in 2.226s
OK

node --test tests/web.test.mjs
# tests 7
# pass 7
# fail 0
```

CI runs the same two commands after `pip install -e .`. The pass count is the claim. The elapsed time is only this machine.
