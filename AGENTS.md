# Lunri engineering notes

- Use Python 3.11+ and Node 22 for dashboard tests. The runtime is standard library and browser APIs.
- Run `make test`, `python3 -m compileall -q src tests`, and `make demo`.
- For a clean editable environment: `python3 -m venv .venv`, then `.venv/bin/python -m pip install -e .`.
- Public demo data changes must be reproducible through `scripts/fetch_data.py`, with source revision and digest.
- Inference used by the invoice workflow stays on loopback. Do not add real invoice text to fixtures.
- Unknown, partial, reset, estimated and simulated energy are not measured energy.
- Run the mock tests separately from Ollama and meter checks; those hardware-dependent checks are never implied by green CI.
