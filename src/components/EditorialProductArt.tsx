import React, { useEffect, useId, useState } from 'react';

interface ProductVisualProps {
  imageUrl?: string;
  artVariant: string;
  name: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

/**
 * Renders either the real HD studio photograph (with safe fallback) or a bespoke
 * museum-grade botanical editorial plate matching the AT TRADERS palette
 * (Sage Green, Off-White, Deep Burgundy, Gold).
 */
export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  artVariant,
  name,
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#ede7d9] ${aspectClass} ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'low'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${aspectClass} ${className}`}>
      <EditorialPlate variant={artVariant} name={name} />
    </div>
  );
};

interface PlatePalette {
  bg: string;
  accent: string;
  primary: string;
  secondary: string;
  highlight: string;
  pleat: string;
  motif: 'jaggery' | 'wheat' | 'millet' | 'pulse' | 'rice' | 'spice' | 'pepper' | 'nut' | 'essential';
}

const PALETTES: Record<string, PlatePalette> = {
  'jaggery-gold': {
    bg: '#f2e6cf',
    accent: '#8b531c',
    primary: '#a46421',
    secondary: '#6e3f12',
    highlight: '#e4b968',
    pleat: 'rgba(139,83,28,0.09)',
    motif: 'jaggery',
  },
  'jaggery-dark': {
    bg: '#ebe1d2',
    accent: '#543018',
    primary: '#42220f',
    secondary: '#7a4b25',
    highlight: '#c89b54',
    pleat: 'rgba(66,34,15,0.09)',
    motif: 'jaggery',
  },
  'wheat-golden': {
    bg: '#efe9d8',
    accent: '#a9812b',
    primary: '#c49b40',
    secondary: '#7d5f1d',
    highlight: '#ebd28a',
    pleat: 'rgba(169,129,43,0.1)',
    motif: 'wheat',
  },
  'flour-cream': {
    bg: '#f4efe5',
    accent: '#b6a17c',
    primary: '#dfd5c2',
    secondary: '#8f7d5d',
    highlight: '#fcfaf4',
    pleat: 'rgba(143,125,93,0.09)',
    motif: 'wheat',
  },
  'millet-ragi': {
    bg: '#e8ebe3',
    accent: '#6d3528',
    primary: '#5a2a1f',
    secondary: '#3f5639',
    highlight: '#a86b59',
    pleat: 'rgba(63,86,57,0.09)',
    motif: 'millet',
  },
  'millet-gold': {
    bg: '#f0eadb',
    accent: '#b1872f',
    primary: '#c69e43',
    secondary: '#4c6545',
    highlight: '#ebd38e',
    pleat: 'rgba(177,135,47,0.09)',
    motif: 'millet',
  },
  'millet-amber': {
    bg: '#eae9df',
    accent: '#7a6f4d',
    primary: '#8e825a',
    secondary: '#495f42',
    highlight: '#ccc29c',
    pleat: 'rgba(73,95,66,0.09)',
    motif: 'millet',
  },
  'millet-cream': {
    bg: '#eef0e8',
    accent: '#7c8b6e',
    primary: '#c9c2aa',
    secondary: '#4b5f45',
    highlight: '#f7f4ec',
    pleat: 'rgba(75,95,69,0.08)',
    motif: 'millet',
  },
  'pulse-red': {
    bg: '#f2e8e4',
    accent: '#6f242c',
    primary: '#823b2c',
    secondary: '#4c181f',
    highlight: '#c17f6a',
    pleat: 'rgba(111,36,44,0.08)',
    motif: 'pulse',
  },
  'pulse-green': {
    bg: '#e5ece2',
    accent: '#4a6842',
    primary: '#58784e',
    secondary: '#2e4529',
    highlight: '#9db792',
    pleat: 'rgba(74,104,66,0.1)',
    motif: 'pulse',
  },
  'pulse-dark': {
    bg: '#e9e4df',
    accent: '#3e332f',
    primary: '#2c2523',
    secondary: '#6b5a52',
    highlight: '#a08c7d',
    pleat: 'rgba(44,37,35,0.09)',
    motif: 'pulse',
  },
  'pulse-cream': {
    bg: '#f3eee2',
    accent: '#b49868',
    primary: '#dbcba9',
    secondary: '#6e5c3e',
    highlight: '#fbf8f1',
    pleat: 'rgba(180,152,104,0.1)',
    motif: 'pulse',
  },
  'dal-yellow': {
    bg: '#f5edda',
    accent: '#be912c',
    primary: '#d9a938',
    secondary: '#8a6216',
    highlight: '#f2d987',
    pleat: 'rgba(190,145,44,0.1)',
    motif: 'pulse',
  },
  'rice-white': {
    bg: '#f1efe8',
    accent: '#78896f',
    primary: '#e5dfd1',
    secondary: '#4b5c43',
    highlight: '#ffffff',
    pleat: 'rgba(75,92,67,0.08)',
    motif: 'rice',
  },
  'rice-long': {
    bg: '#eef0ea',
    accent: '#b8943c',
    primary: '#eae3d2',
    secondary: '#3c5137',
    highlight: '#ffffff',
    pleat: 'rgba(184,148,60,0.1)',
    motif: 'rice',
  },
  'rice-brown': {
    bg: '#ece5d9',
    accent: '#7d5d3c',
    primary: '#9e7c55',
    secondary: '#523922',
    highlight: '#d3b896',
    pleat: 'rgba(82,57,34,0.09)',
    motif: 'rice',
  },
  'rice-red': {
    bg: '#f0e4e2',
    accent: '#6c242e',
    primary: '#8e3d3a',
    secondary: '#4a171f',
    highlight: '#cc8a7f',
    pleat: 'rgba(108,36,46,0.09)',
    motif: 'rice',
  },
  'spice-turmeric': {
    bg: '#f2e6cf',
    accent: '#c48617',
    primary: '#d6971c',
    secondary: '#5e1926',
    highlight: '#f4ca5c',
    pleat: 'rgba(94,25,38,0.08)',
    motif: 'spice',
  },
  'spice-chilli': {
    bg: '#f0e2e3',
    accent: '#7a1925',
    primary: '#961e2b',
    secondary: '#470f17',
    highlight: '#d66862',
    pleat: 'rgba(122,25,37,0.09)',
    motif: 'spice',
  },
  'spice-seed': {
    bg: '#ede8da',
    accent: '#8a6f3f',
    primary: '#9e814a',
    secondary: '#4b5a3f',
    highlight: '#d9c393',
    pleat: 'rgba(75,90,63,0.09)',
    motif: 'spice',
  },
  'spice-green': {
    bg: '#e6ede2',
    accent: '#4a6840',
    primary: '#648556',
    secondary: '#2d4426',
    highlight: '#abc39c',
    pleat: 'rgba(45,68,38,0.1)',
    motif: 'spice',
  },
  'spice-bark': {
    bg: '#ede3db',
    accent: '#613426',
    primary: '#754130',
    secondary: '#422017',
    highlight: '#b8886e',
    pleat: 'rgba(97,52,38,0.09)',
    motif: 'spice',
  },
  'pepper-nilgiris': {
    bg: '#e0e7df',
    accent: '#283826',
    primary: '#1f2320',
    secondary: '#3c5438',
    highlight: '#b89036',
    pleat: 'rgba(40,56,38,0.1)',
    motif: 'pepper',
  },
  'pepper-dark': {
    bg: '#e4e5e0',
    accent: '#2a2e28',
    primary: '#222320',
    secondary: '#485242',
    highlight: '#968255',
    pleat: 'rgba(34,35,32,0.09)',
    motif: 'pepper',
  },
  'pepper-white': {
    bg: '#f2eee4',
    accent: '#a9976c',
    primary: '#ddd3b8',
    secondary: '#6a5d42',
    highlight: '#fffdf7',
    pleat: 'rgba(106,93,66,0.08)',
    motif: 'pepper',
  },
  'nut-peanut': {
    bg: '#f0e5d7',
    accent: '#8a5233',
    primary: '#ad6d47',
    secondary: '#59311c',
    highlight: '#deb18d',
    pleat: 'rgba(138,82,51,0.09)',
    motif: 'nut',
  },
  'nut-coconut': {
    bg: '#eeece4',
    accent: '#6b4d34',
    primary: '#7a583b',
    secondary: '#3b4e35',
    highlight: '#faf8f2',
    pleat: 'rgba(59,78,53,0.08)',
    motif: 'nut',
  },
  'nut-cashew': {
    bg: '#f3ede0',
    accent: '#b48c44',
    primary: '#e5d4b0',
    secondary: '#6e5226',
    highlight: '#fdfaf2',
    pleat: 'rgba(180,140,68,0.1)',
    motif: 'nut',
  },
  'nut-almond': {
    bg: '#efe5d8',
    accent: '#854c29',
    primary: '#a86538',
    secondary: '#542d16',
    highlight: '#d9a479',
    pleat: 'rgba(133,76,41,0.09)',
    motif: 'nut',
  },
  'essential-white': {
    bg: '#f2efe9',
    accent: '#b09a6a',
    primary: '#f8f6f0',
    secondary: '#5e1926',
    highlight: '#ffffff',
    pleat: 'rgba(94,25,38,0.06)',
    motif: 'essential',
  },
};

