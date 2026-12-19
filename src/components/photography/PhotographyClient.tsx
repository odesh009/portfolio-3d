'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  getPhotoDimensions,
  getPhotoRatioClass,
  type PhotographyContent,
  type PhotographyFrame,
} from '@/lib/photographyContent';
import { PictureFrame } from '@/components/dossier/PictureFrame';

const PhotographyHero3D = dynamic(() => import('./PhotographyHero3D'), {
  ssr: false,
});

export function PhotographyClient({ content }: { content: PhotographyContent }) {
  const { meta } = content;
  const frames = meta.frames;
  const frameCount = String(frames.length).padStart(2, '0');

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedFrame, setSelectedFrame] = useState<PhotographyFrame | null>(null);
  const [flashPower, setFlashPower] = useState(0);

  const triggerShutter = useCallback(() => {
    setFlashPower(1);
    window.setTimeout(() => setFlashPower(0), 220);
  }, []);

  useEffect(() => {
    if (!selectedFrame) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedFrame(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedFrame]);

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <div className="dossier-container">
        {/* Header band with interactive 3D camera studio */}
        <header className="pb-10 border-b border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 max-w-[62ch]">
            <p className="dossier-mono-label text-[var(--copper)]">{meta.kicker}</p>
            <h1 className="dossier-display mt-4 text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.06] font-semibold text-[var(--ink)]">
              {meta.display}
            </h1>
            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
              {meta.deck} Hover a frame to aim the 3D lens, or click to inspect full-size.
            </p>
            <p className="mt-6 dossier-mono-label tabular-nums text-[var(--ink-50)]">
              {frameCount} frames · Pune &amp; Sahyadris
            </p>
          </div>

          <div className="lg:col-span-5">
            <PhotographyHero3D
              activeIndex={hoveredIdx}
              activeCaption={hoveredIdx !== null ? frames[hoveredIdx]?.caption ?? null : null}
              flashCount={flashPower}
              onShutter={triggerShutter}
            />
          </div>
        </header>

        {/* 3-column masonry, 12px gutters */}
        <div className="mt-12 columns-1 sm:columns-2 lg:columns-3 gap-[12px]">
          {frames.map((frame, idx) => {
            const index = String(idx + 1).padStart(2, '0');
            const ratioClass = getPhotoRatioClass(frame.ratio);
            const dims = getPhotoDimensions(frame);

            return (
              <figure
                key={frame.id}
                tabIndex={0}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => {
                  triggerShutter();
                  setSelectedFrame(frame);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerShutter();
                    setSelectedFrame(frame);
                  }
                }}
                className="group cursor-pointer break-inside-avoid mb-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                <div
                  className={`relative ${ratioClass} w-full rounded-[var(--radius-photo)] overflow-hidden border border-transparent group-hover:border-[var(--copper)]/60 transition-colors`}
                >
                  <PictureFrame
                    src={frame.src}
                    webp={frame.webp}
                    alt={frame.alt}
                    width={dims.width}
                    height={dims.height}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                <figcaption className="mt-2 pb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)] opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity duration-200">
                  {index} — {frame.caption}
                </figcaption>
              </figure>
            );
          })}
        </div>

        {/* End mono note */}
        <div className="mt-12 pt-6 border-t border-[var(--line)]">
          <p className="dossier-mono-label text-[var(--ink-50)]">{meta.footer}</p>
        </div>
      </div>

      {/* Lightbox modal */}
      {selectedFrame && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedFrame.caption}
          onClick={() => setSelectedFrame(null)}
          className="fixed inset-0 z-[80] bg-[#030712]/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full border border-[var(--line-strong)] bg-[var(--surface)] p-3 sm:p-4"
          >
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--line)] mb-3">
              <span className="dossier-mono-label text-[var(--copper)]">
                {selectedFrame.caption}
              </span>
              <button
                type="button"
                onClick={() => setSelectedFrame(null)}
                className="px-2.5 py-1 border border-[var(--line)] hover:border-[var(--copper)] font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink)]"
              >
                Close [Esc]
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedFrame.webp || selectedFrame.src}
              alt={selectedFrame.alt}
              className="w-full max-h-[76vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
