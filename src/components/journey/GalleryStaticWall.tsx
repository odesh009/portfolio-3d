'use client';

import Image from 'next/image';
import { getPhotoDimensions } from '@/lib/photographyContent';
import {
  getPieceAriaLabel,
  RingPiece,
} from '@/three/gallery/galleryLayout';

const PALETTE_VARS = [
  '--gallery-poster-copper',
  '--gallery-poster-blue',
  '--gallery-poster-green',
  '--gallery-poster-sand',
  '--gallery-poster-clay',
];

interface GalleryStaticWallProps {
  pieces: RingPiece[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

/**
 * No-WebGL / reduced-motion fallback: the same ring hangs in the void as a
 * still, scrollable row of posters and photographs. The chrome, ticks, cards
 * and keyboard navigation are the live experience's, only the camera is gone.
 */
export function GalleryStaticWall({
  pieces,
  activeIndex,
  onSelect,
}: GalleryStaticWallProps) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--ground)]">
      {/* The white ribbon in the dark, behind the hang. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[48%] h-[26%] w-[170%] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(238,234,226,0.5) 0%, rgba(222,219,213,0.24) 38%, rgba(11,12,14,0) 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 38% at 50% 47%, rgba(247,243,233,0.08) 0%, rgba(11,12,14,0) 72%)',
        }}
      />

      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2">
        <div className="mx-auto flex max-w-[min(1320px,94vw)] items-center gap-3 overflow-x-auto px-5 pb-10 pt-4 md:gap-4">
          {pieces.map((piece, index) => {
            const isActive = index === activeIndex;
            const displayWidth = 72 + piece.width * 28;

            return (
              <button
                key={piece.id}
                type="button"
                onClick={() => onSelect(index)}
                aria-label={getPieceAriaLabel(piece)}
                aria-current={isActive ? 'true' : undefined}
                className={`group relative shrink-0 overflow-hidden text-left transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
                  isActive
                    ? 'ring-2 ring-[var(--copper)] ring-offset-2 ring-offset-[var(--ground)]'
                    : 'hover:-translate-y-1'
                }`}
                style={{ width: displayWidth }}
              >
                {piece.kind === 'chapter' ? (
                  <span
                    className="relative block overflow-hidden"
                    style={{
                      aspectRatio: `${piece.width} / ${piece.height}`,
                      backgroundColor: `var(${
                        PALETTE_VARS[piece.roomIndex % PALETTE_VARS.length]
                      })`,
                    }}
                  >
                    <span
                      className="absolute left-[9%] top-[7%] font-mono text-[8px] uppercase tracking-[0.14em]"
                      style={{ color: 'var(--gallery-poster-cream)', opacity: 0.8 }}
                    >
                      CHAPTER {piece.room.index}
                    </span>
                    <span
                      className="absolute inset-x-[9%] top-[27%] font-serif text-[clamp(15px,1.5vw,24px)] italic leading-[1.02]"
                      style={{ color: 'var(--gallery-poster-cream)' }}
                    >
                      {piece.room.title}
                    </span>
                    <span
                      className="absolute bottom-[7%] left-[9%] font-mono text-[7px] uppercase tracking-[0.12em]"
                      style={{ color: 'var(--gallery-poster-cream)', opacity: 0.75 }}
                    >
                      {piece.room.year}
                    </span>
                  </span>
                ) : (
                  <span
                    className="relative block overflow-hidden bg-white/5"
                    style={{ aspectRatio: `${piece.width} / ${piece.height}` }}
                  >
                    <Image
                      src={piece.frame.webp ?? piece.frame.src}
                      alt={piece.frame.alt}
                      width={getPhotoDimensions(piece.frame).width}
                      height={getPhotoDimensions(piece.frame).height}
                      sizes="140px"
                      className="h-full w-full object-cover"
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
