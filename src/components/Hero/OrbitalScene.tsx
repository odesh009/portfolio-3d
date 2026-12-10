'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';

// Icon data - 6 icons across 3 orbits (2 per orbit)
const orbitData = [
  {
    color: 'rgba(52, 211, 153, 0.7)', // emerald
    rotateZ: -40, // Diagonal: top-right to bottom-left
    speed: 0.6, // Fastest orbit
    icons: [
      { src: '/icons/Technology_Code.png', alt: 'Technology', offset: 0 },
      { src: '/icons/AI_Robot.png', alt: 'AI', offset: 180 },
    ],
  },
  {
    color: 'rgba(16, 185, 129, 0.7)', // green
    rotateZ: 0, // Horizontal
    speed: 0.45, // Medium orbit
    icons: [
      { src: '/icons/Cloud_Infrastructure.png', alt: 'Cloud', offset: 60 },
      { src: '/icons/Database_Data.png', alt: 'Data', offset: 240 },
    ],
  },
  {
    color: 'rgba(52, 211, 153, 0.7)', // emerald
    rotateZ: 40, // Diagonal: bottom-right to top-left
    speed: 0.35, // Slower orbit
    icons: [
      { src: '/icons/Seedling_Growth_Icon.png', alt: 'Growth', offset: 120 },
      { src: '/icons/Drone_AgriTech.png', alt: 'Drone', offset: 300 },
    ],
  },
];

const ORBIT_SIZE = 520; // Diameter of orbit

