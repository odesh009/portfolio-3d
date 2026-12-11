'use client';

import { useState, type CSSProperties } from 'react';
import { PictureFrame } from './PictureFrame';

interface NowPortraitProps {
  cutoutSrc: string | null;
  caption: string;
}

const dissolveMaskStyle: CSSProperties = {
  maskImage:
    'linear-gradient(to bottom, #000 0%, #000 62%, rgba(0,0,0,.7) 80%, rgba(0,0,0,.25) 90%, transparent 100%), radial-gradient(120% 70% at 50% 22%, #000 0%, #000 62%, rgba(0,0,0,.5) 82%, transparent 96%)',
  WebkitMaskImage:
    'linear-gradient(to bottom, #000 0%, #000 62%, rgba(0,0,0,.7) 80%, rgba(0,0,0,.25) 90%, transparent 100%), radial-gradient(120% 70% at 50% 22%, #000 0%, #000 62%, rgba(0,0,0,.5) 82%, transparent 96%)',
};

export function NowPortrait({ cutoutSrc, caption }: NowPortraitProps) {
  const [cutoutError, setCutoutError] = useState(false);
  const showCutout = Boolean(cutoutSrc) && !cutoutError;

  return (
    <figure className="relative z-0 w-full lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:ml-[calc(var(--grid-gutter)_*_-1)]">
      {/* The important width overrides the 1600px token rule that would otherwise widen the frame under the copy. */}
      <div className="relative w-full overflow-hidden md:w-[600px] lg:h-full lg:w-[min(560px,100%)]!">
        {/* Subtle copper rim behind the upper third of the figure, kept inside the frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[2%] left-[6%] right-[22%] h-[36%] rounded-full blur-[120px] opacity-[0.08]"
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
            width={1024}
            height={1024}
            loading="eager"
            decoding="async"
            onError={() => setCutoutError(true)}
            className="relative z-[1] block h-auto w-full object-cover lg:absolute lg:inset-0 lg:h-full"
            style={{ ...dissolveMaskStyle, objectPosition: '30% 12%' }}
          />
        ) : (
          <div
            className="relative z-[1] w-full lg:absolute lg:inset-0 lg:h-full"
            style={dissolveMaskStyle}
          >
            <PictureFrame
              src="/images/portrait/om-2026.jpg"
              webp="/images/portrait/om-2026.webp"
              alt="Om Deshmukh, solution architect"
              width={1200}
              height={798}
              loading="eager"
              className="w-full h-auto object-cover [object-position:30%_12%] lg:h-full"
              pictureClassName="block w-full lg:h-full"
            />
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              'linear-gradient(0deg, var(--ground) 0%, transparent 22%)',
          }}
        />
      </div>

      <figcaption className="mt-2.5 text-left font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)] lg:absolute lg:inset-x-0 lg:bottom-0 lg:z-10 lg:mt-0">
        {caption}
      </figcaption>
    </figure>
  );
}
