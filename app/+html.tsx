import { ScrollViewStyleReset } from 'expo-router/html';
import { THEMES, DEFAULT_THEME_ID } from '../lib/themes';
import { SPLASH_WORDMARK } from '../lib/splashLayout';

// Pre-JS splash: the saved theme's photo and wordmark, painted before the
// bundle loads so there's no blank screen. It sits over #root (matched to
// the phone frame on desktop) and _layout.tsx removes it once the first
// real frame is ready. Photos and font are copied to /splash/ by the
// production build (vercel.json).
const BOOT_THEMES = Object.fromEntries(THEMES.map(t => [t.id, { bg: t.bg, acc: t.acc }]));
const BOOT_SCRIPT = `(function(){
  var T=${JSON.stringify(BOOT_THEMES)}, W=${JSON.stringify(SPLASH_WORDMARK)}, id='${DEFAULT_THEME_ID}';
  try { var v=localStorage.getItem('selectedThemeId'); if (v && T[v]) id=v; } catch(e) {}
  var el=document.getElementById('boot-splash'); if(!el) return;
  var img=document.getElementById('boot-splash-photo'), badge=document.getElementById('boot-splash-badge');
  el.style.background=T[id].bg; badge.style.background=T[id].acc; badge.style.color=T[id].bg;
  img.src='/splash/splash-west-third-'+id+'.jpg';
  // Same math as lib/splashLayout.ts wordmarkMetrics().
  function fit(){
    var root=document.getElementById('root'), r=root.getBoundingClientRect(); if(!r.width) return;
    el.style.left=r.left+'px'; el.style.top=r.top+'px'; el.style.width=r.width+'px'; el.style.height=r.height+'px';
    el.style.borderRadius=getComputedStyle(root).borderRadius;
    var s=Math.min(r.width/390,1.2), cw=r.width-2*W.margin*s, ts=cw/W.titleEmWidth, tl=ts*W.titleLineHeight;
    img.style.height=(r.width*1500/1170)+'px';
    var p=function(k,v){ el.style.setProperty(k, v+'px'); };
    p('--left', W.margin*s); p('--cw', cw); p('--top', W.top*s);
    p('--ts', ts); p('--tl', tl); p('--tt', W.titleTracking*ts);
    p('--gap', W.rowGap*s); p('--rh', W.rowHeight*s);
    p('--cf', W.cityFont*s); p('--ct', W.cityTracking*s); p('--rg', W.ruleGap*s);
    p('--bw', W.badgeWidth*s); p('--bf', W.badgeFont*s); p('--bt', W.badgeTracking*s);
    p('--wash', W.top*s + tl + W.rowGap*s + W.rowHeight*s + W.washExtra*s);
  }
  fit(); addEventListener('resize', fit);
})();`;

