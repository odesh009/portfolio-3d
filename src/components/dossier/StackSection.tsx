import { SiteContent } from '@/lib/siteContent';

interface StackSectionProps {
  stack: SiteContent['stack'];
}

export function StackSection({ stack }: StackSectionProps) {
  return (
    <section
      id="stack"
      className="dossier-section bg-[#121417] border-t border-b border-[#23262B]"
    >
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4">
            <p className="dossier-mono-label text-[#C97A46]">{stack.kicker}</p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]">
              {stack.title}
            </h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
            {stack.groups.map((group) => (
              <div key={group.name} className="border-t border-[#23262B] pt-5">
                <h3 className="dossier-mono-label text-[var(--ink-50)]">
                  {group.name}
                </h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#ECEDEF] border border-[#23262B] hover:border-[#333840] transition-colors"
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
