'use client';

export type WatermarkMotif =
  | 'pen'
  | 'book'
  | 'pages'
  | 'quill'
  | 'notebook'
  | 'bookmark';

const MOTIFS: readonly WatermarkMotif[] = [
  'pen',
  'book',
  'pages',
  'quill',
  'notebook',
  'bookmark',
];

export function motifForIndex(index: number): WatermarkMotif {
  return MOTIFS[index % MOTIFS.length];
}

function MotifSvg({
  motif,
  className = '',
}: {
  motif: WatermarkMotif;
  className?: string;
}) {
  switch (motif) {
    case 'pen':
      // Fountain pen nib & ink flow arc
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <path
            d="M88 18 L102 32 L54 80 L32 88 L40 66 Z"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M74 32 L88 46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M32 88 L56 64" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="58" cy="62" r="3" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M22 98 C34 98, 42 104, 58 102 C74 100, 86 92, 104 94"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'book':
      // Open hardcover book with ruled lines
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <path
            d="M16 32 C30 26, 46 28, 60 36 C74 28, 90 26, 104 32 V90 C90 84, 74 86, 60 94 C46 86, 30 84, 16 90 Z"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <line x1="60" y1="36" x2="60" y2="94" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M26 46 H50 M26 56 H48 M26 66 H50 M70 46 H94 M70 56 H92 M70 66 H88"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'pages':
      // Stacked manuscript sheets with margin rule
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <rect
            x="24"
            y="26"
            width="58"
            height="74"
            rx="4"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M38 26 V20 H94 V90 H82"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M36 44 H70 M36 56 H70 M36 68 H62 M36 80 H56"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'quill':
      // Classic feather quill + inkwell
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <path
            d="M96 18 C72 20, 48 42, 34 86 C56 76, 82 54, 96 18 Z"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M26 96 L94 20" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
          <path
            d="M66 36 L78 36 M56 48 L70 48 M48 60 L60 60"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <rect x="18" y="92" width="22" height="12" rx="3" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );

    case 'notebook':
      // Spiral notebook & pencil
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <rect
            x="24"
            y="20"
            width="62"
            height="82"
            rx="5"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M18 34 H28 M18 48 H28 M18 62 H28 M18 76 H28 M18 90 H28"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M40 40 H74 M40 52 H74 M40 64 H66"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M98 30 L106 38 L82 96 L72 100 L74 90 Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'bookmark':
    default:
      // Editorial bookmark ribbon & quotation mark
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <path
            d="M38 20 H82 V98 L60 82 L38 98 Z"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="46" r="10" stroke="currentColor" strokeWidth="1.15" />
          <path
            d="M55 46 L59 50 L66 42"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

/**
 * Subtle corner watermark inside each blog essay card so tiles carry authentic
 * editorial texture (pen, book, pages, quill) without crowding the typography.
 */
export function BlogTileWatermark({
  motif,
  large = false,
}: {
  motif: WatermarkMotif;
  large?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute text-[var(--ink)] opacity-[0.085] transition-all duration-300 group-hover:opacity-[0.18] group-hover:text-[var(--copper)] group-hover:scale-105 ${
        large
          ? 'right-6 top-1/2 -translate-y-1/2 h-32 w-32 sm:h-36 sm:w-36'
          : 'right-5 bottom-9 h-24 w-24 sm:h-28 sm:w-28'
      }`}
    >
      <MotifSvg motif={motif} className="h-full w-full" />
    </div>
  );
}

/**
 * Full-page ambient writing watermark pattern for `/blog` and `/blog/[slug]`:
 * faint ruled notebook grain + discreet pen/book/manuscript margin watermarks.
 */
export function WritingPageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Whisper-quiet ruled drafting paper pattern */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, rgba(243,242,238,0.45) 1px, transparent 1px), radial-gradient(rgba(201,122,70,0.45) 1px, transparent 1px)',
          backgroundSize: '100% 44px, 32px 32px',
        }}
      />

      {/* Ambient corner & margin editorial watermarks */}
      <div className="absolute -left-6 top-28 h-56 w-56 -rotate-12 text-[var(--ink)] opacity-[0.055]">
        <MotifSvg motif="quill" className="h-full w-full" />
      </div>

      <div className="hidden lg:block absolute right-6 top-[22%] h-64 w-64 rotate-6 text-[var(--copper)] opacity-[0.075]">
        <MotifSvg motif="pen" className="h-full w-full" />
      </div>

      <div className="hidden lg:block absolute left-8 bottom-[14%] h-60 w-60 rotate-6 text-[var(--ink)] opacity-[0.055]">
        <MotifSvg motif="book" className="h-full w-full" />
      </div>

      <div className="absolute -right-6 bottom-12 h-56 w-56 -rotate-6 text-[var(--ink)] opacity-[0.055]">
        <MotifSvg motif="pages" className="h-full w-full" />
      </div>
    </div>
  );
}
