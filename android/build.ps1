$ErrorActionPreference = 'Stop'
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { throw 'JDK 17 is required; no Java executable found. No tools installed automatically.' }
if (-not (Get-Command gradle -ErrorAction SilentlyContinue)) { throw 'Gradle 8.9 is required. No verified Gradle wrapper is bundled yet.' }
if (-not $env:ANDROID_HOME -and -not $env:ANDROID_SDK_ROOT -and -not (Test-Path "$PSScriptRoot/local.properties")) { throw 'Android SDK platform 35 is required; configure local.properties sdk.dir locally.' }
Push-Location $PSScriptRoot
try { & gradle test assembleDebug lint; if ($LASTEXITCODE) { throw "Gradle failed: $LASTEXITCODE" } } finally { Pop-Location }
