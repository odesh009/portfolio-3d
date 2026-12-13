'use client';

import { JourneyRoom } from '@/lib/journeyContent';

const PALETTE_VARS = [
  '--gallery-poster-copper',
  '--gallery-poster-blue',
  '--gallery-poster-green',
  '--gallery-poster-sand',
  '--gallery-poster-clay',
];

interface GalleryStaticWallProps {
  rooms: JourneyRoom[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

/**
 * No-WebGL / context-loss fallback: a still, daylit hang of the same seven
 * colour-blocked prints. No camera ride, no canvas, full DOM copy.
 */
export function GalleryStaticWall({ rooms, activeIndex, onSelect }: GalleryStaticWallProps) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--gallery-wall)]">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[38%]"
        style={{
          background:
            'linear-gradient(180deg, var(--gallery-wall) 0%, var(--gallery-floor) 34%, var(--gallery-floor) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-[6%] top-[18%] h-[62%] rounded-t-[46%] border-t border-[var(--gallery-line)]"
      />

      <div className="absolute inset-x-0 top-[19%] flex justify-center">
        <div className="flex max-w-[min(1240px,92vw)] items-center gap-4 overflow-x-auto px-6 pb-2 md:gap-6">
          {rooms.map((room, idx) => {
            const palette = PALETTE_VARS[idx % PALETTE_VARS.length];
            const isActive = idx === activeIndex;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelect(idx)}
                aria-label={`Chapter ${room.index}: ${room.title}`}
                aria-current={isActive ? 'true' : undefined}
                className={`group relative shrink-0 overflow-hidden text-left shadow-xl transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gallery-wall)] ${
                  isActive
                    ? 'ring-2 ring-[var(--copper)] ring-offset-2 ring-offset-[var(--gallery-wall)]'
                    : 'hover:-translate-y-1'
                }`}
                style={{
                  backgroundColor: `var(${palette})`,
                  width: 'clamp(118px, 13vw, 176px)',
                  aspectRatio: '0.77',
                }}
              >
                <span
                  className="absolute left-[9%] top-[8%] font-mono text-[9px] uppercase tracking-[0.14em]"
                  style={{ color: 'var(--gallery-poster-cream)', opacity: 0.8 }}
                >
                  CHAPTER {room.index}
                </span>
                <span
                  className="absolute inset-x-[9%] top-[28%] font-serif text-[clamp(18px,2vw,27px)] italic leading-[1.02]"
                  style={{ color: 'var(--gallery-poster-cream)' }}
                >
                  {room.title}
                </span>
                <span
                  className="absolute bottom-[8%] left-[9%] font-mono text-[9px] uppercase tracking-[0.12em]"
                  style={{ color: 'var(--gallery-poster-cream)', opacity: 0.8 }}
                >
                  {room.year}
                </span>
                <span
                  className="absolute bottom-[8%] right-[9%] font-mono text-[8px] uppercase tracking-[0.1em]"
                  style={{ color: 'var(--gallery-poster-cream)', opacity: 0.6 }}
                >
                  {room.place}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
