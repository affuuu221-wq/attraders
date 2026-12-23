import React, { useEffect, useState } from 'react';
import { ArrowLeft, Home, MessageCircle, ShoppingBag, MapPin, Package } from 'lucide-react';
import type { Category, Product, RouteView } from '../types';
import { ProductVisual } from './EditorialProductArt';
import { ProductCard } from './ProductCard';
import { SqueezeButton, WishlistHeartButton } from './PremiumInteractions';
import { ALLOWED_BAG_OPTIONS } from '../lib/whatsapp';

interface ProductDetailPageProps {
  product: Product;
  categories: Category[];
  relatedProducts: Product[];
  wishlisted: boolean;
  wishlist: string[];
  onNavigate: (view: RouteView) => void;
  onAddConfiguredToCart: (
    product: Product,
    variety: string,
    packaging: string,
    quantity: number,
    sourceEl: HTMLElement | null
  ) => void;
  onWhatsAppConfigured: (
    product: Product,
    variety: string,
    packaging: string,
    quantity: number
  ) => void;
  onToggleWishlist: (productId: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  categories,
  relatedProducts,
  wishlisted,
  wishlist,
  onNavigate,
  onAddConfiguredToCart,
  onWhatsAppConfigured,
  onToggleWishlist,
}) => {
  const category = categories.find((c) => c.id === product.categoryId);
  const varieties = product.varieties.length > 0 ? product.varieties : ['Standard Grade'];
  const packagingOptions = [...ALLOWED_BAG_OPTIONS];

  const [selectedVariety, setSelectedVariety] = useState(varieties[0]);
  const [selectedPackaging, setSelectedPackaging] = useState<string>(packagingOptions[0]);

  useEffect(() => {
    setSelectedVariety(product.varieties[0] || 'Standard Grade');
    setSelectedPackaging(ALLOWED_BAG_OPTIONS[0]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  return (
    <div className="min-h-screen pleat-ivory">
      {/* Breadcrumb Bar */}
      <div className="border-b border-[#b89036]/25 bg-[#f2ece0]/75">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium tracking-[0.08em] uppercase">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center gap-1.5 text-[#531420] hover:opacity-75"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <span aria-hidden="true" className="text-[#b89036]">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'catalog', categoryId: product.categoryId })}
              className="text-[#496342] hover:text-[#531420]"
            >
              {category?.shortName || 'Catalog'}
            </button>
            <span aria-hidden="true" className="text-[#b89036]">/</span>
            <span className="truncate text-[#6d6355]">{product.name}</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'catalog', categoryId: product.categoryId })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] text-[#531420] uppercase hover:text-[#3a4f35]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Category</span>
          </button>
        </div>
      </div>

      {/* Main Contiguous PDP Layout */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Left Visual Column */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="relative border border-[#b89036]/40 bg-[#fcfaf6] p-3 shadow-[0_18px_48px_rgba(44,9,16,0.08)]">
              <ProductVisual
                imageUrl={product.imageUrl}
                artVariant={product.artVariant}
                name={product.name}
                aspectClass="aspect-[4/3]"
              />
              <div className="absolute right-6 top-6 z-20">
                <WishlistHeartButton
                  size="md"
                  active={wishlisted}
                  onToggle={() => onToggleWishlist(product.id)}
                  label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                />
              </div>
            </div>
          </div>

          {/* Right Purchase / Enquiry Module */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[#496342] uppercase">
                {category?.name || 'Agricultural Product'}
                {product.featured ? ' · Featured Selection' : ''}
              </p>
              <h1 className="mt-2 font-serif text-4xl font-semibold text-[#531420] sm:text-5xl">
                {product.name}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#3e3830]">
                {product.description || product.shortDescription}
              </p>
            </div>

            <div className="gold-rule" />

            {/* Origin info — strictly shown ONLY for Nilgiris Pepper products */}
            {product.categoryId === 'pepper-nilgiris' && (
              <div className="flex items-start gap-3 border border-[#b89036]/30 bg-[#fcfaf6] p-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#496342]" />
                <div className="text-sm">
                  <p className="font-semibold text-[#293825]">
                    Origin &amp; Sourcing Note (Nilgiris Hills)
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#5c5346]">
                    {product.origin ||
                      'Nilgiris Hills, South India — verified lot details shared on enquiry.'}
                  </p>
                </div>
              </div>
            )}

            {/* Available Varieties */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold tracking-[0.12em] text-[#531420] uppercase">
                Available Varieties
              </label>
              <div className="flex flex-wrap gap-2">
                {varieties.map((v) => {
                  const active = selectedVariety === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSelectedVariety(v)}
                      className={`border px-4 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#531420] bg-[#531420] text-[#f8f5ee]'
                          : 'border-[#b89036]/45 bg-[#fcfaf6] text-[#3a332a] hover:border-[#531420]'
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Packaging Options */}
            <div className="space-y-2.5">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] text-[#531420] uppercase">
                <Package className="h-3.5 w-3.5 text-[#b89036]" />
                <span>Bag Size (30 kg / 50 kg)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {packagingOptions.map((pack) => {
                  const active = selectedPackaging === pack;
                  return (
                    <button
                      key={pack}
                      type="button"
                      onClick={() => setSelectedPackaging(pack)}
                      className={`rounded-full border px-5 py-2.5 text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'border-[#3a4f35] bg-[#3a4f35] text-[#f8f5ee]'
                          : 'border-[#b89036]/45 bg-[#fcfaf6] text-[#3a332a] hover:border-[#3a4f35]'
                      }`}
                    >
                      {pack}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <SqueezeButton
                type="button"
                variant="burgundy"
                onClick={(e) =>
                  onAddConfiguredToCart(
                    product,
                    selectedVariety,
                    selectedPackaging,
                    1,
                    e.currentTarget
                  )
                }
                className="flex-1 py-3.5"
              >
                <ShoppingBag className="h-4 w-4 text-[#ead395]" />
                <span>Add to Enquiry Cart</span>
              </SqueezeButton>

              <SqueezeButton
                type="button"
                variant="sage"
                onClick={() =>
                  onWhatsAppConfigured(product, selectedVariety, selectedPackaging, 1)
                }
                className="flex-1 py-3.5"
              >
                <MessageCircle className="h-4 w-4 text-[#ead395]" />
                <span>Enquire on WhatsApp</span>
              </SqueezeButton>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-20 border-t border-[#b89036]/30 pt-14">
            <h2 className="font-serif text-3xl font-semibold text-[#531420] sm:text-4xl">
              Related Products
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  categoryName={categories.find((c) => c.id === rel.categoryId)?.shortName || ''}
                  wishlisted={wishlist.includes(rel.id)}
                  onView={(p) => onNavigate({ page: 'product', productId: p.id })}
                  onAddToCart={(p, el) =>
                    onAddConfiguredToCart(
                      p,
                      p.varieties[0] || 'Standard Grade',
                      ALLOWED_BAG_OPTIONS[0],
                      1,
                      el
                    )
                  }
                  onWhatsApp={(p) =>
                    onWhatsAppConfigured(
                      p,
                      p.varieties[0] || 'Standard Grade',
                      ALLOWED_BAG_OPTIONS[0],
                      1
                    )
                  }
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
