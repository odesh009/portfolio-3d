import Link from 'next/link';
import { SiteContent } from '@/lib/siteContent';

interface ArcSectionProps {
  arc: SiteContent['arc'];
}

function HairlineChevron() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[var(--line-strong)]"
    >
      <path
        d="M5 3L9 7L5 11"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function ArcSection({ arc }: ArcSectionProps) {
  return (
    <section
      id="arc"
      aria-label={arc.title}
      className="bg-[var(--ground)] border-t border-[var(--line)] py-8 md:py-10"
    >
      <div className="dossier-container">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="dossier-mono-label text-[var(--ink-50)]">
              {arc.kicker}
            </span>
            <span aria-hidden="true" className="text-[var(--line-strong)] font-mono text-[11px]">
              ·
            </span>
            <span className="text-[13px] text-[var(--ink-70)]">
              {arc.note}
            </span>
          </div>

          <Link
            href={arc.cta.href}
            className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
          >
            <span>{arc.cta.label}</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>

        <div className="relative mt-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[var(--ground)] to-transparent lg:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--ground)] to-transparent lg:hidden"
          />

          <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <ol className="flex items-center flex-nowrap gap-4 sm:gap-5 lg:justify-between min-w-max lg:min-w-0 py-1 pr-6 lg:pr-0">
              {arc.stages.map((stage, idx) => {
                const isLast = idx === arc.stages.length - 1;
                return (
                  <li key={stage.label} className="flex items-center gap-4 sm:gap-5 shrink-0">
                    <div className="flex flex-col">
                      <span
                        className={`text-[20px] leading-[1.2] font-medium tracking-[-0.01em] whitespace-nowrap ${
                          isLast ? 'text-[var(--copper)]' : 'text-[var(--ink)]'
                        }`}
                      >
                        {stage.label}
                      </span>
                      <span className="mt-1 font-mono text-[11px] leading-[1.35] tracking-[0.04em] text-[var(--ink-50)] whitespace-nowrap">
                        {stage.detail}
                      </span>
                    </div>

                    {!isLast && <HairlineChevron />}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
