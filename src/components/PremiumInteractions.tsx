import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { Check, Heart, Send, MessageCircle, ShoppingBag } from 'lucide-react';

// 1. BUTTON SQUEEZE
interface SqueezeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'burgundy' | 'sage' | 'gold' | 'outline' | 'ghost';
  size?: 'default' | 'card';
  children: React.ReactNode;
}

export const SqueezeButton: React.FC<SqueezeButtonProps> = ({
  variant = 'burgundy',
  size = 'default',
  className = '',
  children,
  ...props
}) => {
  const styles: Record<string, string> = {
    burgundy: 'bg-[#531420] text-[#f8f5ee] hover:bg-[#661a29] border border-[#b89036]/40',
    sage: 'bg-[#3a4f35] text-[#f8f5ee] hover:bg-[#496342] border border-[#b89036]/30',
    gold: 'bg-[#b89036] text-[#26231e] hover:bg-[#cfa94d] border border-[#967224]/50',
    outline: 'bg-transparent text-[#531420] border border-[#b89036]/70 hover:bg-[#531420] hover:text-[#f8f5ee]',
    ghost: 'bg-transparent text-[#3a4f35] hover:bg-[#e3ebe0]/70 border border-transparent',
  };

  const sizeClass =
    size === 'card'
      ? 'gap-1 px-2.5 py-2 text-[10px] tracking-[0.06em] sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-xs sm:tracking-[0.1em]'
      : 'gap-2 px-6 py-2.5 text-xs tracking-[0.1em]';

  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-full font-semibold uppercase transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${styles[variant]} ${className}`}
      {...(props as React.ComponentProps<typeof motion.button>)}
    >
      {children}
    </motion.button>
  );
};

// 2. LOADING SHIMMER
export const ShimmerCardGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="overflow-hidden border border-[#b89036]/20 bg-[#fcfaf6]">
        <div className="aspect-[4/3] w-full shimmer-surface" />
        <div className="space-y-3 p-5">
          <div className="h-3 w-1/3 shimmer-surface" />
          <div className="h-5 w-2/3 shimmer-surface" />
          <div className="h-3.5 w-full shimmer-surface" />
          <div className="h-3.5 w-5/6 shimmer-surface" />
          <div className="flex gap-2 pt-2">
            <div className="h-9 flex-1 shimmer-surface" />
            <div className="h-9 w-24 shimmer-surface" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

// 3. BASKET FLY
export interface FlyParticle {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
}

export const BasketFlyLayer: React.FC<{ particles: FlyParticle[] }> = ({ particles }) => (
  <div className="pointer-events-none fixed inset-0 z-[90]">
    <AnimatePresence>
      {particles.map((p) => {
        const midX = (p.startX + p.targetX) / 2;
        const midY = Math.min(p.startY, p.targetY) - 110;
        return (
          <motion.div
            key={p.id}
            initial={{ x: p.startX, y: p.startY, scale: 1, opacity: 1 }}
            animate={{
              x: [p.startX, midX, p.targetX],
              y: [p.startY, midY, p.targetY],
              scale: [1, 1.25, 0.35],
              opacity: [1, 1, 0.2],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-0 top-0 -ml-3.5 -mt-3.5 flex h-7 w-7 items-center justify-center rounded-full border border-[#fcfaf6] bg-[#531420] text-[#ead395] shadow-[0_8px_20px_rgba(83,20,32,0.45)]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
          </motion.div>
        );
      })}
    </AnimatePresence>
  </div>
);

// 4. STICKY ENQUIRY BAR (<= 15% mobile height)
interface StickyEnquiryBarProps {
  visible: boolean;
  cartCount: number;
  contextLabel?: string;
  onOpenCart: () => void;
  onWhatsApp: () => void;
}

export const StickyEnquiryBar: React.FC<StickyEnquiryBarProps> = ({
  visible,
  cartCount,
  contextLabel,
  onOpenCart,
  onWhatsApp,
}) => (
  <AnimatePresence>
    {visible && (
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#b89036]/50 bg-[#2c0910]/96 px-4 py-2.5 text-[#f8f5ee] backdrop-blur-md shadow-[0_-8px_30px_rgba(44,9,16,0.22)]"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-serif text-sm tracking-wide text-[#ead395] sm:text-base">
              {contextLabel || 'AT TRADERS — Direct Trade & Pantry Enquiries'}
            </p>
            <p className="hidden text-[11px] text-[#f8f5ee]/75 sm:block">
              Combine multiple items in your cart and send one instant enquiry on WhatsApp.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {cartCount > 0 && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={onOpenCart}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#ead395]/50 bg-[#410e18] px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#ead395] uppercase transition-colors hover:bg-[#531420]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span className="tabular-nums">Cart ({cartCount})</span>
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={onWhatsApp}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#b89036] px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#26231e] uppercase transition-colors hover:bg-[#cfa94d]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp Enquiry</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

// 5. INSTANT FORM TICK
interface ValidatedFieldProps {
  label: string;
  valid: boolean;
  error?: string;
  children: React.ReactNode;
}

export const ValidatedField: React.FC<ValidatedFieldProps> = ({
  label,
  valid,
  error,
  children,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between">
      <label className="text-xs font-semibold tracking-[0.08em] text-[#496342] uppercase">
        {label}
      </label>
      <AnimatePresence>
        {valid && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 20 }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3a4f35]"
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#3a4f35] text-[#f8f5ee]">
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
            <span>Ready</span>
          </motion.span>
        )}
      </AnimatePresence>
    </div>
    {children}
    {error && <p className="text-xs text-[#7c2435]">{error}</p>}
  </div>
);

// 6. SLIDING TABS
export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

interface SlidingTabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutId?: string;
  className?: string;
}

export const SlidingTabs: React.FC<SlidingTabsProps> = ({
  tabs,
  activeId,
  onChange,
  layoutId = 'active-sliding-tab',
  className = '',
}) => (
  <div
    className={`flex items-center gap-1 overflow-x-auto border-b border-[#b89036]/30 pb-0 ${className}`}
    role="tablist"
  >
    {tabs.map((tab) => {
      const active = tab.id === activeId;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`relative whitespace-nowrap shrink-0 px-4 py-3 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
            active ? 'text-[#531420]' : 'text-[#5c5346] hover:text-[#3a4f35]'
          }`}
        >
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="tabular-nums text-[10px] opacity-65">({tab.count})</span>
            )}
          </span>
          {active && (
            <motion.span
              layoutId={layoutId}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-x-0 bottom-0 h-[2px] bg-[#531420]"
            />
          )}
        </button>
      );
    })}
  </div>
);

