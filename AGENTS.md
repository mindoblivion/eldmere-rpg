# Base44 Setup Notes

## Project type
Native Android app — Kotlin + Jetpack Compose. The original app cannot run in a browser directly.

## Preview approach (Web Playable Game)
The preview is a **fully playable HTML/JS/CSS web game** that replicates the OSRS companion app's game mechanics:
- `preview-server/index.html` — main game page with phone-frame layout
- `preview-server/css/osrs.css` — OSRS-themed styling (dark stone, gold borders, vital orbs)
- `preview-server/js/data.js` — game data: 40+ items, 10 bosses, skills, prayers, combat styles, skilling nodes
- `preview-server/js/engine.js` — game engine: state management, combat loop, inventory, equipment, skills, Grand Exchange, commands
- `preview-server/js/ui.js` — UI rendering: 8 tabs (World, Combat, Skills, Inventory, Equipment, Prayer, GE, Commands)

The Python HTTP server serves these files on port 3000. Game state persists in localStorage.

```bash
docker compose -f docker-compose.base44.yml up preview -d
```

## Game features
- **Combat**: Auto-attack loop vs 10 bosses with phases, hitsplats, special attacks, prayer protection, shields
- **Inventory**: 28 slots, equip/consume/drop/mystery box opening
- **Equipment**: 11 slots with stat bonuses (strength, defence, prayer, ranged)
- **Skills**: 12 skills with XP/levels, 4 trainable skills (Woodcutting, Fishing, Mining, Cooking)
- **Grand Exchange**: Buy/sell 40+ tradeable items at dynamic market prices
- **Prayer**: 8 overhead prayers with level requirements and damage reduction
- **Commands**: ::max, ::item spawn, ::bank, XP commands, collection log, reset

## Build (APK)
```bash
docker compose -f docker-compose.base44.yml run --rm android-build
```
Produces `app/build/outputs/apk/debug/app-debug.apk`. Note: the `android-build` service was the original build-only setup; the current compose file has only the `preview` service.

## Requirements / quirks
- **JDK 17** (eclipse-temurin:17-jdk base image). AGP 9.1.1, Gradle 9.3.1 (no wrapper script in repo).
- **Android SDK**: API 36 + build-tools 36.0.0, installed in the Docker image.
- **debug.keystore** must exist at repo root for the `debugConfig` signing config.
- **Compile fix applied:** `OsrsComponents.kt` lines 446-447 used invalid fully-qualified modifier calls.
- **google-services.json** is absent; tolerated via `MissingGoogleServicesStrategy.WARN`.
- **GEMINI_API_KEY** is server-side (not bundled); not required to build or run tests.
