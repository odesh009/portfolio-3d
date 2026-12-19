import Link from 'next/link';
import { SiteContent } from '@/lib/siteContent';

interface RecommendationsSectionProps {
  recommendations: SiteContent['recommendations'];
}

export function RecommendationsSection({
  recommendations,
}: RecommendationsSectionProps) {
  return (
    <section
      id="recommendations"
      className="dossier-section bg-[var(--ground)] border-t border-cyan-400/15"
    >
      <div className="dossier-container">
        <div className="flex flex-col gap-4 md:flex-row md:items-end justify-between">
          <div>
            <p className="dossier-mono-label text-[var(--cyan)]">
              PEER SIGNALS // {recommendations.kicker}
            </p>
            <h2 className="dossier-display mt-2.5 text-[30px] sm:text-[42px] leading-[1.08] font-semibold text-[var(--ink)]">
              {recommendations.title}
            </h2>
          </div>

          <Link
            href="/recommendations"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-300 hover:text-cyan-200 transition-colors shrink-0"
          >
            <span>All echoes</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
          {recommendations.items.map((quote) => (
            <figure
              key={quote.name}
              className="relative holo-panel p-5 flex flex-col justify-between"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t-2 border-l-2 border-cyan-400/75"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b-2 border-r-2 border-cyan-400/75"
              />
              <blockquote className="text-[14.5px] leading-[1.65] text-[var(--ink-70)]">
                &ldquo;{quote.text}&rdquo;
              </blockquote>

              <figcaption className="mt-5 pt-3.5 border-t border-cyan-400/15">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-cyan-200">
                  {quote.name}
                </p>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--ink-50)] mt-1">
                  {quote.role}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
