import { JourneyTrail } from '@/lib/journeyContent';

interface OffRibbonTrailsProps {
  trails: JourneyTrail[];
}

function TrailGlyph({ id }: { id: string }) {
  switch (id) {
    case 'photography':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" stroke="#71767E" strokeWidth="1.25" />
          <path d="M8 7L9.5 4.5H14.5L16 7" stroke="#71767E" strokeWidth="1.25" />
          <circle cx="12" cy="13.5" r="3.5" stroke="#C97A46" strokeWidth="1.25" />
          <circle cx="17.5" cy="10" r="0.8" fill="#43D98B" />
        </svg>
      );
    case 'games':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="8" width="18" height="9" rx="4" stroke="#71767E" strokeWidth="1.25" />
          <path d="M8 10.5V14.5M6 12.5H10" stroke="#ECEDEF" strokeWidth="1.25" />
          <circle cx="15.5" cy="11.5" r="1" fill="#C97A46" />
          <circle cx="17.5" cy="13.5" r="1" fill="#43D98B" />
        </svg>
      );
    case 'trekking':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 19L9.5 7L14 14.5L16.5 11L21 19H3Z" stroke="#71767E" strokeWidth="1.25" />
          <path d="M7.5 10.7L9.5 11.8L11.3 10.3" stroke="#C97A46" strokeWidth="1.25" />
        </svg>
      );
    case 'farming':
    default:
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 20V10" stroke="#71767E" strokeWidth="1.25" />
          <path d="M12 13C12 9 15.5 6 19 6C19 10 16 13 12 13Z" stroke="#43D98B" strokeWidth="1.25" />
          <path d="M12 15C12 11.5 8.5 9 5 9C5 12.5 8 15 12 15Z" stroke="#71767E" strokeWidth="1.25" />
          <line x1="7" y1="20" x2="17" y2="20" stroke="#C97A46" strokeWidth="1.25" />
        </svg>
      );
  }
}

export function OffRibbonTrails({ trails }: OffRibbonTrailsProps) {
  return (
    <section
      id="off-the-ribbon"
      aria-labelledby="off-ribbon-heading"
      className="relative bg-[#0B0C0E] border-t border-[#23262B] dossier-section"
    >
      <div className="dossier-container">
        <div className="max-w-[48ch]">
          <p className="dossier-mono-label text-[#C97A46]">
            OFF THE RIBBON / FOUR TRAILS
          </p>
          <h2
            id="off-ribbon-heading"
            className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]"
          >
            Off the ribbon
          </h2>
        </div>

        {/* Desktop: single horizontal copper-to-green SVG trunk with four curved branches */}
        <div className="hidden lg:block mt-10" aria-hidden="true">
          <svg
            viewBox="0 0 1200 108"
            fill="none"
            className="w-full h-[108px] overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="ribbon-trunk-grad" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#8A9BB8" stopOpacity="0.65" />
                <stop offset="28%" stopColor="#C97A46" stopOpacity="0.95" />
                <stop offset="76%" stopColor="#C97A46" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#43D98B" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="branch-green-grad" x1="900" y1="20" x2="1065" y2="108" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#C97A46" />
                <stop offset="100%" stopColor="#43D98B" />
              </linearGradient>
            </defs>

            {/* Main horizontal ribbon spine */}
            <path
              d="M 0 20 C 300 20, 900 20, 1200 20"
              stroke="url(#ribbon-trunk-grad)"
              strokeWidth="1.5"
            />

            {/* Four smooth branch curves dropping into the four trail columns */}
            <path
              d="M 90 20 C 125 20, 138 66, 138 108"
              stroke="#C97A46"
              strokeOpacity="0.82"
              strokeWidth="1.25"
            />
            <path
              d="M 380 20 C 415 20, 442 66, 442 108"
              stroke="#C97A46"
              strokeOpacity="0.82"
              strokeWidth="1.25"
            />
            <path
              d="M 690 20 C 725 20, 755 66, 755 108"
              stroke="#C97A46"
              strokeOpacity="0.82"
              strokeWidth="1.25"
            />
            <path
              d="M 990 20 C 1025 20, 1062 66, 1062 108"
              stroke="url(#branch-green-grad)"
              strokeWidth="1.4"
            />

            {/* Junction rings on the trunk */}
            {[90, 380, 690, 990].map((cx, i) => (
              <g key={cx}>
                <circle
                  cx={cx}
                  cy={20}
                  r={5}
                  fill="#0B0C0E"
                  stroke={i === 3 ? '#43D98B' : '#C97A46'}
                  strokeWidth="1.35"
                />
                <circle
                  cx={cx}
                  cy={20}
                  r={1.8}
                  fill={i === 3 ? '#43D98B' : '#C97A46'}
                />
              </g>
            ))}
          </svg>
        </div>

        {/* Trail cards: 4 columns on desktop aligned under branch tips; branched spine on mobile/tablet */}
        <div className="relative mt-8 lg:mt-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {trails.map((trail, idx) => {
            const isFarming = trail.id === 'farming';
            const accentStroke = isFarming ? '#43D98B' : '#C97A46';

            return (
              <article
                key={trail.id}
                className="relative flex flex-col justify-between border border-[#23262B] bg-[#121417] p-5 transition-colors hover:border-[#333840]"
              >
                {/* Small branch-entry SVG curve inside each card header */}
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <svg
                        width="28"
                        height="16"
                        viewBox="0 0 28 16"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M1 1 C 1 10, 11 12, 22 12"
                          stroke={accentStroke}
                          strokeWidth="1.25"
                        />
                        <circle
                          cx="24"
                          cy="12"
                          r="2.2"
                          fill={accentStroke}
                        />
                      </svg>
                      <span
                        className={`dossier-mono-label ${
                          isFarming ? 'text-[#43D98B]' : 'text-[#C97A46]'
                        }`}
                      >
                        TRAIL 0{idx + 1}
                      </span>
                    </div>
                    <TrailGlyph id={trail.id} />
                  </div>

                  <h3 className="mt-4 text-[22px] leading-[1.2] font-medium tracking-[-0.015em] text-[#ECEDEF]">
                    {trail.title}
                  </h3>

                  <p className="mt-2.5 text-[15px] leading-[1.6] text-[#A8ACB3]">
                    {trail.body}
                  </p>
                </div>

                {/* Placeholder photo slot */}
                <figure className="mt-6">
                  <div
                    data-placeholder="true"
                    data-trail={trail.id}
                    className="relative aspect-[16/10] w-full rounded-[14px] bg-[#171A1E] border border-[#23262B] overflow-hidden flex flex-col items-center justify-center p-4"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-3 left-3 w-2 h-2 border-t border-l border-[#333840]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-3 right-3 w-2 h-2 border-t border-r border-[#333840]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 left-3 w-2 h-2 border-b border-l border-[#333840]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 right-3 w-2 h-2 border-b border-r border-[#333840]"
                    />

                    <TrailGlyph id={trail.id} />
                    <span className="mt-2.5 dossier-mono-label text-[var(--ink-50)] text-center">
                      FRAME 0{idx + 1} · {trail.title}
                    </span>
                  </div>
                </figure>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
