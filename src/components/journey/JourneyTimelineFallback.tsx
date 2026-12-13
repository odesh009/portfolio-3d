import Link from 'next/link';
import { JourneyContent, ROOM_ACCENT_HEX } from '@/lib/journeyContent';

interface JourneyTimelineFallbackProps {
  content: JourneyContent;
  mode?: 'wall' | 'corridor';
}

function StageGlyph({ id }: { id: string }) {
  switch (id) {
    case 'school':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 6.5L12 9L21 6.5V18L12 20.5L3 18V6.5Z" stroke="#95A7C4" strokeWidth="1.3" />
          <path d="M12 9V20.5" stroke="#C97A46" strokeWidth="1.3" />
        </svg>
      );
    case 'college':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" stroke="#95A7C4" strokeWidth="1.3" />
          <circle cx="12" cy="12" r="1.5" fill="#C97A46" />
          <path
            d="M12 4.5V6.5M12 17.5V19.5M4.5 12H6.5M17.5 12H19.5M6.7 6.7L8.1 8.1M15.9 15.9L17.3 17.3M17.3 6.7L15.9 8.1M8.1 15.9L6.7 17.3"
            stroke="#95A7C4"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'hardware':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="5" y="4" width="14" height="16" rx="1.5" stroke="#95A7C4" strokeWidth="1.3" />
          <path d="M7.5 8.5H16.5M7.5 12H16.5M7.5 15.5H16.5" stroke="#C97A46" strokeWidth="1.3" />
        </svg>
      );
    case 'coding':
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
          <rect x="5" y="12" width="5.5" height="5.5" stroke="#95A7C4" strokeWidth="1.25" />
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

export function JourneyTimelineFallback({ content, mode = 'wall' }: JourneyTimelineFallbackProps) {
  const { meta, rooms } = content;
  const isCorridor = mode === 'corridor';
  const chapterLabel = isCorridor ? 'ROOM' : 'CHAPTER';
  const contextLabel = isCorridor ? 'IN THIS ROOM' : 'ON THE WALL';

  return (
    <section
      aria-label="The journey rooms"
      className="relative bg-[#0B0C0E] text-[#ECEDEF] py-14 sm:py-20"
    >
      <div className="dossier-container">
        <header className="max-w-[52ch]">
          <div className="flex flex-wrap items-center gap-4">
            <p className="dossier-mono-label text-[#C97A46]">
              THE JOURNEY
            </p>
            <span className="dossier-mono-label text-[var(--ink-50)]">
              {rooms.length} {isCorridor ? 'ROOMS' : 'CHAPTERS'}
            </span>
          </div>
          <h1 className="dossier-display mt-3 text-[42px] sm:text-[56px] leading-[1.04] font-medium text-[#ECEDEF]">
            {meta.title}
          </h1>
          <p className="mt-4 text-[17px] leading-[1.6] text-[#A8ACB3]">
            {meta.standfirst}
          </p>
        </header>

        {/* Stacked corridor rooms */}
        <div className="relative mt-14 sm:mt-16 pl-8 sm:pl-12">
          <div
            aria-hidden="true"
            className="absolute left-[11px] sm:left-[15px] top-2 bottom-2 w-px"
            style={{
              background:
                'linear-gradient(180deg, #95A7C4 0%, #C97A46 42%, #C97A46 82%, #43D98B 100%)',
            }}
          />

          <ol className="space-y-10 sm:space-y-12">
            {rooms.map((room) => {
              const accentColor = ROOM_ACCENT_HEX[room.accent] ?? '#C97A46';

              return (
                <li
                  key={room.id}
                  className="relative border-t border-[var(--line)] pt-6 pb-2"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-8 sm:-left-12 top-6 w-6 h-6 sm:w-8 sm:h-8 rounded-full border bg-[var(--ground)] flex items-center justify-center"
                    style={{ borderColor: accentColor }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="max-w-[58ch]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className="dossier-mono-label"
                          style={{ color: accentColor }}
                        >
                          {chapterLabel} {room.index} / {room.place.toUpperCase()}
                        </span>
                        <span aria-hidden="true" className="text-[#333840] font-mono text-[11px]">
                          ·
                        </span>
                        <span className="dossier-mono-label text-[var(--ink-50)]">
                          {room.year}
                        </span>
                      </div>

                      <h2 className="mt-2.5 text-[28px] sm:text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                        {room.title}
                      </h2>

                      <p className="mt-1.5 font-serif italic text-[19px] sm:text-[20px] leading-[1.3] text-[#C8CCD4]">
                        {room.subtitle}
                      </p>

                      {room.guide && (
                        <p className="mt-2.5 border-l-2 border-[#C97A46] pl-3 font-serif italic text-[18px] leading-[1.32] text-[var(--ink-70)]">
                          {contextLabel} — &quot;{room.guide}&quot;
                        </p>
                      )}

                      <div className="mt-3.5 space-y-3 text-[16px] leading-[1.65] text-[#A8ACB3]">
                        {room.body.map((paragraph, pIdx) => (
                          <p key={pIdx}>{paragraph}</p>
                        ))}
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-[var(--line)] flex flex-wrap items-baseline gap-3">
                        <span
                          className="text-[28px] leading-none font-medium tabular-nums"
                          style={{ color: accentColor }}
                        >
                          {room.stat.value}
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-70)]">
                          {room.stat.label}
                        </span>
                      </div>

                      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-50)]">
                        {contextLabel} — {room.objects.join(' · ')}
                      </p>
                    </div>

                    <div className="shrink-0 w-10 h-10 flex items-center justify-center">
                      <StageGlyph id={room.id} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* End card */}
          <div className="relative mt-10 sm:mt-12 border-t border-[var(--line)] border-l-2 border-l-[var(--green)] pt-6 pl-6 sm:pt-8 sm:pl-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <span
              aria-hidden="true"
              className="absolute -left-8 sm:-left-12 top-8 w-6 h-6 sm:w-8 sm:h-8 rounded-full border border-[var(--green)] bg-[var(--ground)] flex items-center justify-center"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--green)]" />
            </span>

            <div className="max-w-[46ch]">
              <p className="dossier-mono-label text-[var(--green)]">
                {meta.end.title}
              </p>
              <p className="mt-2.5 text-[16px] leading-[1.65] text-[var(--ink)]">
                {meta.end.body}
              </p>
            </div>

            <Link
              href={meta.end.href}
              className="group inline-flex items-center gap-2.5 shrink-0 px-4 py-2.5 border border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:bg-[var(--copper)] hover:text-[var(--ground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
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

          {!isCorridor && (
            <div className="mt-8 pt-4 border-t border-[var(--line)]">
              <Link
                href="/journey/v2"
                className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                v2 — the room walk-through →
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
