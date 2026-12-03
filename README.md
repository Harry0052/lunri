# Lunri

**[Open the live benchmark explorer](https://lunri-benchmark.harrymalhi.chatgpt.site/)**

[![CI](https://github.com/Harry0052/lunri/actions/workflows/ci.yml/badge.svg)](https://github.com/Harry0052/lunri/actions/workflows/ci.yml) [![MIT license](https://img.shields.io/badge/license-MIT-02a568)](LICENSE)

**Browser benchmark explorer:** run `make demo`, then open [localhost:8800](http://127.0.0.1:8800). Compare real GPU energy per correct answer from [a public study](docs/data-sources.md), or inspect your own local Lunri evaluation JSON without uploading it.

Lunri shortens a prompt, grades both versions, and runs them on each model you select. The no-key demo uses a fixture provider. Dollar amounts appear only when you supply a price. Watt-hours appear only when you select a cited assumption, and the report says that figure is not a measurement of this computer.

The invoice benchmark is still here: a larger local model, a smaller local model, and the smaller model plus a check that can escalate. It reports accuracy with a 95% Wilson interval and measured energy only when a meter actually sampled the run. Version 0.2.0 was built and tested on Ubuntu Linux. It was not run on a Mac. No energy saving is claimed.

The invoice texts are synthetic. Gold answers are stored beside them and are not sent to the model. Raw invoice text is left out of reports unless you pass `--keep-raw-text` on the stage-1 mock command.

## Prompt demo

No API key and no network:

```bash
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -e .
lunri prompt --demo --input-usd-per-million 1 --output-usd-per-million 1
```

The synthetic fixture exercises the offline plumbing only. The report is saved in `runs/prompt-comparison.json`; fixture estimates are not real model measurements.

Your own prompt, still with no key:

```bash
lunri prompt --provider mock --model mock-small --text "Please note that it is important to note that I need a summary."
```

A live model needs a key stored on this computer. `lunri settings ui` serves a page on `127.0.0.1` only. The key is written to `~/.config/lunri/settings.json` with mode `0600`, is not printed back, and is not accepted as a command argument. `lunri settings add` reads `LUNRI_API_KEY` from the environment instead. Set `LUNRI_HOME` to put that file somewhere else. Supported provider names are `openai`, `openai-compatible`, `openrouter`, `anthropic`, `google`, and `ollama`.

```bash
lunri prompt --provider openrouter --model your-model --grader openrouter --grader-model your-free-grader --text "Your prompt"
lunri prompt --provider google --model your-gemini-model --grader google --grader-model your-gemini-model --text "Your prompt"
lunri prompt --provider ollama --model qwen2.5:1.5b --grader ollama --grader-model qwen2.5:0.5b --text "Your prompt"
```

Repeat `--model` to benchmark more than one model. The grader is configurable. OpenRouter and the Gemini API are options when you have a free-tier key; the demo does not call them. Ollama stays on this machine. Pass `--energy-assumption h100-llama31-8b-batch64` to use the other cited figure, 0.12 joules per output token for Llama 3.1 8B on H100 at batch 64 with vLLM 0.11.1 (https://ml.energy/blog/measurement/energy/llm-inference-energy-a-longitudinal-analysis/, accessed 2026-11-23). Pass `--energy-assumption none` to leave watt-hours empty. If a model has no matching assumption, watt-hours stay null.

Token counts from a provider response are labeled `provider`. The mock, and any live response that omits usage, uses a four-characters-per-token estimate labeled `chars-per-4-estimate`.

## One command on a Mac

Clone the repository, then:

```bash
git clone https://github.com/Harry0052/lunri.git
cd lunri
bash scripts/macos-setup.sh --install-ollama --smoke
```

That creates `.venv`, installs Lunri, prints the chip and RAM it detected, installs Ollama if the `ollama` command is missing, pulls `qwen2.5:0.5b` (listed as 398MB) and `qwen2.5:1.5b` (listed as 986MB) when RAM is at least 8 GiB, runs the offline mock smoke, and runs a 3-invoice Ollama smoke. The script prints each download before it starts. Those sizes and the Apache 2.0 note for every Qwen2.5 size except 3B and 72B come from the Ollama library page retrieved 2026-11-18. Digests show up only after the pull.

If Ollama is already installed:

```bash
bash scripts/macos-setup.sh --smoke
```

Under 8 GiB the script pulls only `qwen2.5:0.5b` and the three-way comparison is not recommended. Unknown RAM pulls nothing.

## Smallest checks

Offline, no model download:

```bash
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -e .
python -m unittest discover -s tests
lunri eval --backend mock --split smoke
```

Real models, still no energy sample:

```bash
lunri eval --backend ollama --split smoke
```

Three invoices. The quality line will say `inconclusive` because the predeclared minimum is 30 attempts. The full synthetic comparison is:

```bash
lunri eval --backend ollama --split heldout
```

Apple Silicon energy, after you type your password at the sudo prompt yourself:

```bash
sudo -v
lunri eval --backend ollama --split heldout --energy powermetrics
```

Lunri starts `powermetrics` with `sudo -n`. It does not ask for a password. If the sudo cache is empty, the report says energy is `UNAVAILABLE` and joules are null. The combined CPU+GPU+ANE line is labeled `apple-silicon-soc-cpu-gpu-ane`. A CPU-only line is labeled `cpu-power-sampler-only` and is not called whole-machine energy. Nothing here is wall-plug energy.

`lunri hardware` prints the detected machine. On the Ubuntu machine used to check this release it reported `memory_bytes 16780623872` (16003 MiB) and `chip Linux x86_64`.

## What was verified on 2026-11-18

`bash scripts/macos-setup.sh` exited 2 and printed that the host is Linux.

`lunri doctor` exited 0. Required checks passed. Ollama and the energy sensor were skipped.

`lunri eval --backend mock --split smoke` exited 0. Three attempts, accuracy 1.0000, quality `inconclusive`, energy `UNAVAILABLE`, decision `insufficient evidence` because inference is `SIMULATED`.

`lunri eval --backend mock --split heldout` exited 0. 30 attempts, 12 correct, accuracy 0.4000, Wilson 0.2459 to 0.5768, quality `misses_target`. The line parser only understands `Invoice number:` and `Total:` lines, so the held-out block and gap families fail. Cascade made 48 calls and 18 fallbacks. Energy stayed null. The decision still says inference is `SIMULATED`.

`lunri eval --backend ollama --split smoke` exited 2:

```text
real inference NOT YET VERIFIED. Ollama is not reachable: OSError.
```

`lunri demo` printed three `HYPOTHETICAL` break-even cases, including `status=never` and `status=unavailable`.

`python -m unittest discover -s tests` reported `Ran 53 tests in 1.107s` and `OK`.

## Commands

| Command | Role |
| --- | --- |
| `lunri prompt --demo` | No-key prompt grade and comparison. | 
| `lunri settings ui` | Local page for API keys. Loopback only. |
| `lunri fixture` | Accept or reject the synthetic invoice file. |
| `lunri doctor` | Local checks. No API key. |
| `lunri run` | Stage-1 mock on three packaged texts. Labeled `SIMULATED`. |
| `lunri hardware` | Chip, RAM, and which tags to pull. |
| `lunri generate` | Rewrite `dataset.jsonl` from seed 20261118. |
| `lunri eval --backend mock` | Line-parser comparison. Not a model result. |
| `lunri eval --backend ollama` | Real local models, if Ollama is up. |
| `lunri demo` | Hypothetical arithmetic only. |

The quality target is 0.8 and the minimum sample is 30, both in `src/lunri/data/eval_config.json`. The eval command does not change them.

## Layout

The dataset has 30 dev rows, 30 held-out rows, and 3 smoke rows. Families do not cross splits. See `docs/MACOS.md`, `docs/RESEARCH.md`, `CONTRIBUTING.md`, and `SECURITY.md`.

## Limits

Ollama, Qwen, and `powermetrics` were not run here. Zeus was inspected and not installed. A batch energy figure divided by attempts is an average, not a per-invoice meter reading. Optimization overhead was not measured, so break-even on a real run stays unavailable. The mock held-out score is the line parser missing other layouts, not a judgment of Qwen.

## Browser demo architecture

```mermaid
flowchart LR
    CSV[Public benchmark aggregates] --> Check[Python checksum and validation]
    Check --> JSON[Static licensed JSON]
    JSON --> Browser[Browser comparison]
    Report[Local Lunri evaluation JSON] --> Browser
    Browser --> Metric[Joules per correct answer and accuracy interval]
```

Use `make test` for CLI and dashboard metric checks. The linked public demo is hosted on ChatGPT Sites. For a repository-managed mirror,
set the Pages source to GitHub Actions; the checked-in Pages workflow deploys from `main`.
See [contributing](CONTRIBUTING.md) and [license](LICENSE).
