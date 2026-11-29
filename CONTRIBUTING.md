# Contributing

This project is in an early prototype stage. Open an issue describing a reproducible bug or a proposed change before substantial work.

1. Keep vehicle data synthetic in examples and tests. Never submit VINs, real plate numbers, credentials, network addresses or personal maintenance histories.
2. Preserve English/Arabic behavior and right-to-left layout.
3. Keep simulated readings clearly labeled and separate from real telemetry providers.
4. Run `node --test tests/domain.test.cjs tests/weather.test.cjs` and explain what you verified in your pull request.
5. State any untested device or Android behavior explicitly. Do not claim compatibility without evidence.

Do not submit proprietary vendor code, firmware dumps or assets without redistribution rights. Contributions are made under this repository's MIT License.
