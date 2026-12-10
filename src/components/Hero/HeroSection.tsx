'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import Link from 'next/link';
import { homeContent } from '@/lib/homeContent';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { hero } = homeContent;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);
  const translateY = useTransform(scrollYProgress, [0, 0.65], [0, -28]);

  return (
    <div
      ref={containerRef}
      id="hero"
      data-nav-section="hero"
      className="relative min-h-[115vh] w-full flex items-stretch"
    >
      {/* Readability scrim: left-weighted on desktop so the Seed at ~58-60% stays crisp */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07090A]/70 via-[#07090A]/45 to-[#07090A]/80 md:bg-gradient-to-r md:from-[#07090A]/88 md:via-[#07090A]/42 md:to-transparent"
        aria-hidden="true"
      />

      {/* Sticky hero frame stays centered with breathing room above & instrument strip below */}
      <div className="sticky top-0 flex min-h-screen w-full flex-col justify-between">
        <div className="flex-1 flex items-center">
          <motion.div
            className="relative z-10 container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-24 pb-10"
            style={{ opacity, y: translateY }}
          >
            <div className="max-w-lg lg:max-w-[520px] text-left">
              {/* Role & identity eyebrow */}
              <motion.div
                className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.18em] text-[#EDEFEA]/70 mb-5"
                initial={{ opacity: 0.9, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: EXPO_OUT }}
              >
                <span className="inline-flex items-center gap-2 text-[#3DDC84]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]" />
                  {hero.name}
                </span>
                <span className="text-[#EDEFEA]/30">/</span>
                <span className="text-[#EDEFEA]/65">{hero.role}</span>
              </motion.div>

              {/* Headline */}
              <motion.h1
                className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.35rem] font-semibold mb-5 leading-[1.08] tracking-tight text-[#EDEFEA]"
                initial={{ opacity: 0.95, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: EXPO_OUT }}
              >
                {hero.headline}
              </motion.h1>

              {/* Sub */}
              <motion.p
                className="text-sm sm:text-base md:text-[1.0625rem] text-[#EDEFEA]/72 max-w-[48ch] mb-8 leading-relaxed"
                initial={{ opacity: 0.95, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.08, ease: EXPO_OUT }}
              >
                {hero.sub}
              </motion.p>

              {/* CTAs */}
              <motion.div
                className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto"
                initial={{ opacity: 0.95, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.14, ease: EXPO_OUT }}
              >
                <Link
                  href={hero.primaryCta.href}
                  className="w-full sm:w-auto px-7 py-3 min-h-[44px] flex items-center justify-center rounded-full bg-[#3DDC84] text-[#07090A] font-semibold transition-colors duration-300 hover:bg-[#E0A46A] text-sm sm:text-base whitespace-nowrap"
                >
                  {hero.primaryCta.label}
                </Link>
                <Link
                  href={hero.secondaryCta.href}
                  className="w-full sm:w-auto px-7 py-3 min-h-[44px] flex items-center justify-center rounded-full bg-[#0F1A16]/85 text-[#EDEFEA] font-medium border border-[#B87333]/40 hover:border-[#E0A46A] transition-colors duration-300 text-sm sm:text-base whitespace-nowrap backdrop-blur-md"
                >
                  {hero.secondaryCta.label}
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Instrument strip at bottom of hero */}
        <motion.div
          className="relative z-10 w-full border-t border-[#EDEFEA]/12 bg-[#07090A]/65 backdrop-blur-sm"
          style={{ opacity }}
          initial={{ opacity: 0.85, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.2, ease: EXPO_OUT }}
        >
          <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 py-3.5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2.5">
              {hero.readouts.map((item) => (
                <div
                  key={item.key}
                  className="flex items-baseline justify-between lg:justify-start gap-2.5 font-mono text-[11px] tracking-[0.12em]"
                >
                  <span className="text-[#E0A46A]/85 shrink-0">{item.key}</span>
                  <span className="text-[#EDEFEA]/80 truncate">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
