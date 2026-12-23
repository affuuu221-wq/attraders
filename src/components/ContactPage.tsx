import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Category, Product, RouteView, SiteSettings } from '../types';
import {
  ALLOWED_BAG_OPTIONS,
  buildWhatsAppUrl,
  openExternalGmail,
  openExternalWhatsApp,
} from '../lib/whatsapp';
import { ProductVisual } from './EditorialProductArt';
import {
  SendToSentButton,
  SlidingTabs,
  SqueezeButton,
  ValidatedField,
} from './PremiumInteractions';

interface SelectedEnquiryItem {
  productId: string;
  productName: string;
  variety: string;
  imageUrl?: string;
  artVariant: string;
  packaging: (typeof ALLOWED_BAG_OPTIONS)[number];
  quantity: number;
}

interface ContactPageProps {
  settings: SiteSettings;
  products: Product[];
  categories: Category[];
  onNavigate: (view: RouteView) => void;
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

const STEP_TABS = [
  { id: '1', label: '1. Item' },
  { id: '2', label: '2. Packing' },
  { id: '3', label: '3. Quantity' },
  { id: '4', label: '4. Location' },
];

const QTY_OPTIONS_50 = Array.from({ length: 50 }, (_, i) => i + 1);
const QUICK_QTY_PRESETS = [1, 5, 10, 20, 30, 50];

function formatWeightLabel(kg: number): string {
  if (kg >= 1000) {
    return `${kg.toLocaleString()} kg (${(kg / 1000).toFixed(2)} t)`;
  }
  return `${kg.toLocaleString()} kg`;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  settings,
  products,
  categories,
  onNavigate,
  onSubmitEnquiry,
}) => {
  const [step, setStep] = useState<'1' | '2' | '3' | '4'>('1');
  const [itemSearch, setItemSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedItems, setSelectedItems] = useState<SelectedEnquiryItem[]>([]);
  const [customQtyIds, setCustomQtyIds] = useState<string[]>([]);

  const [location, setLocation] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedWa, setSelectedWa] = useState<'primary' | 'secondary'>('primary');
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const num1 = settings.whatsappNumber || '8903554140';
  const num2 = settings.whatsappNumber2 || '9894874140';
  const phone1 = settings.phone || num1;
  const phone2 = settings.phone2 || num2;
  const gmail = settings.email || 'abu37620@gmail.com';

  const selectedIds = useMemo(
    () => new Set(selectedItems.map((i) => i.productId)),
    [selectedItems]
  );

  const filteredProducts = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.varieties.some((v) => v.toLowerCase().includes(q))
      );
    });
  }, [products, itemSearch, categoryFilter]);

  const toggleProduct = (product: Product) => {
    setError(null);
    setSelectedItems((prev) => {
      if (prev.some((i) => i.productId === product.id)) {
        setCustomQtyIds((ids) => ids.filter((id) => id !== product.id));
        return prev.filter((i) => i.productId !== product.id);
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          variety: product.varieties[0] || 'Standard Grade',
          imageUrl: product.imageUrl,
          artVariant: product.artVariant,
          packaging: ALLOWED_BAG_OPTIONS[0],
          quantity: 1,
        },
      ];
    });
  };

  const updateItemPacking = (productId: string, packaging: (typeof ALLOWED_BAG_OPTIONS)[number]) => {
    setSelectedItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, packaging } : item))
    );
  };

  const applyPackingToAll = (packaging: (typeof ALLOWED_BAG_OPTIONS)[number]) => {
    setSelectedItems((prev) => prev.map((item) => ({ ...item, packaging })));
  };

  const updateItemQuantity = (productId: string, nextQty: number) => {
    const clamped = Math.max(1, Math.min(100000, Math.floor(nextQty) || 1));
    setSelectedItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity: clamped } : item))
    );
  };

  const enableCustomQuantity = (productId: string, currentQty: number) => {
    setCustomQtyIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
    if (currentQty <= 50) {
      updateItemQuantity(productId, 60);
    }
  };

  const selectPresetQuantity = (productId: string, presetQty: number) => {
    setCustomQtyIds((prev) => prev.filter((id) => id !== productId));
    updateItemQuantity(productId, presetQty);
  };

  const removeSelectedItem = (productId: string) => {
    setCustomQtyIds((prev) => prev.filter((id) => id !== productId));
    setSelectedItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const totalBags = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const totalKg = useMemo(
    () =>
      selectedItems.reduce((sum, item) => {
        const weight = item.packaging === '50 kg Bag' ? 50 : 30;
        return sum + weight * item.quantity;
      }, 0),
    [selectedItems]
  );

  const step1Done = selectedItems.length > 0;
  const step2Done = step1Done && selectedItems.every((i) => ALLOWED_BAG_OPTIONS.includes(i.packaging));
  const step3Done = step2Done && selectedItems.every((i) => i.quantity >= 1);

  const locationValid = location.trim().length >= 2;
  const nameValid = name.trim().length >= 2;
  const phoneValid = phone.replace(/\D/g, '').length >= 7;
  const emailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const canSubmit =
    step3Done && locationValid && nameValid && (phoneValid || email.trim().length > 0) && emailValid;

  const buildComposedMessage = () => {
    const itemLines = selectedItems.map(
      (item, idx) =>
        `${idx + 1}. ${item.productName} — Packing: ${item.packaging} — Qty: ${item.quantity} bag${item.quantity > 1 ? 's' : ''}`
    );
    const parts = [
      `Hello ${settings.businessName},`,
      '',
      itemLines.length > 0 ? 'Wholesale Enquiry Details:' : 'I would like to enquire about your wholesale agricultural products.',
      ...itemLines,
      itemLines.length > 0 ? `\nTotal Order: ${totalBags.toLocaleString()} bag${totalBags > 1 ? 's' : ''} (${formatWeightLabel(totalKg)})` : '',
      location.trim() ? `Delivery Location: ${location.trim()}` : '',
      name.trim() ? `Name: ${name.trim()}` : '',
      phone.trim() ? `Phone: ${phone.trim()}` : '',
      email.trim() ? `Email: ${email.trim()}` : '',
      notes.trim() ? `Notes: ${notes.trim()}` : '',
      '',
      'Please share best wholesale pricing, stock availability, dispatch timeline, and packaging details.',
    ];
    return parts.filter(Boolean).join('\n');
  };

  const handleOpenWhatsAppLine = (target: string) => {
    openExternalWhatsApp(buildWhatsAppUrl(target, buildComposedMessage()));
  };

  const handleOpenGmail = (overrideMessage?: string) => {
    const subject = `Wholesale Enquiry — ${settings.businessName}`;
    openExternalGmail(gmail, subject, overrideMessage ?? buildComposedMessage());
  };

  const goToStep = (next: '1' | '2' | '3' | '4') => {
    setError(null);
    if (next !== '1' && !step1Done) {
      setError('Step 1: Please click at least one item to continue.');
      return;
    }
    setStep(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!step1Done) {
      setStep('1');
      setError('Please select at least one product first.');
      return;
    }
    if (!canSubmit) {
      setStep('4');
      setError('Please enter your delivery location, name, and phone number (or valid email).');
      return;
    }

    setSendState('sending');
    const composedMessage = buildComposedMessage();
    try {
      await onSubmitEnquiry({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        message: composedMessage,
        items: selectedItems.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          variety: i.variety,
          packaging: i.packaging,
          quantity: i.quantity,
        })),
      });
      openExternalGmail(gmail, `Wholesale Enquiry — ${settings.businessName}`, composedMessage);
      setSendState('sent');
      setSelectedItems([]);
      setCustomQtyIds([]);
      setLocation('');
      setName('');
      setPhone('');
      setEmail('');
      setNotes('');
      setStep('1');
      window.setTimeout(() => setSendState('idle'), 3200);
    } catch {
      setSendState('idle');
      setError('We could not save your enquiry right now. Please reach us directly on WhatsApp or Gmail.');
    }
  };

  return (
    <div className="min-h-screen pleat-ivory">
      {/* Header Band */}
      <section className="pleat-burgundy border-b border-[#b89036]/45 text-[#f8f5ee]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 text-xs font-medium tracking-[0.1em] uppercase text-[#ead395]">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center gap-1.5 hover:opacity-80"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <span aria-hidden="true">/</span>
            <span>Contact &amp; Enquiry</span>
          </div>

          <h1 className="mt-5 font-serif text-4xl font-semibold text-[#fcfaf6] sm:text-5xl">
            Connect with {settings.businessName}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#f2ece0]/85 sm:text-base">
            Build your wholesale enquiry in 4 quick steps — choose your item, select 30 kg or 50 kg packing, enter bag quantity, and add your delivery location.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* THREE SEPARATE DIRECT ENQUIRY CHANNELS */}
        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="flex flex-col justify-between border border-[#3c554e]/35 bg-[#fcfaf6] p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[#3c554e] uppercase">
                <MessageCircle className="h-4 w-4 text-[#0c2b22]" />
                <span>WhatsApp &amp; Phone · Line 1</span>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold tabular-nums text-[#531420]">
                {num1}
              </p>
              <p className="mt-1 text-xs text-[#5c5346]">Primary wholesale enquiry line.</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleOpenWhatsAppLine(num1)}
                className="flex-1 rounded-full bg-[#0c2b22] px-4 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#174638]"
              >
                WhatsApp Line 1
              </button>
              <a
                href={`tel:${phone1}`}
                className="inline-flex items-center justify-center rounded-full border border-[#3c554e]/40 px-4 py-2.5 text-xs font-semibold text-[#0c2b22] hover:bg-[#eef2ef]"
              >
                <Phone className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-between border border-[#b89036]/45 bg-[#fcfaf6] p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[#3c554e] uppercase">
                <MessageCircle className="h-4 w-4 text-[#3c554e]" />
                <span>WhatsApp &amp; Phone · Line 2</span>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold tabular-nums text-[#531420]">
                {num2}
              </p>
              <p className="mt-1 text-xs text-[#5c5346]">Alternate wholesale &amp; dispatch enquiry line.</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleOpenWhatsAppLine(num2)}
                className="flex-1 rounded-full bg-[#3c554e] px-4 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#2a403a]"
              >
                WhatsApp Line 2
              </button>
              <a
                href={`tel:${phone2}`}
                className="inline-flex items-center justify-center rounded-full border border-[#3c554e]/40 px-4 py-2.5 text-xs font-semibold text-[#3c554e] hover:bg-[#eef2ef]"
              >
                <Phone className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-between border border-[#531420]/30 bg-[#fcfaf6] p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[#531420] uppercase">
                <Mail className="h-4 w-4 text-[#531420]" />
                <span>Gmail Enquiry</span>
              </div>
              <p className="mt-3 break-all font-serif text-2xl font-semibold text-[#531420]">
                {gmail}
              </p>
              <p className="mt-1 text-xs text-[#5c5346]">
                Send detailed bulk trade lists or documents directly by email.
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => handleOpenGmail()}
                className="w-full rounded-full bg-[#531420] px-5 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#661a29]"
              >
                Send Gmail Enquiry
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Summary & Address Column */}
          <div className="space-y-6 lg:col-span-4">
            <div className="border border-[#b89036]/35 bg-[#fcfaf6] p-6 shadow-sm">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#496342] uppercase">
                Your Enquiry Summary
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#531420]">
                {selectedItems.length > 0
                  ? `${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''} selected`
                  : 'No items selected yet'}
              </h2>

              {selectedItems.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {selectedItems.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-start justify-between gap-2 border-b border-[#b89036]/20 pb-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#26231e]">{item.productName}</p>
                        <p className="mt-0.5 text-[#5c5346] tabular-nums">
                          {item.packaging} · {item.quantity} bag{item.quantity > 1 ? 's' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSelectedItem(item.productId)}
                        aria-label={`Remove ${item.productName}`}
                        className="shrink-0 p-1 text-[#7c2435] hover:opacity-75"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-2 text-xs font-semibold text-[#0c2b22] tabular-nums">
                    <span>Total Order</span>
                    <span>
                      {totalBags.toLocaleString()} bag{totalBags > 1 ? 's' : ''} ({formatWeightLabel(totalKg)})
                    </span>
                  </div>

                  {location.trim() && (
                    <div className="flex items-center gap-1.5 pt-1 text-xs text-[#3a4f35]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{location.trim()}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-[#5c5346]">
                  Start at <strong>Step 1</strong> to click any product from our catalog. You can select multiple items and choose 30 kg or 50 kg bags.
                </p>
              )}
            </div>

            <div className="flex items-start gap-4 border-y border-[#b89036]/30 py-6">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#3c554e]" />
              <div>
                <p className="text-xs font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                  Business Address
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#4f483d]">{settings.address}</p>
              </div>
            </div>
          </div>

          {/* Right 4-Step Guided Enquiry Builder */}
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              className="space-y-6 border border-[#b89036]/40 bg-[#fcfaf6] p-6 shadow-[0_18px_48px_rgba(44,9,16,0.06)] sm:p-8"
            >
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-[#496342] uppercase">
                  Guided Wholesale Enquiry
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#531420]">
                  Write Your Enquiry
                </h2>
              </div>

              {/* Sliding Step Tabs */}
              <SlidingTabs
                layoutId="enquiry-step-tabs"
                activeId={step}
                onChange={(id) => goToStep(id as '1' | '2' | '3' | '4')}
                tabs={STEP_TABS.map((t) => ({
                  ...t,
                  count:
                    t.id === '1'
                      ? selectedItems.length || undefined
                      : t.id === '3' && totalBags > 0
                        ? totalBags
                        : undefined,
                }))}
              />

              {/* Step Content */}
              <AnimatePresence mode="wait">
                {/* STEP 1: SELECT ITEM(S) */}
                {step === '1' && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6d6355]" />
                        <input
                          type="text"
                          value={itemSearch}
                          onChange={(e) => setItemSearch(e.target.value)}
                          placeholder="Search rice, wheat, pulses, spices..."
                          className="w-full border border-[#b89036]/40 bg-[#f8f5ee] py-2.5 pl-9 pr-3 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                        />
                      </div>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2.5 text-sm text-[#26231e] focus:border-[#531420] focus:outline-none sm:w-56"
                      >
                        <option value="all">All Categories</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.shortName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid max-h-[360px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                      {filteredProducts.map((product) => {
                        const active = selectedIds.has(product.id);
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => toggleProduct(product)}
                            className={`flex items-center gap-3 border p-2.5 text-left transition-colors ${
                              active
                                ? 'border-[#0c2b22] bg-[#eaf1ec] shadow-sm'
                                : 'border-[#b89036]/30 bg-[#f8f5ee] hover:border-[#531420]'
                            }`}
                          >
                            <div className="h-12 w-14 shrink-0 overflow-hidden border border-[#b89036]/25">
                              <ProductVisual
                                imageUrl={product.imageUrl}
                                artVariant={product.artVariant}
                                name={product.name}
                                aspectClass="aspect-[4/3] h-full w-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#531420]">
                                {product.name}
                              </p>
                              <p className="truncate text-[11px] text-[#5c5346]">
                                {product.varieties[0] || 'Standard Grade'}
                              </p>
                            </div>
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                active
                                  ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                                  : 'border-[#b89036]/50 bg-[#fcfaf6]'
                              }`}
                            >
                              {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex justify-end pt-2">
                      <SqueezeButton
                        type="button"
                        variant="burgundy"
                        onClick={() => goToStep('2')}
                      >
                        <span>Next: Packing (30 / 50 kg)</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </SqueezeButton>
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: PACKING 30 KG OR 50 KG */}
                {step === '2' && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    {selectedItems.length > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b89036]/25 pb-3">
                        <span className="text-xs font-semibold tracking-[0.08em] text-[#496342] uppercase">
                          Quick Set All Items
                        </span>
                        <div className="flex gap-2">
                          {ALLOWED_BAG_OPTIONS.map((pack) => (
                            <button
                              key={pack}
                              type="button"
                              onClick={() => applyPackingToAll(pack)}
                              className="rounded-full border border-[#3a4f35]/40 bg-[#f8f5ee] px-4 py-1.5 text-xs font-semibold text-[#293825] transition-colors hover:bg-[#3a4f35] hover:text-[#f8f5ee]"
                            >
                              All {pack}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-3">
                      {selectedItems.map((item) => (
                        <div
                          key={item.productId}
                          className="flex flex-col justify-between gap-3 border border-[#b89036]/30 bg-[#f8f5ee] p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="font-serif text-lg font-semibold text-[#531420]">
                              {item.productName}
                            </p>
                            <p className="text-xs text-[#5c5346]">Choose wholesale bag packing size</p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            {ALLOWED_BAG_OPTIONS.map((pack) => {
                              const active = item.packaging === pack;
                              return (
                                <button
                                  key={pack}
                                  type="button"
                                  onClick={() => updateItemPacking(item.productId, pack)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold tabular-nums transition-colors ${
                                    active
                                      ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                                      : 'border-[#b89036]/50 bg-[#fcfaf6] text-[#26231e] hover:border-[#0c2b22]'
                                  }`}
                                >
                                  <Package className="h-3.5 w-3.5" />
                                  <span>{pack}</span>
                                  {active && <Check className="h-3 w-3 text-[#ead395]" strokeWidth={3} />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <SqueezeButton type="button" variant="outline" onClick={() => setStep('1')}>
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back</span>
                      </SqueezeButton>
                      <SqueezeButton type="button" variant="burgundy" onClick={() => goToStep('3')}>
                        <span>Next: Quantity</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </SqueezeButton>
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: QUANTITY */}
                {step === '3' && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="space-y-3">
                      {selectedItems.map((item) => {
                        const weight = item.packaging === '50 kg Bag' ? 50 : 30;
                        const isCustomMode =
                          customQtyIds.includes(item.productId) || item.quantity > 50;
                        return (
                          <div
                            key={item.productId}
                            className="space-y-3 border border-[#b89036]/30 bg-[#f8f5ee] p-4"
                          >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                              <div>
                                <p className="font-serif text-lg font-semibold text-[#531420]">
                                  {item.productName}
                                </p>
                                <p className="text-xs text-[#496342] tabular-nums">
                                  {item.packaging} · Subtotal: {formatWeightLabel(weight * item.quantity)}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <label className="sr-only" htmlFor={`qty-select-${item.productId}`}>
                                  Select bag quantity
                                </label>
                                <select
                                  id={`qty-select-${item.productId}`}
                                  value={isCustomMode ? 'custom' : String(item.quantity)}
                                  onChange={(e) => {
                                    if (e.target.value === 'custom') {
                                      enableCustomQuantity(item.productId, item.quantity);
                                    } else {
                                      selectPresetQuantity(item.productId, parseInt(e.target.value, 10));
                                    }
                                  }}
                                  className="border border-[#b89036]/55 bg-[#fcfaf6] px-3 py-2 text-xs font-semibold tabular-nums text-[#26231e] focus:border-[#531420] focus:outline-none"
                                >
                                  {QTY_OPTIONS_50.map((n) => (
                                    <option key={n} value={String(n)}>
                                      {n} {n === 1 ? 'bag' : 'bags'}
                                    </option>
                                  ))}
                                  <option value="custom">Custom (50+ bags)</option>
                                </select>

                                {isCustomMode && (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      aria-label="Decrease bags"
                                      onClick={() => updateItemQuantity(item.productId, item.quantity - 1)}
                                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#b89036]/55 bg-[#fcfaf6] text-[#531420] hover:bg-[#531420] hover:text-[#f8f5ee]"
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <input
                                      type="number"
                                      min={1}
                                      max={100000}
                                      value={item.quantity}
                                      onChange={(e) =>
                                        updateItemQuantity(item.productId, parseInt(e.target.value, 10))
                                      }
                                      className="w-24 border border-[#0c2b22]/55 bg-[#fcfaf6] py-1.5 text-center text-sm font-semibold tabular-nums text-[#0c2b22] focus:border-[#531420] focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      aria-label="Increase bags"
                                      onClick={() => updateItemQuantity(item.productId, item.quantity + 1)}
                                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#b89036]/55 bg-[#fcfaf6] text-[#531420] hover:bg-[#531420] hover:text-[#f8f5ee]"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-medium text-[#6d6355]">Quick Bags:</span>
                              {QUICK_QTY_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => selectPresetQuantity(item.productId, preset)}
                                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                                    !isCustomMode && item.quantity === preset
                                      ? 'border-[#3a4f35] bg-[#3a4f35] text-[#f8f5ee]'
                                      : 'border-[#b89036]/40 bg-[#fcfaf6] text-[#4f483d] hover:border-[#3a4f35]'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => enableCustomQuantity(item.productId, item.quantity)}
                                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                                  isCustomMode
                                    ? 'border-[#531420] bg-[#531420] text-[#f8f5ee]'
                                    : 'border-[#b89036]/50 bg-[#fcfaf6] text-[#531420] hover:border-[#531420]'
                                }`}
                              >
                                Custom 50+
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <SqueezeButton type="button" variant="outline" onClick={() => setStep('2')}>
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back</span>
                      </SqueezeButton>
                      <SqueezeButton type="button" variant="burgundy" onClick={() => goToStep('4')}>
                        <span>Next: Location &amp; Send</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </SqueezeButton>
                    </div>
                  </motion.div>
                )}

                {/* STEP 4: LOCATION & CONTACT DETAILS */}
                {step === '4' && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <ValidatedField label="Delivery Location (City / Town / State)" valid={locationValid}>
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g., Coimbatore, Tamil Nadu 641001"
                        className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                      />
                    </ValidatedField>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <ValidatedField label="Your Name" valid={nameValid}>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Full name or company name"
                          className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                        />
                      </ValidatedField>

                      <ValidatedField label="Phone / WhatsApp" valid={phoneValid}>
                        <input
                          type="tel"
                          maxLength={40}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Phone number"
                          className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3.5 py-2.5 text-sm tabular-nums text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                        />
                      </ValidatedField>
                    </div>

                    <ValidatedField
                      label="Email (Optional)"
                      valid={email.trim().length > 0 && emailValid}
                      error={!emailValid ? 'Please enter a valid email address.' : undefined}
                    >
                      <input
                        type="email"
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                      />
                    </ValidatedField>

                    <ValidatedField label="Additional Notes (Optional)" valid={notes.trim().length >= 3}>
                      <textarea
                        rows={2}
                        maxLength={600}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Preferred variety, dispatch date, or transport notes..."
                        className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                      />
                    </ValidatedField>

                    {/* Choose WhatsApp Number */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                        Choose Preferred WhatsApp Number
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedWa('primary')}
                          className={`rounded-full border px-4 py-2 text-xs font-semibold tabular-nums transition-colors ${
                            selectedWa === 'primary'
                              ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                              : 'border-[#3c554e]/40 bg-[#f8f5ee] text-[#0c2b22]'
                          }`}
                        >
                          Line 1: {num1}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedWa('secondary')}
                          className={`rounded-full border px-4 py-2 text-xs font-semibold tabular-nums transition-colors ${
                            selectedWa === 'secondary'
                              ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                              : 'border-[#3c554e]/40 bg-[#f8f5ee] text-[#0c2b22]'
                          }`}
                        >
                          Line 2: {num2}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <SqueezeButton type="button" variant="outline" onClick={() => setStep('3')}>
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back</span>
                      </SqueezeButton>
                      <SendToSentButton
                        type="submit"
                        state={sendState}
                        idleLabel="Submit Enquiry"
                        sentLabel="Enquiry Recorded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenWhatsAppLine(selectedWa === 'primary' ? num1 : num2)
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-[#3c554e] px-5 py-3 text-xs font-semibold tracking-[0.1em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#0c2b22]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#ead395]" />
                        <span>Send on WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenGmail()}
                        className="inline-flex items-center gap-2 rounded-full border border-[#531420]/45 px-5 py-3 text-xs font-semibold tracking-[0.1em] text-[#531420] uppercase transition-colors hover:bg-[#531420] hover:text-[#f9f7f2]"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Send via Gmail</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && <p className="text-xs font-medium text-[#7c2435]">{error}</p>}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
