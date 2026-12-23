import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, MessageCircle } from 'lucide-react';
import type { Category, Product, RouteView, SiteSettings } from '../types';
import { BRAND_LOGO_PATH, GENERATED_IMAGES } from '../data/seedCatalog';
import { ProductCard } from './ProductCard';
import { PleatedCategoryDoors } from './PleatedCategoryDoors';
import {
  CountUpNumber,
  ScrollReveal,
  SqueezeButton,
} from './PremiumInteractions';

interface HomePageProps {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  wishlist: string[];
  onNavigate: (view: RouteView) => void;
  onAddToCart: (product: Product, sourceEl: HTMLElement | null) => void;
  onWhatsAppProduct: (product: Product) => void;
  onWhatsAppGeneral: () => void;
  onToggleWishlist: (productId: string) => void;
}

const WHY_CHOOSE_ITEMS = [
  {
    num: '01',
    title: 'Wide Product Range',
    desc: 'From heirloom millets and whole pulses to rice, spices, jaggery, and daily grocery essentials under one roof.',
  },
  {
    num: '02',
    title: 'Traditional Agricultural Products',
    desc: 'Celebrating time-honored Indian crops like Horse Gram (Kollu), Ragi, Green Gram, Sharbati Wheat, and Palm Jaggery.',
  },
  {
    num: '03',
    title: 'Multiple Varieties',
    desc: 'Choose from polished, unpolished, sortex, whole, split, and regional varieties matched to your cooking or trade needs.',
  },
  {
    num: '04',
    title: 'Carefully Sourced Products',
    desc: 'Transparent sourcing notes with verified origin details shared responsibly without exaggerated or unverified claims.',
  },
  {
    num: '05',
    title: 'Convenient Bulk Enquiries',
    desc: 'Combine multiple products, varieties, and pack sizes into one structured enquiry cart tailored for households and wholesalers.',
  },
  {
    num: '06',
    title: 'Direct WhatsApp Communication',
    desc: 'Reach AT TRADERS directly with one-click pre-filled WhatsApp messages for quick pricing and availability updates.',
  },
  {
    num: '07',
    title: 'Customer-Focused Service',
    desc: 'Personal attention across every order enquiry, helping families, retailers, and kitchens find the right grade and pack size.',
  },
  {
    num: '08',
    title: 'Commitment to Quality',
    desc: 'Consistent attention to cleanliness, dryness, natural color, aroma, and dependable packaging on every lot.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  categories,
  products,
  wishlist,
  onNavigate,
  onAddToCart,
  onWhatsAppProduct,
  onWhatsAppGeneral,
  onToggleWishlist,
}) => {
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const productCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
    }
    return counts;
  }, [products]);

  const featuredProducts = useMemo(
    () =>
      products
        .filter((p) => p.featured)
        .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99)),
    [products]
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="w-full overflow-x-clip">
      {/* =========================================================
          1. LUXURY FLUTED ARCHITECTURAL HERO WITH COMPANY BANNER
      ========================================================= */}
      <section className="fluted-hero-emerald relative flex min-h-[520px] flex-col justify-center overflow-hidden sm:min-h-[600px] lg:min-h-[82vh] lg:flex-row lg:items-center">
        {/* Luminous animated sage-teal light wave behind vertical fluted ribs (matches reference) */}
        <div
          aria-hidden="true"
          className="fluted-light-wave pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 58% at 28% 58%, rgba(114,174,156,0.48) 0%, rgba(60,85,78,0.28) 42%, transparent 74%), radial-gradient(ellipse 46% 52% at 78% 35%, rgba(249,247,242,0.16) 0%, rgba(60,85,78,0.22) 48%, transparent 76%)',
          }}
        />

        {/* All Devices: Full-bleed background image of the AT TRADERS storefront blended with fluted emerald glass (same look on phone, tablet & laptop) */}
        <img
          src={settings.heroImageUrl || GENERATED_IMAGES.heroBanner}
          alt="AT TRADERS — Quality, Trust, Together — Your Complete Grocery Partner storefront exterior with delivery truck and full category display"
          referrerPolicy="no-referrer"
          fetchPriority="high"
          decoding="sync"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Balanced left-weighted emerald/sage-teal/obsidian fluted scrim so copy pops and the storefront glows through on every screen size */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(0,0,0,0.82) 0%, rgba(12,43,34,0.78) 38%, rgba(60,85,78,0.34) 70%, rgba(12,43,34,0.42) 100%)',
          }}
        />

        {/* Signature vertical fluted/pleated glass ribbing (#0C2B22 / #3C554E / #000000 / #F9F7F2) */}
        <div
          aria-hidden="true"
          className="fluted-glass-ribs pointer-events-none absolute inset-0 opacity-45"
        />

        {/* Crisp luminous vertical highlight ribbon along the left side */}
        <div
          aria-hidden="true"
          className="fluted-light-wave pointer-events-none absolute inset-y-0 left-0 w-3/4 opacity-45 mix-blend-screen lg:w-3/5"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 32% 65%, rgba(114,174,156,0.55) 0%, rgba(60,85,78,0.22) 48%, transparent 78%)',
          }}
        />

        {/* Gentle top/bottom vignette blending cleanly into adjacent sections */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0.12) 76%, rgba(4,16,12,0.58) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            {/* Editorial Headline, Unmodified Logo Lockup, Quotes & Horizontal Oval Actions */}
            <div className="lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="flex items-center gap-3.5"
              >
                <div className="shrink-0 rounded-full border border-[#ead395]/65 bg-[#f6f1e6] p-0.5 shadow-[0_8px_24px_rgba(0,0,0,0.38)]">
                  <img
                    src={BRAND_LOGO_PATH}
                    alt="AT TRADERS — Quality, Trust, Together"
                    className="h-12 w-12 rounded-full object-contain sm:h-14 sm:w-14"
                  />
                </div>
                <p className="text-[11px] font-medium tracking-[0.22em] text-[#ead395] uppercase drop-shadow">
                  AT TRADERS · Your Complete Grocery Partner
                </p>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 font-serif text-[clamp(2.4rem,5.8vw,4.9rem)] font-medium leading-[1.05] text-[#f9f7f2] drop-shadow-[0_4px_24px_rgba(0,0,0,0.52)]"
              >
                {settings.heroHeadline}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="mt-4 max-w-xl font-serif text-lg italic leading-relaxed text-[#f1efe8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] sm:mt-5 sm:text-2xl"
              >
                “{settings.heroQuote}”
              </motion.p>

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.14 }}
                className="mt-3 text-xs font-medium tracking-[0.18em] text-[#ead395]/95 uppercase drop-shadow"
              >
                Rooted in Agriculture · Built on Trust · 30 kg &amp; 50 kg Bulk Supply
              </motion.p>

              {/* Horizontal Oval Action Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.18 }}
                className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-3.5"
              >
                <SqueezeButton
                  type="button"
                  variant="gold"
                  onClick={() => onNavigate({ page: 'catalog' })}
                  className="rounded-full px-7 py-3.5"
                >
                  <span>Explore Products</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </SqueezeButton>

                <SqueezeButton
                  type="button"
                  variant="burgundy"
                  onClick={() => scrollToSection('featured-products')}
                  className="rounded-full px-7 py-3.5"
                >
                  <span>Featured Products</span>
                </SqueezeButton>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onNavigate({ page: 'about' })}
                  className="inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-full border border-[#f9f7f2]/55 bg-[#0c2b22]/65 px-7 py-3.5 text-xs font-semibold tracking-[0.1em] text-[#f9f7f2] uppercase backdrop-blur-sm transition-colors hover:border-[#ead395] hover:text-[#ead395]"
                >
                  About Us
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={onWhatsAppGeneral}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-full border border-[#ead395]/65 bg-[#3c554e]/75 px-7 py-3.5 text-xs font-semibold tracking-[0.1em] text-[#f9f7f2] uppercase backdrop-blur-sm transition-colors hover:bg-[#3c554e]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#ead395]" />
                  <span>WhatsApp Enquiry</span>
                </motion.button>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          2. WHOLESALE COMPANY EXECUTIVE SHOWCASE
      ========================================================= */}
      <section className="fluted-hero-emerald relative overflow-hidden border-b border-[#b89036]/40 py-14 text-[#f9f7f2] sm:py-18">
        <div
          aria-hidden="true"
          className="fluted-light-wave pointer-events-none absolute inset-0 opacity-65"
          style={{
            background:
              'radial-gradient(ellipse 58% 60% at 72% 52%, rgba(114,174,156,0.42) 0%, rgba(60,85,78,0.24) 45%, transparent 76%), radial-gradient(ellipse 42% 50% at 22% 72%, rgba(249,247,242,0.12) 0%, transparent 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="fluted-glass-ribs pointer-events-none absolute inset-0 opacity-50"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden border border-[#ead395]/35 bg-[#081b15]/78 shadow-[0_24px_70px_rgba(0,0,0,0.42)] backdrop-blur-sm">
            <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
              <div className="aspect-[16/9] w-full overflow-hidden lg:col-span-7 lg:aspect-auto lg:h-full">
                <img
                  src={settings.heroImageUrl || GENERATED_IMAGES.heroBanner}
                  alt="AT TRADERS — Quality, Trust, Together — Your Complete Grocery Partner storefront exterior with delivery truck and full category display"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02] lg:min-h-[340px]"
                />
              </div>
              <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-5">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#ead395] uppercase">
                  Wholesale Company · Bulk &amp; Retail Supply
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#f9f7f2] sm:text-4xl">
                  Trusted Wholesale Agricultural Trading
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#dfe6e2]">
                  Supplying cleanly graded grains, pulses, wheat varieties, rice, jaggery, oil seeds, dry fruits, and spices for households, retailers, hotels, and bulk trade partners with direct WhatsApp and Gmail coordination.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <SqueezeButton
                    type="button"
                    variant="gold"
                    onClick={() => onNavigate({ page: 'catalog' })}
                  >
                    <span>Browse Wholesale Range</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </SqueezeButton>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'contact' })}
                    className="inline-flex items-center justify-center rounded-full border border-[#ead395]/55 px-6 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#3c554e]"
                  >
                    Bulk Enquiry
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          3. INTERACTIVE 3D PLEATED CATEGORY DOORS
      ========================================================= */}
      <section className="pleat-sage-light relative border-b border-[#b89036]/25 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#496342] uppercase">
                Curated Departments &amp; Custom Orders
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                Step Through Our Pleated Doors
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4f483d] sm:text-base">
                Select any pleated door to swing it open and enter that curated product department — or open the Custom Order door for unlisted items.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-12">
            <PleatedCategoryDoors
              categories={categories}
              productCounts={productCounts}
              onSelectCategory={(categoryId) => onNavigate({ page: 'catalog', categoryId })}
              onSelectCustomOrder={() => onNavigate({ page: 'catalog', categoryId: 'custom-order' })}
            />
          </div>
        </div>
      </section>

      {/* =========================================================
          4. SPECIAL FEATURED PRODUCTS
      ========================================================= */}
      <section
        id="featured-products"
        className="pleat-ivory relative border-b border-[#b89036]/25 py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col items-start justify-between gap-6 border-b border-[#b89036]/30 pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] text-[#496342] uppercase">
                  Signature Selection · {featuredProducts.length} Flagship Staples
                </p>
                <h2 className="mt-2 font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                  Special Featured Products
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4f483d] sm:text-base">
                  Our most sought-after traditional pulses, grains, spices, wheat, and natural sweeteners—elevated for everyday households and bulk trade enquiries.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate({ page: 'catalog' })}
                className="inline-flex shrink-0 items-center gap-2 border-b border-[#531420] pb-1 text-xs font-semibold tracking-[0.12em] text-[#531420] uppercase transition-colors hover:border-[#b89036] hover:text-[#3a4f35]"
              >
                <span>View Complete Catalog</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </ScrollReveal>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {featuredProducts.map((product, idx) => (
              <ScrollReveal key={product.id} delay={idx * 0.06}>
                <ProductCard
                  product={product}
                  categoryName={categoryMap.get(product.categoryId) || 'Featured'}
                  wishlisted={wishlist.includes(product.id)}
                  featuredShowcase
                  onView={(p) => onNavigate({ page: 'product', productId: p.id })}
                  onAddToCart={onAddToCart}
                  onWhatsApp={onWhatsAppProduct}
                  onToggleWishlist={onToggleWishlist}
                />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          4. WHY CHOOSE US + COUNT-UP NUMBERS
      ========================================================= */}
      <section className="pleat-gold-ivory relative py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Count-Up Milestones Row */}
          <ScrollReveal>
            <div className="grid grid-cols-2 gap-8 border-y border-[#b89036]/40 py-10 text-center lg:grid-cols-4">
              <div>
                <p className="font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                  <CountUpNumber value={categories.length} />
                </p>
                <p className="mt-1 text-xs font-medium tracking-[0.12em] text-[#496342] uppercase">
                  Pleated Categories
                </p>
              </div>
              <div>
                <p className="font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                  <CountUpNumber value={products.length} suffix="+" />
                </p>
                <p className="mt-1 text-xs font-medium tracking-[0.12em] text-[#496342] uppercase">
                  Agricultural Products
                </p>
              </div>
              <div>
                <p className="font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                  <CountUpNumber value={featuredProducts.length} />
                </p>
                <p className="mt-1 text-xs font-medium tracking-[0.12em] text-[#496342] uppercase">
                  Signature Highlights
                </p>
              </div>
              <div>
                <p className="font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                  <CountUpNumber value={1} />
                </p>
                <p className="mt-1 text-xs font-medium tracking-[0.12em] text-[#496342] uppercase">
                  Unified WhatsApp Cart
                </p>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal className="mt-16 text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#496342] uppercase">
              Our Promise in Every Grain
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
              Why Choose AT TRADERS
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item, idx) => (
              <ScrollReveal key={item.num} delay={idx * 0.04}>
                <div className="border-t border-[#b89036]/45 pt-5">
                  <span className="font-serif text-lg font-medium text-[#b89036] tabular-nums">
                    {item.num}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-[#531420]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4f483d]">
                    {item.desc}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
