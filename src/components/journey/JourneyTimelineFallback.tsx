import Link from 'next/link';
import { JourneyContent } from '@/lib/journeyContent';

interface JourneyTimelineFallbackProps {
  content: JourneyContent;
}

function StageGlyph({ id }: { id: string }) {
  switch (id) {
    case 'school':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 6.5L12 9L21 6.5V18L12 20.5L3 18V6.5Z" stroke="#8A9BB8" strokeWidth="1.3" />
          <path d="M12 9V20.5" stroke="#C97A46" strokeWidth="1.3" />
        </svg>
      );
    case 'college':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" stroke="#8A9BB8" strokeWidth="1.3" />
          <circle cx="12" cy="12" r="1.5" fill="#C97A46" />
          <path
            d="M12 4.5V6.5M12 17.5V19.5M4.5 12H6.5M17.5 12H19.5M6.7 6.7L8.1 8.1M15.9 15.9L17.3 17.3M17.3 6.7L15.9 8.1M8.1 15.9L6.7 17.3"
            stroke="#8A9BB8"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'hardware':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="5" y="4" width="14" height="16" rx="1.5" stroke="#8A9BB8" strokeWidth="1.3" />
          <path d="M7.5 8.5H16.5M7.5 12H16.5M7.5 15.5H16.5" stroke="#C97A46" strokeWidth="1.3" />
        </svg>
      );
    case 'code':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8.5 8L4.5 12L8.5 16" stroke="#ECEDEF" strokeWidth="1.4" strokeLinecap="square" />
          <path d="M15.5 8L19.5 12L15.5 16" stroke="#ECEDEF" strokeWidth="1.4" strokeLinecap="square" />
          <path d="M13.5 6.5L10.5 17.5" stroke="#C97A46" strokeWidth="1.3" />
        </svg>
      );
    case 'cloud':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="9" y="6" width="6" height="6" stroke="#ECEDEF" strokeWidth="1.25" />
          <rect x="5" y="12" width="5.5" height="5.5" stroke="#8A9BB8" strokeWidth="1.25" />
          <rect x="13" y="11.5" width="6" height="6" stroke="#C97A46" strokeWidth="1.25" />
        </svg>
      );
    case 'agents':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="6.5" y="6.5" width="11" height="11" stroke="#C97A46" strokeWidth="1.3" />
          <rect x="9.5" y="9.5" width="5" height="5" fill="#C97A46" fillOpacity="0.28" stroke="#C97A46" strokeWidth="1.1" />
          <path
            d="M9.5 4V6.5M14.5 4V6.5M9.5 17.5V20M14.5 17.5V20M4 9.5H6.5M4 14.5H6.5M17.5 9.5H20M17.5 14.5H20"
            stroke="#ECEDEF"
            strokeWidth="1.2"
          />
        </svg>
      );
    case 'farming':
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 19V10" stroke="#43D98B" strokeWidth="1.4" />
          <path d="M12 12.5C12 8.8 15.2 6.5 18.5 6.5C18.5 10.2 15.5 12.5 12 12.5Z" stroke="#43D98B" strokeWidth="1.3" />
          <path d="M12 14.5C12 11.2 8.8 9.2 5.5 9.2C5.5 12.5 8.5 14.5 12 14.5Z" stroke="#43D98B" strokeWidth="1.3" />
          <line x1="6.5" y1="19" x2="17.5" y2="19" stroke="#C97A46" strokeWidth="1.3" />
        </svg>
      );
  }
}

