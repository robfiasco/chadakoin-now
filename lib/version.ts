import Constants from 'expo-constants';

// Plain X.Y.Z comparison — no need for a semver dependency for app.json's
// simple version strings.
export function isVersionBelow(current: string, minimum: string): boolean {
  const c = current.split('.').map(Number);
  const m = minimum.split('.').map(Number);
  for (let i = 0; i < Math.max(c.length, m.length); i++) {
    const cv = c[i] ?? 0;
    const mv = m[i] ?? 0;
    if (cv < mv) return true;
    if (cv > mv) return false;
  }
  return false;
}

// The one place screens read the app's version. It comes from app.json's
// "version" (baked into each native build and the web export), so bump it
// there and the Settings footer and feedback messages follow.
export const APP_VERSION: string = Constants.expoConfig?.version ?? 'unknown';
