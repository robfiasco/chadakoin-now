# Chadakoin Now

Free resident utility app for Jamestown, NY: recycling week, parking side, BPU and county alerts, events, local news, sports, weather, the CDIR radio stream and "From Jamestown's Archives".

Workspace-wide rules are in the root `CLAUDE.md` of `chadakoin-digital-apps/`. This file keeps the essentials with the repo.

## Stack

- Expo SDK 54 / React Native 0.81, TypeScript, expo-router
- iOS and Android builds via EAS (`eas.json`); web uses static output

## Commands

- `npm start` (expo start)
- Builds: `eas build`

## Notes

- See README.md for content updates without an App Store build, server endpoints and deploys.
- `AuthKey_*.p8`, `*.aab` and `*.apk` are ignored; never commit them. Old builds live in `archive/` (ignored).

## Security rules

- Never expose secrets in code, logs, screenshots, prompts, or bundles. Never hardcode them, and never print secret values.
- Validate all input server-side.
- Require authentication for non-public endpoints, and enforce authorization for every resource action.
- Never store auth tokens in localStorage.
- Add rate limiting to public or expensive endpoints.
- Do not expose stack traces or internal errors in production.
- Keep dependencies minimal and reviewed.
- Treat AI-generated code as untrusted until reviewed. Assume every public app will be attacked.
- Keep financial, health, and credential files out of Git.
