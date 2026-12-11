'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { CharacterOutfit } from '@/types';
import { STUDIO_PALETTE } from '@/three/Studio/palette';

interface CharacterProps {
  outfit: CharacterOutfit;
  isWalking?: boolean;
  className?: string;
}

// SVG Character with different outfits
export function Character({ outfit, isWalking = false, className = '' }: CharacterProps) {
  const outfitConfig = {
    hardware: {
      tool: '🔧',
      accessory: '🔌',
      bgColor: STUDIO_PALETTE.graphite,
      label: 'Hardware Engineer',
    },
    java: {
      tool: '☕',
      accessory: '💻',
      bgColor: STUDIO_PALETTE.ink,
      label: 'Java Developer',
    },
    cloud: {
      tool: '☁️',
      accessory: '🤖',
      bgColor: STUDIO_PALETTE.metal,
      label: 'Cloud Architect',
    },
    farmer: {
      tool: '🌾',
      accessory: '🚁',
      bgColor: STUDIO_PALETTE.copper,
      label: 'Smart Farmer',
    },
  };

  const config = outfitConfig[outfit];

  return (
    <motion.div
      className={`relative ${className}`}
      animate={isWalking ? { y: [0, -5, 0] } : {}}
      transition={isWalking ? { duration: 0.5, repeat: Infinity } : {}}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={outfit}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-center"
        >
          {/* Character SVG */}
          <svg
            width="120"
            height="180"
            viewBox="0 0 120 180"
            className="drop-shadow-[0_2px_6px_rgba(20,22,26,0.12)]"
          >
            {/* Head */}
            <circle
              cx="60"
              cy="35"
              r="28"
              fill={STUDIO_PALETTE.copperSoft}
              stroke={STUDIO_PALETTE.wood}
              strokeWidth="2"
            />

            {/* Hair */}
            <path
              d="M32 30 Q35 10 60 8 Q85 10 88 30 Q85 20 60 18 Q35 20 32 30"
              fill={STUDIO_PALETTE.shadow}
            />

            {/* Eyes */}
            <ellipse cx="48" cy="35" rx="4" ry="5" fill={STUDIO_PALETTE.ink} />
            <ellipse cx="72" cy="35" rx="4" ry="5" fill={STUDIO_PALETTE.ink} />
            <circle cx="49" cy="33" r="1.5" fill={STUDIO_PALETTE.card} />
            <circle cx="73" cy="33" r="1.5" fill={STUDIO_PALETTE.card} />

            {/* Eyebrows */}
            <path d="M42 26 Q48 24 54 26" stroke={STUDIO_PALETTE.shadow} strokeWidth="2" fill="none" />
            <path d="M66 26 Q72 24 78 26" stroke={STUDIO_PALETTE.shadow} strokeWidth="2" fill="none" />

            {/* Smile */}
            <path
              d="M50 48 Q60 56 70 48"
              stroke={STUDIO_PALETTE.wood}
              strokeWidth="2"
              fill="none"
            />

            {/* Glasses (for tech outfits) */}
            {(outfit === 'java' || outfit === 'cloud') && (
              <>
                <rect x="40" y="29" width="16" height="12" rx="2" fill="none" stroke={STUDIO_PALETTE.graphite} strokeWidth="2" />
                <rect x="64" y="29" width="16" height="12" rx="2" fill="none" stroke={STUDIO_PALETTE.graphite} strokeWidth="2" />
                <path d="M56 35 L64 35" stroke={STUDIO_PALETTE.graphite} strokeWidth="2" />
              </>
            )}

            {/* Body/Shirt */}
            <motion.path
              d="M35 65 Q30 90 32 120 L88 120 Q90 90 85 65 Q60 55 35 65"
              fill={config.bgColor}
              initial={{ fill: config.bgColor }}
              animate={{ fill: config.bgColor }}
              transition={{ duration: 0.3 }}
            />

            {/* Collar */}
            <path d="M50 65 L60 80 L70 65" fill={STUDIO_PALETTE.card} opacity="0.9" />

            {/* Arms */}
            <path
              d="M32 70 Q15 90 25 115"
              stroke={STUDIO_PALETTE.copperSoft}
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M88 70 Q105 90 95 115"
              stroke={STUDIO_PALETTE.copperSoft}
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
            />

            {/* Pants */}
            <path
              d="M32 120 L35 170 L50 170 L60 135 L70 170 L85 170 L88 120 Z"
              fill={outfit === 'farmer' ? STUDIO_PALETTE.muted : STUDIO_PALETTE.graphite}
            />

            {/* Shoes */}
            <ellipse cx="42" cy="172" rx="12" ry="6" fill={STUDIO_PALETTE.ink} />
            <ellipse cx="78" cy="172" rx="12" ry="6" fill={STUDIO_PALETTE.ink} />

            {/* Hat for farmer */}
            {outfit === 'farmer' && (
              <g>
                <ellipse cx="60" cy="10" rx="35" ry="8" fill={STUDIO_PALETTE.copper} />
                <path
                  d="M40 10 Q40 -5 60 -5 Q80 -5 80 10"
                  fill={STUDIO_PALETTE.wood}
                  stroke={STUDIO_PALETTE.copper}
                  strokeWidth="2"
                />
              </g>
            )}
          </svg>

          {/* Tool in hand */}
          <motion.div
            className="absolute bottom-20 right-0 text-3xl"
            animate={{ rotate: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {config.tool}
          </motion.div>

          {/* Accessory floating */}
          <motion.div
            className="absolute -top-2 -right-4 text-2xl"
            animate={{ y: [0, -8, 0], rotate: [0, 10, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            {config.accessory}
          </motion.div>

          {/* Label */}
          <motion.div
            className="mt-4 px-4 py-2 rounded-full text-sm font-medium text-paper"
            style={{ backgroundColor: config.bgColor }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {config.label}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
