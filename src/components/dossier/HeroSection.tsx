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
      className="hero-screen relative flex flex-col bg-[var(--ground)] pt-10 pb-14 md:pt-14 md:pb-16 min-[1440px]:pt-20 min-[1440px]:pb-24 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 holo-grid-bg opacity-30"
      />
      <div className="hero-screen-body dossier-container relative z-[1] flex w-full flex-1 flex-col">
        <div className="grid grid-cols-1 gap-8 items-center lg:flex-1 lg:grid-cols-12 lg:gap-6">
          {/* Left 7 columns: copy */}
          <div className="lg:col-span-7">
            <p className="dossier-mono-label text-[var(--copper)]">
              {hero.eyebrow}
            </p>

            <h1 className="dossier-display mt-4 sm:mt-5 text-[42px] sm:text-[54px] lg:text-[60px] min-[1440px]:text-[72px] leading-[1.02] font-semibold text-[var(--ink)]">
              {headlineLead}
              {hasAccentPhrase && (
                <em className="not-italic font-semibold tracking-[-0.02em] text-cyan-300 holo-glow-text sm:whitespace-nowrap">
                  {headlinePhrase}
                </em>
              )}
            </h1>

            <p className="mt-5 sm:mt-6 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[60ch]">
              {hero.deck}
            </p>

            <div className="mt-7 sm:mt-9 flex flex-wrap items-center gap-6">
              <Link
                href={hero.primary.href}
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-none bg-[var(--copper)] text-[var(--ground)] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                {hero.primary.label}
              </Link>

              <Link
                href={hero.secondary.href}
                className="group inline-flex items-center gap-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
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
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end lg:self-stretch">
            <div className="flex w-full max-w-[480px] flex-col overflow-hidden lg:h-full">
              <HeroDeskHost />
              <p className="dossier-mono-label text-[var(--ink-50)] mt-2 text-center lg:text-left">
                {hero.figure.label}
              </p>
              {hero.figure.spec && (
                <p className="hidden lg:block font-mono text-[10.5px] leading-[1.45] tracking-[0.06em] text-[var(--ink-50)] mt-1 text-left">
                  {hero.figure.spec}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom hairline band with the four numbers */}
        <div className="mt-10 md:mt-14 min-[1440px]:mt-20 border-t border-b border-[var(--line)]">
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {hero.numbers.map((item, idx) => (
              <div
                key={item.label}
                className={`py-5 sm:py-6 ${
                  idx < 2 ? 'border-b border-[var(--line)] lg:border-b-0' : ''
                } ${
                  idx % 2 === 1
                    ? 'pl-5 sm:pl-6 border-l border-[var(--line)] lg:px-6'
                    : 'pr-4 lg:px-6'
                } ${idx === 2 ? 'lg:border-l lg:border-[var(--line)]' : ''} ${
                  idx === 0 ? 'lg:pl-0' : ''
                } ${idx === hero.numbers.length - 1 ? 'lg:pr-0' : ''}`}
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-[30px] sm:text-[34px] leading-none font-medium tabular-nums tracking-[-0.02em] text-[var(--ink)]">
                    {item.value}
                  </span>
                  <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--copper)]">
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
