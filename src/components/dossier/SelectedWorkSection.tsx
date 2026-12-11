import Link from 'next/link';
import { SiteContent } from '@/lib/siteContent';

interface SelectedWorkSectionProps {
  work: SiteContent['work'];
}

function FeaturedCover({ index }: { index: number }) {
  if (index === 0) {
    // Jugaad: 7-character cipher guard matrix
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        aria-hidden="true"
      >
        <rect width="640" height="400" fill="#0E1014" />
        {/* Hairline technical grid */}
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="#23262B"
          strokeWidth="1"
        />
        {/* Outer security perimeter */}
        <rect x="72" y="56" width="496" height="288" stroke="#333840" strokeWidth="1" strokeDasharray="4 4" />
        {/* Seven character guard nodes ringing the central vault */}
        {[
          { x: 180, y: 112 },
          { x: 320, y: 92 },
          { x: 460, y: 112 },
          { x: 512, y: 208 },
          { x: 430, y: 294 },
          { x: 210, y: 294 },
          { x: 128, y: 208 },
        ].map((node, i) => (
          <g key={i}>
            <line x1="320" y1="200" x2={node.x} y2={node.y} stroke="#2A2E35" strokeWidth="1.25" />
            <circle cx={node.x} cy={node.y} r="14" fill="#171A1E" stroke={i === 0 ? '#C97A46' : '#333840'} strokeWidth="1.5" />
            <circle cx={node.x} cy={node.y} r="3.5" fill={i === 0 ? '#C97A46' : i === 3 ? '#43D98B' : '#71767E'} />
          </g>
        ))}
        {/* Central code vault */}
        <rect x="262" y="160" width="116" height="80" fill="#121417" stroke="#C97A46" strokeWidth="1.5" />
        <line x1="282" y1="190" x2="358" y2="190" stroke="#ECEDEF" strokeWidth="2" strokeOpacity="0.8" />
        <line x1="282" y1="208" x2="334" y2="208" stroke="#43D98B" strokeWidth="2" />
        <circle cx="354" cy="208" r="3" fill="#43D98B" />
      </svg>
    );
  }

  // Bitbucket MCP: Repo -> PR Diff -> MCP Bridge -> Agent Client
  return (
    <svg
      viewBox="0 0 640 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      aria-hidden="true"
    >
      <rect width="640" height="400" fill="#0E1014" />
      <path
        d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
        stroke="#23262B"
        strokeWidth="1"
      />
      {/* Left repo node */}
      <rect x="76" y="138" width="136" height="124" fill="#121417" stroke="#333840" strokeWidth="1.5" />
      <line x1="96" y1="168" x2="176" y2="168" stroke="#6B8CFF" strokeWidth="2.5" />
      <line x1="96" y1="194" x2="190" y2="194" stroke="#71767E" strokeWidth="2" />
      <line x1="96" y1="214" x2="164" y2="214" stroke="#71767E" strokeWidth="2" />
      <line x1="96" y1="234" x2="182" y2="234" stroke="#43D98B" strokeWidth="2" />

      {/* Center MCP transport hub */}
      <circle cx="320" cy="200" r="44" fill="#171A1E" stroke="#C97A46" strokeWidth="1.5" />
      <circle cx="320" cy="200" r="18" fill="#121417" stroke="#43D98B" strokeWidth="1.5" />
      <circle cx="320" cy="200" r="4" fill="#43D98B" />

      {/* Right agent review node */}
      <rect x="428" y="138" width="136" height="124" fill="#121417" stroke="#333840" strokeWidth="1.5" />
      <circle cx="452" cy="168" r="5" fill="#43D98B" />
      <line x1="468" y1="168" x2="540" y2="168" stroke="#ECEDEF" strokeWidth="2" />
      <line x1="448" y1="198" x2="540" y2="198" stroke="#71767E" strokeWidth="2" />
      <line x1="448" y1="218" x2="520" y2="218" stroke="#C97A46" strokeWidth="2" />

      {/* Connectors */}
      <line x1="212" y1="200" x2="276" y2="200" stroke="#6B8CFF" strokeWidth="1.5" />
      <line x1="364" y1="200" x2="428" y2="200" stroke="#C97A46" strokeWidth="1.5" />
      <circle cx="244" cy="200" r="3" fill="#6B8CFF" />
      <circle cx="396" cy="200" r="3" fill="#C97A46" />
    </svg>
  );
}

export function SelectedWorkSection({ work }: SelectedWorkSectionProps) {
  return (
    <section
      id="work"
      className="dossier-section bg-[#121417] border-t border-b border-[#23262B]"
    >
      <div className="dossier-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="dossier-mono-label text-[#C97A46]">{work.kicker}</p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]">
              {work.title}
            </h2>
          </div>
          <p className="text-[15px] leading-[1.55] text-[#A8ACB3] max-w-[40ch]">
            {work.deck}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-12">
          {work.items.map((item, idx) => {
            const isFeatured = idx < 2;
            const spanClass = isFeatured
              ? 'md:col-span-6'
              : 'md:col-span-6 lg:col-span-4';

            return (
              <Link
                key={item.title}
                href={item.href}
                className={`${spanClass} group flex flex-col justify-between bg-[#171A1E] border border-[#23262B] rounded-[10px] overflow-hidden transition-all duration-200 hover:border-[#333840] hover:-translate-y-[2px] hover:shadow-[0_12px_40px_rgba(0,0,0,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#121417]`}
              >
                <div>
                  {isFeatured && (
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-none border-b border-[#23262B] bg-[#0B0C0E]">
                      <FeaturedCover index={idx} />
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-4 dossier-mono-label text-[var(--ink-50)]">
                      <span>{item.category}</span>
                      <span className="tabular-nums">{item.year}</span>
                    </div>

                    <h3 className="mt-4 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                      {item.title}
                    </h3>

                    <p className="mt-2.5 text-[15px] leading-[1.55] text-[#A8ACB3] line-clamp-2">
                      {item.line}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tech.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#A8ACB3] border border-[#23262B]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <span
                    aria-hidden="true"
                    className="font-mono text-sm text-[#A8ACB3] group-hover:text-[#C97A46] transition-all duration-200 group-hover:translate-x-1 shrink-0"
                  >
                    →
                  </span>
                </div>
              </Link>
            );
          })}

          {/* Archive CTA tile balancing the 3rd row in the 12-col grid */}
          <Link
            href={work.cta.href}
            className="md:col-span-12 lg:col-span-8 group flex flex-col justify-between p-6 md:p-8 bg-[#0B0C0E] border border-[#23262B] rounded-[10px] transition-all duration-200 hover:border-[#333840] hover:-translate-y-[2px] hover:shadow-[0_12px_40px_rgba(0,0,0,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#121417]"
          >
            <div className="flex items-center justify-between dossier-mono-label text-[var(--ink-50)]">
              <span>{work.kicker}</span>
              <span>ARCHIVE</span>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <p className="text-[20px] leading-[1.4] text-[#A8ACB3] max-w-[42ch]">
                {work.deck}
              </p>
              <span className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C97A46] shrink-0">
                <span>{work.cta.label}</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
