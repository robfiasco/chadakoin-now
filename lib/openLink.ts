import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { dark } from './colors';

// Every outside link goes through here. Web pages open in an in-app browser
// (SFSafariViewController / Chrome Custom Tabs) so Done returns to the same
// screen and scroll position. Links another app should handle (phone, mail,
// texts, maps, app stores, calendar files) go to that app, and the web build
// keeps opening a new tab.
//
// URLs often come from feeds and APIs, so only these schemes are allowed;
// javascript:, data:, file: and the rest are ignored.
const HANDOFF_SCHEMES = new Set(['tel:', 'mailto:', 'sms:', 'webcal:']);

const HANDOFF_HOSTS = new Set([
  'maps.apple.com',
  'maps.google.com',
  'maps.app.goo.gl',
  'apps.apple.com',
  'itunes.apple.com',
  'play.google.com',
]);

function opensOtherApp(u: URL): boolean {
  if (HANDOFF_SCHEMES.has(u.protocol)) return true;
  const host = u.hostname.replace(/^www\./, '');
  if (HANDOFF_HOSTS.has(host)) return true;
  if (host === 'google.com' && u.pathname.startsWith('/maps')) return true;
  if (host === 'goo.gl' && u.pathname.startsWith('/maps')) return true;
  return /\.ics$/i.test(u.pathname);
}

export function openLink(url: string | undefined | null): void {
  if (!url) return;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return; // Malformed URL: ignore
  }
  const isWeb = parsed.protocol === 'https:' || parsed.protocol === 'http:';
  if (!isWeb && !HANDOFF_SCHEMES.has(parsed.protocol)) return;

  if (Platform.OS === 'web' || !isWeb || opensOtherApp(parsed)) {
    Linking.openURL(url).catch(() => {});
    return;
  }

  WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    controlsColor: dark.category.city,
    toolbarColor: dark.bg,
    dismissButtonStyle: 'done',
    readerMode: false,
  }).catch((err: unknown) => {
    // A double tap while the sheet is opening: ignore. Anything else (e.g. no
    // Custom Tabs browser on Android): fall back to the system browser.
    if (/already/i.test(String((err as Error)?.message ?? err))) return;
    Linking.openURL(url).catch(() => {});
  });
}
