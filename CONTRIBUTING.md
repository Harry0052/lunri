# Contributing

Lunri is a local benchmark. Changes should keep reports honest.

- Do not commit API keys, passwords, real invoices, model weights, or `settings.json`. Keys belong in `~/.config/lunri/` or `LUNRI_HOME`.
- Do not label a mock run, an injected meter, or a hypothetical break-even figure as a measurement.
- If energy was not sampled, leave joules null. Do not write zero.
- Gold labels stay out of the model prompt. Add a test if a new prompt field could leak them.
- Run `python -m unittest discover -s tests` and `node --test tests/web.test.mjs` before sending a change.
- The offline provider is a fixture. Reports and the demo must keep the words fixture and SIMULATED on that path. Do not publish a joule figure from it.
- Optional: `pre-commit install` uses `.pre-commit-config.yaml`.
- New third-party code needs an entry in `THIRD_PARTY_NOTICES.md` with the commit, the license, and what was copied. Apache-2.0 code is not relicensed as MIT.

Lunri’s CLI is Python 3.11+. The public demo is static HTML, CSS, and JavaScript. GitHub Pages should use GitHub Actions as the source. The workflow uploads the `demo/` directory, which is served at `/lunri/`.
