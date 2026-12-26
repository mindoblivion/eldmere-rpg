# Closed-test readiness pack — Eldmere: The Ninth Oath

Prepared 2026-12-26 (wave 3, Lane C). This pack is preparation only:
**nothing in it has been sent to anyone**, and the tester instructions
below are a draft that needs Walter's exact-text approval before use.
Policy evidence is in `PLAY_POLICY_AUDIT.md`; the release checklist is
`RELEASE-CANDIDATE.md`; phone steps are `DEVICE_TEST.md`.

## ⚠️ The 12 × 14 clock — read before uploading anything

For a new personal Play developer account, production access requires a
closed test with **at least 12 testers opted in continuously for 14
days**. Consequences that drive the whole schedule:

- **The 14-day clock starts at the first closed-testing rollout** — not
  when testers are recruited, not at internal testing. Do not start the
  closed track until the build on it is the release candidate you mean to
  ship; starting early on a throwaway build burns the clock on a build
  whose feedback you cannot use, and a tester who drops out mid-window
  can break the "12 continuously" count.
- Recruit and confirm **more than 12** testers (14–16) before rollout, so
  one or two dropouts do not reset the count. Each tester must opt in
  with the Google account on their phone and keep the app installed for
  the full window; ask them to open it on day 1, around day 7, and day
  13–14 so the opt-in is visibly alive.
- Internal testing does **not** start this clock. Use it first: signed
  AAB, install from Play on Walter's phone, full `DEVICE_TEST.md` pass,
  read the pre-launch report. Only then open the closed track.
- Fixes during the 14 days are fine (upload a new build to the same
  closed track), but a save-breaking or crash fix late in the window is a
  reason to extend, not to ship on schedule. Production is gated on the
  exit criteria below, not on the calendar alone.

## Gate list before the closed rollout

All of these are Walter-side or device-side; none is done by this pack.

- [x] Version call made 2026-12-26: keep versionName **1.1.0**;
      changelog folded to match (see `RELEASE-CANDIDATE.md`).
- [ ] Tested artifact's versionName/versionCode recorded.
- [ ] Permanent upload keystore created/custodied by Walter; four GitHub
      signing secrets set; signed AAB built from `main`, signature and R8
      mapping verified. Never a disposable-key rehearsal build.
- [ ] CI + Android bundle green on the exact RC commit (Actions reset
      2027-01-01); `npm run test:release` counts pasted into release
      notes; `npm run test:perf` zone p95s recorded.
- [ ] Merged-manifest permissions checked on the signed AAB
      (`PLAY_POLICY_AUDIT.md` open item 1); VIBRATE decision made
      (open item 2); contact email consistent across policy/listing/pack.
- [ ] Genuine phone screenshots from the signed build replace the web
      captures; listing text = `LISTING.md` verbatim.
- [ ] Internal track: install from Play, `DEVICE_TEST.md` pass,
      pre-launch report read (crashes/ANRs/screenshots), airplane-mode
      cold start, save export → delete → import round-trip on device
      (the delete/import reload fix in this lane needs this proof).
- [ ] 14–16 testers confirmed with the email addresses of the Google
      accounts on their phones; feedback route decided (form link or
      email) and put into the draft below.
- [ ] Walter approves the exact tester-instruction text below.

## Tester instructions — DRAFT, unapproved, not sent

> **DRAFT — do not send. Needs Walter's exact-text approval and the
> feedback link filled in.**
>
> Thanks for testing Eldmere: The Ninth Oath, a single-player offline
> fantasy RPG. It has no accounts, no ads and no in-app purchases, and it
> works with no connection.
>
> 1. Open the opt-in link on your phone and accept, using the Google
>    account you use on that phone: [OPT-IN LINK]
> 2. Install Eldmere from Google Play (landscape; about [SIZE] MB).
> 3. Please keep it installed for the full 14 days — Google counts
>    testers who stay opted in for the whole period, and dropping out
>    early can restart the count for everyone. Opening the game on the
>    first day, once around the middle, and once near the end is plenty
>    to count; playing more is welcome.
> 4. Play however you like. If you can, try: creating a hero, the Starter
>    Isle tutorial, travelling to Brindle, one fight, one quest, and
>    Settings → Save → export a backup.
> 5. Tell us what you found here: [FEEDBACK LINK]. Screenshots help a lot.
>    If the game crashes or your hero disappears, say so straight away —
>    Settings → Save → Copy diagnostics pastes a small report you can
>    include. It contains no personal data; the game collects nothing.
> 6. Your hero is saved only on your phone. Uninstalling deletes it, so
>    export a backup first if you want to keep playing after the test.

