import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  ADMIN_EMAIL,
  auth,
  db,
  testConnection,
} from './lib/firebase';
import {
  DEFAULT_SITE_SETTINGS,
  GENERATED_IMAGES,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from './data/seedCatalog';
import {
  ALLOWED_BAG_OPTIONS,
  buildCartEnquiryMessage,
  buildProductEnquiryMessage,
  normalizeBagOption,
} from './lib/whatsapp';
import type {
  CartItem,
  Category,
  Product,
  RouteView,
  SiteSettings,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CinematicLogoIntro } from './components/CinematicLogoIntro';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { CartDrawer } from './components/CartDrawer';
import { SignInModal } from './components/SignInModal';
import { WhatsAppChooserModal } from './components/WhatsAppChooserModal';
import {
  BasketFlyLayer,
  type FlyParticle,
  StickyEnquiryBar,
} from './components/PremiumInteractions';

const CatalogPage = React.lazy(() =>
  import('./components/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const ProductDetailPage = React.lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const AboutPage = React.lazy(() =>
  import('./components/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = React.lazy(() =>
  import('./components/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const WishlistPage = React.lazy(() =>
  import('./components/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const AdminDashboard = React.lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

const CART_STORAGE_KEY = 'at_traders_cart_v1';
const WISHLIST_STORAGE_KEY = 'at_traders_wishlist_v1';
const INTRO_SEEN_KEY = 'at_traders_intro_seen_v1';

const RouteFallback = () => (
  <div className="flex min-h-[55vh] items-center justify-center pleat-ivory">
    <p className="font-serif text-xl italic text-[#531420]">Loading AT TRADERS...</p>
  </div>
);

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeStoredCart(items: CartItem[]): CartItem[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const cleaned: CartItem[] = [];
  for (const item of items) {
    const bag = normalizeBagOption(item.packaging);
    const key = `${item.productId}::${item.variety}::${bag}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push({ ...item, key, packaging: bag });
  }
  return cleaned;
}

export function AppContent() {
  // Cinematic logo intro (appears instantly within 1.5s, plays full 3.9s reveal) once per session; replayable from footer
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const handleIntroComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    setShowIntro(false);
  }, []);
  const [route, setRoute] = useState<RouteView>({ page: 'home' });

  // Auth readiness state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isAuthorizedAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  // Live catalog state (hydrated from seed first for instant luxury render, merged with Firestore)
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Multi-product cart & wishlist (localStorage persisted for seamless shopping)
  const [cart, setCart] = useState<CartItem[]>(() =>
    sanitizeStoredCart(readStored<CartItem[]>(CART_STORAGE_KEY, []))
  );
  const [wishlist, setWishlist] = useState<string[]>(() => readStored(WISHLIST_STORAGE_KEY, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [chooserState, setChooserState] = useState<{
    open: boolean;
    type: 'product' | 'contact';
    subject: string;
    message: string;
    items?: Array<{
      productId: string;
      productName: string;
      variety: string;
      packaging: string;
      quantity: number;
    }>;
  }>({ open: false, type: 'contact', subject: '', message: '' });

  // Sticky enquiry bar visibility on scroll
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  // Basket fly particles
  const [flyParticles, setFlyParticles] = useState<FlyParticle[]>([]);
  const cartButtonRef = useRef<HTMLButtonElement | null>(null);
  const flySeqRef = useRef(0);

  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  // Startup Firestore connectivity test & auth state listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Load live Firestore storefront data (one-time getDocs bounded with limit)
  const refreshStorefront = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [settingsSnap, catSnap, prodSnap] = await Promise.all([
        getDoc(doc(db, 'siteSettings', 'main')),
        getDocs(query(collection(db, 'categories'), limit(40))),
        getDocs(query(collection(db, 'products'), limit(150))),
      ]);

      if (settingsSnap.exists()) {
        const dbSettings = settingsSnap.data() as Partial<SiteSettings>;
        const rawHero = typeof dbSettings.heroImageUrl === 'string' ? dbSettings.heroImageUrl.trim() : '';
        const shouldUseNewBanner =
          !rawHero ||
          rawHero === GENERATED_IMAGES.wholesaleShowcase ||
          rawHero === '/src/assets/images/wholesale_trade_showcase_1797954418666.jpg' ||
          rawHero === '/src/assets/images/hero_at_traders_banner_1798006428660.jpg' ||
          rawHero === '/src/assets/images/hero_at_traders_white_green_1798014189219.jpg' ||
          rawHero === '/src/assets/images/hero_at_traders_modern_flagship_1798038867794.jpg' ||
          rawHero === '/src/assets/images/hero_at_traders_modern_company_1798039323288.jpg' ||
          rawHero === '/assets/aistudio/file_000000008dec9211a6994ee63c778f15_35744c38.png';
        const rawAddress = typeof dbSettings.address === 'string' ? dbSettings.address.trim() : '';
        const shouldUseDefaultAddress =
          !rawAddress ||
          rawAddress.toLowerCase() === 'to be provided' ||
          !rawAddress.startsWith('The Nilgiris, Gudalur - 643212');
        setSettings((prev) => ({
          ...prev,
          ...dbSettings,
          address: shouldUseDefaultAddress ? DEFAULT_SITE_SETTINGS.address : rawAddress,
          mapUrl: '',
          heroImageUrl: shouldUseNewBanner ? GENERATED_IMAGES.heroBanner : rawHero,
        }));
      }

      if (!catSnap.empty) {
        const dbCats: Category[] = catSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Category, 'id'>),
          }))
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        setCategories(dbCats);
      }

      if (!prodSnap.empty) {
        const seedById = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
        const obsoleteSharedPhotos = new Set([
          '/src/assets/images/catalog_rice_collection_1797954419506.jpg',
          '/src/assets/images/featured_roasted_gram_1797955031377.jpg',
          '/src/assets/images/wheat_sharbati_single_1797955795830.jpg',
          '/src/assets/images/wheat_mp_single_1798005910001.jpg',
          '/src/assets/images/wheat_lokwan_single_1798005910002.jpg',
          '/src/assets/images/wheat_durum_single_1798005910003.jpg',
          '/src/assets/images/wheat_whole_single_1798005910004.jpg',
          '/src/assets/images/wheat_sharbati_distinct_1798006429544.jpg',
          '/src/assets/images/wheat_mp_distinct_1798006429075.jpg',
          '/src/assets/images/wheat_lokwan_distinct_1798006429469.jpg',
          '/src/assets/images/wheat_durum_distinct_1798006430383.jpg',
          '/src/assets/images/wheat_whole_distinct_1798006430635.jpg',
        ]);
        const seenIds = new Set<string>();
        const dbProds: Product[] = prodSnap.docs.map((d) => {
          const raw = d.data() as Partial<Product>;
          const seed = seedById.get(d.id);
          seenIds.add(d.id);
          const rawImg = typeof raw.imageUrl === 'string' ? raw.imageUrl.trim() : '';
          const shouldUseSeedPhoto =
            Boolean(seed?.imageUrl) && (!rawImg || obsoleteSharedPhotos.has(rawImg));
          const seedHasGrainProfile = Boolean(seed?.description?.startsWith('Grain Profile:'));
          const rawDesc = typeof raw.description === 'string' ? raw.description : '';
          const shouldUseSeedDesc =
            seedHasGrainProfile && !rawDesc.startsWith('Grain Profile:');
            const isPepperItem = (raw.categoryId || seed?.categoryId) === 'pepper-nilgiris';
            return {
              id: d.id,
              name: raw.name || seed?.name || d.id,
              slug: raw.slug || seed?.slug || d.id,
              categoryId: raw.categoryId || seed?.categoryId || 'millets-grains',
              shortDescription: shouldUseSeedDesc
                ? seed!.shortDescription
                : raw.shortDescription || seed?.shortDescription || '',
              description: shouldUseSeedDesc
                ? seed!.description
                : rawDesc || seed?.description || '',
              imageUrl: shouldUseSeedPhoto ? seed!.imageUrl : rawImg || undefined,
              artVariant: raw.artVariant || seed?.artVariant || 'wheat-golden',
              featured: raw.featured !== undefined ? Boolean(raw.featured) : Boolean(seed?.featured),
              featuredOrder: raw.featuredOrder ?? seed?.featuredOrder ?? 99,
              featuredBgTone: raw.featuredBgTone || seed?.featuredBgTone || 'ivory',
              varieties:
                Array.isArray(raw.varieties) && raw.varieties.length > 0
                  ? raw.varieties
                  : seed?.varieties || [],
              packagingOptions: [...ALLOWED_BAG_OPTIONS],
              origin: isPepperItem
                ? raw.origin || seed?.origin || 'Nilgiris Hills, South India — verified lot details shared on enquiry'
                : '',
              originVerified: isPepperItem ? true : false,
              isNilgirisSpecial: isPepperItem,
              inStock: raw.inStock !== false,
              sortOrder: raw.sortOrder ?? seed?.sortOrder ?? 100,
            };
        });
        for (const seed of SEED_PRODUCTS) {
          if (!seenIds.has(seed.id)) {
            dbProds.push(seed);
          }
        }
        dbProds.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
        setProducts(dbProds);
      }
    } catch {
      // Gracefully keep seed catalog visible if Firestore is empty or offline
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  // Show sticky enquiry bar when scrolled past hero
  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (authReady && route.page === 'admin' && !isAuthorizedAdmin) {
      setRoute({ page: 'home' });
      if (typeof window !== 'undefined' && window.location.hash.toLowerCase().includes('admin')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  }, [authReady, route.page, isAuthorizedAdmin]);

  const navigate = useCallback(
    (view: RouteView) => {
      if (view.page === 'admin' && !isAuthorizedAdmin) {
        setRoute({ page: 'home' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setRoute(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isAuthorizedAdmin]
  );

  const triggerBasketFly = useCallback((sourceEl: HTMLElement | null) => {
    if (!sourceEl || !cartButtonRef.current) return;
    const srcRect = sourceEl.getBoundingClientRect();
    const dstRect = cartButtonRef.current.getBoundingClientRect();
    const id = ++flySeqRef.current;
    const particle: FlyParticle = {
      id,
      startX: srcRect.left + srcRect.width / 2,
      startY: srcRect.top + srcRect.height / 2,
      targetX: dstRect.left + dstRect.width / 2,
      targetY: dstRect.top + dstRect.height / 2,
    };
    setFlyParticles((prev) => [...prev, particle]);
    window.setTimeout(() => {
      setFlyParticles((prev) => prev.filter((p) => p.id !== id));
    }, 760);
  }, []);

  const addConfiguredToCart = useCallback(
    (
      product: Product,
      variety: string,
      packaging: string,
      quantity: number,
      sourceEl: HTMLElement | null
    ) => {
      const bag = normalizeBagOption(packaging);
      const key = `${product.id}::${variety}::${bag}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(999, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            productName: product.name,
            categoryId: product.categoryId,
            variety,
            packaging: bag,
            quantity,
            imageUrl: product.imageUrl,
            artVariant: product.artVariant,
          },
        ];
      });
      triggerBasketFly(sourceEl);
    },
    [triggerBasketFly]
  );

  const handleQuickAdd = useCallback(
    (product: Product, sourceEl: HTMLElement | null) => {
      addConfiguredToCart(
        product,
        product.varieties[0] || 'Standard Grade',
        ALLOWED_BAG_OPTIONS[0],
        1,
        sourceEl
      );
    },
    [addConfiguredToCart]
  );

  const handleUpdateVariety = (key: string, newVariety: string) => {
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, variety: newVariety } : item))
    );
  };

  const handleUpdatePackaging = (key: string, newPackaging: string) => {
    const bag = normalizeBagOption(newPackaging);
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, packaging: bag } : item))
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const getSignedInSender = useCallback(() => {
    const email = (user?.email || '').trim().slice(0, 160);
    const displayName = (user?.displayName || '').trim();
    const fallbackName = email ? email.split('@')[0] : '';
    const name = (displayName || fallbackName).slice(0, 120);
    const phone = (user?.phoneNumber || '').trim().slice(0, 40);
    return { name, email, phone };
  }, [user]);

  const handleWhatsAppGeneral = () => {
    setChooserState({
      open: true,
      type: 'contact',
      subject: `Wholesale Enquiry — ${settings.businessName}`,
      message: `Hello ${settings.businessName}, I would like to enquire about your wholesale agricultural product range, varieties, and bulk pricing.`,
    });
  };

  const handleWhatsAppProduct = (
    product: Product,
    variety?: string,
    packaging?: string,
    quantity?: number
  ) => {
    const msg = buildProductEnquiryMessage(product.name, variety, packaging, quantity);
    setChooserState({
      open: true,
      type: 'product',
      subject: `Product Enquiry: ${product.name} — ${settings.businessName}`,
      message: msg,
      items: [
        {
          productId: product.id,
          productName: product.name,
          variety: variety || product.varieties[0] || 'Standard Grade',
          packaging: normalizeBagOption(packaging),
          quantity: quantity && quantity > 0 ? Math.floor(quantity) : 1,
        },
      ],
    });
  };

  const handleSubmitContactEnquiry = async (payload: {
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
  }) => {
    const sender = getSignedInSender();
    const finalName = (payload.customerName.trim() || sender.name).slice(0, 120);
    const finalPhone = (payload.customerPhone.trim() || sender.phone).slice(0, 40);
    const finalEmail = (payload.customerEmail.trim() || sender.email).slice(0, 160);
    const docData: Record<string, unknown> = {
      type: 'contact',
      customerName: finalName,
      customerPhone: finalPhone,
      customerEmail: finalEmail,
      message: payload.message.slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    };
    if (payload.items && payload.items.length > 0) {
      docData.items = payload.items.slice(0, 50);
    }
    await addDoc(collection(db, 'enquiries'), docData);
  };

  const handleLogCartEnquiry = async (message: string, items: CartItem[]) => {
    const sender = getSignedInSender();
    const docData: Record<string, unknown> = {
      type: 'cart',
      message: message.slice(0, 2000),
      items: items.slice(0, 50).map((i) => ({
        productId: i.productId,
        productName: i.productName,
        variety: i.variety,
        packaging: normalizeBagOption(i.packaging),
        quantity: i.quantity,
      })),
      status: 'new',
      createdAt: serverTimestamp(),
    };
    if (sender.name) docData.customerName = sender.name;
    if (sender.email) docData.customerEmail = sender.email;
    if (sender.phone) docData.customerPhone = sender.phone;
    await addDoc(collection(db, 'enquiries'), docData);
  };

  const handleLogDirectEnquiry = async (channel: 'whatsapp' | 'gmail') => {
    if (!chooserState.message.trim()) return;
    const sender = getSignedInSender();
    const suffix = `\n[Sent via ${channel === 'gmail' ? 'Gmail' : 'WhatsApp'}]`;
    const docData: Record<string, unknown> = {
      type: chooserState.type,
      message: `${chooserState.message}${suffix}`.slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    };
    if (sender.name) docData.customerName = sender.name;
    if (sender.email) docData.customerEmail = sender.email;
    if (sender.phone) docData.customerPhone = sender.phone;
    if (chooserState.items && chooserState.items.length > 0) {
      docData.items = chooserState.items.slice(0, 50);
    }
    await addDoc(collection(db, 'enquiries'), docData);
  };

  const cartCount = useMemo(() => cart.length, [cart]);

  const activeProduct =
    route.page === 'product'
      ? products.find((p) => p.id === route.productId) || products[0]
      : undefined;

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return products
      .filter((p) => p.categoryId === activeProduct.categoryId && p.id !== activeProduct.id)
      .slice(0, 3);
  }, [activeProduct, products]);

  const showStickyBar =
    !showIntro &&
    route.page !== 'admin' &&
    (scrolledPastHero || route.page === 'product' || cartCount > 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#f8f5ee] text-[#26231e]">
      {/* Cinematic Slow-Motion Logo Intro */}
      <CinematicLogoIntro visible={showIntro} onComplete={handleIntroComplete} />

      {/* Golden Basket Fly Overlay */}
      <BasketFlyLayer particles={flyParticles} />

      {/* Persistent Header */}
      <Header
        route={route}
        user={user}
        isAuthorizedAdmin={isAuthorizedAdmin}
        cartCount={cartCount}
        cartButtonRef={cartButtonRef}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
        onOpenSignIn={() => setSignInOpen(true)}
      />

      {/* Active Route View */}
      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage
            settings={settings}
            categories={categories}
            products={products}
            wishlist={wishlist}
            onNavigate={navigate}
            onAddToCart={handleQuickAdd}
            onWhatsAppProduct={(p) => handleWhatsAppProduct(p)}
            onWhatsAppGeneral={handleWhatsAppGeneral}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        <React.Suspense fallback={<RouteFallback />}>
          {route.page === 'catalog' && (
            <CatalogPage
              key={route.categoryId || 'all'}
              settings={settings}
              categories={categories}
              products={products}
              initialCategoryId={route.categoryId}
              initialSearchQuery={route.searchQuery}
              loading={catalogLoading}
              wishlist={wishlist}
              onNavigate={navigate}
              onAddToCart={handleQuickAdd}
              onWhatsAppProduct={(p) => handleWhatsAppProduct(p)}
              onToggleWishlist={handleToggleWishlist}
              onSubmitEnquiry={handleSubmitContactEnquiry}
            />
          )}

          {route.page === 'product' && activeProduct && (
            <ProductDetailPage
              product={activeProduct}
              categories={categories}
              relatedProducts={relatedProducts}
              wishlisted={wishlist.includes(activeProduct.id)}
              wishlist={wishlist}
              onNavigate={navigate}
              onAddConfiguredToCart={addConfiguredToCart}
              onWhatsAppConfigured={handleWhatsAppProduct}
              onToggleWishlist={handleToggleWishlist}
            />
          )}

          {route.page === 'about' && (
            <AboutPage
              settings={settings}
              onNavigate={navigate}
              onWhatsAppGeneral={handleWhatsAppGeneral}
            />
          )}

          {route.page === 'contact' && (
            <ContactPage
              settings={settings}
              products={products}
              categories={categories}
              onNavigate={navigate}
              onSubmitEnquiry={handleSubmitContactEnquiry}
            />
          )}

          {route.page === 'wishlist' && (
            <WishlistPage
              products={products}
              categories={categories}
              wishlist={wishlist}
              onNavigate={navigate}
              onAddToCart={handleQuickAdd}
              onWhatsAppProduct={(p) => handleWhatsAppProduct(p)}
              onToggleWishlist={handleToggleWishlist}
            />
          )}

          {route.page === 'admin' && isAuthorizedAdmin && (
            <AdminDashboard
              user={user}
              authReady={authReady}
              products={products}
              categories={categories}
              settings={settings}
              onNavigate={navigate}
              onRefreshStorefront={refreshStorefront}
            />
          )}
        </React.Suspense>
      </main>

      {/* Deep Burgundy Pleated Footer */}
      <Footer
        settings={settings}
        categories={categories}
        isAuthorizedAdmin={isAuthorizedAdmin}
        onNavigate={navigate}
        onReplayIntro={() => setShowIntro(true)}
        onWhatsAppGeneral={handleWhatsAppGeneral}
      />

      {/* Sign In / Account Modal */}
      <SignInModal
        open={signInOpen}
        user={user}
        onClose={() => setSignInOpen(false)}
        onOpenAdmin={() => navigate({ page: 'admin' })}
      />

      {/* WhatsApp Line / Gmail Chooser Modal */}
      <WhatsAppChooserModal
        open={chooserState.open}
        subject={chooserState.subject}
        message={chooserState.message}
        settings={settings}
        user={user}
        onLogEnquiry={handleLogDirectEnquiry}
        onClose={() => setChooserState((prev) => ({ ...prev, open: false }))}
      />

      {/* Multi-Product Enquiry Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        settings={settings}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateVariety={handleUpdateVariety}
        onUpdatePackaging={handleUpdatePackaging}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onLogCartEnquiry={handleLogCartEnquiry}
      />

      {/* Sticky Enquiry Bar (interaction #4) */}
      <StickyEnquiryBar
        visible={showStickyBar}
        cartCount={cartCount}
        contextLabel={
          route.page === 'product' && activeProduct
            ? `${activeProduct.name} — Ready for Enquiry`
            : cart.length > 0
            ? `${cart.length} product${cart.length === 1 ? '' : 's'} ready for combined enquiry`
            : undefined
        }
        onOpenCart={() => setCartOpen(true)}
        onWhatsApp={() => {
          if (route.page === 'product' && activeProduct) {
            handleWhatsAppProduct(activeProduct);
          } else if (cart.length > 0) {
            setChooserState({
              open: true,
              type: 'contact',
              subject: `Complete Cart Enquiry (${cart.length} items) — ${settings.businessName}`,
              message: buildCartEnquiryMessage(cart),
              items: cart.map((i) => ({
                productId: i.productId,
                productName: i.productName,
                variety: i.variety,
                packaging: normalizeBagOption(i.packaging),
                quantity: i.quantity,
              })),
            });
          } else {
            handleWhatsAppGeneral();
          }
        }}
      />

      {/* Floating WhatsApp Button (when sticky bar isn't shown) */}
      {!showIntro && !showStickyBar && route.page !== 'admin' && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={handleWhatsAppGeneral}
          aria-label="WhatsApp Enquiry"
          className="fixed bottom-6 right-6 z-40 flex h-13 w-13 items-center justify-center rounded-full border border-[#ead395]/70 bg-[#3a4f35] text-[#f8f5ee] shadow-[0_12px_32px_rgba(27,37,24,0.38)] hover:bg-[#496342]"
        >
          <MessageCircle className="h-6 w-6 text-[#ead395]" />
        </motion.button>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
