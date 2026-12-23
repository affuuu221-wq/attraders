import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Home, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import type { Category, Product, RouteView, SiteSettings } from '../types';
import { GENERATED_IMAGES } from '../data/seedCatalog';
import { ProductCard } from './ProductCard';
import { CustomOrderPanel } from './CustomOrderPanel';
import { ShimmerCardGrid, SlidingTabs } from './PremiumInteractions';

interface CatalogPageProps {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  initialCategoryId?: string;
  initialSearchQuery?: string;
  loading?: boolean;
  wishlist: string[];
  onNavigate: (view: RouteView) => void;
  onAddToCart: (product: Product, sourceEl: HTMLElement | null) => void;
  onWhatsAppProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onSubmitEnquiry: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    message: string;
    items?: Array<{
      productId: string;
      productName: string;
      variety: string;
      packaging: string;
      quantity: number;
    }>;
  }) => Promise<void>;
}

type SortKey = 'featured' | 'name-asc' | 'name-desc';

export const CatalogPage: React.FC<CatalogPageProps> = ({
  settings,
  categories,
  products,
  initialCategoryId,
  initialSearchQuery = '',
  loading = false,
  wishlist,
  onNavigate,
  onAddToCart,
  onWhatsAppProduct,
  onToggleWishlist,
  onSubmitEnquiry,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategoryId || 'all');
  const [search, setSearch] = useState<string>(initialSearchQuery);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  const isCustomOrder = selectedCategory === 'custom-order';

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const activeCategory =
    selectedCategory !== 'all' && !isCustomOrder ? categoryMap.get(selectedCategory) : undefined;

  const tabs = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
    }
    return [
      { id: 'all', label: 'All Products', count: products.length },
      ...categories.map((c) => ({
        id: c.id,
        label: c.shortName,
        count: counts[c.id] || 0,
      })),
      { id: 'custom-order', label: 'Custom Order' },
    ];
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (onlyFeatured && !p.featured) return false;
      if (q) {
        const hay = `${p.name} ${p.shortDescription} ${p.varieties.join(' ')} ${
          categoryMap.get(p.categoryId)?.name || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      // Featured first, then sortOrder
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
    });
  }, [products, selectedCategory, onlyFeatured, search, sortBy, categoryMap]);

  const handleCategoryChange = (id: string) => {
    setSelectedCategory(id);
    onNavigate({ page: 'catalog', categoryId: id === 'all' ? undefined : id });
  };

  return (
    <div className="min-h-screen pleat-ivory">
      {/* Pleated Header Band */}
      <section
        className={`relative border-b border-[#b89036]/35 ${
          selectedCategory === 'pepper-nilgiris'
            ? 'bg-[#1e291b] text-[#f8f5ee]'
            : 'pleat-sage-light text-[#26231e]'
        }`}
      >
        {selectedCategory === 'pepper-nilgiris' && (
          <>
            <img
              src={GENERATED_IMAGES.nilgirisPepper}
              alt="Nilgiris hills pepper plantation"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1a2417]/95 via-[#1a2417]/80 to-[#1a2417]/55" />
          </>
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium tracking-[0.1em] uppercase">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className={`inline-flex items-center gap-1.5 transition-opacity hover:opacity-75 ${
                selectedCategory === 'pepper-nilgiris' ? 'text-[#ead395]' : 'text-[#531420]'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <span aria-hidden="true" className="opacity-40">/</span>
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`inline-flex items-center gap-1.5 transition-opacity hover:opacity-75 ${
                selectedCategory === 'pepper-nilgiris' ? 'text-[#f8f5ee]' : 'text-[#496342]'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Departments</span>
            </button>
          </div>

          <div className="mt-6 max-w-3xl">
            <p
              className={`text-xs font-semibold tracking-[0.18em] uppercase ${
                selectedCategory === 'pepper-nilgiris' ? 'text-[#ead395]' : 'text-[#496342]'
              }`}
            >
              AT TRADERS · Product Catalogue
            </p>
            <h1
              className={`mt-2 font-serif text-4xl font-semibold sm:text-5xl ${
                selectedCategory === 'pepper-nilgiris' ? 'text-[#fcfaf6]' : 'text-[#531420]'
              }`}
            >
              {isCustomOrder
                ? 'Custom Order / Other Products (தனிப்பயன் ஆர்டர்)'
                : selectedCategory === 'pepper-nilgiris'
                ? 'Premium Pepper from the Hills of Nilgiris'
                : activeCategory
                ? activeCategory.name
                : 'Complete Product Catalogue'}
            </h1>
            <p
              className={`mt-3 text-sm leading-relaxed sm:text-base ${
                selectedCategory === 'pepper-nilgiris' ? 'text-[#e6e9e1]' : 'text-[#4f483d]'
              }`}
            >
              {isCustomOrder
                ? 'Can’t find a product in our catalogue? Enter any unlisted item into the 4-step enquiry table below and our trade desk will source and quote it directly.'
                : activeCategory
                ? activeCategory.description
                : 'Explore our curated collection of Indian millets, pulses, wheat varieties, rice, whole spices, jaggery, oil seeds, dry fruits, and everyday grocery essentials.'}
            </p>
          </div>
        </div>
      </section>

      {/* Controls & Sliding Category Tabs */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SlidingTabs
          tabs={tabs}
          activeId={selectedCategory}
          onChange={handleCategoryChange}
          layoutId="catalog-category-tabs"
        />

        {isCustomOrder ? (
          <div className="mt-8 pb-16">
            <CustomOrderPanel
              settings={settings}
              onSubmitEnquiry={onSubmitEnquiry}
            />
          </div>
        ) : (
          <>
            {/* Search, Filter & Sort Toolbar */}
            <div className="mt-6 flex flex-col gap-3 border-b border-[#b89036]/25 pb-6 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#73551a]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search grains, pulses, spices, varieties..."
                  className="w-full border border-[#b89036]/40 bg-[#fcfaf6] py-2.5 pl-10 pr-9 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7c2435]"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setOnlyFeatured((prev) => !prev)}
                  className={`border px-3.5 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
                    onlyFeatured
                      ? 'border-[#531420] bg-[#531420] text-[#f8f5ee]'
                      : 'border-[#b89036]/45 bg-[#fcfaf6] text-[#531420] hover:border-[#531420]'
                  }`}
                >
                  Featured Only
                </button>

                <label className="inline-flex items-center gap-2 border border-[#b89036]/40 bg-[#fcfaf6] px-3 py-2 text-xs text-[#4f483d]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#73551a]" />
                  <span className="sr-only">Sort products</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    className="bg-transparent text-xs font-medium text-[#26231e] focus:outline-none"
                  >
                    <option value="featured">Sort: Featured First</option>
                    <option value="name-asc">Sort: Name A–Z</option>
                    <option value="name-desc">Sort: Name Z–A</option>
                  </select>
                </label>

                <span className="text-xs text-[#5c5346] tabular-nums">
                  Showing {filteredProducts.length} items
                </span>
              </div>
            </div>

            {/* Product Grid */}
            <div className="mt-8 pb-16">
              {loading ? (
                <ShimmerCardGrid count={6} />
              ) : filteredProducts.length === 0 ? (
                <div className="border border-[#b89036]/30 bg-[#fcfaf6] px-6 py-16 text-center">
                  <h2 className="font-serif text-3xl text-[#531420]">No matching products found</h2>
                  <p className="mt-2 text-sm text-[#5c5346]">
                    Try clearing your search or request this product through our Custom Order door.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setOnlyFeatured(false);
                        handleCategoryChange('all');
                      }}
                      className="rounded-full bg-[#531420] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#f8f5ee] uppercase"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCategoryChange('custom-order')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#b89036] bg-[#f8f5ee] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#531420] uppercase hover:bg-[#efe9dc]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#b89036]" />
                      <span>Request Custom Order</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        categoryName={categoryMap.get(product.categoryId)?.shortName || 'Catalog'}
                        wishlisted={wishlist.includes(product.id)}
                        onView={(p) => onNavigate({ page: 'product', productId: p.id })}
                        onAddToCart={onAddToCart}
                        onWhatsApp={onWhatsAppProduct}
                        onToggleWishlist={onToggleWishlist}
                      />
                    ))}
                  </div>

                  {/* Customised Pleated Door Banner */}
                  <div className="mt-14 border border-[#b89036]/45 bg-[#fcfaf6] p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col items-center gap-8 sm:flex-row sm:justify-between">
                      <div className="flex items-center gap-6">
                        <motion.button
                          type="button"
                          onClick={() => handleCategoryChange('custom-order')}
                          whileHover={{ y: -3 }}
                          className="group relative h-[112px] w-[96px] shrink-0 overflow-hidden rounded-t-full border border-[#b89036] bg-[#f5efe2] p-[4px] shadow-md"
                          aria-label="Open Custom Order pleated door"
                        >
                          <div
                            className="flex h-full w-full flex-col items-center justify-center rounded-t-full border border-[#b89036]/60"
                            style={{
                              backgroundImage:
                                'repeating-linear-gradient(90deg, rgba(255,255,255,0.78) 0px, rgba(234,211,149,0.24) 4px, rgba(150,114,36,0.2) 11px, rgba(255,250,235,0.5) 12px, transparent 22px)',
                            }}
                          >
                            <Sparkles className="h-4 w-4 text-[#b89036]" />
                            <span className="mt-1 text-[9px] font-semibold tracking-[0.14em] uppercase text-[#531420]">
                              Custom
                            </span>
                          </div>
                        </motion.button>

                        <div>
                          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#73551a] uppercase">
                            Customised Pleated Door
                          </p>
                          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#531420] sm:text-3xl">
                            Need an item not listed here?
                          </h2>
                          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#5c5346] sm:text-sm">
                            Open our Custom Order door to add any unlisted product into the 4-step enquiry table — choose packing, quantity (1–50 or Custom 50+), and delivery location.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCategoryChange('custom-order')}
                        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#531420] px-6 py-3 text-xs font-semibold tracking-[0.1em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#661a29]"
                      >
                        <span>Open Custom Order</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#ead395]" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
