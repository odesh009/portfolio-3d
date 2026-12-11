'use client';

import { useState, type CSSProperties } from 'react';
import { PictureFrame } from './PictureFrame';

interface NowPortraitProps {
  cutoutSrc: string | null;
  caption: string;
}

const dissolveMaskStyle: CSSProperties = {
  maskImage:
    'linear-gradient(to bottom, #000 0%, #000 58%, rgba(0,0,0,.55) 82%, transparent 90%), linear-gradient(to right, #000 0%, #000 62%, rgba(0,0,0,.5) 84%, transparent 100%)',
  WebkitMaskImage:
    'linear-gradient(to bottom, #000 0%, #000 58%, rgba(0,0,0,.55) 82%, transparent 90%), linear-gradient(to right, #000 0%, #000 62%, rgba(0,0,0,.5) 84%, transparent 100%)',
  WebkitMaskComposite: 'source-in',
  maskComposite: 'intersect',
};

export function NowPortrait({ cutoutSrc, caption }: NowPortraitProps) {
  const [cutoutError, setCutoutError] = useState(false);
  const showCutout = Boolean(cutoutSrc) && !cutoutError;

  return (
    <figure className="md:col-span-5 md:order-1 lg:col-span-6 lg:order-1 w-full">
      <div className="relative w-[min(640px,100%)] aspect-[4/5] overflow-hidden">
        {/* Subtle copper rim behind the upper third of the figure, clipped to the left half */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[2%] inset-x-[8%] h-[36%] rounded-full blur-[120px] opacity-[0.08]"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, var(--copper) 0%, transparent 70%)',
          }}
        />

        {showCutout && cutoutSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element -- static export uses plain <img> for transparent cutout */
          <img
            src={cutoutSrc}
            alt="Om Deshmukh, solution architect"
            width={1985}
            height={1400}
            loading="eager"
            decoding="async"
            onError={() => setCutoutError(true)}
            className="relative z-[1] block w-full h-full object-cover"
            style={dissolveMaskStyle}
          />
        ) : (
          <div className="relative z-[1] w-full h-full" style={dissolveMaskStyle}>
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

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              'linear-gradient(90deg, transparent 55%, var(--ground) 100%), linear-gradient(0deg, var(--ground) 0%, transparent 26%)',
          }}
        />
      </div>

      <figcaption className="mt-2.5 text-left font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
        {caption}
      </figcaption>
    </figure>
  );
}
