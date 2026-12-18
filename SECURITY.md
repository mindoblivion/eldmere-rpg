# Security Policy

Eldmere: The Ninth Oath is an offline single-player Android game. It has no
accounts, no server, no ads and no network permission; saves stay on the
device (Android cloud backup and device-to-device transfer of app data are
disabled — see `app/src/main/AndroidManifest.xml` and
`app/src/main/res/xml/`). The privacy policy is at
https://mindoblivion.github.io/game-privacy/eldmere/

## Supported versions

Only the latest release built from `main` is supported with security fixes.
There are no separately maintained older release branches.

## Reporting a vulnerability

Email the developer, Phatass, at phatass731@gmail.com with a description of
the issue, the app version (`versionName`/`versionCode` from the tested
build) and steps to reproduce. Please do not open a public issue for a
suspected vulnerability until it has been assessed. You should expect an
acknowledgement; fixes ship in a later build from `main` rather than as
patches to old versions.
