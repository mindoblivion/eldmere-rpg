# Working on Eldmere

## One owner per file
Only one person or agent changes a file at a time. Say which files you own before you start.

## Never replace a file with an older copy
Open the file and edit it. Do not upload a copy you saved earlier.
This has already erased real features once: the daily oath, "Equip best", "Eat best" and auto-eat.

## Before you push to main
Run the whole gate in `web/`:

```
npm run test:all
npm run build
```

`npm run test:all` is the complete gate CI runs (typecheck plus every node
suite, including `test:guard` and `test:release`); a hand-picked subset is
not enough. `npm run test:guard` fails when a feature goes missing. If it
fails, fix the file, do not delete the check.

## Branches
Start every branch from `main`. Merge back into `main` with `--no-ff`.

## Push
Push `main` only. If a push is rejected, fetch and merge. Never force push.

## If two copies of a file meet
Keep the newer one. Open both and copy the missing lines by hand. Run the gate after the merge.