## Feedback form questions

Keep it short enough that testers finish it; every question maps to a
gate in `RELEASE-CANDIDATE.md` or `DEVICE_TEST.md`.

1. Phone model and Android version (free text; or pick from the matrix
   below + "other").
2. Did the game install and open first try? (yes / no — what happened)
3. Did it stay in landscape, with nothing cut off at the edges or under
   the notch? (yes / no + screenshot)
4. Was the smallest text readable (quest rows, tab labels)? (1–5)
5. Did every button you tried respond where you tapped? Any button
   hidden under another? (yes / no + where)
6. Performance: smooth, occasional stutter, or often slow? Did the phone
   get hot after ~10 minutes? (choice + free text; if they turned on
   Options → Display → Show FPS, ask for the fps/p95 in Brindle)
7. Sound: music after first tap, mute remembered after reopening?
   (yes / no)
8. Save safety: close the app (Home, then swipe away) and reopen — hero
   intact? Export → delete → import tried? (yes / no / not tried)
9. Offline: tried airplane mode? (yes, worked / yes, problem / not tried)
10. Where did you get stuck or confused about what to do next? (free
    text — the single most valuable answer)
11. Any crash, freeze, or hero loss? When, and can you paste Copy
    diagnostics? (free text)
12. One thing to fix first, and one thing you liked. (free text)
13. Optional: may we quote your feedback / contact you about a follow-up
    build? (yes / no)

## Known issues to tell testers (and not to re-report)

Update this list from the RC build before rollout; as of 2026-12-26:

- Store screenshots in the repo are web captures, not the test build —
  judge the game, not the listing pictures. (Replaced before rollout per
  the gate list; delete this line then.)
- Headless frame numbers are not phone numbers: Brindle is the heaviest
  zone and the one to judge performance in. The ground layer was cached
  in wave 3 (canvas ops/frame roughly halved in Brindle); device fps/p95
  from testers is the verdict that counts.
- No haptics on Android in this build unless Walter approves the VIBRATE
  permission (`PLAY_POLICY_AUDIT.md` open item 2) — button taps are
  visual/audio only.
- English only. Landscape only. No cloud save: the hero lives on the
  phone; export a backup before uninstalling or switching phones.
- In-game changelog and installed version both read **1.1.0**
  (aligned 2026-12-26); still report the versionCode from Play / app
  info when filing a bug.
- Emoji can render as boxes on some devices/fonts in a few labels; note
  where, with a screenshot, rather than treating it as a crash.

## Device matrix (aim for coverage, not 12 identical phones)

| slot | device class | why |
|---|---|---|
| 1 | Walter's mid-range phone | reference device, `DEVICE_TEST.md` full pass |
| 2 | Small/older phone (640×360-class) | HUD fit, touch targets, low-end fps |
| 3–4 | Recent Pixel-class (120 Hz) | frame cap, gesture nav, cutout |
| 5–6 | Recent Samsung-class | WebView variant, font scaling |
| 7 | Budget phone (2–3 GB RAM) | cold start, memory, adaptive render scale |
| 8 | Large phone / foldable unfolded | aspect extremes, resize |
| 9 | Tablet (optional) | resizeableActivity behaviour |
| 10–16 | Any Android 8+ (minSdk 24) phones | fill the 12-tester count with headroom |

Record per tester: device, Android version, opt-in date, day-1/7/13
open confirmed, feedback received. That table is the evidence the
12 × 14 requirement was met.

## Triage and exit criteria

- **Stop-the-line:** save loss/corruption, crash on launch, hero
  resurrection after delete, listing/policy inaccuracy. Fix, upload to
  the same closed track, tell testers what changed, and consider
  restarting the 14 days if the fix lands after day ~10.
- **Fix before production:** reproducible crash/ANR in the pre-launch
  report or tester reports, HUD overlap at 640×360, unreadable text,
  Brindle p95 over ~18 ms on a mid-range phone.
- **Can ship with:** cosmetic emoji boxes, minor balance complaints,
  feature requests — logged for the first update.
- **Exit:** 14 days with ≥12 continuously opted in, feedback form
  answers reviewed, no stop-the-line or fix-before-production item open,
  production listing/screenshots/policy final. Then production rollout
  is Walter's click, with the same signed build lineage (versionCode
  above every test upload).
