# Play policy / Data Safety audit — Eldmere: The Ninth Oath

Audited 2026-12-26 (wave 3, Lane C) against the code in this tree, not
against the docs' own claims. `STORE_FORM.md` holds the short answers to
paste into Play Console; this file holds the evidence and the open items.
Nothing here was submitted anywhere.

## Verdict

The `STORE_FORM.md` answers are true for this build: **no ads, no IAP, no
accounts, no data collected, no data shared.** Three items need a human
decision or a check on the signed bundle before submission (see Open
items). One real bug found by this audit — deleted/imported/restored saves
being overwritten by the reload's autosave — is fixed in this lane, with a
guard test; until that fix the privacy policy's deletion sentence was not
true in practice.

## Evidence, claim by claim

### Permissions

- `app/src/main/AndroidManifest.xml` declares **no `<uses-permission>` at
  all** — no INTERNET, no storage, no location, no notifications.
- `android:allowBackup="false"`, plus `backup_rules.xml` and
  `data_extraction_rules.xml` excluding every domain from cloud backup and
  device-to-device transfer. Saves cannot leave via Auto Backup.
- `usesCleartextTraffic="false"`, landscape, `resizeableActivity="true"`.
- `app/build.gradle.kts`: minSdk 24, targetSdk/compileSdk 36,
  applicationId `com.phatass.eldmere`. Dependencies are only
  `androidx.webkit:webkit:1.12.1` and `androidx.core:core:1.15.0` — no
  ads, billing, analytics, crash-reporting or Play-services SDK. Web
  runtime dependencies are `react` + `react-dom` only.
- **Open check:** the *merged* manifest in the signed AAB can gain entries
  from those two AndroidX libraries (AndroidX Core is known to add an
  app-defined signature permission for dynamic receivers). The source
  manifest being empty does not prove the bundle is. Before submitting,
  run `aapt2 dump permissions` (or Android Studio's merged-manifest view)
  on the exact signed artifact and record the result here. A signature
  permission of that kind does not change any Data Safety answer, but the
  privacy policy's "requests no Android permissions" sentence should match
  whatever the bundle actually declares.

### Network

- No `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or
  `sendBeacon` anywhere in `web/src` or the Android shell (grep,
  2026-12-26). The only URLs in code are the WebView asset origin
  `https://appassets.androidplatform.net/` (bundled files, intercepted by
  `WebViewAssetLoader`) and the navigation guard that refuses every other
  origin (`shouldOverrideUrlLoading` in `MainActivity.kt`).
- WebView settings: `allowFileAccess=false`, `allowContentAccess=false`,
  mixed content never allowed, cache mode no-cache.
- The PWA service worker (`web/public/sw.js`, web build only; Android
  WebView does not run it by default) fetches same-origin GETs only and
  passes cross-origin requests by. It sends no user data.
- No external links in the UI (`window.open`, `target="_blank"` and
  off-app `href`s: none found).

### Accounts, ads, IAP, chat, UGC

- No login, account, or code gate: all content open (`STORE_FORM.md`
  "App access" answer stands).
- No ad SDK, no billing library, no purchase UI. In-game coins/gems are
  earned and spent inside the game only.
- No user-to-user chat and no sharing. The chat box is a local game log;
  NPC dialogue is authored text. Free-text inputs are the hero name and
  guild name, stored only in the local save and never transmitted — so
  there is no user-generated content for other users to see, and no
  moderation surface. Answer the IARC user-interaction questions
  accordingly (no user interaction, no location sharing, no digital
  purchases).
- Content rating inputs: fantasy combat against monsters/bosses, a
  thieving skill and random treasure-casket rewards inside the fiction;
  no blood detail, no real-money or simulated wagering of currency, no
  sexual content, no profanity filter needed (no user text leaves the
  device). Target audience 13+ as already recorded; the game is not
  designed for children and collects nothing from anyone.

### Data stored, deletion, export

All of it is `localStorage` in the WebView, on-device only:

| key | what |
|---|---|
| `dungeon_quest_player_save` | the hero (name, progress, inventory…) |
| `dungeon_quest_player_backup` | rollback copy of the previous save |
| `dungeon_quest_player_quarantine` | unreadable save text parked for recovery |
| `dungeon_quest_settings` | settings (volumes, quality, hero name draft…) |
| `dungeon_quest_error_log` | last 20 local error messages + timestamps |
| `dq_camera_zoom`, `eldmere_*_seen` | camera zoom, one-time hint flags |

- **Delete save** (Settings → Save) removes save + backup + quarantine and
  verifies. Fixed in this lane: the reload after delete/wipe/import/
  restore now suspends autosave first. Before the fix, GameApp's pagehide
  autosave rewrote the in-memory hero over the result — verified headless:
  remove the keys, fire `pagehide`, hero is back. The "WIPE & RESET"
  button also only removed the main key, leaving a full hero in the
  backup slot; it now goes through the same verified delete.
- What Delete save does **not** remove: settings, error log, zoom and
  seen-flags. Those hold no hero progress, but the privacy policy sentence
  "Deleting your save … removes the on-device data" is broader than the
  behaviour. Either narrow the sentence (proposed wording below) or clear
  the error log with the save. Clearing app data / uninstalling removes
  everything, as the policy also says.
- Export/import is player-initiated through the Android document picker
  (no storage permission). "Copy diagnostics" puts save-health text plus
  the local error log on the clipboard only when tapped. The app itself
  transmits nothing, so Data Safety stays **no data collected / no data
  shared**; a file the player chooses to send someone is their action,
  and the policy already says so.
- Data Safety follow-ups: data encrypted in transit — not applicable
  (nothing transmitted); deletion mechanism — in-app delete as above,
  no account to delete.

### Privacy policy

- Live at https://mindoblivion.github.io/game-privacy/eldmere/ (fetched
  and read 2026-12-26; effective Dec 8 2026, updated Dec 11). It matches
  the build: no collection, no accounts/analytics/ads, local saves, cloud
  backup disabled, export only at the player's choice, deletion routes.
- Two mismatches to settle (Walter):
  1. Policy contact is `phatass731@gmail.com`; `STORE_FORM.md` says the
     Play contact email is "the developer address in the Play account".
     If those differ, decide which address testers/players should use and
     make the policy, the listing contact and the closed-test pack agree.
  2. The deletion sentence (above). Proposed replacement, not applied:
     "Deleting your save in Settings > Save removes your hero and its
     backup copies from this device. Settings and a local error log stay
     until you clear the app's data in Android Settings or uninstall,
     which removes everything the game stored."

## Open items (decisions, not code)

1. **Merged-manifest permissions** on the signed AAB (above). Record the
   `aapt2 dump permissions` output before the Data Safety form is filed.
2. **Haptics vs zero-permission.** The web layer calls
   `navigator.vibrate(...)` at 10 sites (HUD taps, canvas long-press).
   Android WebView only honours that with the `VIBRATE` permission, which
   the manifest does not declare — so on Android those calls are silent
   no-ops today, and the "zero-permission" line in `MainActivity.kt` holds.
   Walter's call: add `VIBRATE` (a normal, install-time permission; shows
   in Play's permission list; no Data Safety impact; privacy policy
   sentence must change) or keep zero-permission and accept no haptics on
   Android. Not changed in this lane.
3. **Contact email + policy deletion wording** (above). Policy edits
   happen on the privacy site, not in this repo; nothing was posted.
4. Version number: resolved 2026-12-26 — Walter kept versionName
   **1.1.0** and the changelog was folded to match; see
   `RELEASE-CANDIDATE.md`. `test:release` guards the match.

## What this audit changed

- `web/src/components/SettingsModal.tsx` — suspend autosave before the
  delete/wipe/import/restore reloads; WIPE uses the verified delete.
- `web/tests/guard.ts` — guard checks that every Settings reload is
  preceded by `suspendAutosave()` and that no raw main-key `removeItem`
  returns.
- `STORE_FORM.md` — deletion answer made precise; merged-manifest and
  VIBRATE notes added.
- This file and `CLOSED_TEST.md` added.
