import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { SiteSettings } from '../types';
import {
  ALLOWED_BAG_OPTIONS,
  buildWhatsAppUrl,
  openExternalGmail,
  openExternalWhatsApp,
} from '../lib/whatsapp';
import {
  SendToSentButton,
  SlidingTabs,
  SqueezeButton,
  ValidatedField,
} from './PremiumInteractions';

type CustomPackingChoice = '30 kg Bag' | '50 kg Bag' | 'custom';

interface CustomOrderRow {
  id: string;
  productName: string;
  variety: string;
  packingChoice: CustomPackingChoice;
  customPackingNote: string;
  quantity: number;
  isCustomQty: boolean;
}

interface CustomOrderPanelProps {
  settings: SiteSettings;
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

const CUSTOM_STEP_TABS = [
  { id: '1', label: '1. Item' },
  { id: '2', label: '2. Packing' },
  { id: '3', label: '3. Quantity' },
  { id: '4', label: '4. Location' },
];

const QTY_OPTIONS_50 = Array.from({ length: 50 }, (_, i) => i + 1);
const QUICK_QTY_PRESETS = [1, 5, 10, 20, 30, 50];

function formatPackingLabel(row: CustomOrderRow): string {
  if (row.packingChoice === 'custom') {
    return row.customPackingNote.trim() || 'Custom Packing';
  }
  return row.packingChoice;
}

function getRowKg(row: CustomOrderRow): number | null {
  if (row.packingChoice === '30 kg Bag') return 30 * row.quantity;
  if (row.packingChoice === '50 kg Bag') return 50 * row.quantity;
  return null;
}

function formatWeightLabel(kg: number): string {
  if (kg >= 1000) {
    return `${kg.toLocaleString()} kg (${(kg / 1000).toFixed(2)} t)`;
  }
  return `${kg.toLocaleString()} kg`;
}

export const CustomOrderPanel: React.FC<CustomOrderPanelProps> = ({
  settings,
  onSubmitEnquiry,
}) => {
  const [step, setStep] = useState<'1' | '2' | '3' | '4'>('1');
  const [draftName, setDraftName] = useState('');
  const [draftVariety, setDraftVariety] = useState('');
  const [rows, setRows] = useState<CustomOrderRow[]>([]);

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
  const gmail = settings.email || 'abu37620@gmail.com';

  const handleAddRow = () => {
    setError(null);
    const trimmed = draftName.trim();
    if (trimmed.length < 2) {
      setError('Please enter the product name you want to request.');
      return;
    }
    const newRow: CustomOrderRow = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productName: trimmed.slice(0, 120),
      variety: draftVariety.trim().slice(0, 100) || 'Any Available Grade',
      packingChoice: '30 kg Bag',
      customPackingNote: '',
      quantity: 1,
      isCustomQty: false,
    };
    setRows((prev) => [...prev, newRow]);
    setDraftName('');
    setDraftVariety('');
  };

