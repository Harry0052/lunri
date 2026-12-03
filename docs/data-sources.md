# Demo data and provenance

The public demonstration includes only aggregate rows from **The Language–Energy Divide**
(Deng, Shen, Feng, Nwatu, Chung, Chowdhury, Chen and Mihalcea, 2026).
[Source revision](https://github.com/MichiganNLP/language-energy-divide/tree/aea8e554f6db03bfbacd5580da9d7c2ef120d4d8) ·
[Apache License 2.0](../demo/data/LICENSE-Apache-2.0.txt).

The selected CSV is `results/belebele_canonical_Qwen3-8B_0shot.csv`.
It contains 122 language runs of 900 scored Belebele responses each. The browser displays
the original full-run energy of GPU 0, both published correct counts, and the derived
joules per correct answer. The normalizer retains aggregate values and changes their
encoding from CSV to JSON; it copies no text prompts, answers, user records or model outputs.
To reproduce: `python scripts/fetch_data.py`. The script checks the pinned upstream SHA-256
and rejects unexpected shapes, multi-device totals, duplicate language IDs, and inconsistent counts.

The study used the ML.ENERGY Benchmark, vLLM, and Zeus; its measurements are not Lunri
measurements. They show the decision metric in a benchmark with genuine scoring and
energy observations, not whether Lunri saves energy on invoices. Comparisons across languages
describe that study's workload and are not universal efficiency rankings.

The local invoice benchmark retains Lunri's synthetic labeled examples for privacy.
No source invoice, recipient information or private run is published. User-supplied
reports are processed client-side without transmission.
