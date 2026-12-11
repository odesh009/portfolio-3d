'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { WorkTeaserContent } from '@/lib/homeContent';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function WorkTeaser({ work }: { work: WorkTeaserContent }) {
  return (
    <section
      id="work"
      data-nav-section="work"
      className="relative border-t border-[#EDEFEA]/10 bg-[#07090A]/92 py-24 sm:py-32"
    >
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <motion.div
          className="max-w-2xl"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: EXPO_OUT }}
        >
          <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#E0A46A] mb-3">
            {work.kicker}
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#EDEFEA] mb-4">
            {work.title}
          </h2>
          <p className="text-base sm:text-lg text-[#EDEFEA]/72 leading-relaxed mb-8">
            {work.body}
          </p>
          <Link
            href={work.cta.href}
            className="inline-flex items-center gap-2 rounded-full bg-[#3DDC84] px-7 py-3 text-sm sm:text-base font-semibold text-[#07090A] transition-colors duration-300 hover:bg-[#E0A46A]"
          >
            <span>{work.cta.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </motion.div>

        <div className="mt-20 pt-8 border-t border-[#EDEFEA]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 font-mono text-xs text-[#EDEFEA]/45">
          <span>© {new Date().getFullYear()} Om Deshmukh</span>
          <span>PUNE · IN</span>
        </div>
      </div>
    </section>
  );
}
