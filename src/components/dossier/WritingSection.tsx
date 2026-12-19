import Link from 'next/link';
import { SiteContent } from '@/lib/siteContent';

interface WritingSectionProps {
  writing: SiteContent['writing'];
}

export function WritingSection({ writing }: WritingSectionProps) {
  return (
    <section id="writing" className="dossier-section bg-[var(--ground)]">
      <div className="dossier-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="dossier-mono-label text-[var(--cyan)]">{writing.kicker}</p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
              {writing.title}
            </h2>
            <p className="mt-4 text-[17px] leading-[1.6] text-[var(--ink-70)] max-w-[54ch]">
              {writing.deck}
            </p>
          </div>

          <Link
            href={writing.cta.href}
            className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--cyan)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            <span>{writing.cta.label}</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>

        <div className="mt-12 border-t border-[var(--line)]">
          {writing.items.map((item, idx) => (
            <Link
              key={item.href}
              href={item.href}
              className="group grid grid-cols-12 items-center gap-4 py-6 border-b border-[var(--line)] transition-all duration-200 hover:translate-x-1 hover:border-[var(--line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <span className="col-span-2 sm:col-span-1 dossier-mono-label tabular-nums text-[var(--ink-50)]">
                0{idx + 1}
              </span>

              <span className="col-span-10 sm:col-span-6 text-[20px] leading-[1.35] font-medium text-[var(--ink)] group-hover:underline decoration-[var(--cyan)] underline-offset-4">
                {item.title}
              </span>

              <span className="col-span-6 sm:col-span-2 sm:text-left dossier-mono-label text-[var(--cyan)]">
                {item.tag}
              </span>

              <span className="col-span-6 sm:col-span-3 flex items-center justify-end gap-3 dossier-mono-label tabular-nums text-[var(--ink-50)]">
                {item.date && <span>{item.date}</span>}
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-block w-8 h-px bg-[var(--line)] group-hover:bg-[var(--cyan)] transition-colors"
                />
                <span
                  aria-hidden="true"
                  className="text-[var(--ink-70)] group-hover:text-[var(--cyan)]"
                >
                  →
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
