# AGENTS.md

## Shared development toolkit
Use the shared playbook at https://github.com/mindoblivion/game-dev-toolkit (profiles/ELDMERE.md and profiles/BASELINE.md). The toolkit is guidance, not a runtime dependency.

## Project facts
- Offline single-player fantasy RPG for Android; landscape WebView wrapper in `app/`, game source in `web/`.
- Read the root README and release/device/license documents before changing release-sensitive behavior.
- Preserve offline operation, local saves and the documented content-count release test.

## Tool selection
- Use Graphify when mapping the web game architecture or tracing dependencies.
- Use Impeccable/Hallmark for targeted mobile-landscape UI critique; avoid running overlapping full audits without a reason.
- Use Taste for visual direction, Humanizer for dialogue and UI copy, Diagram Design for quest/system diagrams.
- Use Last30Days only for a specific market/community research question. REA and Scrapling are optional, not required dependencies.

## Eldmere quality rules
- Landscape-first HUD; verify safe areas, touch targets and readability across aspect ratios.
- Keep the world, quests, inventory, journal, map and progression coherent.
- Record asset provenance and license status. Do not replace authored assets with generic placeholders.
- Preserve save compatibility. Add migration and regression tests for schema changes.
- Run web tests and production build; distinguish automated results from physical-device acceptance.
