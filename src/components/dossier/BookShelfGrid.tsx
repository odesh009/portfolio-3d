'use client';

import { useState } from 'react';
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
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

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

  return (
    <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-5">
      {books.map((book, idx) => {
        const isFlipped = activeIdx === idx;
        return (
          <article key={book.title} className="group flex flex-col">
            <div
              role="button"
              tabIndex={0}
              aria-pressed={isFlipped}
              aria-label={`${book.title}${book.author ? ` by ${book.author}` : ''} — flip cover to read takeaway`}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx((cur) => (cur === idx ? null : cur))}
              onFocus={() => setActiveIdx(idx)}
              onBlur={() => setActiveIdx((cur) => (cur === idx ? null : cur))}
              onClick={() => setActiveIdx((cur) => (cur === idx ? null : idx))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveIdx((cur) => (cur === idx ? null : idx));
                }
              }}
              style={{ perspective: '1000px' }}
              className="relative aspect-[2/3] w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
            >
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="relative h-full w-full"
              >
                {/* Front Face: Original Book Cover */}
                <div
                  style={{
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
                </div>

                {/* Back Face: Dimmed Same Cover + 2-Line Lesson Learnt */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="absolute inset-0 rounded-[var(--radius-photo)] bg-[#0B0C0E] border border-[var(--copper)]/65 overflow-hidden shadow-[0_14px_28px_rgba(0,0,0,0.6)] flex flex-col justify-between p-3.5"
                >
                  {book.cover && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-20"
                    >
                      <PictureFrame
                        src={book.cover.src}
                        alt=""
                        width={300}
                        height={450}
                        loading="lazy"
                        className="w-full h-full object-cover blur-[1px]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C0E]/75 via-[#0B0C0E]/55 to-[#0B0C0E]/85" />
                    </div>
                  )}

                  <p className="relative z-10 dossier-mono-label text-[9px] text-[var(--copper)]">
                    0{idx + 1} · LEARNT
                  </p>

                  <p className="relative z-10 text-[12.5px] leading-[1.45] font-medium text-[#F3F2EE]">
                    {book.lesson}
                  </p>

                  <p className="relative z-10 dossier-mono-label text-[9px] text-[var(--ink-50)] truncate">
                    {book.title}
                  </p>
                </div>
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
