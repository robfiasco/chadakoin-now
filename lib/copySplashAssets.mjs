// Copies the loading-screen photos and wordmark fonts to <out>/splash/ so the
// pre-JS splash in app/+html.tsx and the web loading screen share one URL
// (one download, same frame). Usage: node lib/copySplashAssets.mjs dist
import fs from 'node:fs';
import path from 'node:path';

const out = path.join(process.argv[2] ?? 'dist', 'splash');
fs.mkdirSync(out, { recursive: true });
const photos = fs.readdirSync('assets/splash').filter(f => f.endsWith('.jpg'));
for (const f of photos) fs.copyFileSync(path.join('assets/splash', f), path.join(out, f));
const fonts = [
  'node_modules/@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf',
  'node_modules/@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf',
];
for (const f of fonts) fs.copyFileSync(f, path.join(out, path.basename(f)));
console.log(`splash: copied ${photos.length} photos and ${fonts.length} wordmark fonts to ${out}`);
