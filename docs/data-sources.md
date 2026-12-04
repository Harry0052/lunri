# Data sources

Checked again on 2026-12-04 by downloading the pinned CSV and comparing it with `demo/data/belebele.json`.

## Published GPU measurements

| | |
| --- | --- |
| Study | The Language–Energy Divide (Deng, Shen, Feng, Nwatu, Chung, Chowdhury, Chen and Mihalcea, 2026) |
| Upstream | https://github.com/MichiganNLP/language-energy-divide/tree/aea8e554f6db03bfbacd5580da9d7c2ef120d4d8 |
| File | `results/belebele_canonical_Qwen3-8B_0shot.csv` |
| Licence | Apache License 2.0. The text redistributed with the demo is `demo/data/LICENSE-Apache-2.0.txt`. |
| Rows | 122 language runs. Each run has 900 scored Belebele responses. That is 109,800 scored responses. |
| SHA-256 | `824c47bbc6a4f0f928daf4d101913ac0a7b77eced3beeabf82b6d3049ae3b5d7` |
| What is kept | Language id, language name, attempt count, strict correct count, lenient correct count, and device-0 joules. |
| What is not kept | Prompts, answers, model output text, and user records. |

The normalizer is `scripts/fetch_data.py`. It rejects a checksum mismatch, a device map other than GPU 0, a run that is not 900 completed items, a strict count above the lenient count, and any language id that appears twice.

These joules were measured by that study with the ML.ENERGY Benchmark, vLLM, and Zeus. They are not a Lunri meter reading and they are not an invoice-energy result.

On 2026-12-04 the CSV downloaded from the URL above was 21,611 bytes, SHA-256 matched the pin, and `csv` parsed 122 data rows. English (`eng_Latn`) was 20,293.579999923706 J, 851 strict, 851 lenient. Southern Pashto (`pbt_Arab`) was 3,377,773.0939998627 J, 1 strict, 364 lenient. Japanese (`jpn_Jpan`) was 0 strict and 704 lenient.

## Fixture provider

The invoice file `src/lunri/data/dataset.jsonl` is synthetic text written for this repository. It is not an open dataset and it is not a published energy result.

| Split | Rows |
| --- | --- |
| dev | 30 |
| heldout | 30 |
| smoke | 3 |
| Total | 63 |

Gold labels live in `src/lunri/data/labels.json` and are not sent to a model. The three sample invoice texts in `src/lunri/data/invoices/` are marked `SYNTHETIC`. The mock completer and the line parser are the fixture provider. Reports from that path are labeled `SIMULATED`.

## Local model energy

No local-model energy table was added. On 2026-12-04 the check machine had no Ollama binary, no NVIDIA driver tool, no `powermetrics`, no Intel RAPL directory (`/sys/class/powercap` was absent), and an empty `/sys/class/power_supply`. Publishing a joule number from that machine would have been invented. The steps that do measure a Mac are in [validation](validation.md) and [macOS](MACOS.md).
