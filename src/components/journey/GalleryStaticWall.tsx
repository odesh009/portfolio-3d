'use client';

import Image from 'next/image';
import { getPhotoDimensions } from '@/lib/photographyContent';
import {
  GalleryPiece,
  getPieceAriaLabel,
} from '@/three/gallery/galleryLayout';

interface GalleryStaticWallProps {
  pieces: GalleryPiece[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

const COPPER_HAIRLINE = 'rgba(201, 122, 70, 0.8)';

/**
 * No-WebGL / reduced-motion fallback: the same night ring as a still,
 * horizontally scrollable hang. Dark void, a faint plaster curve, cream prints
 * with the copper hairline, and the live chrome's items and keyboard paths.
 */
export function GalleryStaticWall({
  pieces,
  activeIndex,
  onSelect,
}: GalleryStaticWallProps) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0B0C0E]">
      {/* The wall, as a dark curved band rather than a paper-white room. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[47%] h-[58%] w-[210%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-y border-[#2A2C2E]"
        style={{
          background:
            'linear-gradient(180deg, rgba(201,195,182,0.13) 0%, rgba(201,195,182,0.035) 52%, rgba(11,12,14,0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 46% at 50% 48%, rgba(255,178,122,0.17) 0%, rgba(11,12,14,0) 72%)',
        }}
      />

      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2">
        <div className="mx-auto flex max-w-[min(1320px,94vw)] items-start gap-4 overflow-x-auto px-5 pb-10 pt-4">
          {pieces.map((piece, index) => {
            const isActive = index === activeIndex;
            const displayWidth = 76 + piece.width * 32;

            return (
              <div key={piece.id} className="shrink-0" style={{ width: displayWidth }}>
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-label={getPieceAriaLabel(piece)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E] ${
                    isActive
                      ? 'ring-1 ring-[var(--copper)] ring-offset-2 ring-offset-[#0B0C0E]'
                      : ''
                  }`}
                >
                  {piece.kind === 'chapter' ? (
                    <span
                      className="relative block overflow-hidden border"
                      style={{
                        aspectRatio: `${piece.width} / ${piece.height}`,
                        backgroundColor: 'var(--gallery-poster-cream)',
                        borderColor: COPPER_HAIRLINE,
                      }}
                    >
                      <span
                        className="absolute left-[8%] top-[6%] font-mono text-[8px] uppercase tracking-[0.14em]"
                        style={{ color: 'var(--gallery-ink)', opacity: 0.7 }}
                      >
                        CHAPTER {piece.room.index}
                      </span>
                      <span
                        className="absolute inset-x-[8%] top-[25%] font-serif italic text-[clamp(14px,1.4vw,22px)] leading-[1.02]"
                        style={{ color: 'var(--gallery-ink)' }}
                      >
                        {piece.room.title}
                      </span>
                      <span
                        className="absolute bottom-[6%] left-[8%] right-[8%] font-mono text-[6.5px] uppercase leading-[1.4] tracking-[0.1em]"
                        style={{ color: 'var(--gallery-ink-70)' }}
                      >
                        {piece.room.year} · {piece.room.place}
                      </span>
                    </span>
                  ) : (
                    <span
                      className="relative block overflow-hidden border bg-[#0F1113]"
                      style={{
                        aspectRatio: `${piece.width} / ${piece.height}`,
                        borderColor: COPPER_HAIRLINE,
                      }}
                    >
                      <Image
                        src={piece.frame.webp ?? piece.frame.src}
                        alt={piece.frame.alt}
                        width={getPhotoDimensions(piece.frame).width}
                        height={getPhotoDimensions(piece.frame).height}
                        sizes="160px"
                        className="h-full w-full object-cover"
                      />
                    </span>
                  )}
                </button>

                <p className="mt-2 font-mono text-[8px] uppercase leading-[1.5] tracking-[0.12em] text-[var(--ink-50)]">
                  <span className="block">{piece.caption.line1}</span>
                  <span className="block">{piece.caption.line2}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
