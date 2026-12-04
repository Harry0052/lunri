# Foundation: benchmark demo

The original research in [RESEARCH.md](RESEARCH.md) covers device instrumentation
and routing. The public dashboard deliberately keeps its runtime dependency-free
(Python standard library for reproducible ingestion; native browser modules).

| Foundation | Role and rationale |
|---|---|
| [Ollama](https://github.com/ollama/ollama) (MIT) | Retained for local evaluation; established loopback API and model packaging. |
| [Zeus](https://github.com/ml-energy/zeus) (Apache 2.0) | Provides research provenance for the GPU study; not installed on the static host or misrepresented as a meter on the user's machine. |
| [ML.ENERGY Benchmark](https://github.com/ml-energy/benchmark) (Apache 2.0) | Upstream physical measurement methodology; avoids inventing demo energy. |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) (MIT) | Useful low-level local engine, but adding a second backend is unnecessary for the dashboard. |
| [CodeCarbon](https://github.com/mlco2/codecarbon) (MIT) | Useful for broader emissions tracking; not substituted for the explicit device-level joule boundary. |
| [pytest](https://github.com/pytest-dev/pytest) (MIT) | A capable test runner; retained standard-library unittest because this codebase already uses it. |
