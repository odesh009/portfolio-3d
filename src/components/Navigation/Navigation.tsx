'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavItem } from '@/types';

const navItems: NavItem[] = [
  { label: 'Work', href: '/projects' },
  { label: 'Stack', href: '/#signal', heroLink: '#signal' },
  { label: 'Writing', href: '/blog' },
  { label: 'About', href: '/#about', heroLink: '#about' },
  { label: 'Contact', href: '/contact' },
];

// Section theme colors for nav contrast
const sectionNavColors: Record<string, {
  text: string;
  muted: string;
  hover: string;
  dot: string;
  dotHover: string;
}> = {
  'hero': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'signal': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'systems': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'cloud': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'ground': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'work': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'chapter-1': {
    text: 'text-slate-900',
    muted: 'text-slate-700',
    hover: 'hover:text-tech-blue-600',
    dot: 'bg-tech-blue-400',
    dotHover: 'hover:bg-tech-blue-600',
  },
  'chapter-2': {
    text: 'text-slate-900',
    muted: 'text-slate-700',
    hover: 'hover:text-amber-600',
    dot: 'bg-amber-400',
    dotHover: 'hover:bg-amber-600',
  },
  'chapter-3': {
    text: 'text-slate-900',
    muted: 'text-slate-700',
    hover: 'hover:text-teal-600',
    dot: 'bg-teal-400',
    dotHover: 'hover:bg-teal-600',
  },
  'chapter-4': {
    text: 'text-slate-900',
    muted: 'text-slate-700',
    hover: 'hover:text-emerald-600',
    dot: 'bg-emerald-400',
    dotHover: 'hover:bg-emerald-600',
  },
  'cta': {
    text: 'text-white',
    muted: 'text-slate-300',
    hover: 'hover:text-emerald-400',
    dot: 'bg-slate-500',
    dotHover: 'hover:bg-emerald-400',
  },
  'light': {
    text: 'text-slate-900',
    muted: 'text-slate-600',
    hover: 'hover:text-emerald-600',
    dot: 'bg-slate-400',
    dotHover: 'hover:bg-emerald-600',
  },
};

export function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentSection, setCurrentSection] = useState('hero');
  const pathname = usePathname();
  const isJourneyPage = pathname === '/';

  const handleScroll = useCallback(() => {
    setIsScrolled(window.scrollY > 50);
  }, []);

  useEffect(() => {
    // Set initial section for non-journey pages
    if (!isJourneyPage) {
      return;
    }

    // Set up IntersectionObserver for journey page sections
    const sections = document.querySelectorAll('[data-nav-section]');
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-nav-section');
            if (sectionId) {
              setCurrentSection(sectionId);
            }
          }
        });
      },
      {
        rootMargin: '-50% 0px -50% 0px', // Trigger when section is at center of viewport
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isJourneyPage, handleScroll]);

  // Get colors for current section
  const activeSection = isJourneyPage ? currentSection : 'light';
  const colors = sectionNavColors[activeSection] || sectionNavColors['light'];

  return (
    <>
      <motion.nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          isScrolled ? 'py-3' : 'py-5'
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex items-center justify-between">
          {/* Logo */}
          <Link href={isJourneyPage ? "#hero" : "/"} className="group flex items-center gap-3">
            <motion.div
              className="w-10 h-10 rounded-lg bg-gradient-to-br from-tech-blue-500 to-emerald-500 flex items-center justify-center font-bold text-white shadow-md"
              whileHover={{ scale: 1.1, rotate: 5 }}
              whileTap={{ scale: 0.95 }}
            >
              OM
            </motion.div>
            <span className={`hidden sm:block font-semibold transition-colors duration-500 ${colors.text} group-hover:text-emerald-500`}>
              Om&apos;s Journey
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={isJourneyPage && item.heroLink ? item.heroLink : item.href}
                className={`relative px-4 py-2 text-sm font-medium transition-colors duration-500 ${colors.muted} ${colors.hover} group`}
              >
                {item.label}
                <motion.span
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-tech-blue-500 to-emerald-500 group-hover:w-full transition-all duration-300"
                  layoutId="navUnderline"
                />
              </Link>
            ))}
          </div>

          {/* Section Progress Indicator - Only on Journey Page */}
          {isJourneyPage && (
            <div className="hidden md:flex items-center gap-2">
              {(['signal', 'systems', 'cloud', 'ground'] as const).map((secId) => (
                <motion.a
                  key={secId}
                  href={`#${secId}`}
                  className={`w-2 h-2 rounded-full transition-colors duration-500 ${colors.dot} ${colors.dotHover}`}
                  whileHover={{ scale: 1.5 }}
                  title={secId}
                />
              ))}
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            className={`md:hidden p-2 transition-colors duration-500 ${colors.muted} ${colors.hover}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <motion.div
              className="w-6 h-6 flex flex-col justify-center gap-1.5"
              animate={isMobileMenuOpen ? 'open' : 'closed'}
            >
              <motion.span
                className="w-full h-0.5 bg-current origin-center"
                variants={{
                  closed: { rotate: 0, y: 0 },
                  open: { rotate: 45, y: 4 },
                }}
              />
              <motion.span
                className="w-full h-0.5 bg-current"
                variants={{
                  closed: { opacity: 1 },
                  open: { opacity: 0 },
                }}
              />
              <motion.span
                className="w-full h-0.5 bg-current origin-center"
                variants={{
                  closed: { rotate: 0, y: 0 },
                  open: { rotate: -45, y: -4 },
                }}
              />
            </motion.div>
          </button>
        </div>
      </motion.nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            className="fixed inset-0 z-40 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-slate-950/95 backdrop-blur-lg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="relative h-full flex flex-col items-center justify-center gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              {navItems.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Link
                    href={isJourneyPage && item.heroLink ? item.heroLink : item.href}
                    className="text-2xl font-semibold text-slate-100 hover:text-emerald-400 transition-colors"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}

              {/* Section links in mobile - Only on Journey Page */}
              {isJourneyPage && (
                <div className="flex gap-4 mt-8">
                  {(['signal', 'systems', 'cloud', 'ground'] as const).map((secId, idx) => (
                    <a
                      key={secId}
                      href={`#${secId}`}
                      className="w-10 h-10 rounded-full bg-slate-800/50 backdrop-blur-sm flex items-center justify-center text-slate-300 hover:text-emerald-400 border border-slate-700 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {idx + 1}
                    </a>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
