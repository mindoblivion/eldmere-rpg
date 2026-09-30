# Base44 Setup Notes

## Project type
Native Android app — Kotlin + Jetpack Compose. Not a web app; cannot run in a browser directly.

## Preview approach
Since there's no KVM (no Android emulator), the app is previewed via **Robolectric screenshot rendering**:
1. `screenshots` compose service runs `AppScreenshotTest` — a Robolectric test that renders `OsrsClassicHudOverlay` + `OsrsTileWorldCanvas` with mock game data and captures 7 PNGs (inventory, skills, combat, equipment, prayer, magic, world) using `View.draw(Canvas)`.
2. `preview` compose service serves a Python HTTP server on port 3000 with an interactive phone-frame web viewer (`preview-server/index.html`) that lets you switch between the screenshots.

```bash
docker compose -f docker-compose.base44.yml up preview -d
```

## Build (APK)
```bash
docker compose -f docker-compose.base44.yml run --rm android-build
```
Produces `app/build/outputs/apk/debug/app-debug.apk`. Note: the `android-build` service was the original build-only setup; the current compose file has `screenshots` and `preview` services instead.

## Requirements / quirks
- **JDK 17** (eclipse-temurin:17-jdk base image). AGP 9.1.1, Gradle 9.3.1 (no wrapper script in repo).
- **Android SDK**: API 36 + build-tools 36.0.0, installed in the Docker image.
- **debug.keystore** must exist at repo root for the `debugConfig` signing config. Generated via `keytool` inside the container.
- **Compile fix applied:** `OsrsComponents.kt` lines 446-447 used invalid fully-qualified modifier calls. Changed to `.scale()` / `.alpha()` (imports already existed).
- **Screenshot capture:** `captureRoboImage` (Roborazzi) silently produced no files. `captureToImage()` (Compose test framework) timed out on `forceRedraw`. Working approach: `View.draw(Canvas)` with `Bitmap.compress(PNG)` — uses `createAndroidComposeRule<ComponentActivity>()` to get the activity's content view.
- **google-services.json** is absent; tolerated via `MissingGoogleServicesStrategy.WARN`.
- **GEMINI_API_KEY** is server-side (not bundled); not required to build or run tests.

## Test command
```bash
docker compose -f docker-compose.base44.yml up screenshots
```
Runs `:app:testDebugUnitTest --tests 'com.example.AppScreenshotTest' --no-configuration-cache`.
