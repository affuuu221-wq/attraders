import React from 'react';
import { Heart, Home } from 'lucide-react';
import type { Category, Product, RouteView } from '../types';
import { ProductCard } from './ProductCard';
import { SqueezeButton } from './PremiumInteractions';

interface WishlistPageProps {
  products: Product[];
  categories: Category[];
  wishlist: string[];
  onNavigate: (view: RouteView) => void;
  onAddToCart: (product: Product, sourceEl: HTMLElement | null) => void;
  onWhatsAppProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  products,
  categories,
  wishlist,
  onNavigate,
  onAddToCart,
  onWhatsAppProduct,
  onToggleWishlist,
}) => {
  const categoryMap = new Map(categories.map((c) => [c.id, c.shortName]));
  const saved = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="min-h-screen pleat-ivory">
      <section className="pleat-sage-light border-b border-[#b89036]/30">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 text-xs font-medium tracking-[0.1em] uppercase text-[#531420]">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center gap-1.5 hover:opacity-75"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <span aria-hidden="true">/</span>
            <span>Wishlist</span>
          </div>

          <h1 className="mt-4 font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
            Saved Wishlist
          </h1>
          <p className="mt-2 text-sm text-[#4f483d]">
            Keep your favorite grains, pulses, and spices together before moving them to your enquiry cart.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {saved.length === 0 ? (
          <div className="border border-[#b89036]/30 bg-[#fcfaf6] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#b89036]/40 bg-[#f4efe5] text-[#531420]">
              <Heart className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h2 className="mt-5 font-serif text-3xl text-[#531420]">No saved products yet</h2>
            <p className="mt-2 text-sm text-[#5c5346]">
              Tap the heart icon on any product to keep it here for quick reference.
            </p>
            <SqueezeButton
              type="button"
              variant="burgundy"
              onClick={() => onNavigate({ page: 'catalog' })}
              className="mt-6"
            >
              Browse Catalogue
            </SqueezeButton>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {saved.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryMap.get(product.categoryId) || 'Catalog'}
                wishlisted
                onView={(p) => onNavigate({ page: 'product', productId: p.id })}
                onAddToCart={onAddToCart}
                onWhatsApp={onWhatsAppProduct}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
