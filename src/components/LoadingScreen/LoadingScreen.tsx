'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function LoadingScreen() {
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    if (pathname === '/' || pathname.startsWith('/journey')) {
      setIsLoading(false);
      setShouldShow(false);
      return;
    }
    // Check if this is the first load in this session
    const hasLoadedBefore = sessionStorage.getItem('hasLoadedBefore');
    
    if (hasLoadedBefore) {
      // Skip loading screen for client-side navigation
      console.log('[LoadingScreen] Skipping - already loaded in this session');
      setIsLoading(false);
      setShouldShow(false);
      return;
    }

    // Mark that we've shown the loading screen in this session
    sessionStorage.setItem('hasLoadedBefore', 'true');
    setShouldShow(true);

    // List of critical images to preload
    const imagesToPreload = [
      // Hero images
      '/images/hero-character.png',
      '/images/hero-background.png',
      // Chapter 1
      '/images/chapter1-character.png',
      '/images/chapter1-background.png',
      '/images/chapter1-illustration.png',
      // Chapter 2
      '/images/chapter2-character.png',
      '/images/chapter2-background.png',
      '/images/chapter2-illustration.png',
      // Chapter 3
      '/images/chapter3-character.png',
      '/images/chapter3-background.png',
      '/images/chapter3-illustration.png',
      // Chapter 4
      '/images/chapter4-character.png',
      '/images/chapter4-background.png',
      '/images/chapter4-illustration.png',
    ];

    console.log('[LoadingScreen] Starting image preload...');
    let loadedCount = 0;
    const totalImages = imagesToPreload.length;

    const preloadImage = (src: string): Promise<void> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          loadedCount++;
          const progress = (loadedCount / totalImages) * 100;
          console.log(`[LoadingScreen] Loaded ${src} (${loadedCount}/${totalImages}) - ${Math.round(progress)}%`);
          setLoadingProgress(progress);
          resolve();
        };
        img.onerror = (error) => {
          console.error(`[LoadingScreen] Failed to load ${src}:`, error);
          // Still resolve even on error to not block loading
          loadedCount++;
          setLoadingProgress((loadedCount / totalImages) * 100);
          resolve();
        };
        img.src = src;
      });
    };

    const loadAllImages = async () => {
      // Preload all images
      await Promise.all(imagesToPreload.map(preloadImage));
      console.log('[LoadingScreen] All images preloaded! Waiting before hiding...');
      
      // Wait a bit longer to ensure images are in cache
      setTimeout(() => {
        console.log('[LoadingScreen] Hiding loading screen');
        setIsLoading(false);
      }, 800);
    };

    loadAllImages();
  }, [pathname]);

  if (pathname === '/' || pathname.startsWith('/journey')) return null;

  return (
    <AnimatePresence>
      {shouldShow && isLoading && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Animated background pattern */}
          <div className="absolute inset-0 overflow-hidden">
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1920 1080">
              {/* Circuit lines - animated */}
              <motion.g
                stroke="#0ea5e9"
                strokeWidth="2"
                fill="none"
                opacity="0.3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <path d="M0 540 H960 V200 H1920" />
                <path d="M0 300 H600 V800 H1920" />
              </motion.g>

              {/* Growing plant - animated */}
              <motion.g
                stroke="#22c55e"
                strokeWidth="2"
                fill="none"
                opacity="0.4"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.4 }}
                transition={{ duration: 1.5, delay: 0.5 }}
              >
                <path d="M960 1080 V700" />
                <path d="M960 800 Q920 750 960 700" />
                <path d="M960 800 Q1000 750 960 700" />
                <path d="M960 900 Q930 860 960 820" />
                <path d="M960 900 Q990 860 960 820" />
              </motion.g>

              {/* Pulsing dots */}
              <motion.circle
                cx="960"
                cy="200"
                r="8"
                fill="#0ea5e9"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0.8] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
              <motion.circle
                cx="960"
                cy="700"
                r="8"
                fill="#22c55e"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0.8] }}
                transition={{ duration: 1, delay: 0.3, repeat: Infinity }}
              />
            </svg>
          </div>

          {/* Loading content */}
          <div className="relative z-10 text-center">
            {/* Logo/Icon */}
            <motion.div
              className="mb-8"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.8, type: "spring" }}
            >
              <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-tech-blue-500 to-emerald-500 flex items-center justify-center shadow-2xl shadow-emerald-500/50">
                <svg className="w-12 h-12 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </motion.div>

            {/* Title */}
            <motion.h1
              className="text-3xl font-bold mb-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <span className="bg-gradient-to-r from-tech-blue-400 to-emerald-400 bg-clip-text text-transparent">
                From Circuits to Soil
              </span>
            </motion.h1>

            {/* Loading text */}
            <motion.p
              className="text-slate-400 mb-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Loading Om&apos;s journey...
            </motion.p>

            {/* Animated progress bar */}
            <div className="w-64 h-1 mx-auto bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-tech-blue-500 to-emerald-500"
                style={{ width: `${loadingProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>

            {/* Progress percentage */}
            <motion.p
              className="text-slate-500 text-sm mt-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              {Math.round(loadingProgress)}%
            </motion.p>

            {/* Pulsing dots */}
            <motion.div
              className="flex justify-center gap-2 mt-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 rounded-full bg-emerald-400"
                  animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.2,
                  }}
                />
              ))}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