// 7. COUNT-UP NUMBERS
interface CountUpNumberProps {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
}

export const CountUpNumber: React.FC<CountUpNumberProps> = ({
  value,
  suffix = '',
  duration = 1400,
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, value, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
};

// 8. SCROLL REVEAL
interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  delay = 0,
  className = '',
}) => (
  <motion.div
    initial={{ opacity: 0, y: 22 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.14 }}
    transition={{ duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

// 9. SEND-TO-SENT ANIMATION
interface SendToSentButtonProps {
  state: 'idle' | 'sending' | 'sent';
  idleLabel: string;
  sentLabel?: string;
  type?: 'button' | 'submit';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export const SendToSentButton: React.FC<SendToSentButtonProps> = ({
  state,
  idleLabel,
  sentLabel = 'Enquiry Sent',
  type = 'button',
  onClick,
  disabled,
  className = '',
}) => (
  <motion.button
    type={type}
    disabled={disabled || state === 'sending'}
    onClick={onClick}
    whileTap={{ scale: 0.95 }}
    className={`relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full border border-[#b89036]/60 px-7 py-3 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
      state === 'sent'
        ? 'bg-[#3a4f35] text-[#f8f5ee]'
        : 'bg-[#531420] text-[#f8f5ee] hover:bg-[#661a29]'
    } ${className}`}
  >
    <AnimatePresence mode="wait">
      {state === 'idle' && (
        <motion.span
          key="idle"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, x: 18 }}
          transition={{ duration: 0.2 }}
          className="inline-flex items-center gap-2"
        >
          <Send className="h-3.5 w-3.5 text-[#ead395]" />
          <span>{idleLabel}</span>
        </motion.span>
      )}
      {state === 'sending' && (
        <motion.span
          key="sending"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.24 }}
          className="inline-flex items-center gap-2"
        >
          <motion.span
            animate={{ x: [0, 8, 0], rotate: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 0.7 }}
          >
            <Send className="h-3.5 w-3.5 text-[#ead395]" />
          </motion.span>
          <span>Sending...</span>
        </motion.span>
      )}
      {state === 'sent' && (
        <motion.span
          key="sent"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
          className="inline-flex items-center gap-2"
        >
          <Check className="h-4 w-4 text-[#ead395]" strokeWidth={2.5} />
          <span>{sentLabel}</span>
        </motion.span>
      )}
    </AnimatePresence>
  </motion.button>
);

// 10. FILLING HEART WISHLIST
interface WishlistHeartButtonProps {
  active: boolean;
  onToggle: (e: React.MouseEvent<HTMLButtonElement>) => void;
  size?: 'sm' | 'md';
  label?: string;
}

export const WishlistHeartButton: React.FC<WishlistHeartButtonProps> = ({
  active,
  onToggle,
  size = 'sm',
  label = 'Save to wishlist',
}) => {
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!active) {
      setBurstKey((k) => k + 1);
    }
    onToggle(e);
  };

  const dim = size === 'md' ? 'h-10 w-10' : 'h-9 w-9';
  const iconDim = size === 'md' ? 'h-4.5 w-4.5' : 'h-4 w-4';

  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={active}
      whileTap={{ scale: 0.85 }}
      onClick={handleClick}
      className={`relative flex ${dim} shrink-0 items-center justify-center rounded-full border border-[#b89036]/45 bg-[#fcfaf6]/95 transition-colors hover:border-[#531420]`}
    >
      {/* Subtle golden burst particles on fill */}
      <AnimatePresence>
        {burstKey > 0 && active && (
          <motion.span
            key={burstKey}
            initial={{ scale: 0.4, opacity: 0.9 }}
            animate={{ scale: 1.9, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-full border border-[#b89036]"
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={active ? { scale: [1, 1.28, 1] } : { scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Heart
          className={`${iconDim} transition-colors duration-200 ${
            active ? 'fill-[#531420] text-[#531420]' : 'fill-transparent text-[#531420]/75'
          }`}
          strokeWidth={1.75}
        />
      </motion.div>
    </motion.button>
  );
};
