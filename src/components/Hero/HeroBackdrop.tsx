'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { worldContent } from '@/lib/worldContent';

/**
 * Fixed z-index: 0 backdrop holding the #F2EFE9 page ground and the giant
 * OM / DESHMUKH typography behind the transparent 3D canvas (digitalpanda trick).
 */
export function HeroBackdrop() {
  const { hero } = worldContent;
  const { scrollY } = useScroll();

  // Fade out giant hero type cleanly as the user scrolls into #desk
  const opacity = useTransform(scrollY, [120, 560], [1, 0]);
  const translateY = useTransform(scrollY, [0, 560], [0, -40]);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#F2EFE9]"
      aria-hidden="true"
    >
      <motion.div
        className="w-full pt-[92px] sm:pt-[110px] md:pt-[120px] px-4 sm:px-6 md:px-10 text-center"
        style={{ opacity, y: translateY }}
      >
        <div
          className="font-extrabold uppercase text-[#101214] leading-[0.86] tracking-[-0.04em]"
          style={{ fontSize: 'clamp(4rem, 13vw, 12rem)' }}
        >
          <span className="block">{hero.line1}</span>
          <span className="block">{hero.line2}</span>
        </div>

        <p
          className="mt-3 sm:mt-4 text-[#101214]/90 font-normal italic tracking-[-0.01em] text-[clamp(1.25rem,2.4vw,2.25rem)]"
          style={{ fontFamily: 'var(--font-instrument-serif), Georgia, serif' }}
        >
          {hero.headline}
        </p>
      </motion.div>
    </div>
  );
}
