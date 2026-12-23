import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { Category, DoorStyle } from '../types';
import { GENERATED_IMAGES } from '../data/seedCatalog';

interface PleatedCategoryDoorsProps {
  categories: Category[];
  productCounts: Record<string, number>;
  onSelectCategory: (categoryId: string) => void;
  onSelectCustomOrder?: () => void;
}

const DOOR_THEMES: Record<
  DoorStyle,
  {
    bg: string;
    pleatCss: string;
    trim: string;
    handle: string;
    interior: string;
    numColor: string;
  }
> = {
  'sage-gold': {
    bg: '#3a4f35',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.03) 4px, rgba(16,24,14,0.34) 11px, rgba(218,180,96,0.16) 12px, transparent 22px)',
    trim: '#b89036',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #f5e9c8 0%, #c8b279 60%, #2c3c28 100%)',
    numColor: '#ead395',
  },
  'burgundy-gold': {
    bg: '#4b111d',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(234,211,149,0.16) 0px, rgba(255,255,255,0.02) 4px, rgba(22,4,8,0.44) 11px, rgba(207,169,77,0.14) 12px, transparent 22px)',
    trim: '#cfa94d',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #f5e9c8 0%, #d2b26e 58%, #3c0c16 100%)',
    numColor: '#ead395',
  },
  'ivory-sage': {
    bg: '#efe9dc',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.68) 0px, rgba(255,255,255,0.18) 4px, rgba(73,99,66,0.18) 11px, rgba(255,255,255,0.5) 12px, transparent 22px)',
    trim: '#496342',
    handle: '#b89036',
    interior: 'radial-gradient(circle at center, #ffffff 0%, #e3ebe0 62%, #3a4f35 100%)',
    numColor: '#3a4f35',
  },
  'gold-burgundy': {
    bg: '#c7a454',
    pleatCss:
      'repeating-linear-gradient(112deg, rgba(255,248,225,0.3) 0px, rgba(255,248,225,0.05) 5px, rgba(83,20,32,0.22) 12px, rgba(255,240,196,0.22) 13px, transparent 24px)',
    trim: '#531420',
    handle: '#531420',
    interior: 'radial-gradient(circle at center, #fcfaf4 0%, #ead395 62%, #531420 100%)',
    numColor: '#410e18',
  },
  'forest-ivory': {
    bg: '#233220',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(200,214,194,0.14) 0px, transparent 4px, rgba(8,14,7,0.44) 10px, rgba(218,180,96,0.14) 11px, transparent 20px)',
    trim: '#b89036',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #f5e9c8 0%, #6e8d64 58%, #1d2a1a 100%)',
    numColor: '#ead395',
  },
  'sage-burgundy': {
    bg: '#55724e',
    pleatCss:
      'repeating-linear-gradient(68deg, rgba(255,255,255,0.15) 0px, transparent 5px, rgba(44,9,16,0.22) 12px, rgba(234,211,149,0.12) 13px, transparent 24px)',
    trim: '#b89036',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #f8f5ee 0%, #c8d6c2 62%, #4a1520 100%)',
    numColor: '#f5e9c8',
  },
  'ivory-gold': {
    bg: '#f5efe2',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.78) 0px, rgba(234,211,149,0.24) 4px, rgba(150,114,36,0.2) 11px, rgba(255,250,235,0.5) 12px, transparent 22px)',
    trim: '#b89036',
    handle: '#531420',
    interior: 'radial-gradient(circle at center, #ffffff 0%, #f5e9c8 66%, #967224 100%)',
    numColor: '#73551a',
  },
  'burgundy-ivory': {
    bg: '#661a29',
    pleatCss:
      'repeating-linear-gradient(122deg, rgba(248,245,238,0.15) 0px, transparent 5px, rgba(28,5,10,0.36) 12px, rgba(248,245,238,0.08) 13px, transparent 24px)',
    trim: '#cfa94d',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #fcfaf6 0%, #e8e0cf 64%, #531420 100%)',
    numColor: '#ead395',
  },
  'olive-gold': {
    bg: '#4d5d3f',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(234,211,149,0.16) 0px, transparent 4px, rgba(20,28,15,0.32) 11px, rgba(255,255,255,0.08) 12px, transparent 22px)',
    trim: '#cfa94d',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #f5e9c8 0%, #c7b47c 64%, #313d27 100%)',
    numColor: '#ead395',
  },
  'plum-gold': {
    bg: '#38101a',
    pleatCss:
      'repeating-linear-gradient(90deg, rgba(218,180,96,0.16) 0px, transparent 4px, rgba(16,3,7,0.48) 11px, rgba(234,211,149,0.12) 12px, transparent 22px)',
    trim: '#b89036',
    handle: '#ead395',
    interior: 'radial-gradient(circle at center, #f5e9c8 0%, #d2b26e 58%, #2e0d15 100%)',
    numColor: '#ead395',
  },
};

