interface PhotoFrame {
  id: string;
  index: string;
  ratioClass: string;
  ratioLabel: string;
  caption: string;
  location: string;
}

const FRAMES: PhotoFrame[] = [
  {
    id: 'p1',
    index: '01',
    ratioClass: 'aspect-[4/5]',
    ratioLabel: '4:5',
    caption: 'early morning, Pune — 35mm',
    location: 'Kothrud',
  },
  {
    id: 'p2',
    index: '02',
    ratioClass: 'aspect-[3/2]',
    ratioLabel: '3:2',
    caption: 'light on a limewashed wall',
    location: 'Deccan',
  },
  {
    id: 'p3',
    index: '03',
    ratioClass: 'aspect-square',
    ratioLabel: '1:1',
    caption: 'street after the first rain',
    location: 'FC Road',
  },
  {
    id: 'p4',
    index: '04',
    ratioClass: 'aspect-[3/2]',
    ratioLabel: '3:2',
    caption: 'ridge fog, before seven',
    location: 'Sinhagad',
  },
  {
    id: 'p5',
    index: '05',
    ratioClass: 'aspect-[4/5]',
    ratioLabel: '4:5',
    caption: 'bench, soldering iron, morning sun',
    location: 'Studio',
  },
  {
    id: 'p6',
    index: '06',
    ratioClass: 'aspect-[4/5]',
    ratioLabel: '4:5',
    caption: 'soil tray, seventh day',
    location: 'Terrace',
  },
  {
    id: 'p7',
    index: '07',
    ratioClass: 'aspect-square',
    ratioLabel: '1:1',
    caption: 'monsoon descent through the trees',
    location: 'Andharban',
  },
  {
    id: 'p8',
    index: '08',
    ratioClass: 'aspect-[3/2]',
    ratioLabel: '3:2',
    caption: 'last tea stall before the ridge',
    location: 'Rajmachi',
  },
  {
    id: 'p9',
    index: '09',
    ratioClass: 'aspect-square',
    ratioLabel: '1:1',
    caption: 'concrete shadow at noon',
    location: 'Baner',
  },
];

function CameraMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="7"
        width="18"
        height="13"
        stroke="var(--ink-50)"
        strokeWidth="1.25"
      />
      <path
        d="M8 7L9.5 4.5H14.5L16 7"
        stroke="var(--ink-50)"
        strokeWidth="1.25"
      />
      <circle
        cx="12"
        cy="13.5"
        r="3.5"
        stroke="var(--copper)"
        strokeWidth="1.25"
      />
      <circle cx="17.5" cy="10" r="0.8" fill="var(--green)" />
    </svg>
  );
}

export default function PhotographyPage() {
  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <div className="dossier-container">
        {/* Header band */}
        <header className="pb-10 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[62ch]">
            <p className="dossier-mono-label text-[var(--copper)]">PHOTOGRAPHY</p>
            <h1 className="dossier-display mt-4 text-[40px] sm:text-[54px] lg:text-[68px] leading-[1.03] font-semibold text-[var(--ink)]">
              Standing still, mostly mornings.
            </h1>
            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
              Street light, small details, twenty minutes standing still. A camera
              is a good excuse to stop somewhere and look.
            </p>
          </div>

          <p className="dossier-mono-label tabular-nums text-[var(--ink-50)] shrink-0">
            09 frames · 35mm · Pune &amp; Sahyadris
          </p>
        </header>

        {/* 3-column masonry, 12px gutters */}
        <div className="mt-12 columns-1 sm:columns-2 lg:columns-3 gap-[12px]">
          {FRAMES.map((frame) => (
            <figure
              key={frame.id}
              tabIndex={0}
              className="group break-inside-avoid mb-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <div
                data-placeholder="true"
                className={`relative ${frame.ratioClass} w-full rounded-[var(--radius-card)] bg-[var(--surface-2)] border border-[var(--line)] group-hover:border-[var(--line-strong)] transition-colors overflow-hidden flex flex-col items-center justify-center p-5`}
              >
                {/* Corner viewfinder registration marks */}
                <span
                  aria-hidden="true"
                  className="absolute top-3.5 left-3.5 w-2.5 h-2.5 border-t border-l border-[var(--line-strong)]"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-3.5 right-3.5 w-2.5 h-2.5 border-t border-r border-[var(--line-strong)]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-3.5 left-3.5 w-2.5 h-2.5 border-b border-l border-[var(--line-strong)]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-3.5 right-3.5 w-2.5 h-2.5 border-b border-r border-[var(--line-strong)]"
                />

                {/* Crosshair subtle center tick */}
                <span
                  aria-hidden="true"
                  className="absolute top-3.5 left-1/2 -translate-x-1/2 font-mono text-[10px] tracking-[0.16em] text-[var(--ink-50)] uppercase"
                >
                  {frame.location}
                </span>

                <CameraMark />

                <span className="mt-3 dossier-mono-label tabular-nums text-[var(--ink-50)]">
                  FRAME {frame.index} · {frame.ratioLabel}
                </span>
              </div>

              <figcaption className="mt-2 pb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)] opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity duration-200">
                {frame.index} — {frame.caption}
              </figcaption>
            </figure>
          ))}
        </div>

        {/* End mono note */}
        <div className="mt-12 pt-6 border-t border-[var(--line)]">
          <p className="dossier-mono-label text-[var(--ink-50)]">
            Placeholders until the real frames go up.
          </p>
        </div>
      </div>
    </div>
  );
}
