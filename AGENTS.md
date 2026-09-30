# Base44 Setup Notes

## Project type
Native Android app — Kotlin + Jetpack Compose. **Not a web app.** It cannot be displayed in the Base44 browser preview (which expects a web server on port 3000). The preview will remain on the loading screen; this is expected.

## Build
The project has no Gradle wrapper script (`gradlew`) or wrapper jar — only `gradle-wrapper.properties`. The Base44 Docker image installs Gradle 9.3.1 and the Android SDK (API 36, build-tools 36.0.0) directly.

```bash
docker compose -f docker-compose.base44.yml run --rm android-build
```

Produces `app/build/outputs/apk/debug/app-debug.apk`.

## Requirements / quirks
- **JDK 17** (eclipse-temurin:17-jdk base image). AGP 9.1.1.
- **debug.keystore** must exist at repo root for the `debugConfig` signing config. Generated via `keytool` inside the container (not present on host). It is committed to the repo by the platform.
- **Compile fix applied:** `OsrsComponents.kt` lines 446-447 used invalid fully-qualified modifier calls (`.androidx.compose.ui.draw.scale(...)` / `.alpha(...)`). Changed to `.scale(...)` / `.alpha(...)` — the imports already existed.
- **google-services.json** is absent; the project tolerates this (`MissingGoogleServicesStrategy.WARN` + `googleServices.missing.passthrough=true`).
- **GEMINI_API_KEY** is declared in `.env.example` but commented out. `metadata.json` marks it as server-side Gemini — not bundled into the APK, not required to build.
- Build emits deprecation warnings (Room `fallbackToDestructiveMigration`, several `Icons.Filled.*` AutoMirrored variants) — non-fatal.

## Tests
Unit/screenshot tests use Robolectric + Roborazzi. Not yet run in this environment.
