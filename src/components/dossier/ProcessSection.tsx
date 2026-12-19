import { SiteContent } from '@/lib/siteContent';

interface ProcessSectionProps {
  process: SiteContent['process'];
}

function ProcessDiagram({ index }: { index: string }) {
  if (index === '01') {
    // Constraint box
    return (
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="14" y="14" width="92" height="92" stroke="#1E3A5F" strokeWidth="1" />
        <rect x="28" y="28" width="64" height="64" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="3 3" />
        <rect x="42" y="42" width="36" height="36" fill="#071022" stroke="#E6F4FF" strokeWidth="1.25" />
        {/* Corner lock ticks */}
        <path d="M24 28 H32 M28 24 V32" stroke="#22D3EE" strokeWidth="1.5" />
        <path d="M88 92 H96 M92 88 V96" stroke="#22D3EE" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="3" fill="#34D399" />
      </svg>
    );
  }

  if (index === '02') {
    // Boundary line
    return (
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="14" y="34" width="32" height="52" stroke="#1E3A5F" strokeWidth="1.25" />
        <rect x="74" y="34" width="32" height="52" stroke="#1E3A5F" strokeWidth="1.25" />
        <line x1="60" y1="14" x2="60" y2="106" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="46" y1="48" x2="74" y2="48" stroke="#60A5FA" strokeWidth="1.5" />
        <line x1="46" y1="72" x2="74" y2="72" stroke="#34D399" strokeWidth="1.5" />
        <circle cx="60" cy="48" r="3.5" fill="#030712" stroke="#60A5FA" strokeWidth="1.5" />
        <circle cx="60" cy="72" r="3.5" fill="#030712" stroke="#34D399" strokeWidth="1.5" />
      </svg>
    );
  }

  if (index === '03') {
    // Failure fork
    return (
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line x1="16" y1="60" x2="52" y2="60" stroke="#E6F4FF" strokeWidth="1.5" />
        <path d="M52 60 L72 34 H100" stroke="#34D399" strokeWidth="1.5" />
        <path d="M52 60 L72 86 H100" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="52" cy="60" r="4" fill="#030712" stroke="#E6F4FF" strokeWidth="1.5" />
        <circle cx="100" cy="34" r="4" fill="#34D399" />
        <rect x="96" y="82" width="8" height="8" fill="#22D3EE" />
        <line x1="78" y1="86" x2="78" y2="102" stroke="#1E3A5F" strokeWidth="1" />
        <line x1="78" y1="102" x2="34" y2="102" stroke="#1E3A5F" strokeWidth="1" />
        <line x1="34" y1="102" x2="34" y2="66" stroke="#1E3A5F" strokeWidth="1" />
      </svg>
    );
  }

  // 04: Handover arrow
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="16" y="42" width="32" height="36" stroke="#1E3A5F" strokeWidth="1.25" />
      <rect x="74" y="34" width="32" height="52" fill="#071022" stroke="#E6F4FF" strokeWidth="1.25" />
      <line x1="82" y1="48" x2="98" y2="48" stroke="#34D399" strokeWidth="1.5" />
      <line x1="82" y1="58" x2="98" y2="58" stroke="#5B7FA1" strokeWidth="1.5" />
      <line x1="82" y1="68" x2="92" y2="68" stroke="#5B7FA1" strokeWidth="1.5" />
      <line x1="48" y1="60" x2="68" y2="60" stroke="#22D3EE" strokeWidth="1.5" />
      <path d="M62 54 L69 60 L62 66" stroke="#22D3EE" strokeWidth="1.5" />
    </svg>
  );
}

export function ProcessSection({ process }: ProcessSectionProps) {
  return (
    <section id="process" className="dossier-section bg-[var(--ground)]">
      <div className="dossier-container">
        <div>
          <p className="dossier-mono-label text-[var(--cyan)]">{process.kicker}</p>
          <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
            {process.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          {process.steps.map((step) => (
            <div
              key={step.index}
              className="border-t border-[var(--line)] pt-6 flex flex-col"
            >
              <span className="process-numeral font-semibold">
                {step.index}
              </span>

              <div className="my-6">
                <ProcessDiagram index={step.index} />
              </div>

              <h3 className="text-[20px] leading-[1.25] font-medium tracking-[-0.01em] text-[#ECEDEF]">
                {step.title}
              </h3>

              <p className="mt-2.5 text-[15px] leading-[1.6] text-[#A8ACB3]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
