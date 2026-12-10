'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Dynamic import for Three.js component (no SSR)
const OrbitalScene = dynamic(() => import('./OrbitalScene'), { 
  ssr: false,
  loading: () => <div className="w-full h-full flex items-center justify-center">
    <div className="animate-pulse text-emerald-400">Loading 3D Scene...</div>
  </div>
});

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [typedText, setTypedText] = useState('');
  const fullText = 'From Circuits to Soil — Tech to Earth';

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  // Typing effect
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    let index = 0;

    const typeNextChar = () => {
      if (index <= fullText.length) {
        setTypedText(fullText.slice(0, index));
        index++;
        timeout = setTimeout(typeNextChar, 80);
      }
    };

    const startDelay = setTimeout(() => {
      typeNextChar();
    }, 1000);

    return () => {
      clearTimeout(startDelay);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="hero"
      data-nav-section="hero"
      className="relative h-full w-full flex items-center justify-center overflow-hidden"
    >
      {/* Background Image with Parallax */}
      <motion.div
        className="absolute inset-0 z-0"
        style={{ 
          y,
          backgroundImage: 'url(/images/hero-background.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/80" />
      </motion.div>


      {/* Circuit Pattern Overlay */}
      <div className="absolute inset-0 circuit-pattern opacity-20" />

      {/* Main Content */}
      <motion.div
        className="relative z-10 container mx-auto px-4 sm:px-6 md:px-8 pt-24 sm:pt-28 md:pt-20 flex flex-col lg:flex-row items-center gap-8 md:gap-12"
        style={{ opacity }}
      >
        {/* Text Content */}
        <div className="flex-1 text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            {/* Greeting Badge */}
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <span className="text-slate-300 text-sm">Open to opportunities</span>
            </motion.div>

            {/* Name */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 leading-tight">
              <span className="text-slate-100">Hi, I&apos;m </span>
              <span className="gradient-text">Om Deshmukh</span>
            </h1>

            {/* Typed Tagline */}
            <div className="h-12 sm:h-14 md:h-16 lg:h-20 mb-4 sm:mb-6">
              <p className="text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl text-slate-300 leading-tight flex items-center">
                <span className="whitespace-nowrap">{typedText}<motion.span
                  className="inline-block w-0.5 h-5 sm:h-6 md:h-7 lg:h-8 bg-emerald-500 ml-1"
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                /></span>
              </p>
            </div>

            {/* Description */}
            <motion.p
              className="text-sm sm:text-base md:text-lg text-slate-400 max-w-xl mx-auto lg:mx-0 mb-6 sm:mb-8 leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
            >
              A journey through technology — from hardware engineering to cloud architecture, 
              and now pioneering the future of AI-driven agriculture.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start w-full sm:w-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.8 }}
            >
              <motion.a
                href="#chapter-1"
                className="w-full sm:w-auto px-6 sm:px-8 py-3 min-h-[44px] flex items-center justify-center rounded-full bg-gradient-to-r from-tech-blue-500 to-emerald-500 text-white font-semibold shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-shadow text-[clamp(0.8rem,1.5vw,1rem)] whitespace-nowrap"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Start My Journey
              </motion.a>
              <motion.a
                href="/projects"
                className="w-full sm:w-auto px-6 sm:px-8 py-3 min-h-[44px] flex items-center justify-center rounded-full glass-card text-slate-100 font-semibold border border-slate-700 hover:border-emerald-500/50 transition-colors text-[clamp(0.8rem,1.5vw,1rem)] whitespace-nowrap"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                View Projects
              </motion.a>
            </motion.div>
          </motion.div>
        </div>

        {/* 3D Orbital Scene with Character */}
        <motion.div
          className="flex-1 flex justify-center relative mt-8 lg:mt-0"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.5, type: 'spring' }}
        >
          <div className="relative w-[280px] h-[280px] sm:w-[400px] sm:h-[400px] md:w-[500px] md:h-[500px] lg:w-[600px] lg:h-[600px] xl:w-[700px] xl:h-[700px]">
            {/* Glow behind */}
            <div className="absolute inset-0 blur-3xl bg-gradient-to-tr from-tech-blue-500/20 to-emerald-500/20 rounded-full scale-75" />
            
            {/* 3D Three.js Scene */}
            <OrbitalScene />
          </div>
        </motion.div>
      </motion.div>

      {/* Scroll Indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.5 }}
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Link
            href="#chapter-1"
            className="flex flex-col items-center gap-2 text-slate-400 hover:text-emerald-400 transition-colors no-underline"
          >
            <span className="text-sm">Scroll to explore</span>
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
