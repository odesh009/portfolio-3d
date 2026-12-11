import Link from 'next/link';
import { SiteContent } from '@/lib/siteContent';

interface SelectedWorkSectionProps {
  work: SiteContent['work'];
}

function WorkCover({ index }: { index: number }) {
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
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect
          x="72"
          y="56"
          width="496"
          height="288"
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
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
            <line x1="320" y1="200" x2={node.x} y2={node.y} stroke="var(--line-strong)" strokeWidth="1.25" />
            <circle
              cx={node.x}
              cy={node.y}
              r="14"
              fill="var(--ground)"
              stroke={i === 0 ? 'var(--copper)' : 'var(--line-strong)'}
              strokeWidth="1.5"
            />
            <circle
              cx={node.x}
              cy={node.y}
              r="3.5"
              fill={i === 0 ? 'var(--copper)' : i === 3 ? 'var(--green)' : 'var(--ink-50)'}
            />
          </g>
        ))}
        <rect x="262" y="160" width="116" height="80" fill="var(--ground)" stroke="var(--copper)" strokeWidth="1.5" />
        <line x1="282" y1="190" x2="358" y2="190" stroke="var(--ink)" strokeWidth="2" strokeOpacity="0.8" />
        <line x1="282" y1="208" x2="334" y2="208" stroke="var(--green)" strokeWidth="2" />
        <circle cx="354" cy="208" r="3" fill="var(--green)" />
      </svg>
    );
  }

  if (index === 1) {
    // Bitbucket MCP: Repo -> PR Diff -> MCP Bridge -> Agent Client
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        aria-hidden="true"
      >
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect x="76" y="138" width="136" height="124" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <line x1="96" y1="168" x2="176" y2="168" stroke="var(--blue)" strokeWidth="2.5" />
        <line x1="96" y1="194" x2="190" y2="194" stroke="var(--ink-50)" strokeWidth="2" />
        <line x1="96" y1="214" x2="164" y2="214" stroke="var(--ink-50)" strokeWidth="2" />
        <line x1="96" y1="234" x2="182" y2="234" stroke="var(--green)" strokeWidth="2" />

        <circle cx="320" cy="200" r="44" fill="var(--ground)" stroke="var(--copper)" strokeWidth="1.5" />
        <circle cx="320" cy="200" r="18" fill="var(--ground)" stroke="var(--green)" strokeWidth="1.5" />
        <circle cx="320" cy="200" r="4" fill="var(--green)" />

        <rect x="428" y="138" width="136" height="124" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <circle cx="452" cy="168" r="5" fill="var(--green)" />
        <line x1="468" y1="168" x2="540" y2="168" stroke="var(--ink)" strokeWidth="2" />
        <line x1="448" y1="198" x2="540" y2="198" stroke="var(--ink-50)" strokeWidth="2" />
        <line x1="448" y1="218" x2="520" y2="218" stroke="var(--copper)" strokeWidth="2" />

        <line x1="212" y1="200" x2="276" y2="200" stroke="var(--blue)" strokeWidth="1.5" />
        <line x1="364" y1="200" x2="428" y2="200" stroke="var(--copper)" strokeWidth="1.5" />
        <circle cx="244" cy="200" r="3" fill="var(--blue)" />
        <circle cx="396" cy="200" r="3" fill="var(--copper)" />
      </svg>
    );
  }

  if (index === 2) {
    // Hindsight: layered retention, recall and repair graph
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        aria-hidden="true"
      >
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect x="96" y="84" width="448" height="58" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.25" />
        <rect x="128" y="171" width="384" height="58" fill="var(--ground)" stroke="var(--copper)" strokeWidth="1.5" />
        <rect x="160" y="258" width="320" height="58" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.25" />
        <line x1="128" y1="113" x2="280" y2="113" stroke="var(--ink)" strokeWidth="2" strokeOpacity="0.8" />
        <line x1="160" y1="200" x2="360" y2="200" stroke="var(--copper)" strokeWidth="2" />
        <line x1="192" y1="287" x2="340" y2="287" stroke="var(--green)" strokeWidth="2" />
        <circle cx="512" cy="113" r="4" fill="var(--ink-50)" />
        <circle cx="480" cy="200" r="4" fill="var(--copper)" />
        <circle cx="448" cy="287" r="4" fill="var(--green)" />
        <path d="M320 142 V171 M320 229 V258" stroke="var(--copper)" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
    );
  }

  if (index === 3) {
    // Salesforce CPQ: layered pricing matrix
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        aria-hidden="true"
      >
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect x="96" y="96" width="136" height="208" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <rect x="256" y="132" width="128" height="136" fill="var(--ground)" stroke="var(--blue)" strokeWidth="1.5" />
        <rect x="408" y="96" width="136" height="208" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <line x1="232" y1="168" x2="256" y2="168" stroke="var(--blue)" strokeWidth="1.5" />
        <line x1="384" y1="200" x2="408" y2="200" stroke="var(--blue)" strokeWidth="1.5" />
        <line x1="120" y1="142" x2="206" y2="142" stroke="var(--ink-50)" strokeWidth="2" />
        <line x1="120" y1="170" x2="188" y2="170" stroke="var(--ink-50)" strokeWidth="2" />
        <line x1="432" y1="142" x2="518" y2="142" stroke="var(--ink-50)" strokeWidth="2" />
        <line x1="432" y1="170" x2="500" y2="170" stroke="var(--green)" strokeWidth="2" />
        <circle cx="288" cy="200" r="4" fill="var(--blue)" />
        <circle cx="320" cy="200" r="4" fill="var(--ink-50)" />
        <circle cx="352" cy="200" r="4" fill="var(--blue)" />
      </svg>
    );
  }

  if (index === 4) {
    // AWS migration: legacy estate to resilient cloud topology
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        aria-hidden="true"
      >
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect x="92" y="132" width="124" height="136" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="216" y1="200" x2="312" y2="200" stroke="var(--blue)" strokeWidth="1.5" />
        <path d="M302 192 L312 200 L302 208" stroke="var(--blue)" strokeWidth="1.5" />
        <rect x="336" y="88" width="212" height="224" fill="var(--ground)" stroke="var(--blue)" strokeWidth="1.5" />
        <rect x="364" y="118" width="72" height="68" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.25" />
        <rect x="448" y="118" width="72" height="68" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.25" />
        <rect x="364" y="212" width="156" height="68" fill="var(--ground)" stroke="var(--green)" strokeWidth="1.25" />
        <circle cx="400" cy="152" r="4" fill="var(--blue)" />
        <circle cx="484" cy="152" r="4" fill="var(--blue)" />
        <circle cx="442" cy="246" r="4" fill="var(--green)" />
      </svg>
    );
  }

  // Smart irrigation: field contour, soil probes, weather telemetry
  return (
    <svg
      viewBox="0 0 640 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      aria-hidden="true"
    >
      <path
        d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
        stroke="var(--line)"
        strokeWidth="1"
      />
      <path d="M64 260 Q 200 190 320 230 T 576 170" stroke="var(--line-strong)" strokeWidth="1.5" />
      <path d="M64 300 Q 220 240 340 275 T 576 225" stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="4 4" />
      <polyline points="140,120 260,180 380,120 500,200 320,270 260,180" stroke="var(--green)" strokeWidth="1.5" />
      {[
        { x: 140, y: 120 },
        { x: 260, y: 180 },
        { x: 380, y: 120 },
        { x: 500, y: 200 },
        { x: 320, y: 270 },
      ].map((pt, idx) => (
        <g key={idx}>
          <circle cx={pt.x} cy={pt.y} r="10" fill="var(--ground)" stroke="var(--line-strong)" strokeWidth="1.25" />
          <circle cx={pt.x} cy={pt.y} r="3.5" fill="var(--green)" />
        </g>
      ))}
    </svg>
  );
}

