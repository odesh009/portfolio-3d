'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { worldContent } from '@/lib/worldContent';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { hero } = worldContent;

  const commaIdx = hero.role.indexOf(',');
  const rolePrimary = commaIdx >= 0 ? hero.role.slice(0, commaIdx).trim() : hero.role;
  const roleSecondary =
    commaIdx >= 0
      ? hero.role
          .slice(commaIdx + 1)
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean)
          .join(' · ')
      : '';

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const translateY = useTransform(scrollYProgress, [0, 0.6], [0, -24]);

  return (
    <div
      ref={containerRef}
      id="hero"
      data-nav-section="hero"
      className="relative min-h-[115vh] w-full flex items-stretch pointer-events-none"
    >
      {/* Sticky lower-viewport copy & mono stat strip positioned below the giant type */}
      <div className="sticky top-0 flex h-screen min-h-[600px] sm:min-h-[680px] w-full flex-col justify-end">
        <motion.div
          className="relative z-10 w-full pb-5 sm:pb-8"
          style={{ opacity, y: translateY }}
        >
          <div className="container mx-auto px-5 sm:px-6 md:px-8 lg:px-12">
            {/* Full-width with 20px gutters on mobile; narrow bottom-left copy column on desktop */}
            <motion.div
              data-hero-card
              className="pointer-events-auto mb-3.5 sm:mb-5 w-full md:max-w-[420px] rounded-xl border border-[#d8d2c7] bg-[#F2EFE9]/92 p-4 sm:p-5 backdrop-blur-sm"
              initial={{ opacity: 0.9, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EXPO_OUT }}
            >
              <div className="flex items-center gap-3 mb-2.5">
                <Image
                  src="/images/portrait/om-portrait-512.jpg"
                  alt="Om Deshmukh"
                  width={34}
                  height={34}
                  className="h-8 w-8 rounded-full object-cover border border-[#B87333]/60 shrink-0"
                />
                <div className="min-w-0 font-mono uppercase leading-snug">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[10px] sm:text-[11px] tracking-[0.06em] sm:tracking-[0.14em] text-[#101214]">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#3DDC84] shrink-0" />
                    <span>{rolePrimary}</span>
                  </div>
                  {roleSecondary && (
                    <div className="mt-0.5 pl-3 whitespace-nowrap text-[10px] tracking-[0.10em] sm:tracking-[0.14em] text-[#6f6a63]">
                      {roleSecondary}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[15px] sm:text-[15.5px] text-[#6f6a63] leading-[1.6] mb-3.5 sm:mb-4">
                {hero.sub}
              </p>

              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                {hero.ctas.map((cta, idx) => (
                  <Link
                    key={cta.href}
                    href={cta.href}
                    className={
                      idx === 0
                        ? 'inline-flex items-center justify-center rounded-full bg-[#101214] px-3.5 sm:px-4 py-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#F2EFE9] hover:bg-[#B87333] transition-colors whitespace-nowrap'
                        : 'inline-flex items-center justify-center rounded-full border border-[#d8d2c7] bg-[#F2EFE9] px-3.5 sm:px-4 py-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#101214] hover:border-[#101214] transition-colors whitespace-nowrap'
                    }
                  >
                    {cta.label}
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Mono stat strip along the bottom: 2x2 hairline grid on mobile, 1x4 on sm+ */}
            <div className="pointer-events-auto w-full border-t border-b border-[#d8d2c7] bg-[#d8d2c7]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-px">
                {hero.stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-[#F2EFE9]/95 backdrop-blur-sm flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2.5 px-3 py-2 sm:px-3.5 sm:py-2.5 font-mono"
                  >
                    <span className="text-[13px] sm:text-base font-semibold text-[#101214] tabular-nums leading-none shrink-0">
                      {stat.value}
                    </span>
                    <span className="text-[10px] leading-[1.25] uppercase tracking-[0.08em] sm:tracking-[0.11em] text-[#6f6a63]">
                      {stat.label}
                    </span>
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
