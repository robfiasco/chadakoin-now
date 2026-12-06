# Architecture

## Stack
- Expo SDK 54 / React Native (iOS, Android, web from one codebase)
- Vercel functions in `api/` (feed proxy, weather, sports, content endpoints)
- SwiftUI widgets in `targets/widget`

## Notes
Content that changes often (archive stories, facts, notices, recycling additions) is served by the API so it doesn't need an App Store build. See README.md.
