# Android foundation — source only, not built

Provisional minSdk 29 / compileSdk and targetSdk 35. Actual head-unit API unknown.
JDK 17, Gradle 8.9 and Android SDK platform 35 required. Run `./build.ps1`.
No machine-wide tools installed. Build preflight is expected to fail until these prerequisites exist.
AGP compatibility: https://developer.android.com/build/releases/agp-8-7-0-release-notes

Modules: app (Compose normal activity and local on-screen API/board/ABI/display inspection), core:telemetry (pure Kotlin validation/provider contract and tests), debug:simulation (debug dependency only).
No HOME registration, device control, permissions, identifier exports, private vendor APIs, or real telemetry.
The production foundation does not embed prototype demo assets. Room persistence, full probe export, 3D host, lifecycle tests, launcher registration and native feature screens remain TODO. WebView scene reuse remains proposed until device measurements exist.
No APK exists; Kotlin source has not been compiled. Do not install or change default launcher without explicit authorization and preservation checks.
