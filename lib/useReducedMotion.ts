import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Looping decoration (pulses, shimmer, dancing bars) should hold still when the
// person has asked their device for less motion. Starts false so nothing waits
// on the async check, then follows the setting live.
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(v => { if (alive) setReduce(v); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { alive = false; sub.remove(); };
  }, []);
  return reduce;
}
