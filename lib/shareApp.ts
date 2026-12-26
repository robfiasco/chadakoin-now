import { Platform, Share } from 'react-native';

export const SHARE_URL = 'https://now.chadakoindigital.com';
export const SHARE_MESSAGE =
  'Keep up with Jamestown — local news, events, weather, recycling, sports and more, all in one free app.';

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the textarea method
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'absolute';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

// Native share sheet where there is one. On the web, react-native's Share
// rejects when the browser has no navigator.share, so call it directly and
// fall back to copying the link.
export async function shareApp(): Promise<ShareResult> {
  if (Platform.OS === 'web') {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav?.share) {
      try {
        await nav.share({ title: 'Chadakoin Now', text: SHARE_MESSAGE, url: SHARE_URL });
        return 'shared';
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return 'cancelled';
        // Some browsers expose share() but refuse it (e.g. not allowed here): copy instead.
      }
    }
    return (await copyToClipboard(`${SHARE_MESSAGE} ${SHARE_URL}`)) ? 'copied' : 'failed';
  }

  try {
    // iOS shows the url as a link preview; Android only shares the message text.
    const result = await Share.share(
      Platform.OS === 'ios'
        ? { message: SHARE_MESSAGE, url: SHARE_URL }
        : { message: `${SHARE_MESSAGE} ${SHARE_URL}`, title: 'Chadakoin Now' },
    );
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch {
    return 'failed';
  }
}
