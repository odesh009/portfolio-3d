import Link from 'next/link';
import { SiteContent } from '@/lib/siteContent';
import { HeroDeskHost } from './HeroDeskHost';

interface HeroSectionProps {
  hero: SiteContent['hero'];
}

export function HeroSection({ hero }: HeroSectionProps) {
  const headlinePhrase = 'real companies.';
  const hasAccentPhrase = hero.headline.endsWith(headlinePhrase);
  const headlineLead = hasAccentPhrase
    ? hero.headline.slice(0, hero.headline.length - headlinePhrase.length)
    : hero.headline;

  return (
    <section
      id="hero"
      className="relative bg-[#0B0C0E] pt-12 pb-16 md:pt-20 md:pb-24"
    >
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
          {/* Left 7 columns: copy */}
          <div className="lg:col-span-7">
            <p className="dossier-mono-label text-[#C97A46]">
              {hero.eyebrow}
            </p>

            <h1 className="dossier-display mt-5 text-[44px] sm:text-[58px] lg:text-[72px] leading-[1.02] font-semibold text-[#ECEDEF]">
              {headlineLead}
              {hasAccentPhrase && (
                <em className="font-serif italic font-normal tracking-normal text-[#C97A46] sm:whitespace-nowrap">
                  {headlinePhrase}
                </em>
              )}
            </h1>

            <p className="mt-6 text-[17px] leading-[1.65] text-[#A8ACB3] max-w-[60ch]">
              {hero.deck}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href={hero.primary.href}
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-[4px] bg-[#C97A46] text-[#0B0C0E] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:bg-[#d68854] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
              >
                {hero.primary.label}
              </Link>

              <Link
                href={hero.secondary.href}
                className="group inline-flex items-center gap-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#ECEDEF] hover:text-[#C97A46] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
              >
                <span>{hero.secondary.label}</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </div>

          {/* Right 5 columns: 3D desk vignette */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
            <div className="w-full max-w-[480px]">
              <HeroDeskHost />
              <p className="dossier-mono-label text-[var(--ink-50)] mt-2 text-center lg:text-left">
                FIG. 01 — the desk, 2026
              </p>
            </div>
          </div>
        </div>

        {/* Bottom hairline band with the four numbers */}
        <div className="mt-14 md:mt-20 border-t border-b border-[#23262B]">
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {hero.numbers.map((item, idx) => (
              <div
                key={item.label}
                className={`py-6 ${
                  idx < 2 ? 'border-b border-[#23262B] lg:border-b-0' : ''
                } ${
                  idx % 2 === 1
                    ? 'pl-5 sm:pl-6 border-l border-[#23262B] lg:px-6'
                    : 'pr-4 lg:px-6'
                } ${idx === 2 ? 'lg:border-l lg:border-[#23262B]' : ''} ${
                  idx === 0 ? 'lg:pl-0' : ''
                } ${idx === hero.numbers.length - 1 ? 'lg:pr-0' : ''}`}
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-[30px] sm:text-[34px] leading-none font-medium tabular-nums tracking-[-0.02em] text-[#ECEDEF]">
                    {item.value}
                  </span>
                  <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#C97A46]">
                    {item.unit}
                  </span>
                </div>
                <p className="dossier-mono-label text-[var(--ink-50)] mt-2.5">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
