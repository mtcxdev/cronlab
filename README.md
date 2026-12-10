# CronLab

A small, local-first cron expression generator and schedule explorer. React + TypeScript; no server, account or analytics.

**Status:** initial implementation under review. No live deployment yet.

## Run locally

```sh
npm install
npm test
npm run dev
npm run build
```

The static production output is in `dist/`. Use GitHub Pages with GitHub Actions as the publishing source; the provided deployment workflow runs manually after the code is merged.

## Features

- Five-field expression editor and individual field controls.
- Common presets, validation and plain-language schedule description.
- Next ten matching UTC timestamps and proportional timeline.
- Clipboard and share URLs, local theme/expression preferences.

## Supported syntax

`minute hour day-of-month month day-of-week`: ranges, lists, wildcards, steps over wildcards or ranges, and English month/weekday aliases. Sunday is 0 or 7. Descending ranges, single-value steps, seconds, macros, Quartz tokens and platform-specific syntax are not supported. Field values and steps are bounded; input length is limited to 512 characters.

The engine uses UTC and searches strictly after the supplied timestamp. When both day-of-month and weekday fields are restricted, either may match. If either starts with a wildcard, both must match (Vixie-style semantics). A day-level search is bounded at 50 years; impossible schedules can return no runs. The app is an interpreter, not a job scheduler; confirm syntax and timezone against the target platform.

The deliberately small interpreter is tested separately using Node's built-in test runner. Browser and build verification are required before release.

## Privacy

Expressions and preferences are stored locally. Share links intentionally include the expression. No account, backend, analytics or external API is used.

MIT licensed.
