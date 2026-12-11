'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Triggers a single manual frame render after mount when frameloop="never" (still tier).
 */
export function StillFrameTrigger({ active }: { active: boolean }) {
  const advance = useThree((s) => s.advance);

  useEffect(() => {
    if (!active) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        advance(performance.now());
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [active, advance]);

  return null;
}
