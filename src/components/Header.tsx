import React, { useState } from 'react';
import { Menu, ShoppingBag, UserCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { BRAND_LOGO_PATH } from '../data/seedCatalog';
import type { RouteView } from '../types';

interface HeaderProps {
  route: RouteView;
  user: User | null;
  isAuthorizedAdmin: boolean;
  cartCount: number;
  cartButtonRef: React.RefObject<HTMLButtonElement | null>;
  onNavigate: (view: RouteView) => void;
  onOpenCart: () => void;
  onOpenSignIn: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  user,
  isAuthorizedAdmin,
  cartCount,
  cartButtonRef,
  onNavigate,
  onOpenCart,
  onOpenSignIn,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; view: RouteView; active: boolean }> = [
    { label: 'Home', view: { page: 'home' }, active: route.page === 'home' },
    {
      label: 'Catalog',
      view: { page: 'catalog' },
      active: route.page === 'catalog' || route.page === 'product',
    },
    { label: 'About', view: { page: 'about' }, active: route.page === 'about' },
    { label: 'Contact', view: { page: 'contact' }, active: route.page === 'contact' },
    { label: 'Wishlist', view: { page: 'wishlist' }, active: route.page === 'wishlist' },
  ];

  const handleNav = (view: RouteView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#b89036]/30 bg-[#f8f5ee]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Brand mark (single-line) */}
        <button
          type="button"
          onClick={() => handleNav({ page: 'home' })}
          className="flex shrink-0 items-center gap-3 whitespace-nowrap focus-visible:outline-[#b89036]"
          aria-label="AT TRADERS Home"
        >
          <img
            src={BRAND_LOGO_PATH}
            alt="AT TRADERS logo"
            className="h-10 w-10 rounded-full border border-[#b89036]/50 bg-[#f6f1e6] object-cover"
          />
          <span className="font-serif text-xl font-semibold tracking-[0.06em] text-[#531420] sm:text-2xl">
            AT TRADERS
          </span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.view)}
              className={`relative whitespace-nowrap shrink-0 py-1 text-[13px] font-medium tracking-[0.06em] transition-colors ${
                item.active ? 'text-[#531420]' : 'text-[#4f483d] hover:text-[#3a4f35]'
              }`}
            >
              {item.label}
              {item.active && (
                <motion.span
                  layoutId="header-nav-underline"
                  className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#b89036]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Sign In + Enquiry Cart + mobile drawer toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSignIn}
            className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-[#3c554e]/45 bg-[#fcfaf6] px-4 py-2 text-xs font-semibold tracking-[0.08em] text-[#0c2b22] transition-colors hover:border-[#b89036] hover:bg-[#e9efe6]"
            aria-label={user ? 'Open account menu' : 'Sign in'}
          >
            <UserCircle2 className="h-3.5 w-3.5 text-[#3c554e]" />
            <span>{user ? (user.displayName?.split(' ')[0] || 'Account') : 'Sign In'}</span>
          </button>

          <motion.button
            ref={cartButtonRef}
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full border border-[#b89036]/55 bg-[#531420] px-5 py-2 text-xs font-semibold tracking-[0.1em] text-[#f8f5ee] uppercase transition-colors hover:bg-[#661a29]"
            aria-label={`Open enquiry cart with ${cartCount} items`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#ead395]" />
            <span>Cart</span>
            <span className="tabular-nums text-[#ead395]">({cartCount})</span>
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center border border-[#b89036]/40 text-[#531420] lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#b89036]/25 bg-[#fcfaf6] lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col divide-y divide-[#b89036]/15 px-4 py-2">
              {navItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNav(item.view)}
                  className={`py-3.5 text-left text-sm font-medium tracking-[0.06em] ${
                    item.active ? 'text-[#531420]' : 'text-[#4f483d]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSignIn();
                }}
                className="py-3.5 text-left text-sm font-medium tracking-[0.06em] text-[#0c2b22]"
              >
                {user ? `Account (${user.email})` : 'Sign In'}
              </button>
              {isAuthorizedAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav({ page: 'admin' })}
                  className="py-3.5 text-left text-sm font-medium tracking-[0.06em] text-[#496342]"
                >
                  Admin Dashboard
                </button>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
