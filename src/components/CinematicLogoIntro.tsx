import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BRAND_LOGO_PATH } from '../data/seedCatalog';

interface CinematicLogoIntroProps {
  visible: boolean;
  onComplete: () => void;
}

export const CinematicLogoIntro: React.FC<CinematicLogoIntroProps> = ({ visible, onComplete }) => {
  const particles = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, i) => ({
        id: i,
        left: `${8 + ((i * 37) % 84)}%`,
        bottom: `${10 + ((i * 29) % 72)}%`,
        size: 2 + (i % 3),
        duration: `${4 + (i % 4) * 0.9}s`,
        delay: `${(i % 5) * 0.4}s`,
      })),
    []
  );

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="logo-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden pleat-ivory"
          aria-label="AT TRADERS introduction"
        >
          {/* Warm ambient radial golden glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1.1 }}
            transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-[520px] w-[520px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(218,179,98,0.28) 0%, rgba(234,211,149,0.12) 45%, transparent 72%)',
            }}
          />

          {/* Subtle vignette for luxury depth */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at center, transparent 42%, rgba(65,14,24,0.14) 100%)',
            }}
          />

          {/* Floating golden light dust particles */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {particles.map((pt) => (
              <span
                key={pt.id}
                className="gold-particle absolute rounded-full bg-[#cfa94d]"
                style={
                  {
                    left: pt.left,
                    bottom: pt.bottom,
                    width: `${pt.size}px`,
                    height: `${pt.size}px`,
                    opacity: 0.55,
                    boxShadow: '0 0 8px rgba(207,169,77,0.8)',
                    '--dur': pt.duration,
                    '--delay': pt.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Centerpiece Original Unmodified AT TRADERS Logo Reveal */}
          <div className="relative flex flex-col items-center px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 1.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden rounded-full border border-[#b89036]/40 bg-[#f6f1e6] shadow-[0_24px_80px_rgba(65,14,24,0.14)]"
            >
              {/* Soft outer golden ring drawing in */}
              <motion.div
                initial={{ opacity: 0, scale: 1.12 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#b89036]/35"
              />

              <img
                src={BRAND_LOGO_PATH}
                alt="AT TRADERS — Quality, Trust, Together"
                fetchPriority="high"
                decoding="sync"
                className="h-52 w-52 object-contain sm:h-68 sm:w-68 md:h-76 md:w-76"
              />

              {/* Diagonal golden light sweep over the logo */}
              <div
                aria-hidden="true"
                className="gold-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,244,206,0.55), transparent)',
                }}
              />
            </motion.div>

            {/* Brand Promise Line */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.95, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 flex flex-col items-center text-center"
            >
              <div className="gold-rule mb-3 w-36" />
              <p className="font-serif text-xl italic tracking-wide text-[#531420] sm:text-2xl">
                Rooted in Agriculture. Built on Trust.
              </p>
            </motion.div>

            {/* Subtle golden progress line */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 3.7, ease: 'linear' }}
              className="mt-6 h-[1.5px] w-44 origin-left bg-gradient-to-r from-[#5d7c54] via-[#b89036] to-[#531420]"
            />
          </div>

          {/* Skip control */}
          <button
            type="button"
            onClick={onComplete}
            className="absolute bottom-8 right-8 border-b border-[#b89036]/60 pb-0.5 text-xs font-medium tracking-[0.18em] text-[#531420] uppercase transition-opacity hover:opacity-70"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
