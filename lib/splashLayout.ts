// Wordmark geometry shared by the loading screen (components/AppLoadingScreen)
// and the static pre-JS splash (app/+html.tsx), so the first paint and the
// React splash line up exactly. Values are points on a 390-wide reference,
// multiplied by scaleFor(width).
export const SPLASH_WORDMARK = {
  margin: 28,          // same left/right margin as the loading card
  top: 50,             // top of the CHADAKOIN line box
  // "CHADAKOIN" in Space Grotesk 700 at -0.01em tracking is 5.344× its font
  // size wide, so the font size that spans the content width is width / this.
  titleEmWidth: 5.344,
  titleTracking: -0.01, // em
  titleLineHeight: 1.04, // × font size
  rowGap: 8,
  rowHeight: 32,
  cityFont: 10.5,
  cityTracking: 2.6,
  ruleGap: 11,
  badgeWidth: 88,
  badgeRadius: 4,
  badgeFont: 20,
  badgeTracking: 1,
  // Dark wash behind the wordmark, rgba(0,0,0,0.45) fading to clear.
  washOpacity: 0.45,
  washExtra: 70,       // how far below the badge row the wash runs
};

export function scaleFor(width: number): number {
  return Math.min(width / 390, 1.2);
}

export function wordmarkMetrics(width: number) {
  const s = scaleFor(width);
  const w = SPLASH_WORDMARK;
  const contentWidth = width - 2 * w.margin * s;
  const titleSize = contentWidth / w.titleEmWidth;
  const titleLine = titleSize * w.titleLineHeight;
  return {
    s,
    left: w.margin * s,
    contentWidth,
    titleSize,
    titleLine,
    titleTracking: w.titleTracking * titleSize,
    rowGap: w.rowGap * s,
    rowHeight: w.rowHeight * s,
    blockHeight: titleLine + w.rowGap * s + w.rowHeight * s,
  };
}