  const handleDraftKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddRow();
    }
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRowPacking = (id: string, packingChoice: CustomPackingChoice) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, packingChoice } : r))
    );
  };

  const updateRowCustomPackingNote = (id: string, customPackingNote: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, customPackingNote } : r))
    );
  };

  const applyPackingToAll = (packingChoice: '30 kg Bag' | '50 kg Bag') => {
    setRows((prev) => prev.map((r) => ({ ...r, packingChoice })));
  };

  const updateRowQty = (id: string, nextQty: number) => {
    const clamped = Math.max(1, Math.min(100000, Math.floor(nextQty) || 1));
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, quantity: clamped } : r))
    );
  };

  const selectPresetQty = (id: string, qty: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, quantity: qty, isCustomQty: false } : r
      )
    );
  };

  const enableCustomQty = (id: string, currentQty: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              isCustomQty: true,
              quantity: currentQty <= 50 ? 60 : currentQty,
            }
          : r
      )
    );
  };

  const totalUnits = useMemo(
    () => rows.reduce((sum, r) => sum + r.quantity, 0),
    [rows]
  );

  const totalStandardKg = useMemo(
    () => rows.reduce((sum, r) => sum + (getRowKg(r) || 0), 0),
    [rows]
  );

  const hasCustomPack = useMemo(
    () => rows.some((r) => r.packingChoice === 'custom'),
    [rows]
  );

  const step1Done = rows.length > 0;
  const locationValid = location.trim().length >= 2;
  const nameValid = name.trim().length >= 2;
  const phoneValid = phone.replace(/\D/g, '').length >= 7;
  const emailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const canSubmit =
    step1Done && locationValid && nameValid && (phoneValid || email.trim().length > 0) && emailValid;

  const goToStep = (next: '1' | '2' | '3' | '4') => {
    setError(null);
    if (next !== '1' && !step1Done) {
      setError('Step 1: Please add at least one product to the table first.');
      return;
    }
    setStep(next);
  };

  const buildComposedMessage = () => {
    const itemLines = rows.map((row, idx) => {
      const kg = getRowKg(row);
      const packLabel = formatPackingLabel(row);
      const kgSuffix = kg ? ` (${formatWeightLabel(kg)})` : '';
      return `${idx + 1}. ${row.productName} [${row.variety}] — Packing: ${packLabel} — Qty: ${row.quantity.toLocaleString()}${kgSuffix}`;
    });

    const parts = [
      `Hello ${settings.businessName},`,
      '',
      'Custom / Unlisted Product Enquiry:',
      ...itemLines,
      rows.length > 0
        ? `\nTotal Quantity: ${totalUnits.toLocaleString()} unit${totalUnits > 1 ? 's' : ''}${
            totalStandardKg > 0 ? ` (${formatWeightLabel(totalStandardKg)}${hasCustomPack ? ' + custom packed items' : ''})` : ''
          }`
        : '',
      location.trim() ? `Delivery Location: ${location.trim()}` : '',
      name.trim() ? `Name: ${name.trim()}` : '',
      phone.trim() ? `Phone: ${phone.trim()}` : '',
      email.trim() ? `Email: ${email.trim()}` : '',
      notes.trim() ? `Notes: ${notes.trim()}` : '',
      '',
      'Please confirm sourcing availability, best wholesale pricing, packaging, and dispatch schedule for these custom items.',
    ];
    return parts.filter(Boolean).join('\n');
  };

  const handleOpenWhatsApp = (target: string) => {
    openExternalWhatsApp(buildWhatsAppUrl(target, buildComposedMessage()));
  };

  const handleOpenGmail = (overrideMessage?: string) => {
    const subject = `Custom Order Enquiry — ${settings.businessName}`;
    openExternalGmail(gmail, subject, overrideMessage ?? buildComposedMessage());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!step1Done) {
      setStep('1');
      setError('Please add at least one product to the table first.');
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
        items: rows.map((r, idx) => ({
          productId: `custom-${idx + 1}`,
          productName: r.productName,
          variety: r.variety,
          packaging: formatPackingLabel(r).slice(0, 60),
          quantity: r.quantity,
        })),
      });
      openExternalGmail(gmail, `Custom Order Enquiry — ${settings.businessName}`, composedMessage);
      setSendState('sent');
      setRows([]);
      setLocation('');
      setName('');
      setPhone('');
      setEmail('');
      setNotes('');
      setStep('1');
      window.setTimeout(() => setSendState('idle'), 3200);
    } catch {
      setSendState('idle');
      setError('Could not record your custom order right now. Please send it directly on WhatsApp or Gmail.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl py-4">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Summary Card */}
        <div className="space-y-5 lg:col-span-4">
          <div className="border border-[#b89036]/45 bg-[#fcfaf6] p-6 shadow-sm">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#73551a] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#b89036]" />
              <span>Custom Request Table</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-[#531420]">
              {rows.length > 0
                ? `${rows.length} custom item${rows.length > 1 ? 's' : ''} added`
                : 'Order any unlisted product'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5c5346]">
              Looking for an agricultural commodity, spice, pulse, grain, or specialty item not listed in our catalogue? Add it step by step and we will source and quote it for you.
            </p>

            {rows.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-[#b89036]/25 pt-4">
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-start justify-between gap-2 border-b border-[#b89036]/15 pb-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#26231e]">{row.productName}</p>
                      <p className="mt-0.5 text-[#5c5346] tabular-nums">
                        {formatPackingLabel(row)} · {row.quantity.toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      aria-label={`Remove ${row.productName}`}
                      className="shrink-0 p-1 text-[#7c2435] hover:opacity-75"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-1 text-xs font-semibold text-[#0c2b22] tabular-nums">
                  <span>Total Qty</span>
                  <span>
                    {totalUnits.toLocaleString()} unit{totalUnits > 1 ? 's' : ''}
                    {totalStandardKg > 0 ? ` · ${formatWeightLabel(totalStandardKg)}` : ''}
                  </span>
                </div>

                {location.trim() && (
                  <div className="flex items-center gap-1.5 pt-1 text-xs text-[#3a4f35]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{location.trim()}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border border-[#3c554e]/30 bg-[#f1f4ef] p-5 text-xs leading-relaxed text-[#2d3b2b]">
            <p className="font-semibold tracking-[0.12em] uppercase text-[#0c2b22]">
              Direct Trade Desk
            </p>
            <p className="mt-1.5">
              Submitting records your custom enquiry table and automatically opens a pre-filled Gmail draft to{' '}
              <strong className="text-[#531420]">{gmail}</strong>. You can also send immediately on WhatsApp ({num1} / {num2}).
            </p>
          </div>
        </div>

        {/* Right 4-Step Enquiry Table Builder */}
        <div className="lg:col-span-8">
          <form
            onSubmit={handleSubmit}
            className="space-y-6 border border-[#b89036]/45 bg-[#fcfaf6] p-6 shadow-[0_18px_48px_rgba(44,9,16,0.07)] sm:p-8"
          >
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[#73551a] uppercase">
                Customised Pleated Door · 4-Step Enquiry Table
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#531420]">
                Custom Order (தனிப்பயன் ஆர்டர்)
              </h2>
            </div>

            <SlidingTabs
              layoutId="custom-order-step-tabs"
              activeId={step}
              onChange={(id) => goToStep(id as '1' | '2' | '3' | '4')}
              tabs={CUSTOM_STEP_TABS.map((t) => ({
                ...t,
                count:
                  t.id === '1'
                    ? rows.length || undefined
                    : t.id === '3' && totalUnits > 0
                    ? totalUnits
                    : undefined,
              }))}
            />

            <AnimatePresence mode="wait">
              {/* STEP 1: ADD CUSTOM PRODUCT(S) INTO TABLE */}
              {step === '1' && (
                <motion.div
                  key="cstep-1"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={handleDraftKeyDown}
                        placeholder="e.g., Saffron, Black Chickpeas, Honey"
                        className="w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                        Variety / Grade (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={draftVariety}
                        onChange={(e) => setDraftVariety(e.target.value)}
                        onKeyDown={handleDraftKeyDown}
                        placeholder="e.g., Organic, Whole, Grade A"
                        className="w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-end sm:col-span-3">
                      <button
                        type="button"
                        onClick={handleAddRow}
                        className="inline-flex h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#0c2b22] px-4 text-xs font-semibold tracking-[0.08em] text-[#f9f7f2] uppercase transition-colors hover:bg-[#174638]"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#ead395]" />
                        <span>Add Item</span>
                      </button>
                    </div>
                  </div>

                  {/* Enquiry Table */}
                  <div className="overflow-x-auto border border-[#b89036]/35 bg-[#f8f5ee]">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#b89036]/30 bg-[#efe9dc] text-[10px] font-semibold tracking-[0.12em] text-[#531420] uppercase">
                          <th className="px-3.5 py-2.5">#</th>
                          <th className="px-3.5 py-2.5">Product Name</th>
                          <th className="px-3.5 py-2.5">Variety / Grade</th>
                          <th className="px-3.5 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-[#6d6355]">
                              No custom items added yet. Type a product name above and click <strong>Add Item</strong>.
                            </td>
                          </tr>
                        ) : (
                          rows.map((row, idx) => (
                            <tr key={row.id} className="border-b border-[#b89036]/20 last:border-b-0">
                              <td className="px-3.5 py-2.5 font-semibold text-[#73551a] tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="px-3.5 py-2.5 font-semibold text-[#531420]">
                                {row.productName}
                              </td>
                              <td className="px-3.5 py-2.5 text-[#4f483d]">
                                {row.variety}
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => removeRow(row.id)}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7c2435] hover:underline"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Remove</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end pt-1">
                    <SqueezeButton type="button" variant="burgundy" onClick={() => goToStep('2')}>
                      <span>Next: Packing</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </SqueezeButton>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: PACKING TABLE (30 kg / 50 kg / Custom) */}
              {step === '2' && (
                <motion.div
                  key="cstep-2"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  {rows.length > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b89036]/25 pb-3">
                      <span className="text-xs font-semibold tracking-[0.08em] text-[#496342] uppercase">
                        Quick Set All Rows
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

                  <div className="overflow-x-auto border border-[#b89036]/35 bg-[#f8f5ee]">
                    <table className="w-full min-w-[540px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#b89036]/30 bg-[#efe9dc] text-[10px] font-semibold tracking-[0.12em] text-[#531420] uppercase">
                          <th className="px-3.5 py-2.5">#</th>
                          <th className="px-3.5 py-2.5">Product</th>
                          <th className="px-3.5 py-2.5">Choose Packing</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, idx) => (
                          <tr key={row.id} className="border-b border-[#b89036]/20 last:border-b-0">
                            <td className="px-3.5 py-3 align-top font-semibold text-[#73551a] tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="px-3.5 py-3 align-top">
                              <p className="font-semibold text-[#531420]">{row.productName}</p>
                              <p className="text-[11px] text-[#6d6355]">{row.variety}</p>
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="flex flex-wrap gap-2">
                                {ALLOWED_BAG_OPTIONS.map((pack) => {
                                  const active = row.packingChoice === pack;
                                  return (
                                    <button
                                      key={pack}
                                      type="button"
                                      onClick={() => updateRowPacking(row.id, pack)}
                                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tabular-nums transition-colors ${
                                        active
                                          ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                                          : 'border-[#b89036]/45 bg-[#fcfaf6] text-[#26231e] hover:border-[#0c2b22]'
                                      }`}
                                    >
                                      <Package className="h-3 w-3" />
                                      <span>{pack}</span>
                                      {active && <Check className="h-3 w-3 text-[#ead395]" strokeWidth={3} />}
                                    </button>
                                  );
                                })}
                                <button
                                  type="button"
                                  onClick={() => updateRowPacking(row.id, 'custom')}
                                  className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                    row.packingChoice === 'custom'
                                      ? 'border-[#531420] bg-[#531420] text-[#f9f7f2]'
                                      : 'border-[#b89036]/45 bg-[#fcfaf6] text-[#531420] hover:border-[#531420]'
                                  }`}
                                >
                                  <span>Custom</span>
                                  {row.packingChoice === 'custom' && (
                                    <Check className="h-3 w-3 text-[#ead395]" strokeWidth={3} />
                                  )}
                                </button>
                              </div>

                              {row.packingChoice === 'custom' && (
                                <input
                                  type="text"
                                  maxLength={60}
                                  value={row.customPackingNote}
                                  onChange={(e) => updateRowCustomPackingNote(row.id, e.target.value)}
                                  placeholder="e.g., 25 kg jute sack, 10 kg carton, tin..."
                                  className="mt-2 w-full max-w-xs border border-[#531420]/35 bg-[#fcfaf6] px-3 py-1.5 text-xs text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between pt-1">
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

              {/* STEP 3: QUANTITY (1-50 SELECTION + CUSTOM 50+) */}
              {step === '3' && (
                <motion.div
                  key="cstep-3"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    {rows.map((row, idx) => {
                      const rowKg = getRowKg(row);
                      const isCustomMode = row.isCustomQty || row.quantity > 50;
                      return (
                        <div
                          key={row.id}
                          className="space-y-3 border border-[#b89036]/35 bg-[#f8f5ee] p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-[11px] font-semibold text-[#73551a] uppercase">
                                Row {idx + 1} · {formatPackingLabel(row)}
                              </p>
                              <p className="font-serif text-xl font-semibold text-[#531420]">
                                {row.productName}
                              </p>
                              {rowKg !== null && (
                                <p className="text-xs text-[#496342] tabular-nums">
                                  Subtotal: {formatWeightLabel(rowKg)}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <label className="sr-only" htmlFor={`custom-qty-${row.id}`}>
                                Select quantity
                              </label>
                              <select
                                id={`custom-qty-${row.id}`}
                                value={isCustomMode ? 'custom' : String(row.quantity)}
                                onChange={(e) => {
                                  if (e.target.value === 'custom') {
                                    enableCustomQty(row.id, row.quantity);
                                  } else {
                                    selectPresetQty(row.id, parseInt(e.target.value, 10));
                                  }
                                }}
                                className="border border-[#b89036]/55 bg-[#fcfaf6] px-3 py-2 text-xs font-semibold tabular-nums text-[#26231e] focus:border-[#531420] focus:outline-none"
                              >
                                {QTY_OPTIONS_50.map((n) => (
                                  <option key={n} value={String(n)}>
                                    {n} {n === 1 ? 'bag / unit' : 'bags / units'}
                                  </option>
                                ))}
                                <option value="custom">Custom (50+)</option>
                              </select>

                              {isCustomMode && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    aria-label="Decrease quantity"
                                    onClick={() => updateRowQty(row.id, row.quantity - 1)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#b89036]/55 bg-[#fcfaf6] text-[#531420] hover:bg-[#531420] hover:text-[#f8f5ee]"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min={1}
                                    max={100000}
                                    value={row.quantity}
                                    onChange={(e) =>
                                      updateRowQty(row.id, parseInt(e.target.value, 10))
                                    }
                                    className="w-24 border border-[#0c2b22]/55 bg-[#fcfaf6] py-1.5 text-center text-sm font-semibold tabular-nums text-[#0c2b22] focus:border-[#531420] focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Increase quantity"
                                    onClick={() => updateRowQty(row.id, row.quantity + 1)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#b89036]/55 bg-[#fcfaf6] text-[#531420] hover:bg-[#531420] hover:text-[#f8f5ee]"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-medium text-[#6d6355]">
                              Quick Select:
                            </span>
                            {QUICK_QTY_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => selectPresetQty(row.id, preset)}
                                className={`rounded-full border px-3 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                                  !isCustomMode && row.quantity === preset
                                    ? 'border-[#3a4f35] bg-[#3a4f35] text-[#f8f5ee]'
                                    : 'border-[#b89036]/40 bg-[#fcfaf6] text-[#4f483d] hover:border-[#3a4f35]'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => enableCustomQty(row.id, row.quantity)}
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

                  <div className="flex items-center justify-between pt-1">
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

              {/* STEP 4: SUMMARY TABLE + LOCATION & SEND */}
              {step === '4' && (
                <motion.div
                  key="cstep-4"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  {/* Final Read-Only Summary Table */}
                  <div className="overflow-x-auto border border-[#b89036]/35 bg-[#f8f5ee]">
                    <table className="w-full min-w-[500px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#b89036]/30 bg-[#efe9dc] text-[10px] font-semibold tracking-[0.12em] text-[#531420] uppercase">
                          <th className="px-3 py-2">#</th>
                          <th className="px-3 py-2">Product</th>
                          <th className="px-3 py-2">Packing</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                          <th className="px-3 py-2 text-right">Est. Weight</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, idx) => {
                          const kg = getRowKg(row);
                          return (
                            <tr key={row.id} className="border-b border-[#b89036]/15 last:border-b-0">
                              <td className="px-3 py-2 font-semibold text-[#73551a] tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="px-3 py-2">
                                <span className="font-semibold text-[#531420]">{row.productName}</span>
                                <span className="ml-1.5 text-[11px] text-[#6d6355]">
                                  ({row.variety})
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[#4f483d]">
                                {formatPackingLabel(row)}
                              </td>
                              <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#26231e]">
                                {row.quantity.toLocaleString()}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums text-[#496342]">
                                {kg !== null ? formatWeightLabel(kg) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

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

                  <ValidatedField label="Specifications / Notes (Optional)" valid={notes.trim().length >= 3}>
                    <textarea
                      rows={2}
                      maxLength={600}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any brand preference, moisture/quality spec, or target delivery date..."
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3.5 py-2.5 text-sm text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                    />
                  </ValidatedField>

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
                      idleLabel="Submit Custom Order"
                      sentLabel="Order Recorded"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenWhatsApp(selectedWa === 'primary' ? num1 : num2)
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
    </div>
  );
};
