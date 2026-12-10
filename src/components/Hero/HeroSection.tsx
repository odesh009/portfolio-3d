'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import Link from 'next/link';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const translateY = useTransform(scrollYProgress, [0, 0.6], [0, -32]);

  return (
    <div
      ref={containerRef}
      id="hero"
      data-nav-section="hero"
      className="relative min-h-[115vh] w-full flex items-center"
    >
      {/* Subtle left-side readability scrim over the 3D scene */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07090A]/80 via-[#07090A]/35 to-transparent lg:via-[#07090A]/20"
        aria-hidden="true"
      />

      {/* Sticky hero overlay stays framed cleanly during the first scroll leg */}
      <div className="sticky top-0 flex min-h-screen w-full items-center">
        <motion.div
          className="relative z-10 container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-24 pb-20"
          style={{ opacity, y: translateY }}
        >
          <div className="max-w-xl text-center lg:text-left">
            {/* Greeting Badge */}
            <motion.div
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-[#3DDC84]/25 bg-[#0F1A16]/75 backdrop-blur-md mb-7"
              initial={{ opacity: 0.9, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EXPO_OUT }}
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#3DDC84]" />
              </span>
              <span className="text-[#EDEFEA]/85 text-sm tracking-wide">
                Open to opportunities
              </span>
            </motion.div>

            {/* Name */}
            <motion.h1
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-5 leading-[1.06] tracking-tight text-[#EDEFEA]"
              initial={{ opacity: 0.95, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EXPO_OUT }}
            >
              <span>Hi, I&apos;m </span>
              <span className="text-[#E0A46A]">Om Deshmukh</span>
            </motion.h1>

            {/* Tagline */}
            <motion.p
              className="text-lg sm:text-xl md:text-2xl lg:text-[1.65rem] text-[#EDEFEA]/90 font-medium leading-snug mb-5"
              initial={{ opacity: 0.95, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.08, ease: EXPO_OUT }}
            >
              From Circuits to Soil — Tech to Earth
            </motion.p>

            {/* Description */}
            <motion.p
              className="text-sm sm:text-base md:text-lg text-[#EDEFEA]/70 max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed"
              initial={{ opacity: 0.95, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.14, ease: EXPO_OUT }}
            >
              A journey through technology — from hardware engineering to cloud architecture,
              and now pioneering the future of AI-driven agriculture.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start w-full sm:w-auto"
              initial={{ opacity: 0.95, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: EXPO_OUT }}
            >
              <a
                href="#chapter-1"
                className="w-full sm:w-auto px-7 py-3 min-h-[44px] flex items-center justify-center rounded-full bg-[#3DDC84] text-[#07090A] font-semibold transition-colors duration-500 hover:bg-[#E0A46A] text-sm sm:text-base whitespace-nowrap"
              >
                Start My Journey
              </a>
              <Link
                href="/projects"
                className="w-full sm:w-auto px-7 py-3 min-h-[44px] flex items-center justify-center rounded-full bg-[#0F1A16]/80 text-[#EDEFEA] font-semibold border border-[#B87333]/40 hover:border-[#E0A46A] transition-colors duration-500 text-sm sm:text-base whitespace-nowrap backdrop-blur-md"
              >
                View Projects
              </Link>
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20"
          style={{ opacity }}
          initial={{ opacity: 0.9, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.25, ease: EXPO_OUT }}
        >
          <a
            href="#chapter-1"
            className="flex flex-col items-center gap-2 text-[#EDEFEA]/60 hover:text-[#3DDC84] transition-colors duration-500 no-underline"
          >
            <span className="text-xs uppercase tracking-[0.2em]">Scroll to explore</span>
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </a>
        </motion.div>
      </div>
    </div>
  );
}
