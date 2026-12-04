# Changelog

## 0.3.0 — 2026-12-04

- Show a first-screen comparison from the pinned Qwen3-8B Belebele GPU measurements: Southern Pashto used 166.4× the device-0 energy of English on the same 900 questions.
- Label the offline mock path as a fixture provider in `lunri eval`, `lunri prompt --demo`, and the static demo.
- Record that the 2026-12-04 check machine has no Ollama install and no power sensor, and point at the macOS `powermetrics` steps for a real local measurement.
- Add a GitHub Pages workflow, Dependabot, pre-commit, issue and pull-request templates, and this changelog.

## 0.2.0 — 2026-11-18

- Local invoice benchmark with a mock backend, an optional Ollama backend, and energy left null unless a meter samples the run.
- Prompt comparison that keeps prices and watt-hours labeled as estimates unless the caller supplies them or a meter exists.

The public benchmark aggregates were added on the `codex/live-benchmark` branch and are included from 0.3.0.
