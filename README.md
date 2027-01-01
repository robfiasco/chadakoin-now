# Chadakoin Now

A free resident utility app for Jamestown, NY: recycling week, parking side, BPU and county alerts, events, local news, sports, weather, the CDIR radio stream and "From Jamestown's Archives". Ships as an iOS app, an Android build and a web app at [now.chadakoindigital.com](https://now.chadakoindigital.com), all from one codebase.

## Stack

- **App:** Expo SDK 54 / React Native 0.81, TypeScript, expo-router (web uses static output)
- **Server:** Vercel functions in `api/` (Hobby plan: at most 12 functions, so some endpoints share one through rewrites in `vercel.json`)
- **iOS widgets:** SwiftUI in `targets/widget` (via `@bacons/apple-targets`)
- **Audio:** expo-audio, patched in `patches/` for live-stream lock-screen controls

## Running it

```bash
npm install          # also applies patches/ via patch-package
npm run web          # web dev server
npx expo export --platform web && node lib/buildLegalPages.mjs dist   # production web build into dist/ (same as vercel.json)
```

The standalone /privacy, /privacy-policy and /terms pages are plain HTML written from `lib/legal.ts`, the same text the in-app screens show. Edit the policy there.

Native builds go through EAS (`eas build`, profiles in `eas.json`); iOS builds go to TestFlight with `eas submit` or `eas build --auto-submit`.

## Layout

```
app/          screens (Home is index.tsx; _layout.tsx hosts the tab pager)
components/   shared UI
lib/          contexts (radio, theme, civic data), helpers, reminders
hooks/        useCivicData.ts: every feed fetch and parser
data/         content built into the app (places, city services, built-in recycling calendar)
content/      content the server serves, editable without an App Store build
api/          Vercel functions; files starting with _ are helpers, not functions
targets/      iOS home screen widgets
tools/        BPU feed relay that runs on chadakoindigital.com
```

## Updating content without an App Store build

| What | Edit | Served by |
|---|---|---|
| Archive stories | `content/archives.js` + header image in `public/old-jamestown/headers/` | `/api/archives` |
| Did You Know? facts | `content/facts.js` (append only) | `/api/facts` |
| Home notices | `api/_notices.js` | `/api/notices` |
| Recycling weeks, holidays (e.g. next year) | `content/recycling.js` | `/api/recycling` |
| City events missing from the city calendar | `api/_cityExtras.js` | `/api/proxy` |
| Visit Local Spotlight and Featured listings ([how-to](docs/runbooks/visit-placements.md)) | `content/placements.js` + image in `public/visit/` | `/api/placements` |

Release dates are Eastern calendar dates, checked on the server.

## Server endpoints

`proxy` (allowlisted feed proxy with last-good cache), `weather` (Apple WeatherKit), `mlb`, `nfl`, `sabres`, `gas`, `dpw` (DPW construction scraper), `cdir` (radio now-playing), `archives`, `feedback` (email via Resend), `source-health`, `app-config` (minimum version, plus notices, facts, recycling, partners and placements).

## Environment variables (Vercel)

See `.env.example`: `WEATHERKIT_PRIVATE_KEY`, `EIA_API_KEY`, `RESEND_API_KEY`.

## Deploying

Pushing to `main` deploys the web app and API to production. App changes reach phones only through a new EAS build.
