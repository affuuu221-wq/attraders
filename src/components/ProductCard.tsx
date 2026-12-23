import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, MessageCircle, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { ProductVisual } from './EditorialProductArt';
import { SqueezeButton, WishlistHeartButton } from './PremiumInteractions';

interface ProductCardProps {
  product: Product;
  categoryName: string;
  wishlisted: boolean;
  featuredShowcase?: boolean;
  onView: (product: Product) => void;
  onAddToCart: (product: Product, sourceEl: HTMLElement | null) => void;
  onWhatsApp: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const FEATURED_TONES: Record<string, string> = {
  ivory: 'bg-[#fcfaf5] border-[#b89036]/35',
  sage: 'bg-[#eaf0e6] border-[#496342]/30',
  linen: 'bg-[#f4efe5] border-[#b89036]/35',
  burgundy: 'bg-[#f6edef] border-[#661a29]/30',
  gold: 'bg-[#f6eed9] border-[#b89036]/45',
  forest: 'bg-[#e6ece4] border-[#3a4f35]/35',
};

const ProductCardComponent: React.FC<ProductCardProps> = ({
  product,
  categoryName,
  wishlisted,
  featuredShowcase = false,
  onView,
  onAddToCart,
  onWhatsApp,
  onToggleWishlist,
}) => {
  const toneClass = featuredShowcase
    ? FEATURED_TONES[product.featuredBgTone || 'ivory'] || FEATURED_TONES.ivory
    : 'bg-[#fcfaf6] border-[#b89036]/22';

  const innerContent = (
    <>
      {/* Image / Botanical Plate */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onView(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onView(product);
          }
        }}
        className="relative cursor-pointer overflow-hidden"
      >
        <ProductVisual
          imageUrl={product.imageUrl}
          artVariant={product.artVariant}
          name={product.name}
          aspectClass="aspect-[4/3]"
        />

        {/* Top-right filling heart wishlist */}
        <div className="absolute right-2 top-2 z-20 sm:right-3 sm:top-3">
          <WishlistHeartButton
            active={wishlisted}
            onToggle={() => onToggleWishlist(product.id)}
            label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          />
        </div>

        {/* Subtle golden hairline along bottom edge of photo */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-[#b89036]/35" />
      </div>

      {/* Details */}
      <div className={`flex flex-1 flex-col ${featuredShowcase ? 'p-3 sm:p-6 lg:p-7' : 'p-3 sm:p-5'}`}>
        <div className="flex items-center gap-1.5 text-[9.5px] font-medium tracking-[0.06em] text-[#496342] uppercase sm:gap-2 sm:text-[11px] sm:tracking-[0.08em]">
          <span className="truncate">{categoryName}</span>
          {product.categoryId === 'pepper-nilgiris' && (
            <>
              <span aria-hidden="true" className="hidden text-[#b89036] sm:inline">·</span>
              <span className="hidden shrink-0 text-[#73551a] sm:inline">Nilgiris Region</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onView(product)}
          className="mt-1.5 text-left sm:mt-2"
        >
          <h3
            className={`font-serif font-semibold leading-snug text-[#531420] transition-colors group-hover:text-[#3a4f35] ${
              featuredShowcase ? 'text-[15.5px] sm:text-2xl lg:text-[26px]' : 'text-[15px] sm:text-xl'
            }`}
          >
            {product.name}
          </h3>
        </button>

        <p
          className={`mt-1.5 flex-1 leading-relaxed text-[#4f483d] sm:mt-2 ${
            featuredShowcase ? 'line-clamp-2 text-[11.5px] sm:line-clamp-none sm:text-sm' : 'line-clamp-2 text-[11.5px] sm:text-[13px]'
          }`}
        >
          {product.shortDescription}
        </p>

        {featuredShowcase && product.varieties.length > 0 && (
          <p className="mt-3 hidden text-xs text-[#6d6355] sm:block">
            {product.varieties.slice(0, 3).join(' · ')}
          </p>
        )}

        {/* Actions */}
        <div className="mt-3 flex flex-col gap-1.5 border-t border-[#b89036]/20 pt-3 sm:mt-5 sm:gap-2.5 sm:pt-4">
          <div className="flex flex-col items-stretch gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            <SqueezeButton
              type="button"
              variant="burgundy"
              size="card"
              onClick={(e) => onAddToCart(product, e.currentTarget)}
              className="flex-1"
            >
              <ShoppingBag className="h-3 w-3 text-[#ead395] sm:h-3.5 sm:w-3.5" />
              <span>Add to Cart</span>
            </SqueezeButton>

            <SqueezeButton
              type="button"
              variant="outline"
              size="card"
              onClick={() => onView(product)}
              aria-label={`View ${product.name} details`}
            >
              <span>View Product</span>
              <ArrowUpRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </SqueezeButton>
          </div>

          <button
            type="button"
            onClick={() => onWhatsApp(product)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#3a4f35]/30 bg-[#e9efe6]/70 px-2.5 py-1.5 text-[9.5px] font-semibold tracking-[0.08em] text-[#293825] uppercase transition-colors hover:bg-[#3a4f35] hover:text-[#f8f5ee] sm:gap-2 sm:px-4 sm:py-2 sm:text-[11px] sm:tracking-[0.1em]"
          >
            <MessageCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>WhatsApp Enquiry</span>
          </button>
        </div>
      </div>
    </>
  );

  if (featuredShowcase) {
    return (
      <motion.article
        whileHover={{ y: -6, rotateX: 1.5, rotateY: -1.5 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformPerspective: 1000 }}
        className={`group flex h-full flex-col overflow-hidden border transition-shadow duration-300 hover:shadow-[0_20px_50px_rgba(44,9,16,0.12)] ${toneClass}`}
      >
        {innerContent}
      </motion.article>
    );
  }

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden border transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(44,9,16,0.1)] [content-visibility:auto] [contain-intrinsic-size:0_440px] ${toneClass}`}
    >
      {innerContent}
    </article>
  );
};

export const ProductCard = React.memo(ProductCardComponent);