// Customizes the web HTML document — only runs on web, ignored on native.
// Wraps the app in a phone frame for desktop previewing.
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <ScrollViewStyleReset />
        <meta name="description" content="Whether you're here for the weekend or the rest of your life — your guide to Jamestown, NY." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://now.chadakoindigital.com" />
        <meta property="og:title" content="Chadakoin Now" />
        <meta property="og:description" content="Whether you're here for the weekend or the rest of your life — your guide to Jamestown, NY." />
        <meta property="og:image" content="https://now.chadakoindigital.com/jamestown.jpg" />
        <meta property="og:image:width" content="1080" />
        <meta property="og:image:height" content="599" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Chadakoin Now" />
        <meta name="twitter:description" content="Whether you're here for the weekend or the rest of your life — your guide to Jamestown, NY." />
        <meta name="twitter:image" content="https://now.chadakoindigital.com/jamestown.jpg" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Chadakoin Now" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="icon" type="image/png" href="/favicon.png" sizes="any" />
        <link rel="icon" type="image/png" href="/favicon.png" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preload" as="image" href="/JTNY1.jpg" fetchPriority="high" />
        {/* Vercel Web Analytics via its plain script (served by Vercel on
            this domain), so the native app gets no extra dependency. */}
        <script dangerouslySetInnerHTML={{ __html: 'window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};' }} />
        <script defer src="/_vercel/insights/script.js" />
        <style>{`
          * { box-sizing: border-box; }

          body {
            margin: 0;
            background: #080808;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 24px 16px;
          }

          /* Phone frame — desktop only */
          #root {
            width: min(390px, 100%);
            height: 100vh;
            height: 100dvh;
            border-radius: 40px;
            box-shadow:
              0 30px 80px rgba(0,0,0,0.85),
              0 0 0 10px #111,
              0 0 0 11px #1a1a1a,
              0 0 60px rgba(100,100,100,0.05);
            overflow: hidden;
            position: relative;
          }

          /* Crescent Tool theme — liquid glass panels */
          .crescent-glass {
            background: rgba(255,255,255,0.06) !important;
            border-color: rgba(255,255,255,0.14) !important;
            backdrop-filter: blur(40px) saturate(180%) !important;
            -webkit-backdrop-filter: blur(40px) saturate(180%) !important;
          }
          .crescent-glass-glow {
            background: rgba(255,255,255,0.09) !important;
            border-color: rgba(255,255,255,0.22) !important;
            backdrop-filter: blur(40px) saturate(200%) brightness(1.05) !important;
            -webkit-backdrop-filter: blur(40px) saturate(200%) brightness(1.05) !important;
            box-shadow: 0 0 0 0.5px rgba(255,255,255,0.1) inset !important;
          }

          @font-face {
            font-family: 'BootSpaceGrotesk';
            src: url('/splash/SpaceGrotesk_700Bold.ttf') format('truetype');
            font-weight: 700; font-display: block;
          }
          @font-face {
            font-family: 'BootDMSans';
            src: url('/splash/DMSans_500Medium.ttf') format('truetype');
            font-weight: 500; font-display: block;
          }
          #boot-splash { position: fixed; inset: 0; z-index: 10000; overflow: hidden; background: #020c14; }
          #boot-splash-photo { position: absolute; top: 0; left: 0; width: 100%; object-fit: cover; }
          #boot-splash-wash {
            position: absolute; top: 0; left: 0; right: 0; height: var(--wash);
            background: linear-gradient(to bottom, rgba(0,0,0,${SPLASH_WORDMARK.washOpacity}), rgba(0,0,0,0));
          }
          #boot-splash-word {
            position: absolute; left: var(--left); width: var(--cw);
            top: max(calc(env(safe-area-inset-top) + 8px), var(--top));
          }
          #boot-splash-title {
            font-family: 'BootSpaceGrotesk', system-ui, sans-serif; font-weight: 700; color: #fff;
            font-size: var(--ts); line-height: var(--tl); letter-spacing: var(--tt); white-space: nowrap;
          }
          #boot-splash-row { display: flex; align-items: center; margin-top: var(--gap); height: var(--rh); }
          #boot-splash-city {
            font-family: 'BootDMSans', system-ui, sans-serif; font-weight: 500; white-space: nowrap;
            font-size: var(--cf); letter-spacing: var(--ct); color: rgba(255,255,255,0.75);
          }
          #boot-splash-rule { flex: 1; height: 1px; margin: 0 var(--rg); background: rgba(255,255,255,0.35); }
          #boot-splash-badge {
            width: var(--bw); height: var(--rh); border-radius: ${SPLASH_WORDMARK.badgeRadius}px;
            display: flex; align-items: center; justify-content: center;
            font-family: 'BootSpaceGrotesk', system-ui, sans-serif; font-weight: 700;
            font-size: var(--bf); letter-spacing: var(--bt);
            box-shadow: 0 2px 6px rgba(0,0,0,0.35);
          }

          /* On real mobile — fill edge to edge, no chrome */
          @media (max-width: 480px) {
            body {
              padding: 0;
              align-items: flex-start;
              min-height: 100svh;
              height: 100svh;
            }
            #root {
              width: 100%;
              height: 100svh;
              max-height: none;
              border-radius: 0;
              border: none;
              box-shadow: none;
              overflow: hidden;
            }
          }
        `}</style>
      </head>
      <body>
        {children}
        <div id="boot-splash" aria-hidden="true">
          <img id="boot-splash-photo" alt="" />
          <div id="boot-splash-wash" />
          <div id="boot-splash-word">
            <div id="boot-splash-title">CHADAKOIN</div>
            <div id="boot-splash-row">
              <span id="boot-splash-city">JAMESTOWN, NY</span>
              <span id="boot-splash-rule" />
              <span id="boot-splash-badge">NOW</span>
            </div>
          </div>
        </div>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </body>
    </html>
  );
}