export function SelectedWorkSection({ work }: SelectedWorkSectionProps) {
  return (
    <section
      id="work"
      className="dossier-section bg-[var(--ground)] border-t border-[var(--line)]"
    >
      <div className="dossier-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="dossier-mono-label text-[var(--copper)]">{work.kicker}</p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
              {work.title}
            </h2>
          </div>
          <p className="text-[15px] leading-[1.55] text-[var(--ink-70)] max-w-[40ch]">
            {work.deck}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-10 mt-12">
          {work.items.map((item, idx) => (
            <Link
              key={item.title}
              href={item.href}
              className="md:col-span-6 lg:col-span-4 group flex flex-col transition-transform duration-200 hover:-translate-y-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-card)]">
                <WorkCover index={idx} />
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--line)] group-hover:border-[var(--line-strong)] transition-colors flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 dossier-mono-label text-[var(--ink-50)]">
                    <span>{item.category}</span>
                    <span className="tabular-nums">{item.year}</span>
                  </div>

                  <h3 className="mt-3 text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-[15px] leading-[1.55] text-[var(--ink-70)] line-clamp-2">
                    {item.line}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center">
                    {item.tech.map((tech, tIdx) => (
                      <span
                        key={tech}
                        className={`font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--ink-50)] ${
                          tIdx === 0 ? 'pr-2' : 'px-2 border-l border-[var(--line)]'
                        }`}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <span
                    aria-hidden="true"
                    className="font-mono text-sm text-[var(--ink-70)] group-hover:text-[var(--copper)] transition-all duration-200 group-hover:translate-x-1 shrink-0"
                  >
                    →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span className="dossier-mono-label text-[var(--ink-50)]">
            {work.kicker} / ARCHIVE
          </span>

          <Link
            href={work.cta.href}
            className="group inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--copper)] hover:text-[var(--ink)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            <span>{work.cta.label}</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
