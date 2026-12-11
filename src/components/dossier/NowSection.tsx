import fs from 'node:fs';
import path from 'node:path';
import { SiteContent } from '@/lib/siteContent';
import { NowPortrait } from './NowPortrait';

interface NowSectionProps {
  now: SiteContent['now'];
}

function resolveCutoutPath(portraitCutout: string | null): string | null {
  if (!portraitCutout) return null;
  if (portraitCutout.startsWith('/')) {
    const publicFile = path.join(
      process.cwd(),
      'public',
      portraitCutout.replace(/^\/+/, '')
    );
    if (!fs.existsSync(publicFile)) return null;
  }
  return portraitCutout;
}

export function NowSection({ now }: NowSectionProps) {
  const cutoutSrc = resolveCutoutPath(now.portraitCutout);

  return (
    <section id="now" className="dossier-section bg-[var(--ground)]">
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
          <NowPortrait cutoutSrc={cutoutSrc} caption={now.portraitCaption} />

          <div className="relative pt-2 lg:z-[2] lg:col-start-6 lg:col-span-7 lg:row-start-1 lg:pl-28 [text-shadow:none]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-20 lg:block"
              style={{
                background:
                  'radial-gradient(120% 90% at 0% 40%, var(--ground) 0%, transparent 70%)',
              }}
            />
            <div className="relative z-10">
              <p className="dossier-mono-label text-[var(--copper)]">
                {now.kicker}
              </p>
              <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
                {now.title}
              </h2>
              <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[52ch]">
                {now.body}
              </p>

              <dl className="mt-8 border-t border-[var(--line)]">
                {now.status.map((row) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 py-5 border-b border-[var(--line)] items-baseline"
                  >
                    <dt className="sm:col-span-3 dossier-mono-label text-[var(--ink-50)]">
                      {row.key}
                    </dt>
                    <dd className="sm:col-span-9 text-[17px] leading-[1.5] text-[var(--ink)]">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
