'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { HomeSection } from '@/lib/homeContent';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function SpineSection({
  section,
  index,
}: {
  section: HomeSection;
  index: number;
}) {
  const alignRight = index % 2 === 1;

  return (
    <section
      id={section.id}
      data-nav-section={section.id}
      className="relative min-h-screen w-full flex items-center pt-[108px] pb-16 sm:pt-[116px] sm:pb-20 scroll-mt-[88px]"
    >
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <motion.div
          className={`w-full max-w-[520px] rounded-xl border border-[#EDEFEA]/12 bg-[#07090A]/86 p-6 sm:p-7 md:p-8 ${
            alignRight ? 'lg:ml-auto' : 'lg:mr-auto'
          }`}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.72, ease: EXPO_OUT }}
        >
          {/* Mono index + label + kicker */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.18em] mb-3.5">
            <span className="text-[#3DDC84]">{section.index}</span>
            <span className="text-[#EDEFEA]/30">/</span>
            <span className="text-[#EDEFEA]/85">{section.label}</span>
            <span className="text-[#EDEFEA]/25">·</span>
            <span className="text-[#E0A46A]/85">{section.kicker}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-[2.15rem] font-semibold tracking-tight text-[#EDEFEA] leading-[1.14] mb-4">
            {section.title}
          </h2>

          <div className="h-px w-full bg-[#EDEFEA]/12 mb-4" />

          <p className="text-[16px] sm:text-[17px] text-[#EDEFEA]/78 leading-[1.65] mb-5">
            {section.body}
          </p>

          {/* Grouped stack readouts (signal) */}
          {section.groups && section.groups.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              {section.groups.map((group) => (
                <div
                  key={group.name}
                  className="rounded-lg border border-[#EDEFEA]/10 bg-[#0F1A16]/55 p-3"
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E0A46A] mb-1.5">
                    {group.name}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <span
                        key={item}
                        className="rounded border border-[#EDEFEA]/12 bg-[#07090A]/70 px-2 py-0.5 font-mono text-[11px] text-[#EDEFEA]/85"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bullet points (systems, ground) */}
          {section.points && section.points.length > 0 && (
            <ul className="space-y-2.5 mb-5">
              {section.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-[15px] sm:text-[16px] text-[#EDEFEA]/82 leading-[1.6]"
                >
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3DDC84]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Key/value stats strip */}
          {section.stats && section.stats.length > 0 && (
            <div
              className={`grid gap-4 pt-4 border-t border-[#EDEFEA]/12 ${
                section.stats.length >= 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-3'
              }`}
            >
              {section.stats.map((stat) => (
                <div key={stat.label}>
                  <div className="font-mono text-lg sm:text-xl font-semibold text-[#EDEFEA] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="font-mono text-[11px] text-[#EDEFEA]/58 leading-snug mt-0.5">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* External / project links (systems) */}
          {section.links && section.links.length > 0 && (
            <div className="flex flex-wrap gap-2.5 mt-5 pt-4 border-t border-[#EDEFEA]/12">
              {section.links.map((link) => {
                const isExternal = link.href.startsWith('http');
                if (isExternal) {
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3DDC84]/30 bg-[#0F1A16]/75 px-3.5 py-1.5 font-mono text-[11px] sm:text-xs text-[#EDEFEA]/90 hover:border-[#3DDC84] hover:text-[#3DDC84] transition-colors duration-300"
                    >
                      <span>{link.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  );
                }
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3DDC84]/30 bg-[#0F1A16]/75 px-3.5 py-1.5 font-mono text-[11px] sm:text-xs text-[#EDEFEA]/90 hover:border-[#3DDC84] hover:text-[#3DDC84] transition-colors duration-300"
                  >
                    <span>{link.label}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
