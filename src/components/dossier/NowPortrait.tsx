'use client';

import { useState } from 'react';
import { PictureFrame } from './PictureFrame';

interface NowPortraitProps {
  cutoutSrc: string | null;
  caption: string;
}

export function NowPortrait({ cutoutSrc, caption }: NowPortraitProps) {
  const [cutoutError, setCutoutError] = useState(false);
  const showCutout = Boolean(cutoutSrc) && !cutoutError;

  return (
    <figure className="lg:col-span-5 lg:order-3 w-full max-w-[560px] mx-auto">
      {showCutout && cutoutSrc ? (
        <div className="relative w-full overflow-visible">
          {/* Subtle copper rim behind the shoulders */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[6%] bottom-[2%] h-[72%] rounded-full blur-[120px] opacity-[0.08]"
            style={{
              background:
                'radial-gradient(circle at 50% 60%, var(--copper) 0%, transparent 70%)',
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- static export uses plain <img> for transparent cutout */}
          <img
            src={cutoutSrc}
            alt="Om Deshmukh, solution architect"
            width={1985}
            height={1400}
            loading="eager"
            decoding="async"
            onError={() => setCutoutError(true)}
            className="relative z-[1] block w-full h-auto"
            style={{
              transform: 'scale(1.06)',
              transformOrigin: '50% 18%',
              maskImage:
                'linear-gradient(to bottom, #000 0%, #000 40%, rgba(0,0,0,.72) 62%, rgba(0,0,0,.28) 80%, transparent 88%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, #000 0%, #000 40%, rgba(0,0,0,.72) 62%, rgba(0,0,0,.28) 80%, transparent 88%)',
            }}
          />
        </div>
      ) : (
        <div className="relative aspect-[4/5] w-full rounded-[var(--radius-photo)] overflow-hidden">
          <PictureFrame
            src="/images/portrait/om-2026.jpg"
            webp="/images/portrait/om-2026.webp"
            alt="Om Deshmukh, solution architect"
            width={1200}
            height={798}
            loading="eager"
            className="w-full h-full object-cover object-[46%_center]"
          />
        </div>
      )}

      <figcaption className="mt-2.5 text-left font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
        {caption}
      </figcaption>
    </figure>
  );
}
