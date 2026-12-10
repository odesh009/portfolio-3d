'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ScrollProgress, CharacterOutfit } from '@/types';

// Hook to track scroll progress
export function useScrollProgress(): ScrollProgress {
  const [progress, setProgress] = useState(0);
  const [direction, setDirection] = useState<'up' | 'down'>('down');
  const [velocity, setVelocity] = useState(0);
  const lastScrollY = useRef(0);
  const lastTime = useRef(Date.now());

  const handleScroll = useCallback(() => {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const currentProgress = Math.min(scrollY / docHeight, 1);
    
    // Calculate direction and velocity
    const now = Date.now();
    const timeDelta = now - lastTime.current;
    const scrollDelta = scrollY - lastScrollY.current;
    
    setProgress(currentProgress);
    setDirection(scrollDelta >= 0 ? 'down' : 'up');
    setVelocity(timeDelta > 0 ? Math.abs(scrollDelta / timeDelta) : 0);
    
    lastScrollY.current = scrollY;
    lastTime.current = now;
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial call
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return { progress, direction, velocity };
}

// Hook to determine character outfit based on scroll progress
export function useCharacterOutfit(progress: number): CharacterOutfit {
  if (progress < 0.25) return 'hardware';
  if (progress < 0.50) return 'java';
  if (progress < 0.75) return 'cloud';
  return 'farmer';
}

// Hook to get current chapter based on scroll progress
export function useCurrentChapter(progress: number): number {
  if (progress < 0.25) return 1;
  if (progress < 0.50) return 2;
  if (progress < 0.75) return 3;
  return 4;
}
