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
      {/* Readability scrim: left-weighted on desktop so the Seed at ~58% stays bright and clear */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07090A]/75 via-[#07090A]/45 to-[#07090A]/80 md:bg-[linear-gradient(90deg,rgba(7,9,10,0.82)_0%,rgba(7,9,10,0.44)_36%,rgba(7,9,10,0)_54%)]"
        aria-hidden="true"
      />

      {/* Sticky hero frame fits inside 100vh with generous header clearance & lower-left readout strip */}
      <div className="sticky top-0 flex h-screen min-h-[680px] w-full flex-col justify-between">
        <div className="flex-1 flex items-center">
          <motion.div
            className="relative z-10 container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-24 pb-4"
            style={{ opacity, y: translateY }}
          >
            <div className="w-full md:max-w-[min(620px,46vw)] text-left">
              {/* Role & identity eyebrow */}
              <motion.div
                className="flex flex-wrap items-center gap-x-3 gap-y-1 max-w-[44ch] font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.18em] text-[#EDEFEA]/72 mb-4"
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

              {/* Headline: capped measure so it reads as a composed 3-4 line column at 1440px */}
              <motion.h1
                className="font-semibold mb-5 text-[#EDEFEA] max-w-full md:max-w-[min(620px,46vw)] text-[clamp(2.35rem,3.35vw,3.25rem)] leading-[1.04] tracking-[-0.02em]"
                initial={{ opacity: 0.95, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: EXPO_OUT }}
              >
                {hero.headline}
              </motion.h1>

              {/* Sub */}
              <motion.p
                className="text-[16px] sm:text-[17px] text-[#EDEFEA]/74 max-w-[46ch] mb-7 leading-[1.65]"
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
                  className="w-full sm:w-auto px-7 py-3 min-h-[44px] flex items-center justify-center rounded-full bg-[#0F1A16]/85 text-[#EDEFEA] font-medium border border-[#B87333]/40 hover:border-[#E0A46A] transition-colors duration-300 text-sm sm:text-base whitespace-nowrap"
                >
                  {hero.secondaryCta.label}
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Mono instrument strip pinned to lower-left of the hero inside the first viewport */}
        <motion.div
          className="relative z-10 w-full pb-5 sm:pb-7"
          style={{ opacity }}
          initial={{ opacity: 0.85, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.2, ease: EXPO_OUT }}
        >
          <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
            <div className="w-full md:max-w-[min(660px,52vw)] border-t border-b border-[#EDEFEA]/12 bg-[#07090A]/72">
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EDEFEA]/12">
                {hero.readouts.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col gap-0.5 px-3 py-2.5 font-mono text-[11px] tracking-[0.12em]"
                  >
                    <span className="text-[#E0A46A]/85 uppercase">{item.key}</span>
                    <span className="text-[#EDEFEA]/85 truncate">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
