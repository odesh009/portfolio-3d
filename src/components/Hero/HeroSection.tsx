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
          className="relative z-10 w-full pb-6 sm:pb-8"
          style={{ opacity, y: translateY }}
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 md:px-12 xl:px-[96px]">
            {/* Full-width on mobile; anchored to 96px left gutter on 1440 desktop, 400px max width, 24px padding */}
            <motion.div
              data-hero-card
              className="pointer-events-auto mb-4 w-full md:max-w-[400px] rounded-xl border border-[#D8D2C7] bg-[#F2EFE9]/92 p-6 backdrop-blur-sm"
              initial={{ opacity: 0.9, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EXPO_OUT }}
            >
              <div className="flex items-center gap-3 mb-4">
                <Image
                  src="/images/portrait/om-portrait-512.jpg"
                  alt="Om Deshmukh"
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-full object-cover border border-[#B87333]/60 shrink-0"
                />
                <div className="min-w-0 font-mono uppercase leading-snug">
                  <div className="flex items-center gap-2 whitespace-nowrap text-[10.5px] tracking-[0.16em] text-[#14161A]">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#3DDC84] shrink-0" />
                    <span>{rolePrimary}</span>
                  </div>
                  {roleSecondary && (
                    <div className="mt-0.5 pl-3.5 whitespace-nowrap text-[10.5px] tracking-[0.16em] text-[#14161A]/60">
                      {roleSecondary}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[15px] text-[#14161A]/60 leading-[1.6] mb-4">
                {hero.sub}
              </p>

              <div className="flex flex-nowrap items-center gap-2">
                {hero.ctas.map((cta, idx) => (
                  <Link
                    key={cta.href}
                    href={cta.href}
                    className={
                      idx === 0
                        ? 'inline-flex items-center justify-center rounded-full bg-[#14161A] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#F2EFE9] hover:bg-[#B87333] transition-colors whitespace-nowrap shrink-0'
                        : 'inline-flex items-center justify-center rounded-full border border-[#D8D2C7] bg-[#F2EFE9] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#14161A] hover:border-[#14161A] transition-colors whitespace-nowrap shrink-0'
                    }
                  >
                    {cta.label}
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Mono stat strip along the bottom: 2x2 hairline grid on mobile, 1x4 on sm+ */}
            <div className="pointer-events-auto w-full border-t border-b border-[#D8D2C7] bg-[#D8D2C7]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-px">
                {hero.stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-[#F2EFE9]/95 backdrop-blur-sm flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2 px-4 py-2.5 font-mono"
                  >
                    <span className="text-[13px] sm:text-base font-semibold text-[#14161A] tabular-nums leading-none shrink-0">
                      {stat.value}
                    </span>
                    <span className="text-[10.5px] leading-[1.25] uppercase tracking-[0.16em] text-[#14161A]/60">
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
