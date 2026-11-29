# Security policy

## Supported version

Only the current main branch receives fixes. This project is a development preview; Android builds and live vehicle integration remain unverified.

## Report a vulnerability privately

Use [GitHub private vulnerability reporting](https://github.com/alriashibh/My-LC200/security/advisories/new) for security-sensitive findings. Do not publish credentials, VINs, plate numbers, customer information or exploit details in public issues. Include the affected commit, reproduction steps and likely impact using synthetic data.

For ordinary bugs, use the issue tracker. No response-time guarantee or bug bounty is currently offered.

## Project boundaries

The prototype uses simulated or manually entered vehicle readings. It does not control vehicle systems. Never treat illustrative thresholds as manufacturer specifications. Keep real vehicle telemetry, maintenance exports, device network details and credentials outside Git.

The weather service requests a fixed city-level location from Open-Meteo, and the web prototype loads Google Fonts. No device geolocation is requested by this snapshot.
