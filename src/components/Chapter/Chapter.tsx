'use client';

import React from 'react';
import { motion, useInView } from 'framer-motion';
import { useRef, ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Chapter as ChapterType } from '@/types';

// Asset mapping by chapter ID - using public folder paths
const chapterAssets: Record<number, {
  character: string;
  illustration: string;
}> = {
  1: { 
    character: '/images/chapter1-character.png', 
    illustration: '/images/chapter1-illustration.png' 
  },
  2: { 
    character: '/images/chapter2-character.png', 
    illustration: '/images/chapter2-illustration.png' 
  },
  3: { 
    character: '/images/chapter3-character.png', 
    illustration: '/images/chapter3-illustration.png' 
  },
  4: { 
    character: '/images/chapter4-character.png', 
    illustration: '/images/chapter4-illustration.png' 
  },
};

interface ChapterProps {
  chapter: ChapterType;
  children?: ReactNode;
  index: number;
}

// Chapter 1: Hardware/Circuit - Tech Blueprint Style
function Chapter1Background() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base - Light blueprint paper */}
      <div className="absolute inset-0 bg-gradient-to-br from-stone-50 via-[var(--copper-soft)]/20 to-stone-100" />
      
      {/* Grid lines like blueprint paper */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="blueprint-grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--hairline)" strokeWidth="0.5" />
          </pattern>
          <pattern id="blueprint-grid-large" x="0" y="0" width="200" height="200" patternUnits="userSpaceOnUse">
            <path d="M 200 0 L 0 0 0 200" fill="none" stroke="var(--muted)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#blueprint-grid)" />
        <rect width="100%" height="100%" fill="url(#blueprint-grid-large)" />
      </svg>

      {/* Circuit artwork elements */}
      <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
        {/* Main circuit paths */}
        <g stroke="var(--hairline)" fill="none" strokeWidth="2">
          {/* Left side circuit tree */}
          <path d="M0 200 H150 V350 H250" strokeDasharray="8,4" />
          <path d="M150 200 V100 H300" />
          <path d="M250 350 H350 V500 H200" />
          <circle cx="150" cy="200" r="8" fill="var(--muted)" />
          <circle cx="250" cy="350" r="6" fill="var(--muted)" />
          <circle cx="300" cy="100" r="5" fill="var(--muted)" />
          
          {/* Center top decorative circuit */}
          <path d="M800 0 V80 H950 V150" />
          <path d="M950 80 H1100 V0" />
          <rect x="930" y="60" width="40" height="40" rx="4" fill="none" stroke="var(--copper)" strokeWidth="2" />
          <circle cx="950" cy="80" r="4" fill="var(--copper)" />
          
          {/* Right side flowing circuit */}
          <path d="M1920 400 H1750 V550 H1600 V700" strokeDasharray="12,6" />
          <path d="M1750 550 H1850 V700 H1920" />
          <circle cx="1750" cy="550" r="8" fill="var(--muted)" />
          <circle cx="1600" cy="700" r="6" fill="var(--muted)" />
          
          {/* Bottom decorative elements */}
          <path d="M400 1080 V950 H550 V850" />
          <path d="M550 950 H700 V1080" />
          <rect x="520" y="830" width="60" height="40" rx="4" />
        </g>
        
        {/* Chip/processor illustrations */}
        <g fill="none" stroke="var(--muted)" strokeWidth="1.5">
          <rect x="100" y="600" width="80" height="60" rx="6" />
          <line x1="80" y1="615" x2="100" y2="615" />
          <line x1="80" y1="630" x2="100" y2="630" />
          <line x1="80" y1="645" x2="100" y2="645" />
          <line x1="180" y1="615" x2="200" y2="615" />
          <line x1="180" y1="630" x2="200" y2="630" />
          <line x1="180" y1="645" x2="200" y2="645" />
          
          <rect x="1700" y="200" width="100" height="80" rx="8" />
          <line x1="1680" y1="220" x2="1700" y2="220" />
          <line x1="1680" y1="240" x2="1700" y2="240" />
          <line x1="1680" y1="260" x2="1700" y2="260" />
          <line x1="1800" y1="220" x2="1820" y2="220" />
          <line x1="1800" y1="240" x2="1820" y2="240" />
          <line x1="1800" y1="260" x2="1820" y2="260" />
        </g>
      </svg>
      
      {/* Floating animated elements */}
      <motion.div
        className="absolute top-[15%] left-[8%] w-4 h-4 rounded-full bg-[var(--copper-soft)]/40"
        animate={{ scale: [1, 1.5, 1], opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <motion.div
        className="absolute top-[60%] right-[12%] w-3 h-3 rounded-full bg-[var(--muted)]/30"
        animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
      />
    </div>
  );
}

// Chapter 2: Java/Code - Developer Workspace Style
function Chapter2Background() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base - Warm paper/notebook feel */}
      <div className="absolute inset-0 bg-gradient-to-br from-stone-50 via-[var(--copper-soft)]/25 to-stone-100" />
      
      {/* Notebook lines pattern */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="notebook-lines" x="0" y="0" width="100" height="28" patternUnits="userSpaceOnUse">
            <line x1="0" y1="27" x2="100" y2="27" stroke="var(--hairline)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#notebook-lines)" />
      </svg>

      {/* Code art elements */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.18]" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="codeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--muted)" />
            <stop offset="100%" stopColor="var(--hairline)" />
          </linearGradient>
        </defs>
        
        {/* Large decorative braces */}
        <text x="50" y="300" fill="url(#codeGrad)" fontSize="180" fontFamily="monospace" opacity="0.4">{'{'}</text>
        <text x="1750" y="900" fill="url(#codeGrad)" fontSize="180" fontFamily="monospace" opacity="0.4">{'}'}</text>
        
        {/* Code block representations */}
        <g fill="var(--muted)">
          {/* Top left code block */}
          <rect x="200" y="100" width="180" height="8" rx="4" opacity="0.6" />
          <rect x="220" y="120" width="140" height="6" rx="3" opacity="0.4" />
          <rect x="220" y="136" width="100" height="6" rx="3" opacity="0.3" />
          <rect x="240" y="152" width="120" height="6" rx="3" opacity="0.4" />
          <rect x="220" y="168" width="80" height="6" rx="3" opacity="0.3" />
          
          {/* Bottom right code block */}
          <rect x="1500" y="700" width="200" height="8" rx="4" opacity="0.5" />
          <rect x="1520" y="720" width="160" height="6" rx="3" opacity="0.4" />
          <rect x="1540" y="736" width="140" height="6" rx="3" opacity="0.3" />
          <rect x="1520" y="752" width="100" height="6" rx="3" opacity="0.35" />
          
          {/* Scattered brackets */}
          <text x="1600" y="200" fontSize="60" fontFamily="monospace" opacity="0.3">( )</text>
          <text x="100" y="800" fontSize="50" fontFamily="monospace" opacity="0.25">;</text>
          <text x="1800" y="500" fontSize="40" fontFamily="monospace" opacity="0.2">=&gt;</text>
        </g>
        
        {/* Coffee cup illustration */}
        <g transform="translate(1650, 850)" stroke="var(--copper)" strokeWidth="2" fill="none" opacity="0.3">
          <ellipse cx="30" cy="10" rx="25" ry="8" />
          <path d="M5 10 L8 50 Q30 60 52 50 L55 10" />
          <path d="M55 20 Q75 25 70 40 Q65 55 55 45" />
          {/* Steam */}
          <path d="M20 0 Q25 -15 20 -25" strokeWidth="1.5" />
          <path d="M35 -5 Q40 -20 35 -30" strokeWidth="1.5" />
        </g>
      </svg>
      
      {/* Floating code symbols */}
      <motion.div
        className="absolute top-[20%] right-[15%] text-5xl text-[var(--muted)]/20 font-mono"
        animate={{ y: [0, -10, 0], rotate: [0, 5, 0] }}
        transition={{ duration: 6, repeat: Infinity }}
      >
        {'{ }'}
      </motion.div>
      <motion.div
        className="absolute bottom-[25%] left-[10%] text-4xl text-[var(--copper)]/20 font-mono"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 4, repeat: Infinity, delay: 1 }}
      >
        ( );
      </motion.div>
    </div>
  );
}

