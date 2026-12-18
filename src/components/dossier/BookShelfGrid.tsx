'use client';

import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { PictureFrame } from './PictureFrame';
import type { OffClockImage } from '@/lib/siteContent';

interface BookEntry {
  title: string;
  author: string;
  lesson: string;
  cover?: OffClockImage;
}

export function BookShelfGrid({
  entries,
  images,
}: {
  entries: string[];
  images: OffClockImage[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const books: BookEntry[] = entries.map((entry, idx) => {
    const [title, lesson = ''] = entry.split(' — ');
    const cover = images[idx];
    return {
      title,
      author: cover?.caption ?? '',
      lesson,
      cover,
    };
  });

  const flipTransition =
    'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease 0.16s';

  return (
    <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-5">
      {books.map((book, idx) => {
        const isFlipped = hoveredIdx === idx || pinnedIdx === idx;
        return (
          <article key={book.title} className="group flex flex-col">
            <div
              role="button"
              tabIndex={0}
              aria-pressed={isFlipped}
              aria-label={`${book.title}${book.author ? ` by ${book.author}` : ''} — hover or tap cover to flip and read what I learnt`}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHoveredIdx(idx);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  setHoveredIdx((cur) => (cur === idx ? null : cur));
                }
              }}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
              onClick={(e) => {
                const pointerType = (e.nativeEvent as PointerEvent).pointerType;
                if (pointerType !== 'touch' && hoveredIdx === idx) return;
                setPinnedIdx((cur) => (cur === idx ? null : idx));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPinnedIdx((cur) => (cur === idx ? null : idx));
                }
              }}
              className="relative aspect-[2/3] w-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
            >
              {/* Front Face: Direct perspective(950px) rotateY avoids Windows ANGLE preserve-3d flattening */}
              <div
                style={{
                  transform: isFlipped
                    ? 'perspective(950px) rotateY(180deg)'
                    : 'perspective(950px) rotateY(0deg)',
                  opacity: isFlipped ? 0 : 1,
                  pointerEvents: isFlipped ? 'none' : 'auto',
                  transition: flipTransition,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className="absolute inset-0 rounded-[var(--radius-photo)] bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden shadow-[0_10px_22px_rgba(0,0,0,0.45)]"
              >
                {book.cover && (
                  <PictureFrame
                    src={book.cover.src}
                    alt={`${book.title}${book.author ? ` by ${book.author}` : ''} book cover`}
                    width={300}
                    height={450}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/40 to-transparent"
                />
                {/* Bottom-right flip indicator badge */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 right-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-[#0B0C0E]/82 text-[#F3F2EE] shadow-[0_2px_8px_rgba(0,0,0,0.55)]"
                >
                  <RotateCw className="h-3 w-3 text-[var(--copper)]" />
                </span>
              </div>

              {/* Back Face: Same dimmed cover + detailed 3-4 line takeaway */}
              <div
                style={{
                  transform: isFlipped
                    ? 'perspective(950px) rotateY(0deg)'
                    : 'perspective(950px) rotateY(-180deg)',
                  opacity: isFlipped ? 1 : 0,
                  pointerEvents: isFlipped ? 'auto' : 'none',
                  transition: flipTransition,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className="absolute inset-0 rounded-[var(--radius-photo)] bg-[#0B0C0E] border border-[var(--copper)]/70 overflow-hidden shadow-[0_14px_28px_rgba(0,0,0,0.6)] flex flex-col justify-between p-3"
              >
                {book.cover && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-22"
                  >
                    <PictureFrame
                      src={book.cover.src}
                      alt=""
                      width={300}
                      height={450}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C0E]/80 via-[#0B0C0E]/60 to-[#0B0C0E]/88" />
                  </div>
                )}

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <p className="dossier-mono-label text-[9px] text-[var(--copper)]">
                    0{idx + 1} · LEARNT
                  </p>
                  <RotateCw className="h-2.5 w-2.5 text-[var(--ink-50)]" aria-hidden="true" />
                </div>

                <p className="relative z-10 text-[11.5px] sm:text-[12px] leading-[1.42] font-normal text-[#F3F2EE]">
                  {book.lesson}
                </p>

                <p className="relative z-10 dossier-mono-label text-[8.5px] text-[var(--ink-50)] truncate">
                  {book.title}
                </p>
              </div>
            </div>

            <div className="mt-2.5">
              <p className="dossier-mono-label text-[9.5px] text-[var(--ink-50)]">
                <span className="tabular-nums text-[var(--copper)]">0{idx + 1}</span>
                {book.author ? ` · ${book.author}` : ''}
              </p>
              <h4 className="mt-1 text-[14.5px] sm:text-[15px] leading-[1.25] font-medium text-[var(--ink)]">
                {book.title}
              </h4>
            </div>
          </article>
        );
      })}
    </div>
  );
}