const EditorialPlate: React.FC<{ variant: string; name: string }> = ({ variant, name }) => {
  const p = PALETTES[variant] || PALETTES['wheat-golden'];
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <div
      className="relative h-full w-full flex items-center justify-center overflow-hidden transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      style={{
        backgroundColor: p.bg,
        backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.05) 3px, ${p.pleat} 16px, rgba(255,255,255,0.18) 18px, transparent 34px)`,
      }}
      role="img"
      aria-label={`${name} botanical illustration`}
    >
      {/* Subtle golden hairline inset border */}
      <div className="pointer-events-none absolute inset-3 border border-[#b89036]/30" />
      <div className="pointer-events-none absolute inset-4 border border-[#b89036]/15" />

      {/* Warm radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(255,252,244,0.68) 0%, rgba(255,252,244,0.1) 58%, rgba(44,36,24,0.08) 100%)',
        }}
      />

      {/* Bespoke botanical/commodity SVG composition */}
      <svg
        viewBox="0 0 360 270"
        className="relative z-10 h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`glow-${uid}`} cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor={p.highlight} stopOpacity="0.45" />
            <stop offset="100%" stopColor={p.highlight} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`obj-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.highlight} />
            <stop offset="48%" stopColor={p.primary} />
            <stop offset="100%" stopColor={p.secondary} />
          </linearGradient>
        </defs>

        <circle cx="180" cy="136" r="92" fill={`url(#glow-${uid})`} />

        {/* Subtle heritage arch */}
        <path
          d="M95 215 L95 128 A85 85 0 0 1 265 128 L265 215"
          stroke="#b89036"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {p.motif === 'jaggery' && (
          <g transform="translate(0, 8)">
            {/* Shadow */}
            <ellipse cx="180" cy="196" rx="88" ry="13" fill={p.secondary} fillOpacity="0.22" />
            {/* Pedestal saucer */}
            <ellipse cx="180" cy="184" rx="82" ry="14" fill="#f7f2e6" stroke="#b89036" strokeWidth="1" />
            {/* Main sculpted jaggery block */}
            <path
              d="M116 140 L176 112 L244 136 L236 178 L178 194 L120 174 Z"
              fill={`url(#obj-${uid})`}
              stroke={p.secondary}
              strokeOpacity="0.4"
            />
            <path d="M116 140 L178 158 L244 136 L176 112 Z" fill={p.highlight} fillOpacity="0.55" />
            <path d="M178 158 L178 194 L236 178 L244 136 Z" fill={p.secondary} fillOpacity="0.35" />
            {/* Secondary jaggery cube */}
            <path
              d="M138 106 L172 90 L204 102 L198 130 L166 140 L138 128 Z"
              fill={`url(#obj-${uid})`}
            />
            <path d="M138 106 L168 117 L204 102 L172 90 Z" fill={p.highlight} fillOpacity="0.6" />
            {/* Golden powder pile */}
            <path d="M214 185 Q236 154 258 185 Z" fill={p.primary} />
            <circle cx="232" cy="174" r="1.5" fill={p.highlight} />
            <circle cx="242" cy="178" r="1.8" fill={p.secondary} fillOpacity="0.4" />
            {/* Cane leaf silhouette */}
            <path d="M74 176 Q104 118 126 98" stroke="#4a6342" strokeWidth="2" strokeLinecap="round" />
            <path d="M88 154 Q112 138 120 112 Q96 122 88 154Z" fill="#5d7c54" fillOpacity="0.82" />
            <path d="M286 172 Q262 126 244 108" stroke="#4a6342" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M270 148 Q250 132 246 112 Q264 120 270 148Z" fill="#4a6342" fillOpacity="0.78" />
          </g>
        )}

        {p.motif === 'wheat' && (
          <g transform="translate(0, 6)">
            <ellipse cx="180" cy="204" rx="76" ry="10" fill={p.secondary} fillOpacity="0.16" />
            {/* Central and flanking golden wheat stalks */}
            {[
              { x: 180, rot: 0, s: 1 },
              { x: 152, rot: -22, s: 0.9 },
              { x: 208, rot: 22, s: 0.9 },
              { x: 128, rot: -38, s: 0.72 },
              { x: 232, rot: 38, s: 0.72 },
            ].map((stalk, i) => (
              <g key={i} transform={`translate(${stalk.x}, 202) rotate(${stalk.rot}) scale(${stalk.s})`}>
                <path d="M0 0 Q2 -65 0 -132" stroke={p.secondary} strokeWidth="2" strokeLinecap="round" />
                {Array.from({ length: 7 }).map((_, k) => (
                  <g key={k} transform={`translate(0, ${-44 - k * 12})`}>
                    <ellipse
                      cx="-9"
                      cy="0"
                      rx="9"
                      ry="4.2"
                      transform="rotate(-36 -9 0)"
                      fill={`url(#obj-${uid})`}
                    />
                    <ellipse
                      cx="9"
                      cy="0"
                      rx="9"
                      ry="4.2"
                      transform="rotate(36 9 0)"
                      fill={`url(#obj-${uid})`}
                    />
                  </g>
                ))}
                {/* Awns */}
                <path d="M0 -132 L-8 -154 M0 -132 L0 -158 M0 -132 L8 -154" stroke="#b89036" strokeWidth="0.9" strokeOpacity="0.85" />
              </g>
            ))}
            {/* Twine tie */}
            <path d="M164 182 Q180 189 196 182" stroke="#531420" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {(p.motif === 'pulse' || p.motif === 'millet' || p.motif === 'rice') && (
          <g transform="translate(0, 8)">
            <ellipse cx="180" cy="192" rx="78" ry="12" fill={p.secondary} fillOpacity="0.2" />
            {/* Mound of grains */}
            <path d="M114 142 Q180 76 246 142 Z" fill={p.primary} />
            <path d="M126 142 Q180 86 234 142 Z" fill={p.highlight} fillOpacity="0.25" />
            {/* Individual textured grains */}
            {Array.from({ length: 24 }).map((_, idx) => {
              const gx = 132 + ((idx * 37) % 98);
              const gy = 112 + ((idx * 23) % 28);
              return (
                <ellipse
                  key={idx}
                  cx={gx}
                  cy={gy}
                  rx={p.motif === 'rice' ? 5.5 : 4.2}
                  ry={p.motif === 'rice' ? 2.1 : 3.2}
                  transform={`rotate(${(idx * 41) % 180} ${gx} ${gy})`}
                  fill={idx % 3 === 0 ? p.highlight : idx % 2 === 0 ? p.secondary : p.primary}
                  fillOpacity="0.85"
                />
              );
            })}
            {/* Handcrafted ceramic bowl */}
            <path d="M108 138 Q112 192 180 192 Q248 192 252 138 Z" fill="#f7f2e8" stroke={p.accent} strokeWidth="1.2" />
            <path d="M108 138 Q180 150 252 138" stroke="#b89036" strokeWidth="1.5" />
            <path d="M132 162 Q180 171 228 162" stroke="#b89036" strokeOpacity="0.35" strokeWidth="1" />
            {/* Scattered foreground grains */}
            <ellipse cx="94" cy="186" rx="4.5" ry="3" fill={p.primary} />
            <ellipse cx="268" cy="188" rx="4" ry="2.8" fill={p.secondary} />
            <ellipse cx="256" cy="196" rx="4.2" ry="2.8" fill={p.primary} />
            <ellipse cx="106" cy="195" rx="3.8" ry="2.5" fill={p.secondary} />
            {/* Brass spoon */}
            <path d="M234 118 L272 86" stroke="#b89036" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="228" cy="122" rx="10" ry="6" transform="rotate(-38 228 122)" fill="#d6b462" />
          </g>
        )}

        {(p.motif === 'spice' || p.motif === 'pepper') && (
          <g transform="translate(0, 8)">
            <ellipse cx="180" cy="190" rx="82" ry="12" fill={p.secondary} fillOpacity="0.22" />
            {/* Shallow heirloom tray */}
            <ellipse cx="180" cy="172" rx="80" ry="22" fill="#fcfaf4" stroke="#b89036" strokeWidth="1.4" />
            <ellipse cx="180" cy="168" rx="68" ry="16" fill={p.accent} fillOpacity="0.16" />
            {/* Spice mound */}
            <path d="M132 168 Q180 112 228 168 Z" fill={`url(#obj-${uid})`} />
            {/* Vine & berries or pods */}
            <path d="M98 118 Q138 92 178 106 Q216 120 264 96" stroke="#3c5438" strokeWidth="2" strokeLinecap="round" />
            <path d="M116 108 Q106 86 126 80 Q132 98 116 108Z" fill="#4f6b47" />
            <path d="M240 106 Q234 82 256 78 Q260 98 240 106Z" fill="#3c5438" />
            {Array.from({ length: 18 }).map((_, i) => (
              <circle
                key={i}
                cx={138 + ((i * 19) % 86)}
                cy={142 + ((i * 17) % 24)}
                r={p.motif === 'pepper' ? 3.8 : 3.2}
                fill={i % 3 === 0 ? p.secondary : i % 2 === 0 ? p.primary : p.highlight}
              />
            ))}
          </g>
        )}

        {(p.motif === 'nut' || p.motif === 'essential') && (
          <g transform="translate(0, 8)">
            <ellipse cx="180" cy="192" rx="76" ry="11" fill={p.secondary} fillOpacity="0.18" />
            {/* Apothecary stoneware jar silhouette */}
            <path d="M142 184 L138 116 Q138 96 162 92 L198 92 Q222 96 222 116 L218 184 Q180 194 142 184Z" fill="#fbf8f2" stroke="#b89036" strokeWidth="1.2" />
            <rect x="152" y="76" width="56" height="16" rx="3" fill={p.secondary} />
            <rect x="152" y="118" width="56" height="44" fill={p.primary} fillOpacity="0.22" stroke="#b89036" strokeOpacity="0.55" strokeWidth="1" />
            {/* Decorative botanical sprig */}
            <path d="M180 150 L180 128" stroke={p.secondary} strokeWidth="1.2" />
            <path d="M180 138 Q169 132 169 124 Q179 126 180 138Z" fill="#4e6946" />
            <path d="M180 138 Q191 132 191 124 Q181 126 180 138Z" fill="#4e6946" />
            {/* Accompanying nut shapes */}
            <ellipse cx="114" cy="176" rx="16" ry="10" transform="rotate(-18 114 176)" fill={`url(#obj-${uid})`} />
            <ellipse cx="246" cy="176" rx="15" ry="9" transform="rotate(14 246 176)" fill={`url(#obj-${uid})`} />
          </g>
        )}
      </svg>

      {/* Quiet bottom serif monogram stamp */}
      <div className="pointer-events-none absolute bottom-5 left-0 right-0 flex justify-center">
        <span className="font-serif text-[11px] tracking-[0.22em] text-[#531420]/70 uppercase">
          AT Traders
        </span>
      </div>
    </div>
  );
};