// Chapter 3: Cloud Architecture - Ethereal Network Style
function Chapter3Background() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base - Sky gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-stone-50 via-[var(--copper-soft)]/20 to-stone-100" />
      
      {/* Subtle dot grid */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dot-grid" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
            <circle cx="15" cy="15" r="1" fill="var(--muted)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dot-grid)" />
      </svg>

      {/* Cloud and network artwork */}
      <svg className="absolute inset-0 w-full h-full opacity-25" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
        {/* Large decorative clouds */}
        <g fill="none" stroke="var(--hairline)" strokeWidth="2">
          {/* Top left cloud */}
          <path d="M80 180 Q50 180 50 150 Q50 110 90 110 Q100 80 140 90 Q180 75 200 110 Q240 110 240 150 Q240 180 200 180 Z" />
          
          {/* Top right cloud */}
          <path d="M1650 120 Q1610 120 1610 80 Q1610 40 1660 40 Q1680 10 1730 25 Q1780 5 1810 50 Q1860 50 1860 90 Q1860 120 1810 120 Z" />
          
          {/* Bottom cloud */}
          <path d="M1400 950 Q1350 950 1350 900 Q1350 850 1410 850 Q1430 810 1490 830 Q1550 810 1590 860 Q1650 860 1650 910 Q1650 950 1590 950 Z" />
        </g>
        
        {/* Network nodes and connections */}
        <g>
          {/* Central network hub */}
          <circle cx="960" cy="200" r="15" fill="var(--copper)" opacity="0.4" />
          <circle cx="960" cy="200" r="25" fill="none" stroke="var(--copper)" strokeWidth="1" opacity="0.3" />
          
          {/* Connected nodes */}
          <circle cx="750" cy="350" r="10" fill="var(--muted)" opacity="0.35" />
          <circle cx="1170" cy="320" r="12" fill="var(--muted)" opacity="0.35" />
          <circle cx="850" cy="500" r="8" fill="var(--muted)" opacity="0.3" />
          <circle cx="1100" cy="480" r="10" fill="var(--muted)" opacity="0.35" />
          
          {/* Connection lines */}
          <line x1="960" y1="200" x2="750" y2="350" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="8,4" opacity="0.3" />
          <line x1="960" y1="200" x2="1170" y2="320" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="8,4" opacity="0.3" />
          <line x1="750" y1="350" x2="850" y2="500" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="6,3" opacity="0.25" />
          <line x1="1170" y1="320" x2="1100" y2="480" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="6,3" opacity="0.25" />
          <line x1="850" y1="500" x2="1100" y2="480" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="6,3" opacity="0.2" />
          
          {/* Edge nodes */}
          <circle cx="200" cy="600" r="8" fill="var(--muted)" opacity="0.25" />
          <circle cx="1750" cy="550" r="10" fill="var(--muted)" opacity="0.25" />
          <line x1="200" y1="600" x2="750" y2="350" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="10,5" opacity="0.15" />
          <line x1="1750" y1="550" x2="1170" y2="320" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="10,5" opacity="0.15" />
        </g>
        
        {/* API/Data flow arrows */}
        <g fill="var(--muted)" opacity="0.2">
          <path d="M300 800 L350 780 L350 790 L450 790 L450 810 L350 810 L350 820 Z" />
          <path d="M1500 250 L1550 230 L1550 240 L1650 240 L1650 260 L1550 260 L1550 270 Z" />
        </g>
      </svg>
      
      {/* Floating cloud blobs */}
      <motion.div
        className="absolute top-[10%] left-[20%] w-40 h-20 bg-gradient-to-r from-[var(--copper-soft)]/20 to-stone-200/20 rounded-full blur-2xl"
        animate={{ x: [0, 30, 0], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 12, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-[20%] right-[15%] w-32 h-16 bg-gradient-to-r from-[var(--copper-soft)]/20 to-stone-200/20 rounded-full blur-2xl"
        animate={{ x: [0, -20, 0], opacity: [0.25, 0.45, 0.25] }}
        transition={{ duration: 10, repeat: Infinity, delay: 2 }}
      />
    </div>
  );
}

// Chapter 4: Smart Farming - Organic Nature Style
function Chapter4Background() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base - Natural green gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-stone-50 via-[var(--copper-soft)]/20 to-stone-100" />
      
      {/* Organic texture pattern */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.08]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="organic-dots" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="2" fill="var(--muted)" />
            <circle cx="40" cy="35" r="1.5" fill="var(--muted)" />
            <circle cx="25" cy="50" r="1" fill="var(--muted)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#organic-dots)" />
      </svg>

      {/* Nature and farm artwork */}
      <svg className="absolute inset-0 w-full h-full opacity-25" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
        {/* Decorative leaves - top left corner */}
        <g fill="none" stroke="var(--hairline)" strokeWidth="2">
          <path d="M50 200 Q120 150 150 200 Q120 250 50 200" />
          <path d="M50 200 L100 200" strokeWidth="1" />
          <path d="M30 280 Q90 240 120 280 Q90 320 30 280" />
          <path d="M30 280 L75 280" strokeWidth="1" />
          
          {/* Top right leaves */}
          <path d="M1800 150 Q1860 100 1890 150 Q1860 200 1800 150" />
          <path d="M1800 150 L1845 150" strokeWidth="1" />
          <path d="M1750 80 Q1810 40 1840 80 Q1810 120 1750 80" />
          <path d="M1750 80 L1795 80" strokeWidth="1" />
        </g>
        
        {/* Wheat/crop stalks */}
        <g stroke="var(--muted)" strokeWidth="1.5" fill="none">
          {/* Left field */}
          <path d="M100 1080 L100 950" />
          <ellipse cx="100" cy="940" rx="6" ry="15" />
          <ellipse cx="92" cy="960" rx="5" ry="12" />
          <ellipse cx="108" cy="960" rx="5" ry="12" />
          
          <path d="M150 1080 L150 970" />
          <ellipse cx="150" cy="960" rx="6" ry="15" />
          <ellipse cx="142" cy="978" rx="5" ry="12" />
          <ellipse cx="158" cy="978" rx="5" ry="12" />
          
          <path d="M200 1080 L200 940" />
          <ellipse cx="200" cy="930" rx="6" ry="15" />
          <ellipse cx="192" cy="950" rx="5" ry="12" />
          <ellipse cx="208" cy="950" rx="5" ry="12" />
          
          {/* Right field */}
          <path d="M1750 1080 L1750 960" />
          <ellipse cx="1750" cy="950" rx="6" ry="15" />
          <ellipse cx="1742" cy="968" rx="5" ry="12" />
          <ellipse cx="1758" cy="968" rx="5" ry="12" />
          
          <path d="M1820 1080 L1820 930" />
          <ellipse cx="1820" cy="920" rx="6" ry="15" />
          <ellipse cx="1812" cy="940" rx="5" ry="12" />
          <ellipse cx="1828" cy="940" rx="5" ry="12" />
        </g>
        
        {/* Drone illustration */}
        <g transform="translate(1650, 300)" stroke="var(--copper)" strokeWidth="2" fill="none" opacity="0.4">
          <ellipse cx="0" cy="0" rx="20" ry="10" />
          <line x1="-30" y1="-15" x2="-20" y2="0" />
          <line x1="30" y1="-15" x2="20" y2="0" />
          <line x1="-30" y1="15" x2="-20" y2="0" />
          <line x1="30" y1="15" x2="20" y2="0" />
          <circle cx="-30" cy="-15" r="8" />
          <circle cx="30" cy="-15" r="8" />
          <circle cx="-30" cy="15" r="8" />
          <circle cx="30" cy="15" r="8" />
        </g>
        
        {/* IoT sensor nodes */}
        <g>
          <circle cx="300" cy="800" r="6" fill="var(--muted)" opacity="0.3" />
          <circle cx="300" cy="800" r="12" fill="none" stroke="var(--hairline)" strokeWidth="1" opacity="0.2" />
          <circle cx="500" cy="850" r="5" fill="var(--muted)" opacity="0.25" />
          <circle cx="500" cy="850" r="10" fill="none" stroke="var(--hairline)" strokeWidth="1" opacity="0.2" />
          <circle cx="1600" cy="750" r="6" fill="var(--muted)" opacity="0.3" />
          <circle cx="1600" cy="750" r="12" fill="none" stroke="var(--hairline)" strokeWidth="1" opacity="0.2" />
          
          {/* Signal waves */}
          <path d="M300 780 Q320 770 340 780" fill="none" stroke="var(--hairline)" strokeWidth="1" opacity="0.2" />
          <path d="M295 765 Q320 750 345 765" fill="none" stroke="var(--hairline)" strokeWidth="1" opacity="0.15" />
        </g>
        
        {/* Flowing vine decoration */}
        <path d="M0 500 Q100 480 150 520 Q200 560 300 540 Q400 520 450 560" 
              fill="none" stroke="var(--hairline)" strokeWidth="2" opacity="0.2" />
        <path d="M1920 600 Q1820 580 1770 620 Q1720 660 1620 640 Q1520 620 1470 660" 
              fill="none" stroke="var(--hairline)" strokeWidth="2" opacity="0.2" />
      </svg>
      
      {/* Floating organic elements */}
      <motion.div
        className="absolute top-[15%] right-[25%] w-5 h-5 rounded-full bg-[var(--copper-soft)]/30"
        animate={{ y: [0, -15, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 5, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-[30%] left-[20%] w-4 h-4 rounded-full bg-[var(--muted)]/25"
        animate={{ y: [0, 10, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 4, repeat: Infinity, delay: 1 }}
      />
    </div>
  );
}

// Background component selector
const chapterBackgrounds: Record<number, () => React.ReactElement> = {
  1: Chapter1Background,
  2: Chapter2Background,
  3: Chapter3Background,
  4: Chapter4Background,
};

export function Chapter({ chapter, index }: ChapterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: false, margin: '-20%' });

  const assets = chapterAssets[chapter.id];
  const BackgroundComponent = chapterBackgrounds[chapter.id];

  // Theme styles
  const themeStyles = {
    blue: {
      accent: 'text-[var(--copper)]',
      border: 'border-[var(--hairline)]',
      glow: 'shadow-[var(--copper-soft)]/50',
      badgeBg: 'bg-[var(--copper-soft)] text-[var(--copper)]',
      dotBg: 'bg-[var(--copper)]',
    },
    emerald: {
      accent: 'text-[var(--copper)]',
      border: 'border-[var(--hairline)]',
      glow: 'shadow-[var(--copper-soft)]/50',
      badgeBg: 'bg-[var(--copper-soft)] text-[var(--copper)]',
      dotBg: 'bg-[var(--copper)]',
    },
    gradient: {
      accent: 'text-[var(--copper)]',
      border: 'border-[var(--hairline)]',
      glow: 'shadow-[var(--copper-soft)]/50',
      badgeBg: 'bg-[var(--copper-soft)] text-[var(--copper)]',
      dotBg: 'bg-[var(--copper)]',
    },
  };

  const style = themeStyles[chapter.themeColor];

  return (
    <section
      ref={ref}
      id={`chapter-${chapter.id}`}
      data-nav-section={`chapter-${chapter.id}`}
      className="scroll-snap-section relative min-h-screen flex items-center overflow-hidden pt-24 sm:pt-28 md:pt-20"
    >
      {/* Custom Artistic Background */}
      <BackgroundComponent />



      {/* Main Container - Dynamic width based on viewport */}
      <div className="relative z-10 w-[90%] max-w-[1600px] mx-auto px-[3%]">
        {/* Two Column Layout - Percentage-based */}
        <div className="grid grid-cols-2 gap-[5%] items-center">
          
          {/* Content Container - Description and Details */}
          <motion.div
            className={`flex flex-col gap-[2vh] ${index % 2 === 1 ? 'order-last' : ''}`}
            initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {/* Title - Dynamic font sizing */}
            <motion.h2 
              className="text-[clamp(2rem,4vw,3.5rem)] font-bold text-stone-800 leading-tight"
              initial={{ opacity: 0, y: -20 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: -20 }}
              transition={{ delay: 0.3 }}
            >
              {chapter.title}
            </motion.h2>

            {/* Subtitle - Dynamic font sizing */}
            <p className={`text-[clamp(1rem,1.5vw,1.5rem)] italic ${style.accent}`}>{chapter.subtitle}</p>

            {/* Description - Dynamic font sizing */}
            <p className="text-[clamp(0.875rem,1.2vw,1.125rem)] text-stone-600 leading-relaxed">
              {chapter.description}
            </p>

            {/* Timeline */}
            <p className="text-[clamp(0.75rem,1vw,0.875rem)] text-stone-500 font-medium mt-[1vh]">{chapter.timeline}</p>
          </motion.div>

          {/* Visual Container - Character + Illustration */}
          <motion.div
            className={`relative flex justify-center items-center ${index % 2 === 1 ? 'order-first' : ''}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={isInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="relative w-[clamp(250px,25vw,450px)] aspect-[3/4]">
              {/* Illustration - Percentage-based positioning and sizing */}
              <motion.div
                className="absolute -right-[15%] -bottom-[8%] w-[55%] aspect-square"
                animate={{ rotate: [0, 3, 0] }}
                transition={{ duration: 8, repeat: Infinity }}
              >
                <Image
                  src={assets.illustration}
                  alt={`Chapter ${chapter.id} Illustration`}
                  fill
                  className="object-contain drop-shadow-lg"
                />
              </motion.div>

              {/* Character - Dynamic viewport-based sizing */}
              <div className="relative z-10 w-full h-full">
                <Image
                  src={assets.character}
                  alt={`Chapter ${chapter.id} Character`}
                  fill
                  className="object-contain drop-shadow-xl"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Tiles Container - Skills and Stats */}
        <motion.div
          className="mt-[6vh] w-full pb-[8vh]"
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          {/* Skills Row */}
          <div className="flex flex-wrap gap-[1.5%] mb-[4vh] justify-center">
            {chapter.skills.slice(0, 4).map((skill, idx) => (
              <motion.span
                key={skill}
                className={`px-[2%] py-[1%] rounded-full text-[clamp(0.75rem,1vw,0.875rem)] font-medium ${style.badgeBg} border ${style.border}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={isInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                transition={{ delay: 0.4 + idx * 0.1 }}
              >
                {skill}
              </motion.span>
            ))}
          </div>

          {/* Stats/Highlights Cards - Percentage-based */}
          <div className="flex justify-center gap-[2%] flex-wrap">
            {chapter.id === 1 && (
              <>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>5+</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Years Experience</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>100+</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Systems Built</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>CCNA</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Certified</p>
                </div>
              </>
            )}
            {chapter.id === 2 && (
              <>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>50K+</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Lines of Code</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>20+</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Projects Delivered</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>Spring</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Expert</p>
                </div>
              </>
            )}
            {chapter.id === 3 && (
              <>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>10M+</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Users Scaled</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>15+</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Cloud Projects</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>Salesforce</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Certified</p>
                </div>
              </>
            )}
            {chapter.id === 4 && (
              <>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>AI/ML</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Driven Solutions</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>IoT</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Sensor Networks</p>
                </div>
                <div className={`px-[1.5%] py-[1%] min-w-[12%] rounded-xl bg-white/60 backdrop-blur-sm border ${style.border} shadow-sm`}>
                  <p className={`text-[clamp(1.25rem,2vw,1.75rem)] font-bold ${style.accent}`}>Drones</p>
                  <p className="text-[clamp(0.7rem,0.85vw,0.8rem)] text-stone-600">Precision Farming</p>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      {chapter.id < 4 && (
        <Link href={`#chapter-${chapter.id + 1}`} className="absolute bottom-[8vh] right-[5%] z-50 flex flex-col items-center gap-2 cursor-pointer group no-underline">
          <motion.div
            className="flex flex-col items-center gap-2"
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ delay: 0.8 }}
          >
            <span className={`text-sm font-medium ${style.accent} group-hover:opacity-80 transition-opacity`}>
              {chapter.id === 1 && 'Discover the Code ↓'}
              {chapter.id === 2 && 'Rise to the Cloud ↓'}
              {chapter.id === 3 && 'Return to the Earth ↓'}
            </span>
            <motion.div
              className={`w-6 h-10 rounded-full border-2 ${style.border} flex justify-center pt-2 group-hover:border-opacity-80 transition-all`}
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <motion.div
                className={`w-1.5 h-1.5 rounded-full ${style.dotBg}`}
                animate={{ y: [0, 12, 0], opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </motion.div>
          </motion.div>
        </Link>
      )}
      {chapter.id === 4 && (
        <Link href="#contact" className="absolute bottom-[8vh] right-[5%] z-50 flex flex-col items-center gap-2 cursor-pointer group no-underline">
          <motion.div
            className="flex flex-col items-center gap-2"
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ delay: 0.8 }}
          >
            <span className={`text-sm font-medium ${style.accent} group-hover:opacity-80 transition-opacity`}>
              Let&apos;s Connect ↓
            </span>
            <motion.div
              className={`w-6 h-10 rounded-full border-2 ${style.border} flex justify-center pt-2 group-hover:border-opacity-80 transition-all`}
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <motion.div
                className={`w-1.5 h-1.5 rounded-full ${style.dotBg}`}
                animate={{ y: [0, 12, 0], opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </motion.div>
          </motion.div>
        </Link>
      )}
    </section>
  );
}
