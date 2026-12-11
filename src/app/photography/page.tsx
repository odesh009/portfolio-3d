'use client';

import { motion } from 'framer-motion';

const photos = [
  { id: '1', category: 'nature', placeholder: '🌄' },
  { id: '2', category: 'farming', placeholder: '🌾' },
  { id: '3', category: 'tech', placeholder: '💻' },
  { id: '4', category: 'travel', placeholder: '✈️' },
  { id: '5', category: 'nature', placeholder: '🌅' },
  { id: '6', category: 'farming', placeholder: '🚜' },
  { id: '7', category: 'nature', placeholder: '🏔️' },
  { id: '8', category: 'tech', placeholder: '🔧' },
  { id: '9', category: 'travel', placeholder: '🗼' },
];

export default function PhotographyPage() {
  return (
    <div className="min-h-screen pt-24 pb-16 bg-stone-50 relative overflow-hidden">
      {/* Custom SVG Artwork Background - Nature/Organic Theme */}
      <div className="fixed inset-0 pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          {/* Organic dot pattern */}
          <defs>
            <pattern id="photo-organic" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
              <circle cx="25" cy="25" r="1.5" fill="var(--muted)" opacity="0.15" />
              <circle cx="75" cy="60" r="1" fill="var(--muted)" opacity="0.12" />
              <circle cx="50" cy="85" r="0.8" fill="var(--muted)" opacity="0.1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#photo-organic)" />
          
          {/* Decorative leaves - top left */}
          <g fill="none" stroke="var(--hairline)" strokeWidth="1.5" opacity="0.2">
            <path d="M50 200 Q120 140 160 200 Q120 260 50 200" />
            <path d="M50 200 L105 200" strokeWidth="1" />
            <path d="M30 280 Q100 230 140 280 Q100 330 30 280" />
            <path d="M30 280 L85 280" strokeWidth="1" />
            <path d="M80 120 Q140 70 170 120 Q140 170 80 120" />
            <path d="M80 120 L125 120" strokeWidth="1" />
          </g>
          
          {/* Decorative leaves - top right */}
          <g fill="none" stroke="var(--hairline)" strokeWidth="1.5" opacity="0.18">
            <path d="M1800 180 Q1860 130 1890 180 Q1860 230 1800 180" />
            <path d="M1800 180 L1845 180" strokeWidth="1" />
            <path d="M1750 100 Q1810 50 1850 100 Q1810 150 1750 100" />
            <path d="M1750 100 L1800 100" strokeWidth="1" />
          </g>
          
          {/* Wheat stalks - bottom left */}
          <g stroke="var(--muted)" strokeWidth="1.5" fill="none" opacity="0.2">
            <path d="M100 1080 V950" strokeWidth="2" />
            <ellipse cx="100" cy="940" rx="6" ry="15" />
            <ellipse cx="92" cy="960" rx="5" ry="12" />
            <ellipse cx="108" cy="960" rx="5" ry="12" />
            
            <path d="M160 1080 V970" strokeWidth="2" />
            <ellipse cx="160" cy="960" rx="6" ry="15" />
            <ellipse cx="152" cy="978" rx="5" ry="12" />
            <ellipse cx="168" cy="978" rx="5" ry="12" />
            
            <path d="M220 1080 V930" strokeWidth="2" />
            <ellipse cx="220" cy="920" rx="6" ry="15" />
            <ellipse cx="212" cy="940" rx="5" ry="12" />
            <ellipse cx="228" cy="940" rx="5" ry="12" />
          </g>
          
          {/* Wheat stalks - bottom right */}
          <g stroke="var(--muted)" strokeWidth="1.5" fill="none" opacity="0.18">
            <path d="M1720 1080 V960" strokeWidth="2" />
            <ellipse cx="1720" cy="950" rx="6" ry="15" />
            <ellipse cx="1712" cy="968" rx="5" ry="12" />
            <ellipse cx="1728" cy="968" rx="5" ry="12" />
            
            <path d="M1800 1080 V920" strokeWidth="2" />
            <ellipse cx="1800" cy="910" rx="6" ry="15" />
            <ellipse cx="1792" cy="930" rx="5" ry="12" />
            <ellipse cx="1808" cy="930" rx="5" ry="12" />
          </g>
          
          {/* Flowing vine decorations */}
          <path d="M0 500 Q100 470 150 510 Q200 550 300 520 Q400 490 500 530" 
                fill="none" stroke="var(--hairline)" strokeWidth="1.5" opacity="0.12" />
          <path d="M1920 650 Q1820 620 1770 660 Q1720 700 1620 670 Q1520 640 1420 680" 
                fill="none" stroke="var(--hairline)" strokeWidth="1.5" opacity="0.12" />
          
          {/* Camera aperture icon */}
          <g transform="translate(960, 100)" stroke="var(--copper)" strokeWidth="1.5" fill="none" opacity="0.1">
            <circle cx="0" cy="0" r="30" />
            <circle cx="0" cy="0" r="20" />
            <path d="M0 -30 L10 -10 L-10 -10 Z" />
            <path d="M26 15 L10 10 L20 -5 Z" />
            <path d="M-26 15 L-10 10 L-20 -5 Z" />
          </g>
          
          {/* Floating particles */}
          <g fill="var(--muted)" opacity="0.25">
            <circle cx="400" cy="300" r="3" />
            <circle cx="1500" cy="400" r="2.5" />
            <circle cx="600" cy="700" r="2" />
            <circle cx="1300" cy="250" r="3" />
            <circle cx="800" cy="850" r="2.5" />
          </g>
        </svg>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl lg:text-5xl font-bold mb-4">
            <span className="text-stone-800">My </span>
            <span className="text-[var(--copper)]">Photography</span>
          </h1>
          <p className="text-xl text-stone-600 max-w-2xl mx-auto">
            Capturing moments in nature, technology, and life
          </p>
        </motion.div>

        {/* Category Filter */}
        <motion.div
          className="flex flex-wrap justify-center gap-3 mb-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {['All', 'Nature', 'Farming', 'Tech', 'Travel'].map((cat) => (
            <button
              key={cat}
              className="px-6 py-2 rounded-full bg-white/80 backdrop-blur-sm text-stone-600 hover:text-[var(--copper)] hover:bg-[var(--copper-soft)] transition-all border border-stone-200 hover:border-[var(--copper)] shadow-sm"
            >
              {cat}
            </button>
          ))}
        </motion.div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {photos.map((photo, index) => (
            <motion.div
              key={photo.id}
              className="group relative aspect-square rounded-2xl overflow-hidden bg-white/90 backdrop-blur-sm border border-stone-200 hover:border-[var(--copper)] hover:shadow-xl cursor-pointer"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02 }}
            >
              {/* Placeholder */}
              <div className="absolute inset-0 flex items-center justify-center text-6xl bg-gradient-to-br from-stone-100 to-[var(--copper-soft)]/30">
                {photo.placeholder}
              </div>

              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-sm text-white capitalize font-medium">{photo.category}</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Firebase Note */}
        <motion.div
          className="max-w-4xl mx-auto mt-12 p-6 rounded-2xl bg-white/70 backdrop-blur-sm border border-[var(--hairline)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-center text-stone-600">
            📷 Photos are stored in Firebase Storage. Connect your Firebase project to upload and manage images.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