export function JourneyTimelineFallback({ content }: JourneyTimelineFallbackProps) {
  const { meta, events } = content;

  return (
    <section
      aria-label="The journey timeline"
      className="relative bg-[#0B0C0E] text-[#ECEDEF] py-14 sm:py-20"
    >
      <div className="dossier-container">
        <header className="max-w-[44ch]">
          <p className="dossier-mono-label text-[#C97A46]">
            THE JOURNEY / SEVEN TURNS
          </p>
          <h1 className="dossier-display mt-3 text-[42px] sm:text-[56px] leading-[1.04] font-medium text-[#ECEDEF]">
            {meta.title}
          </h1>
          <p className="mt-4 text-[17px] leading-[1.6] text-[#A8ACB3]">
            {meta.standfirst}
          </p>
        </header>

        {/* Vertical timeline with continuous copper spine */}
        <div className="relative mt-14 sm:mt-16 pl-8 sm:pl-12">
          {/* Continuous spine migrating from graphite-copper to green at the end */}
          <div
            aria-hidden="true"
            className="absolute left-[11px] sm:left-[15px] top-2 bottom-2 w-px"
            style={{
              background:
                'linear-gradient(180deg, #5A6577 0%, #C97A46 48%, #C97A46 84%, #43D98B 100%)',
            }}
          />

          <ol className="space-y-10 sm:space-y-12">
            {events.map((event, idx) => {
              const isPast = idx <= 2;
              const isFuture = idx === events.length - 1;
              const dotBorder = isFuture
                ? 'border-[#43D98B] bg-[#0B0C0E]'
                : isPast
                  ? 'border-[#8A9BB8] bg-[#0B0C0E]'
                  : 'border-[#C97A46] bg-[#0B0C0E]';
              const dotCore = isFuture
                ? 'bg-[#43D98B]'
                : isPast
                  ? 'bg-[#8A9BB8]'
                  : 'bg-[#C97A46]';
              const yearColor = isFuture ? 'text-[#43D98B]' : 'text-[#C97A46]';

              const yearLabel =
                event.year && event.year.trim() && event.year.trim() !== '—'
                  ? event.year.trim()
                  : null;
              const placeLabel =
                event.place && event.place.trim() && event.place.trim() !== '—'
                  ? event.place.trim()
                  : null;

              return (
                <li
                  key={event.id}
                  className="relative border border-[#23262B] bg-[#121417]/80 p-5 sm:p-7"
                >
                  {/* Node marker on the copper spine */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-8 sm:-left-12 top-7 w-6 h-6 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center ${dotBorder}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${dotCore}`} />
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="max-w-[54ch]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`dossier-mono-label ${yearColor}`}>
                          0{idx + 1}
                          {yearLabel ? ` · ${yearLabel}` : ''}
                        </span>
                        {placeLabel && (
                          <>
                            <span aria-hidden="true" className="text-[#333840] font-mono text-[11px]">
                              /
                            </span>
                            <span className="dossier-mono-label text-[var(--ink-50)]">
                              {placeLabel}
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="mt-2.5 text-[28px] sm:text-[34px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                        {event.title}
                      </h2>

                      <p className="mt-3 text-[17px] leading-[1.6] text-[#A8ACB3]">
                        {event.body}
                      </p>
                    </div>

                    <div className="shrink-0 w-10 h-10 border border-[#23262B] bg-[#0B0C0E] flex items-center justify-center">
                      <StageGlyph id={event.id} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* End card */}
          <div className="relative mt-10 sm:mt-12 border border-[#23262B] border-l-2 border-l-[#43D98B] bg-[#121417] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <span
              aria-hidden="true"
              className="absolute -left-8 sm:-left-12 top-8 w-6 h-6 sm:w-8 sm:h-8 rounded-full border border-[#43D98B] bg-[#0B0C0E] flex items-center justify-center"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#43D98B]" />
            </span>

            <div className="max-w-[46ch]">
              <p className="dossier-mono-label text-[#43D98B]">
                {meta.end.title} — Modern farming
              </p>
              <p className="mt-2.5 text-[17px] leading-[1.6] text-[#ECEDEF]">
                {meta.end.body}
              </p>
            </div>

            <Link
              href={meta.end.href}
              className="group inline-flex items-center gap-2.5 shrink-0 px-4 py-2.5 border border-[#C97A46] font-mono text-[11px] uppercase tracking-[0.16em] text-[#ECEDEF] hover:bg-[#C97A46] hover:text-[#0B0C0E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
            >
              <span>{meta.end.label}</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