export default function OrbitalScene() {
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    const animate = () => {
      setRotation(prev => prev + 1.5); // Faster rotation speed (3x original)
    };
    const interval = setInterval(animate, 16);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full flex items-center justify-center">
      {/* SVG Container for 3D Orbital Paths - BACK HALF */}
      <svg 
        className="absolute" 
        width={ORBIT_SIZE} 
        height={ORBIT_SIZE}
        viewBox={`0 0 ${ORBIT_SIZE} ${ORBIT_SIZE}`}
        style={{ 
          overflow: 'visible',
          filter: 'drop-shadow(0 0 10px rgba(52, 211, 153, 0.3))',
          zIndex: 5, // Behind character
        }}
      >
        <defs>
          {/* Gradient for glowing effect */}
          <radialGradient id="orbitGlow">
            <stop offset="0%" stopColor="rgba(52, 211, 153, 0.8)" />
            <stop offset="100%" stopColor="rgba(52, 211, 153, 0.3)" />
          </radialGradient>
          
          {/* Clip paths for back half of orbits */}
          {orbitData.map((orbit, index) => (
            <clipPath key={`clip-back-${index}`} id={`clip-back-${index}`}>
              <rect x="0" y={ORBIT_SIZE / 2} width={ORBIT_SIZE} height={ORBIT_SIZE / 2} />
            </clipPath>
          ))}
        </defs>

        {/* Three 3D Orbital Rings - BACK HALF */}
        {orbitData.map((orbit, index) => (
          <g key={`orbit-back-${index}`} clipPath={`url(#clip-back-${index})`}>
            <ellipse
              cx={ORBIT_SIZE / 2}
              cy={ORBIT_SIZE / 2}
              rx={ORBIT_SIZE / 2.3}
              ry={ORBIT_SIZE / 6}
              fill="none"
              stroke={orbit.color}
              strokeWidth="2"
              opacity="0.8"
              transform={`rotate(${orbit.rotateZ} ${ORBIT_SIZE / 2} ${ORBIT_SIZE / 2})`}
              style={{
                filter: `drop-shadow(0 0 8px ${orbit.color})`,
              }}
            />
            {/* Inner glow */}
            <ellipse
              cx={ORBIT_SIZE / 2}
              cy={ORBIT_SIZE / 2}
              rx={ORBIT_SIZE / 2.3}
              ry={ORBIT_SIZE / 6}
              fill="none"
              stroke={orbit.color}
              strokeWidth="1"
              opacity="0.4"
              transform={`rotate(${orbit.rotateZ} ${ORBIT_SIZE / 2} ${ORBIT_SIZE / 2})`}
            />
          </g>
        ))}
      </svg>

      {/* Orbiting Icons - BEHIND CHARACTER */}
      {orbitData.map((orbit, orbitIndex) =>
        orbit.icons.map((icon) => {
          const currentAngle = (rotation * orbit.speed + icon.offset) % 360;
          const angleRad = (currentAngle * Math.PI) / 180;
          const rotateZRad = (orbit.rotateZ * Math.PI) / 180;

          // Calculate position on ellipse
          const radiusX = ORBIT_SIZE / 2.3;
          const radiusY = ORBIT_SIZE / 6;
          
          const ellipseX = Math.cos(angleRad) * radiusX;
          const ellipseY = Math.sin(angleRad) * radiusY;

          // Apply rotation
          const x = ellipseX * Math.cos(rotateZRad) - ellipseY * Math.sin(rotateZRad);
          const y = ellipseX * Math.sin(rotateZRad) + ellipseY * Math.cos(rotateZRad);

          // Depth effect based on ellipse Y position
          const depth = Math.sin(angleRad);
          const isInFront = depth < 0;
          
          // Only render icons that are behind
          if (isInFront) return null;
          
          // Smooth proportional scale: ranges from 0.7 (far back) to 1.0 (at horizon)
          const scale = 0.7 + (1 - Math.abs(depth)) * 0.3;

          return (
            <div
              key={`${icon.alt}-${orbitIndex}-back`}
              className="absolute"
              style={{
                left: '50%',
                top: '50%',
                transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`,
                zIndex: 5,
                transition: 'transform 0.1s linear',
              }}
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 xl:w-20 xl:h-20 relative">
                <Image
                  src={icon.src}
                  alt={icon.alt}
                  fill
                  className="object-contain"
                  sizes="80px"
                  style={{
                    filter: 'drop-shadow(0 0 8px rgba(52, 211, 153, 0.5))',
                  }}
                />
              </div>
            </div>
          );
        })
      )}

      {/* Center Character */}
      <motion.div
        className="relative z-20"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, type: 'spring' }}
      >
        <div className="relative w-32 h-48 sm:w-40 sm:h-60 md:w-52 md:h-80 lg:w-64 lg:h-96 xl:w-80 xl:h-[480px]">
          <Image
            src="/images/hero-character.png"
            alt="Om Deshmukh"
            fill
            className="object-contain drop-shadow-2xl"
            priority
            sizes="(max-width: 640px) 128px, (max-width: 768px) 160px, (max-width: 1024px) 208px, (max-width: 1280px) 256px, 320px"
          />
        </div>
      </motion.div>

      {/* SVG Container for 3D Orbital Paths - FRONT HALF */}
      <svg 
        className="absolute" 
        width={ORBIT_SIZE} 
        height={ORBIT_SIZE}
        viewBox={`0 0 ${ORBIT_SIZE} ${ORBIT_SIZE}`}
        style={{ 
          overflow: 'visible',
          filter: 'drop-shadow(0 0 10px rgba(52, 211, 153, 0.3))',
          zIndex: 30, // In front of character
          pointerEvents: 'none',
        }}
      >
        <defs>
          {/* Clip paths for front half of orbits */}
          {orbitData.map((orbit, index) => (
            <clipPath key={`clip-front-${index}`} id={`clip-front-${index}`}>
              <rect x="0" y="0" width={ORBIT_SIZE} height={ORBIT_SIZE / 2} />
            </clipPath>
          ))}
        </defs>

        {/* Three 3D Orbital Rings - FRONT HALF */}
        {orbitData.map((orbit, index) => (
          <g key={`orbit-front-${index}`} clipPath={`url(#clip-front-${index})`}>
            <ellipse
              cx={ORBIT_SIZE / 2}
              cy={ORBIT_SIZE / 2}
              rx={ORBIT_SIZE / 2.3}
              ry={ORBIT_SIZE / 6}
              fill="none"
              stroke={orbit.color}
              strokeWidth="2"
              opacity="0.8"
              transform={`rotate(${orbit.rotateZ} ${ORBIT_SIZE / 2} ${ORBIT_SIZE / 2})`}
              style={{
                filter: `drop-shadow(0 0 8px ${orbit.color})`,
              }}
            />
            {/* Inner glow */}
            <ellipse
              cx={ORBIT_SIZE / 2}
              cy={ORBIT_SIZE / 2}
              rx={ORBIT_SIZE / 2.3}
              ry={ORBIT_SIZE / 6}
              fill="none"
              stroke={orbit.color}
              strokeWidth="1"
              opacity="0.4"
              transform={`rotate(${orbit.rotateZ} ${ORBIT_SIZE / 2} ${ORBIT_SIZE / 2})`}
            />
          </g>
        ))}
      </svg>

      {/* Orbiting Icons - IN FRONT OF CHARACTER */}
      {orbitData.map((orbit, orbitIndex) =>
        orbit.icons.map((icon) => {
          const currentAngle = (rotation * orbit.speed + icon.offset) % 360;
          const angleRad = (currentAngle * Math.PI) / 180;
          const rotateZRad = (orbit.rotateZ * Math.PI) / 180;

          // Calculate position on ellipse
          const radiusX = ORBIT_SIZE / 2.3;
          const radiusY = ORBIT_SIZE / 6;
          
          const ellipseX = Math.cos(angleRad) * radiusX;
          const ellipseY = Math.sin(angleRad) * radiusY;

          // Apply rotation
          const x = ellipseX * Math.cos(rotateZRad) - ellipseY * Math.sin(rotateZRad);
          const y = ellipseX * Math.sin(rotateZRad) + ellipseY * Math.cos(rotateZRad);

          // Depth effect based on ellipse Y position
          const depth = Math.sin(angleRad);
          const isInFront = depth < 0;
          
          // Only render icons that are in front
          if (!isInFront) return null;
          
          // Smooth proportional scale: ranges from 1.0 (at horizon) to 1.3 (closest)
          const scale = 1.0 + Math.abs(depth) * 0.3;

          return (
            <div
              key={`${icon.alt}-${orbitIndex}-front`}
              className="absolute"
              style={{
                left: '50%',
                top: '50%',
                transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`,
                zIndex: 50,
                transition: 'transform 0.1s linear',
              }}
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 xl:w-20 xl:h-20 relative">
                <Image
                  src={icon.src}
                  alt={icon.alt}
                  fill
                  className="object-contain"
                  sizes="80px"
                  style={{
                    filter: 'drop-shadow(0 0 12px rgba(52, 211, 153, 0.6))',
                  }}
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

