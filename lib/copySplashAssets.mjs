// Copies the loading-screen photos and wordmark font to <out>/splash/ so the
// pre-JS splash in app/+html.tsx and the web loading screen share one URL
// (one download, same frame). Usage: node lib/copySplashAssets.mjs dist
import fs from 'node:fs';
import path from 'node:path';

const out = path.join(process.argv[2] ?? 'dist', 'splash');
fs.mkdirSync(out, { recursive: true });
const photos = fs.readdirSync('assets/splash').filter(f => f.endsWith('.jpg'));
for (const f of photos) fs.copyFileSync(path.join('assets/splash', f), path.join(out, f));
fs.copyFileSync(
  'node_modules/@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf',
  path.join(out, 'SpaceGrotesk_700Bold.ttf'),
);
console.log(`splash: copied ${photos.length} photos and the wordmark font to ${out}`);
