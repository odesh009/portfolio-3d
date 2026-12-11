import { SiteContent } from '@/lib/siteContent';

interface StackSectionProps {
  stack: SiteContent['stack'];
}

export function StackSection({ stack }: StackSectionProps) {
  return (
    <section
      id="stack"
      className="dossier-section bg-[var(--surface)] border-t border-b border-[var(--line)]"
    >
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4">
            <p className="dossier-mono-label text-[var(--copper)]">{stack.kicker}</p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
              {stack.title}
            </h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
            {stack.groups.map((group) => (
              <div key={group.name} className="border-t border-[var(--line)] pt-5">
                <h3 className="dossier-mono-label text-[var(--ink-50)]">
                  {group.name}
                </h3>
                <ul className="mt-4 flex flex-wrap items-center gap-y-2">
                  {group.items.map((item, idx) => (
                    <li
                      key={item}
                      className={`font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--ink-50)] ${
                        idx === 0 ? 'pr-2' : 'px-2 border-l border-[var(--line)]'
                      }`}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
