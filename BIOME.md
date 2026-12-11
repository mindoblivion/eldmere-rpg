# Biome — lint-first, warn-only ratchet

Adopted Dec 9 2026 from the bundle-3 scaffold/report (419 diagnostics on the
pre-final-opt tree: lint + format + organize-imports). Biome is MIT OR
Apache-2.0, free, one binary — no ESLint/Prettier plugin tree.

## What is configured (`biome.json`, repo root)

- **Lint only.** `formatter.enabled: false` and `assist.enabled: false`:
  no mass-format commit, no import reordering. Format adoption is a separate,
  deliberate decision (the scaffold measured 29 of 31 source files needing
  reformat — that diff must not ride along with feature work).
- **Warn-only.** Recommended preset, with every rule that currently fires at
  error severity demoted to `warn` in the config, plus the scaffold's noisy
  rules (`useButtonType`, `noExplicitAny`, `noNonNullAssertion`, unused
  vars/imports, `useExhaustiveDependencies`). `noConsole` is off (game
  logging; production builds already drop console via esbuild).
- Scope: `web/src/**`, `web/tests/**`, `web/index.html`, `web/vite.config.ts`.
  `node_modules`, `dist`, `dist-test` excluded.

Baseline on the fix-queue tree (39 files): **0 errors, 370 warnings, 30
info, exit 0**. Top warnings: `a11y/useButtonType` 126,
`suspicious/noExplicitAny` 106, `useIterableCallbackReturn` 16,
`useLiteralKeys` 15, `noArrayIndexKey` 15, `useExhaustiveDependencies` 15,
`useImportType` 14, `noStaticElementInteractions` 13.

Re-measured Dec 11 2026 on main `ecf19ee` (40 files): **380 warnings, 56
info, and 1 error** — `a11y/useSemanticElements` at
`web/src/components/StartupScreen.tsx:397`, a newly appearing
error-severity rule. Per step 3 of the ratchet plan it is demoted to
`warn` in `biome.json` (fix the element, then promote it back), and every
rule that currently fires is now pinned explicitly at `warn` so a Biome
upgrade cannot silently flip a severity. With that, `biome lint .` exits
0 and CI gates on it: the backlog is warn-only, any NEW error fails.

## How to run

Biome is not yet a devDependency (adding it means a `package-lock.json`
change, which should be its own commit). Until then, either:

```sh
npx --yes @biomejs/biome@2.6.10 lint .
```

or the durable local install used for the audit:

```sh
~/workspace/tools/biome/node_modules/.bin/biome lint .
```

Never run with `--write` / `--unsafe` as part of unrelated work; fixes land
in their own reviewed commits.

## Ratchet plan (warn → error, one rule at a time)

1. **Now:** warn-only, non-blocking. New code should not add warnings in
   files it touches; fix opportunistically in the same commit when trivial
   (e.g. `type="button"` on a button you are already editing).
2. **Per-rule promotion:** when a rule's count reaches 0 (or a small,
   reviewed remainder with `// biome-ignore` + reason), flip that one rule
   from `"warn"` to `"error"` in `biome.json` in the same commit that zeroes
   it. Suggested order, cheapest/highest-signal first:
   `noSelfCompare`, `noComponentHookFactories`, `noAssignInExpressions`,
   `noSvgWithoutTitle`, `useAriaPropsSupportedByRole` (all ≤2),
   then `noLabelWithoutControl`, `useKeyWithClickEvents` +
   `noStaticElementInteractions` (a11y, pairs with the landmark/zoom work),
   then `useExhaustiveDependencies` (real stale-closure risk — review each,
   do not blanket-fix), `useIterableCallbackReturn`, `noArrayIndexKey`.
   `useButtonType` (126) and `noExplicitAny` (106) are long-tail: burn down
   file-by-file (Dialogs.tsx, Hud.tsx first), promote last.
3. **CI gate:** DONE Dec 11 2026 — `ci.yml` runs pinned
   `@biomejs/biome@2.6.10 lint .` as a required step. It is safe to gate
   now because the backlog is entirely warn/info (exit 0); only a new
   error-severity diagnostic red-builds. A newly appearing error-severity
   recommended rule (Biome upgrade, new code pattern) gets either fixed
   or explicitly demoted to `warn` in the same commit — never silently
   ignored.
4. **Formatter (separate decision):** if adopted, one dedicated format-only
   commit in a quiet window, using double quotes / 2-space / width 100 /
   semicolons / trailing commas (the scaffold settings, matching house
   style), then `formatter.enabled: true`. Do not mix with feature commits.
5. **DevDependency:** pin `@biomejs/biome` 2.6.10 in `web/package.json`
   devDependencies (+ lockfile) in its own commit when CI gating starts, so
   local and CI versions cannot drift.
