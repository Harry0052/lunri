# Lunri

**Live demo:** [https://harry0052.github.io/lunri/](https://harry0052.github.io/lunri/)

Secondary mirror: [https://lunri-benchmark.harrymalhi.chatgpt.site/](https://lunri-benchmark.harrymalhi.chatgpt.site/)

[![CI](https://github.com/Harry0052/lunri/actions/workflows/ci.yml/badge.svg)](https://github.com/Harry0052/lunri/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-0b5a40)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-3776AB)](https://www.python.org/)

**Language:** Python 3.11+ for the command-line benchmark. The public demo is a static site (HTML, CSS, and JavaScript) with no build step.

Lunri compares joules per correct answer. The page above uses a published GPU study. The offline invoice commands use a **fixture provider** and label every report `SIMULATED`. No energy saving is claimed.

GitHub Pages serves the `demo/` directory at base path `/lunri/`. An admin turns that on under Settings → Pages → Build and deployment → Source: **GitHub Actions**. Until that setting is saved, use the mirror link.

## The finding

Same model, same 900 questions, one GPU. **Southern Pashto used 166.4× the device-0 energy of English.**

| | English | Southern Pashto |
| --- | --- | --- |
| Device-0 energy | 20,293.58 J (5.64 Wh) | 3,377,773.09 J (938.27 Wh) |
| Strict-correct | 851 / 900 | 1 / 900 |
| Lenient-correct | 851 / 900 | 364 / 900 |

Source: [The Language–Energy Divide](https://github.com/MichiganNLP/language-energy-divide/tree/aea8e554f6db03bfbacd5580da9d7c2ef120d4d8), file `results/belebele_canonical_Qwen3-8B_0shot.csv`, Qwen3-8B, zero-shot Belebele, device 0 only. Apache License 2.0. SHA-256 `824c47bbc6a4f0f928daf4d101913ac0a7b77eced3beeabf82b6d3049ae3b5d7`. 122 language runs and 109,800 scored responses. The demo recomputes the ratio from `demo/data/belebele.json`, and `tests/web.test.mjs` locks those joules.

Twelve languages, including Japanese and Thai, have zero strict-correct answers, so joules per correct answer is undefined rather than zero. Lenient scoring still marks 704 Japanese and 743 Thai answers correct. Strict exact-match is not a claim that the model returned nothing. The joules do not change when the scoring rule changes.

![Lunri demo: Southern Pashto used 166.4 times the GPU energy of English on the same 900 questions](docs/images/demo-desktop.png)

## Architecture

```mermaid
flowchart LR
  CSV["Language–Energy Divide CSV<br/>122 runs · Apache-2.0"] --> Ingest["scripts/fetch_data.py<br/>pinned SHA-256"]
  Ingest --> JSON["demo/data/belebele.json"]
  JSON --> Page["Static demo at /lunri/"]
  Page --> Metric["Joules per correct answer"]
  Fixture["Fixture provider<br/>line parser and MockProvider<br/>labeled SIMULATED"] --> CLI["lunri eval / lunri prompt"]
  CLI --> Report["Local JSON report"]
  Report --> Page
  Meter["powermetrics on macOS<br/>only when asked"] --> CLI
```

## Fixture provider

`lunri prompt --demo` and `lunri eval --backend mock` do not call a model. They run code shipped in this repository. The eval report says `provider fixture: deterministic line parser`. The prompt report says `provider fixture: MockProvider`. Watt-hours appear only for a cited assumption you select, and the text says that figure is not a measurement of this computer. Dollar amounts appear only when you pass a price.

The invoice texts are synthetic. Gold answers sit beside them and are not sent to the model. Raw invoice text stays out of reports unless you pass `--keep-raw-text` on the stage-1 mock command.

## Run the demo locally

```bash
make demo
```

Open [http://127.0.0.1:8800](http://127.0.0.1:8800). The same files are what Pages publishes, so relative links also work under `/lunri/`.

## Install

```bash
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -e .
python -m unittest discover -s tests
node --test tests/web.test.mjs
lunri fixture
lunri prompt --demo --input-usd-per-million 1 --output-usd-per-million 1
lunri eval --backend mock --split smoke
```

The prompt demo writes `runs/prompt-comparison.json`. That file is a fixture run, not a model measurement.

A live provider needs a key stored on this computer. `lunri settings ui` binds to `127.0.0.1` only. The key is written to `~/.config/lunri/settings.json` with mode `0600`, is not printed back, and is not accepted as a command argument. `lunri settings add` reads `LUNRI_API_KEY` from the environment. Set `LUNRI_HOME` to put the file somewhere else. Provider names: `openai`, `openai-compatible`, `openrouter`, `anthropic`, `google`, and `ollama`.

## Reproduce a real local measurement

The 2026-12-04 check was a Linux x86_64 guest with no Ollama binary, no NVIDIA tool, no `powermetrics`, and no RAPL powercap. No local joules were recorded. Do not fill that gap with the fixture provider.

On a Mac, after [the setup in docs/MACOS.md](docs/MACOS.md) has pulled the suggested Ollama tags:

```bash
lunri eval --backend ollama --split smoke
sudo -v
lunri eval --backend ollama --split heldout --energy powermetrics
```

The second command runs `sudo -n powermetrics --samplers cpu_power,gpu_power,ane_power -i 1000 -n 5`. If the sudo cache is empty, or the machine is not macOS, the report says energy is `UNAVAILABLE` and joules are null. The combined line is `apple-silicon-soc-cpu-gpu-ane`. A CPU-only line is `cpu-power-sampler-only`. Neither is wall-plug energy. Full notes: [docs/validation.md](docs/validation.md).

## Commands

| Command | Role |
| --- | --- |
| `lunri prompt --demo` | Fixture provider. No key and no network. |
| `lunri settings ui` | Local page for API keys. Loopback only. |
| `lunri fixture` | Accept or reject the synthetic invoice file. |
| `lunri doctor` | Local checks. No API key. |
| `lunri run` | Stage-1 mock on the packaged texts. Labeled `SIMULATED`. |
| `lunri hardware` | Chip, RAM, and which tags to pull. |
| `lunri eval --backend mock` | Fixture line parser. Not a model result. |
| `lunri eval --backend ollama` | Local models, if Ollama is up. |
| `lunri eval --energy powermetrics` | macOS meter. Joules stay null if it cannot sample. |
| `make demo` | Static benchmark explorer. |

The quality target is 0.8 and the minimum sample is 30, both in `src/lunri/data/eval_config.json`.

## Limits

The public joules are the study’s GPU readings, not an invoice cascade and not this computer. A batch total divided by correct answers is an average, not a per-question meter. Optimization overhead was not measured, so break-even on a real run stays unavailable. The mock held-out score is the line parser missing other layouts, not a judgment of Qwen.

## Project files

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [Data sources](docs/data-sources.md) · [Validation](docs/validation.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [License](LICENSE)
