'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { Testimonial } from '@/lib/testimonials';

const RecommendationsHero3D = dynamic(() => import('./RecommendationsHero3D'), {
  ssr: false,
});

export function RecommendationsClient({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = testimonials[activeIdx] ?? null;

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-24">
      <div className="dossier-container">
        <header className="pb-10 border-b border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 max-w-[64ch]">
            <p className="dossier-mono-label text-[var(--copper)]">
              ECHOES / RECOMMENDATIONS
            </p>
            <h1 className="dossier-display mt-4 text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.06] font-semibold text-[var(--ink)]">
              People I have worked with.
            </h1>
            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[56ch]">
              Unedited notes from programme leads, product owners, delivery managers,
              and engineers across Melbourne and Pune. Hover any card to shift the 3D bench.
            </p>
            <p className="mt-6 dossier-mono-label tabular-nums text-[var(--ink-50)]">
              {String(testimonials.length).padStart(2, '0')} endorsements · LinkedIn verified
            </p>
          </div>

          <div className="lg:col-span-5">
            <RecommendationsHero3D
              activeIndex={activeIdx}
              activeAuthor={active?.name ?? null}
            />
          </div>
        </header>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {testimonials.map((item, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <article
                key={`${item.name}-${idx}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                className={`p-6 sm:p-7 border transition-colors cursor-pointer flex flex-col justify-between gap-6 ${
                  isSelected
                    ? 'bg-[var(--surface)] border-[var(--copper)]'
                    : 'bg-[var(--surface)]/50 border-[var(--line)] hover:border-[var(--line-strong)]'
                }`}
              >
                <div>
                  <p className="dossier-mono-label text-[var(--copper)]">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <blockquote className="mt-4 text-[16px] sm:text-[17px] leading-[1.7] text-[var(--ink)]">
                    “{item.text}”
                  </blockquote>
                </div>

                <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--ink)] truncate">
                      {item.name}
                    </p>
                    {item.role && (
                      <p className="dossier-mono-label text-[var(--copper)] mt-1 truncate">
                        {item.role}
                      </p>
                    )}
                    {/* Handles render in their natural case, not uppercased mono */}
                    <p className="text-[13px] text-[var(--ink-50)] mt-0.5 truncate">
                      {item.handle}
                    </p>
                  </div>

                  {item.linkedin && item.linkedin !== '#' && (
                    <a
                      href={item.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="dossier-mono-label text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors shrink-0"
                    >
                      LinkedIn ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-14 pt-8 border-t border-[var(--line)] flex items-center justify-between gap-4">
          <Link
            href="/about"
            className="dossier-mono-label text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors"
          >
            ← Back to About
          </Link>
          <Link
            href="/contact"
            className="dossier-mono-label text-[var(--copper)] hover:text-[var(--ink)] transition-colors"
          >
            Start a conversation →
          </Link>
        </div>
      </div>
    </div>
  );
}
