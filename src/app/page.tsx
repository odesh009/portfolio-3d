'use client';

import { HeroSection } from '@/components/Hero/HeroSection';
import { Chapter } from '@/components/Chapter/Chapter';
import { motion } from 'framer-motion';
import { Chapter as ChapterType } from '@/types';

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
    <div className="scroll-snap-container">
      {/* Hero Section */}
      <section className="scroll-snap-section">
        <HeroSection />
      </section>

      {/* Chapters */}
      {chapters.map((chapter, index) => (
        <Chapter key={chapter.id} chapter={chapter} index={index} />
      ))}



      {/* Call to Action Section */}
      <section id="contact" data-nav-section="cta" className="scroll-snap-section relative flex items-center justify-center bg-gradient-to-b from-emerald-900/50 to-slate-950">
        <div className="container mx-auto px-6 text-center">
          <motion.h2
            className="text-4xl lg:text-5xl font-bold mb-6"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-slate-100">Ready to </span>
            <span className="gradient-text-reverse">Connect?</span>
          </motion.h2>
          <motion.p
            className="text-xl text-slate-400 max-w-2xl mx-auto mb-8"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Whether you want to discuss cloud architecture, explore AgriTech innovations, 
            or just say hello — I&apos;d love to hear from you.
          </motion.p>
          <motion.div
            className="flex flex-wrap gap-4 justify-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <motion.a
              href="/contact"
              className="px-8 py-3 rounded-full bg-gradient-to-r from-emerald-500 to-tech-blue-500 text-white font-semibold shadow-lg shadow-emerald-500/30"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Get in Touch
            </motion.a>
            <motion.a
              href="/blog"
              className="px-8 py-3 rounded-full glass-card text-slate-100 font-semibold border border-slate-700"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Read My Blog
            </motion.a>
          </motion.div>
          
          {/* Footer inside CTA */}
          <div className="mt-16 pt-8 border-t border-slate-800 text-slate-500">
            <p>© {new Date().getFullYear()} Om Deshmukh. Built with Next.js, Tailwind CSS, and Framer Motion.</p>
            <p className="mt-2 text-sm">From Circuits to Soil — Tech to Earth 🌾</p>
          </div>
        </div>
      </section>

    </div>
  );
}
