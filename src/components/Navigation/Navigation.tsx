'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavItem } from '@/types';
import { useNavScrollSnapshot } from '@/lib/scrollStore';

const homeNavItems: NavItem[] = [
  { label: 'Desk', href: '/#desk', heroLink: '#desk' },
  { label: 'Rack', href: '/#rack', heroLink: '#rack' },
  { label: 'Bench', href: '/#bench', heroLink: '#bench' },
  { label: 'Work', href: '/projects' },
  { label: 'Writing', href: '/blog' },
  { label: 'Contact', href: '/#contact', heroLink: '#contact' },
];

const subpageNavItems: NavItem[] = [
  { label: 'Work', href: '/projects' },
  { label: 'Writing', href: '/blog' },
  { label: 'Photos', href: '/photography' },
  { label: 'Contact', href: '/contact' },
];

export function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHomePage = pathname === '/';
  const { isScrolled } = useNavScrollSnapshot();
  const navItems = isHomePage ? homeNavItems : subpageNavItems;

  return (
    <>
      <motion.nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'py-2.5 bg-card-veil backdrop-blur-md border-b border-hairline'
            : 'py-4 bg-transparent border-b border-hairline/60'
        }`}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex items-center justify-between">
          {/* Logo */}
          <Link href={isHomePage ? '#hero' : '/'} className="group flex items-center gap-3">
            {isHomePage ? (
              <>
                <div className="w-8 h-8 rounded-md bg-ink border border-ink flex items-center justify-center font-mono text-xs font-semibold tracking-wider text-paper transition-colors group-hover:bg-copper group-hover:border-copper">
                  OM
                </div>
                <span className="hidden sm:block font-mono text-[10.5px] uppercase tracking-[0.16em] font-medium text-ink group-hover:text-copper transition-colors">
                  OM DESHMUKH
                </span>
              </>
            ) : (
              <>
                <motion.div
                  className="w-10 h-10 rounded-lg bg-ink border border-ink flex items-center justify-center font-bold text-paper shadow-md transition-colors group-hover:bg-copper group-hover:border-copper"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  OM
                </motion.div>
                <span className="hidden sm:block font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.18em] font-medium text-ink group-hover:text-copper transition-colors">
                  OM DESHMUKH
                </span>
              </>
            )}
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = !isHomePage && (pathname === item.href || pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={isHomePage && item.heroLink ? item.heroLink : item.href}
                  className={`relative px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors group ${
                    isActive ? 'text-copper' : 'text-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute bottom-0 left-3.5 right-3.5 h-px bg-copper transition-transform origin-left duration-200 ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 transition-colors text-ink hover:text-copper"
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
              className="absolute inset-0 backdrop-blur-lg bg-paper/95"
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
              {navItems.map((item, idx) => {
                const isActive = !isHomePage && (pathname === item.href || pathname.startsWith(`${item.href}/`));
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: idx * 0.06 }}
                  >
                    <Link
                      href={isHomePage && item.heroLink ? item.heroLink : item.href}
                      className={`font-mono text-lg uppercase tracking-[0.18em] transition-colors ${
                        isActive ? 'text-copper' : 'text-ink hover:text-copper'
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
