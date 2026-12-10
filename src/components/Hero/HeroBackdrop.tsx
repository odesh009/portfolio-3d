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
        className="w-full pt-[74px] sm:pt-[80px] md:pt-[78px] px-5 sm:px-6 md:px-10 text-center"
        style={{ opacity, y: translateY }}
      >
        <div
          className="font-extrabold uppercase text-[#101214] leading-[0.88] md:leading-[0.86] tracking-[-0.03em] md:tracking-[-0.04em] text-[clamp(2.6rem,15vw,4.4rem)] md:text-[clamp(3.2rem,min(8.2vw,11.2vh),6.8rem)]"
        >
          <span className="block">{hero.line1}</span>
          <span className="block">{hero.line2}</span>
        </div>

        <p
          className="mt-2 sm:mt-2.5 text-[#101214]/90 font-normal italic tracking-[-0.01em] text-[clamp(1.05rem,4.5vw,1.35rem)] md:text-[clamp(1.1rem,1.7vw,1.55rem)]"
          style={{ fontFamily: 'var(--font-instrument-serif), Georgia, serif' }}
        >
          {hero.headline}
        </p>
      </motion.div>
    </div>
  );
}
