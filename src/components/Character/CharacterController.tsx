'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { Character } from './Character';
import { useScrollProgress, useCharacterOutfit } from '@/hooks/useScrollProgress';

interface CharacterControllerProps {
  className?: string;
}

export function CharacterController({ className = '' }: CharacterControllerProps) {
  const { progress, direction } = useScrollProgress();
  const outfit = useCharacterOutfit(progress);
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  
  // Calculate character position based on scroll
  const xPosition = useTransform(scrollYProgress, [0, 0.25, 0.5, 0.75, 1], [0, 50, 0, -50, 0]);

  return (
    <motion.div
      ref={containerRef}
      className={`fixed bottom-8 right-8 z-30 ${className}`}
      style={{ x: xPosition }}
    >
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2, duration: 0.5 }}
      >
        <Character 
          outfit={outfit} 
          isWalking={direction === 'down' && progress > 0.05}
        />
      </motion.div>

      {/* Progress indicator */}
      <motion.div
        className="absolute -top-4 left-1/2 -translate-x-1/2 w-24 h-1 bg-slate-800 rounded-full overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.5 }}
      >
        <motion.div
          className="h-full bg-gradient-to-r from-tech-blue-500 to-emerald-500 rounded-full"
          style={{ width: `${progress * 100}%` }}
        />
      </motion.div>
    </motion.div>
  );
}
