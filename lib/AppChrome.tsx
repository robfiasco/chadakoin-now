import { createContext, useContext, useEffect } from 'react';

// Lets full-screen overlays (Settings, the feedback and inquiry form, the
// rate card) hide the bottom tab bar and now-playing banner, which
// _layout.tsx draws above every tab. It's a count, not a flag, so a form
// opened inside Settings can't bring the tab bar back when it closes.
type AppChrome = { hideTabBar: () => () => void };

const AppChromeContext = createContext<AppChrome>({ hideTabBar: () => () => {} });

export const AppChromeProvider = AppChromeContext.Provider;

// Hides the tab bar while mounted (and `hidden` is true).
export function useHideTabBar(hidden = true) {
  const { hideTabBar } = useContext(AppChromeContext);
  useEffect(() => (hidden ? hideTabBar() : undefined), [hidden, hideTabBar]);
}
