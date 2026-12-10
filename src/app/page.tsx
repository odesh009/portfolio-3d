'use client';

import { HeroSection } from '@/components/Hero/HeroSection';
import { Chapter } from '@/components/Chapter/Chapter';
import { SceneProvider } from '@/context/SceneContext';
import { SceneHost } from '@/components/three/SceneHost';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Chapter as ChapterType } from '@/types';

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

// Chapter data
const chapters: ChapterType[] = [
  {
    id: 1,
    slug: 'the-foundation',
    title: 'The Foundation',
    subtitle: 'Where circuits sparked curiosity',
    description:
      'My journey began with a childhood fascination for how things work. Those early days of dismantling electronics and building computers laid the foundation for everything that followed. As a Hardware and Networking Engineer, I learned that every complex system is built on solid fundamentals.',
    themeColor: 'blue',
    outfit: 'hardware',
    backgroundPattern: 'circuit',
    skills: ['Hardware Design', 'Network Architecture', 'Troubleshooting', 'Server Management', 'CCNA', 'Linux'],
    timeline: '2009 - 2010',
  },
  {
    id: 2,
    slug: 'the-logic',
    title: 'The Logic',
    subtitle: 'Mastering the art of code',
    description:
      'The transition from hardware to software was natural. Java taught me the beauty of object-oriented thinking, the elegance of clean code, and the power of building scalable applications. Every semicolon, every class hierarchy was a step towards mastery.',
    themeColor: 'blue',
    outfit: 'java',
    backgroundPattern: 'circuit',
    skills: ['Java', 'Spring Boot', 'REST APIs', 'Microservices', 'Oracle DB', 'Git'],
    timeline: '2012 - 2015',
  },
  {
    id: 3,
    slug: 'the-cloud-architect',
    title: 'The Cloud Architect',
    subtitle: 'Building castles in the sky',
    description:
      'Cloud transformed how I think about systems. As a Salesforce Architect, I design solutions that scale to millions of users. AWS, Node.js, and AI became my tools for innovation. The cloud is not just infrastructure—it\'s a canvas for imagination.',
    themeColor: 'gradient',
    outfit: 'cloud',
    backgroundPattern: 'hybrid',
    skills: ['Salesforce', 'AWS', 'Node.js', 'Python', 'AI/ML', 'Solution Architecture', 'LWC'],
    timeline: '2015 - Present',
  },
  {
    id: 4,
    slug: 'the-harvest',
    title: 'The Harvest',
    subtitle: 'Where technology meets the earth',
    description:
      'The future lies in sustainable agriculture enhanced by technology. My vision is to bring modern AgriTech innovation to farmers worldwide. AI-driven precision agriculture, drone monitoring, and smart irrigation are not just concepts—they are the future I am building.',
    themeColor: 'emerald',
    outfit: 'farmer',
    backgroundPattern: 'leaf',
    skills: ['Precision Agriculture', 'IoT Sensors', 'Drone Technology', 'AI Analytics', 'Sustainable Farming', 'AgriTech'],
    timeline: 'The Future',
  },
];

export default function Home() {
  return (
    <SceneProvider>
      {/* Persistent full-viewport 3D canvas (home page only) */}
      <SceneHost />

      {/* Document flow sections sitting above the 3D world */}
      <div className="relative z-10">
        {/* Hero Section */}
        <section className="relative">
          <HeroSection />
        </section>

        {/* Chapters */}
        {chapters.map((chapter, index) => (
          <Chapter key={chapter.id} chapter={chapter} index={index} />
        ))}

        {/* Call to Action Section */}
        <section
          id="contact"
          data-nav-section="cta"
          className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-[#0F1A16]/95 to-[#07090A]"
        >
          <div className="container mx-auto px-6 py-24 text-center">
            <motion.h2
              className="text-4xl lg:text-5xl font-bold mb-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: EXPO_OUT }}
            >
              <span className="text-[#EDEFEA]">Ready to </span>
              <span className="text-[#3DDC84]">Connect?</span>
            </motion.h2>
            <motion.p
              className="text-xl text-[#EDEFEA]/70 max-w-2xl mx-auto mb-8"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: 0.1, ease: EXPO_OUT }}
            >
              Whether you want to discuss cloud architecture, explore AgriTech innovations,
              or just say hello — I&apos;d love to hear from you.
            </motion.p>
            <motion.div
              className="flex flex-wrap gap-4 justify-center"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: 0.2, ease: EXPO_OUT }}
            >
              <Link
                href="/contact"
                className="px-8 py-3 rounded-full bg-[#3DDC84] text-[#07090A] font-semibold transition-colors duration-500 hover:bg-[#E0A46A]"
              >
                Get in Touch
              </Link>
              <Link
                href="/blog"
                className="px-8 py-3 rounded-full bg-[#0F1A16]/80 text-[#EDEFEA] font-semibold border border-[#B87333]/40 hover:border-[#E0A46A] transition-colors duration-500"
              >
                Read My Blog
              </Link>
            </motion.div>

            {/* Footer inside CTA */}
            <div className="mt-16 pt-8 border-t border-[#EDEFEA]/10 text-[#EDEFEA]/50">
              <p>© {new Date().getFullYear()} Om Deshmukh. Built with Next.js, Tailwind CSS, and Framer Motion.</p>
              <p className="mt-2 text-sm">From Circuits to Soil — Tech to Earth 🌾</p>
            </div>
          </div>
        </section>
      </div>
    </SceneProvider>
  );
}
