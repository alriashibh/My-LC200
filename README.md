# My LC200 — LandCruiser AutomotiveOS

An early open-source vehicle companion and Android head-unit interface for the Toyota Land Cruiser 200, with Arabic and English support.

## Current status

This is a development preview, not a finished vehicle monitoring product. The repository contains a local interactive web prototype and an initial Kotlin/Compose Android foundation. Vehicle readings are simulated or manually entered. There is no live CAN, MCU or OBD connection, verified head-unit compatibility, or published APK.

## Included

- Bilingual Arabic/English screens and right-to-left layout.
- A procedural 3D vehicle model with interactive component hotspots and lighting scenarios.
- Maintenance records, editable service history and local browser persistence.
- Telemetry validation, unavailable/stale states and isolated demonstration scenarios.
- Weather using Open-Meteo, timestamped cache and an unavailable state.
- Android app, telemetry contract and debug simulation modules.
- Node tests for validation, maintenance and weather behavior.

## Try the prototype

Open `03_UI_UX_Design/Interactive_Prototype/index.html` in Chrome or Edge. No npm installation is required. A local server can also be used:

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory 03_UI_UX_Design/Interactive_Prototype
```

Visit http://localhost:8765. Internet access is used for Google Fonts and live Open-Meteo weather. Vehicle telemetry is not fetched from a vehicle. The model is a procedural approximation.

## Run tests

With Node.js 20 or later, from the repository root:

```sh
node --test tests/domain.test.cjs tests/weather.test.cjs
```

Android prerequisites and limitations are in [android/README.md](android/README.md). No Gradle wrapper is bundled; an Android build has not been verified for this release.

## Roadmap

- Build and validate the Android foundation.
- Implement native screens and persistent maintenance storage.
- Investigate read-only telemetry providers on authorized hardware.
- Validate head-unit compatibility and lifecycle behavior.
- Improve visualization, accessibility and contributor documentation.

## Privacy and scope

This public snapshot uses a synthetic plate label. Private vehicle profiles, VIN, plate number, network investigations, screenshots and local session logs are excluded. Maintenance entries stay in browser local storage. Weather requests use a fixed city-level Manama location, not device geolocation.

The prototype does not control vehicle systems or replace the head-unit launcher. Illustrative alert thresholds are not manufacturer specifications. Vehicle/device testing remains outstanding.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports, documentation improvements, tests and Arabic/English translation corrections are welcome.

## License and attribution

Project code is available under the [MIT License](LICENSE). Bundled three.js retains its own MIT notice in `03_UI_UX_Design/Interactive_Prototype/assets/THREE_LICENSE.txt`. The prototype was developed with AI assistance, including Claude and Codex. Toyota and Land Cruiser are trademarks of their respective owners; this is an independent project.