export const PleatedCategoryDoors: React.FC<PleatedCategoryDoorsProps> = ({
  categories,
  productCounts,
  onSelectCategory,
  onSelectCustomOrder,
}) => {
  const [openingId, setOpeningId] = useState<string | null>(null);

  const handleOpen = (categoryId: string) => {
    if (openingId) return;
    setOpeningId(categoryId);
    window.setTimeout(() => {
      if (categoryId === 'custom-order' && onSelectCustomOrder) {
        onSelectCustomOrder();
      } else {
        onSelectCategory(categoryId);
      }
      setOpeningId(null);
    }, 860);
  };

  return (
    <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-5">
      {categories.map((cat, idx) => {
        const theme = DOOR_THEMES[cat.doorStyle] || DOOR_THEMES['sage-gold'];
        const isOpening = openingId === cat.id;
        const count = productCounts[cat.id] || 0;
        const isNilgirisDoor = cat.id === 'pepper-nilgiris';

        return (
          <motion.button
            key={cat.id}
            type="button"
            onClick={() => handleOpen(cat.id)}
            whileHover={isOpening ? undefined : { y: -4 }}
            transition={{ duration: 0.25 }}
            className="group flex w-full flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b89036]"
            aria-label={`Open ${cat.name} category door`}
          >
            {/* OVAL-TOP ARCHED DOOR FRAME */}
            <div
              className="relative h-[185px] w-full max-w-[180px] overflow-hidden rounded-t-full p-[5px] shadow-[0_16px_36px_rgba(44,9,16,0.16)] sm:h-[250px] sm:max-w-[230px] sm:p-[6px]"
              style={{
                backgroundColor: '#f8f5ee',
                border: `1.5px solid ${theme.trim}`,
              }}
            >
              {/* Recessed interior sanctuary (3D perspective container) */}
              <div
                className="relative h-full w-full overflow-hidden rounded-t-full perspective-1200"
                style={{
                  background: theme.interior,
                  boxShadow: 'inset 0 12px 32px rgba(24,14,10,0.42)',
                }}
              >
                {/* For the dedicated Nilgiris Pepper door, reveal misty hills photo inside */}
                {isNilgirisDoor && (
                  <>
                    <img
                      src={GENERATED_IMAGES.nilgirisPepper}
                      alt="Nilgiris pepper estate inside door"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700"
                      style={{ transform: isOpening ? 'scale(1.08)' : 'scale(1)' }}
                    />
                    <div className="absolute inset-0 bg-[#1a2417]/38" />
                  </>
                )}

                {/* Interior welcome glow visible as leaves swing INWARDS */}
                <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-3">
                  <span
                    className={`font-serif text-base italic ${
                      isNilgirisDoor ? 'text-[#f5e9c8]' : 'text-[#531420]'
                    }`}
                  >
                    Enter
                  </span>
                  <span
                    className={`mt-1 text-[10px] font-semibold tracking-[0.14em] uppercase tabular-nums ${
                      isNilgirisDoor ? 'text-[#ead395]' : 'text-[#3a4f35]'
                    }`}
                  >
                    {count} Products
                  </span>
                </div>

                {/* Inner shadow vignette reinforcing depth */}
                <div
                  className="pointer-events-none absolute inset-0 z-10 rounded-t-full"
                  style={{
                    boxShadow: 'inset 0 14px 28px rgba(0,0,0,0.28)',
                  }}
                />

                {/* LEFT PLEATED 3D DOOR LEAF — positive rotateY swings INWARDS away from viewer */}
                <motion.div
                  animate={{
                    rotateY: isOpening ? 78 : 0,
                    filter: isOpening ? 'brightness(0.76)' : 'brightness(1)',
                  }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'left center',
                    backgroundColor: theme.bg,
                    backgroundImage: theme.pleatCss,
                  }}
                  className="preserve-3d absolute inset-y-0 left-0 z-20 w-1/2 border-r border-[#b89036]/55 shadow-[inset_-6px_0_14px_rgba(0,0,0,0.24)]"
                >
                  {/* Brass handle */}
                  <div
                    className="absolute right-2.5 top-[58%] h-9 w-[3px] -translate-y-1/2 rounded-full opacity-95 transition-transform duration-300 group-hover:scale-y-110"
                    style={{ backgroundColor: theme.handle }}
                  />
                </motion.div>

                {/* RIGHT PLEATED 3D DOOR LEAF — negative rotateY swings INWARDS away from viewer */}
                <motion.div
                  animate={{
                    rotateY: isOpening ? -78 : 0,
                    filter: isOpening ? 'brightness(0.76)' : 'brightness(1)',
                  }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'right center',
                    backgroundColor: theme.bg,
                    backgroundImage: theme.pleatCss,
                  }}
                  className="preserve-3d absolute inset-y-0 right-0 z-20 w-1/2 border-l border-[#b89036]/55 shadow-[inset_6px_0_14px_rgba(0,0,0,0.24)]"
                >
                  {/* Brass handle */}
                  <div
                    className="absolute left-2.5 top-[58%] h-9 w-[3px] -translate-y-1/2 rounded-full opacity-95 transition-transform duration-300 group-hover:scale-y-110"
                    style={{ backgroundColor: theme.handle }}
                  />
                </motion.div>

                {/* Top door index medallion */}
                <motion.div
                  animate={{ opacity: isOpening ? 0 : 1 }}
                  transition={{ duration: 0.28 }}
                  className="pointer-events-none absolute inset-x-0 top-7 z-30 flex justify-center"
                >
                  <span
                    className="font-serif text-sm tracking-[0.22em] tabular-nums opacity-90"
                    style={{ color: theme.numColor }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </motion.div>

                {/* Subtle inner arch trim */}
                <div
                  className="pointer-events-none absolute inset-0 z-30 rounded-t-full border"
                  style={{ borderColor: `${theme.trim}77` }}
                />
              </div>
            </div>

            {/* Golden threshold bar beneath the oval door */}
            <div
              className="h-[4px] w-full max-w-[244px]"
              style={{
                background: 'linear-gradient(90deg, #967224, #ead395, #967224)',
              }}
            />

            {/* WORDING PLACED CLEANLY BELOW THE DOOR */}
            <div className="mt-3 flex w-full max-w-[190px] flex-col items-center px-0.5 sm:mt-4 sm:max-w-[244px] sm:px-1">
              <h3 className="font-serif text-[14.5px] font-semibold leading-snug text-[#531420] transition-colors group-hover:text-[#3a4f35] sm:text-[18px]">
                {cat.name}
              </h3>

              <div className="mt-1.5 inline-flex flex-wrap items-center justify-center gap-1 text-[9.5px] font-medium tracking-[0.08em] text-[#496342] uppercase sm:mt-2 sm:gap-1.5 sm:text-[11px] sm:tracking-[0.12em]">
                <span className="tabular-nums">{count} Items</span>
                <span aria-hidden="true" className="text-[#b89036]">·</span>
                <span className="inline-flex items-center gap-0.5 text-[#73551a] transition-colors group-hover:text-[#531420] sm:gap-1">
                  <span>Open</span>
                  <ArrowRight className="h-2.5 w-2.5 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-3 sm:w-3" />
                </span>
              </div>
            </div>
          </motion.button>
        );
      })}

      {onSelectCustomOrder && (() => {
        const theme = DOOR_THEMES['ivory-gold'];
        const isOpening = openingId === 'custom-order';
        return (
          <motion.button
            key="custom-order-door"
            type="button"
            onClick={() => handleOpen('custom-order')}
            whileHover={isOpening ? undefined : { y: -4 }}
            transition={{ duration: 0.25 }}
            className="group flex w-full flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b89036]"
            aria-label="Open Custom Order door for unlisted products"
          >
            <div
              className="relative h-[185px] w-full max-w-[180px] overflow-hidden rounded-t-full p-[5px] shadow-[0_16px_36px_rgba(83,20,32,0.18)] sm:h-[250px] sm:max-w-[230px] sm:p-[6px]"
              style={{
                backgroundColor: '#f8f5ee',
                border: `1.5px solid ${theme.trim}`,
              }}
            >
              <div
                className="relative h-full w-full overflow-hidden rounded-t-full perspective-1200"
                style={{
                  background: theme.interior,
                  boxShadow: 'inset 0 12px 32px rgba(24,14,10,0.34)',
                }}
              >
                <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-3">
                  <span className="font-serif text-base italic text-[#531420]">
                    Custom
                  </span>
                  <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#73551a]">
                    Any Unlisted Item
                  </span>
                </div>

                <div
                  className="pointer-events-none absolute inset-0 z-10 rounded-t-full"
                  style={{
                    boxShadow: 'inset 0 14px 28px rgba(0,0,0,0.22)',
                  }}
                />

                <motion.div
                  animate={{
                    rotateY: isOpening ? 78 : 0,
                    filter: isOpening ? 'brightness(0.76)' : 'brightness(1)',
                  }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'left center',
                    backgroundColor: theme.bg,
                    backgroundImage: theme.pleatCss,
                  }}
                  className="preserve-3d absolute inset-y-0 left-0 z-20 w-1/2 border-r border-[#b89036]/65 shadow-[inset_-6px_0_14px_rgba(0,0,0,0.18)]"
                >
                  <div
                    className="absolute right-2.5 top-[58%] h-9 w-[3px] -translate-y-1/2 rounded-full opacity-95 transition-transform duration-300 group-hover:scale-y-110"
                    style={{ backgroundColor: theme.handle }}
                  />
                </motion.div>

                <motion.div
                  animate={{
                    rotateY: isOpening ? -78 : 0,
                    filter: isOpening ? 'brightness(0.76)' : 'brightness(1)',
                  }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'right center',
                    backgroundColor: theme.bg,
                    backgroundImage: theme.pleatCss,
                  }}
                  className="preserve-3d absolute inset-y-0 right-0 z-20 w-1/2 border-l border-[#b89036]/65 shadow-[inset_6px_0_14px_rgba(0,0,0,0.18)]"
                >
                  <div
                    className="absolute left-2.5 top-[58%] h-9 w-[3px] -translate-y-1/2 rounded-full opacity-95 transition-transform duration-300 group-hover:scale-y-110"
                    style={{ backgroundColor: theme.handle }}
                  />
                </motion.div>

                <motion.div
                  animate={{ opacity: isOpening ? 0 : 1 }}
                  transition={{ duration: 0.28 }}
                  className="pointer-events-none absolute inset-x-0 top-7 z-30 flex flex-col items-center gap-0.5"
                >
                  <span
                    className="font-serif text-sm tracking-[0.22em] tabular-nums opacity-95"
                    style={{ color: theme.numColor }}
                  >
                    {String(categories.length + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] font-semibold tracking-[0.16em] uppercase text-[#531420]/80">
                    Custom
                  </span>
                </motion.div>

                <div
                  className="pointer-events-none absolute inset-0 z-30 rounded-t-full border"
                  style={{ borderColor: `${theme.trim}99` }}
                />
              </div>
            </div>

            <div
              className="h-[4px] w-full max-w-[244px]"
              style={{
                background: 'linear-gradient(90deg, #531420, #ead395, #531420)',
              }}
            />

            <div className="mt-3 flex w-full max-w-[190px] flex-col items-center px-0.5 sm:mt-4 sm:max-w-[244px] sm:px-1">
              <h3 className="font-serif text-[14.5px] font-semibold leading-snug text-[#531420] transition-colors group-hover:text-[#3a4f35] sm:text-[18px]">
                Custom Order (தனிப்பயன் ஆர்டர்)
              </h3>

              <div className="mt-1.5 inline-flex flex-wrap items-center justify-center gap-1 text-[9.5px] font-medium tracking-[0.08em] text-[#496342] uppercase sm:mt-2 sm:gap-1.5 sm:text-[11px] sm:tracking-[0.12em]">
                <span>Other Items</span>
                <span aria-hidden="true" className="text-[#b89036]">·</span>
                <span className="inline-flex items-center gap-0.5 text-[#73551a] transition-colors group-hover:text-[#531420] sm:gap-1">
                  <span>Request</span>
                  <ArrowRight className="h-2.5 w-2.5 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-3 sm:w-3" />
                </span>
              </div>
            </div>
          </motion.button>
        );
      })()}
    </div>
  );
};
