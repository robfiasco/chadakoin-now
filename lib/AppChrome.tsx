import React, { createContext, useContext, useEffect } from 'react';

// Lets a full-screen overlay (Settings) hide the bottom tab bar and
// now-playing banner, which _layout.tsx draws above every tab.
type AppChrome = { setTabBarHidden: (hidden: boolean) => void };

const AppChromeContext = createContext<AppChrome>({ setTabBarHidden: () => {} });

export const AppChromeProvider = AppChromeContext.Provider;

// Hides the tab bar while `hidden` is true and restores it on unmount.
export function useHideTabBar(hidden: boolean) {
  const { setTabBarHidden } = useContext(AppChromeContext);
  useEffect(() => {
    setTabBarHidden(hidden);
    return () => setTabBarHidden(false);
  }, [hidden, setTabBarHidden]);
}
