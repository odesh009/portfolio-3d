'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { WorldStation } from '@/lib/worldContent';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

/**
 * Scroll-beat 3D overlay panel for stations 01-03 (desk, rack, bench).
 * Positioned to leave the 3D focal subject unobstructed.
 */
export function StationBeatSection({ station }: { station: WorldStation }) {
  // desk sits right so monitors (left-center) stay open; rack sits left so rack LEDs fill right third; bench sits right
  const alignRight = station.id === 'desk' || station.id === 'bench';

  return (
    <section
      id={station.anchor}
      data-nav-section={station.id}
      className="relative min-h-screen w-full flex items-center pt-[100px] pb-16 sm:pt-[112px] sm:pb-20 scroll-mt-[80px] pointer-events-none"
    >
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <motion.div
          className={`pointer-events-auto w-full max-w-[400px] rounded-xl border border-hairline bg-card-veil p-6 backdrop-blur-md shadow-[0_14px_40px_rgba(20,22,26,0.06)] ${
            alignRight ? 'lg:ml-auto' : 'lg:mr-auto'
          }`}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: EXPO_OUT }}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.16em] mb-4">
            <span className="text-copper font-semibold">{station.index}</span>
            <span className="text-hairline">/</span>
            <span className="text-ink">{station.label}</span>
            <span className="text-hairline">·</span>
            <span className="text-muted">{station.kicker}</span>
          </div>

          <h2 className="text-2xl sm:text-[1.85rem] font-semibold tracking-tight text-ink leading-[1.15] mb-4">
            {station.title}
          </h2>

          <div className="h-px w-full bg-hairline mb-4" />

          <p className="text-[15px] text-graphite leading-[1.6] mb-6">
            {station.body}
          </p>

          {station.items && station.items.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
              {station.items.map((item) => (
                <div
                  key={item.name}
                  className="rounded-lg border border-hairline bg-card px-3 py-2"
                >
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink font-semibold mb-1 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-graphite" />
                    <span>{item.name}</span>
                  </div>
                  <div className="text-[12px] text-muted leading-snug">
                    {item.detail}
                  </div>
                </div>
              ))}
            </div>
          )}

          {station.stats && station.stats.length > 0 && (
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-hairline">
              {station.stats.map((stat) => (
                <div key={stat.label}>
                  <div className="font-mono text-lg font-semibold text-ink tabular-nums">
                    {stat.value}
                  </div>
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted leading-snug mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {station.originLine && (
            <p className="mt-4 pt-4 border-t border-hairline font-mono text-[10.5px] tracking-[0.16em] leading-relaxed text-muted">
              {station.originLine}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}

/**
 * Normal light DOM sections below the scroll beats for stations 04-06
 * (wall, library, door). Phase B will connect these to their 3D camera flights.
 */
export function StationFlowSection({ station }: { station: WorldStation }) {
  return (
    <section
      id={station.anchor}
      data-nav-section={station.id}
      className="relative border-t border-hairline bg-paper py-20 sm:py-24 scroll-mt-[72px]"
    >
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.18em] mb-3">
          <span className="text-copper font-semibold">{station.index}</span>
          <span className="text-hairline">/</span>
          <span className="text-ink">{station.label}</span>
          <span className="text-hairline">·</span>
          <span className="text-muted">{station.kicker}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink leading-[1.12] mb-4">
              {station.title}
            </h2>
            <p className="text-base sm:text-[17px] text-graphite leading-[1.65]">
              {station.body}
            </p>

            {(station.id === 'wall' || station.id === 'door') && (
              <div className="mt-6 flex items-center gap-4 rounded-xl border border-hairline bg-card p-3.5 max-w-sm">
                <Image
                  src="/images/portrait/om-portrait-512.jpg"
                  alt="Om Deshmukh"
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-lg object-cover border border-hairline shrink-0"
                />
                <div className="font-mono text-[11px] leading-relaxed text-muted">
                  <div className="text-ink font-semibold uppercase tracking-[0.14em]">
                    Om Deshmukh
                  </div>
                  <div>AI · Salesforce · Cloud</div>
                  <div className="text-graphite">Pune, India</div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            {/* Wall: certs + testimonials */}
            {station.certs && station.certs.length > 0 && (
              <div className="mb-8">
                <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-3">
                  Salesforce Certifications ({station.certs.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {station.certs.map((cert) => (
                    <span
                      key={cert}
                      className="rounded-md border border-hairline bg-card px-3 py-1.5 font-mono text-[11px] text-ink"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {station.testimonials && station.testimonials.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {station.testimonials.map((t) => (
                  <blockquote
                    key={t.name}
                    className="rounded-xl border border-hairline bg-card p-4"
                  >
                    <p className="text-sm text-ink leading-relaxed mb-3">
                      &ldquo;{t.text}&rdquo;
                    </p>
                    <footer className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                      {t.name}
                    </footer>
                  </blockquote>
                ))}
              </div>
            )}

            {/* Library / Door links */}
            {station.links && station.links.length > 0 && (
              <div className="divide-y divide-hairline border-t border-b border-hairline">
                {station.links.map((link) => {
                  const isExternal = link.href.startsWith('http') || link.href.startsWith('mailto:');
                  if (isExternal) {
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        target={link.href.startsWith('http') ? '_blank' : undefined}
                        rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="flex items-center justify-between py-3.5 text-sm sm:text-base font-medium text-ink hover:text-copper transition-colors group"
                      >
                        <span>{link.label}</span>
                        <span className="font-mono text-xs text-muted group-hover:text-copper">
                          ↗
                        </span>
                      </a>
                    );
                  }
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="flex items-center justify-between py-3.5 text-sm sm:text-base font-medium text-ink hover:text-copper transition-colors group"
                    >
                      <span>{link.label}</span>
                      <span className="font-mono text-xs text-muted group-hover:text-copper">
                        →
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
