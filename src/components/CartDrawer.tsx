import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, X, ShoppingBag, UserCheck } from 'lucide-react';
import type { CartItem, Product, SiteSettings } from '../types';
import { ProductVisual } from './EditorialProductArt';
import { SendToSentButton } from './PremiumInteractions';
import {
  ALLOWED_BAG_OPTIONS,
  buildCartEnquiryMessage,
  buildWhatsAppUrl,
  normalizeBagOption,
  openExternalGmail,
  openExternalWhatsApp,
} from '../lib/whatsapp';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  settings: SiteSettings;
  user?: User | null;
  onClose: () => void;
  onUpdateVariety: (key: string, newVariety: string) => void;
  onUpdatePackaging: (key: string, newPackaging: string) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onLogCartEnquiry: (message: string, items: CartItem[]) => Promise<void>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  products,
  settings,
  user,
  onClose,
  onUpdateVariety,
  onUpdatePackaging,
  onRemoveItem,
  onClearCart,
  onLogCartEnquiry,
}) => {
  const [note, setNote] = useState('');
  const [selectedNumber, setSelectedNumber] = useState<'line1' | 'line2'>('line1');
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'sent'>('idle');

  const num1 = settings.whatsappNumber || '8903554140';
  const num2 = settings.whatsappNumber2 || '9894874140';
  const gmail = settings.email || 'abu37620@gmail.com';

  const productMap = new Map(products.map((p) => [p.id, p]));

  const handleSendCompleteEnquiry = async () => {
    if (items.length === 0) return;
    setSendState('sending');
    const message = buildCartEnquiryMessage(items, note);
    const taggedMessage = `${message}\n[Sent via WhatsApp]`;
    try {
      await onLogCartEnquiry(taggedMessage, items);
    } catch {
      // Non-blocking: still launch WhatsApp with the compiled cart message
    }
    const target = selectedNumber === 'line1' ? num1 : num2;
    const url = buildWhatsAppUrl(target, message);
    openExternalWhatsApp(url);
    setSendState('sent');
    window.setTimeout(() => {
      setSendState('idle');
    }, 2400);
  };

  const handleSendViaGmail = async () => {
    if (items.length === 0) return;
    const message = buildCartEnquiryMessage(items, note);
    const taggedMessage = `${message}\n[Sent via Gmail]`;
    try {
      await onLogCartEnquiry(taggedMessage, items);
    } catch {
      // Non-blocking: still open Gmail draft
    }
    openExternalGmail(gmail, `Complete Cart Enquiry — ${settings.businessName}`, message);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-[#1c0c10]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            key="cart-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-md flex-col border-l border-[#b89036]/50 bg-[#fcfaf6] shadow-2xl"
            aria-label="Multi-product enquiry cart"
          >
            {/* Header */}
            <div className="pleat-ivory flex items-center justify-between border-b border-[#b89036]/35 px-6 py-5">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#531420]">
                  Enquiry Cart
                </h2>
                <p className="text-xs text-[#496342] tabular-nums">
                  {items.length} product{items.length === 1 ? '' : 's'} selected · 30 kg / 50 kg bags
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center border border-[#b89036]/40 text-[#531420] hover:bg-[#f2ece0]"
                aria-label="Close cart"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#b89036]/35 bg-[#f4efe5] text-[#531420]">
                    <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
                  </div>
                  <h3 className="mt-5 font-serif text-2xl text-[#531420]">
                    Your enquiry cart is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#5c5346]">
                    Add multiple grains, pulses, spices, or grocery items to send one combined enquiry directly on WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => {
                    const source = productMap.get(item.productId);
                    const varieties = source?.varieties?.length ? source.varieties : [item.variety];
                    return (
                      <div
                        key={item.key}
                        className="flex gap-3.5 border-b border-[#b89036]/20 pb-4"
                      >
                        <div className="h-20 w-20 shrink-0 overflow-hidden border border-[#b89036]/25">
                          <ProductVisual
                            imageUrl={item.imageUrl}
                            artVariant={item.artVariant}
                            name={item.productName}
                            aspectClass="h-full w-full"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-serif text-lg font-semibold leading-snug text-[#531420]">
                              {item.productName}
                            </h4>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.key)}
                              className="p-1 text-[#7c2435]/70 hover:text-[#531420]"
                              aria-label={`Remove ${item.productName}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={item.variety}
                              onChange={(e) => onUpdateVariety(item.key, e.target.value)}
                              aria-label={`Select variety for ${item.productName}`}
                              className="max-w-full border border-[#b89036]/40 bg-[#f8f5ee] px-2 py-1 text-[11px] text-[#26231e]"
                            >
                              {varieties.map((v) => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                            <select
                              value={normalizeBagOption(item.packaging)}
                              onChange={(e) => onUpdatePackaging(item.key, e.target.value)}
                              aria-label={`Select packaging for ${item.productName}`}
                              className="max-w-full border border-[#b89036]/40 bg-[#f8f5ee] px-2 py-1 text-[11px] text-[#26231e]"
                            >
                              {ALLOWED_BAG_OPTIONS.map((pack) => (
                                <option key={pack} value={pack}>
                                  {pack}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-2">
                    <label
                      htmlFor="cart-note"
                      className="text-[11px] font-semibold tracking-[0.1em] text-[#496342] uppercase"
                    >
                      Optional Note (delivery city, bulk requirement)
                    </label>
                    <textarea
                      id="cart-note"
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g., Looking for 30 kg / 50 kg wholesale bags and dispatch timeline."
                      className="mt-1.5 w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-xs text-[#26231e] placeholder:text-[#8f8576] focus:border-[#531420] focus:outline-none"
                    />
                  </div>

                  <div className="border border-[#b89036]/30 bg-[#f8f5ee] px-3.5 py-3">
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-[#496342] uppercase">
                      All {items.length} Item{items.length === 1 ? '' : 's'} Included in Enquiry
                    </p>
                    <p className="mt-1.5 max-h-28 overflow-y-auto text-[11px] leading-relaxed text-[#3d372f] whitespace-pre-wrap">
                      {buildCartEnquiryMessage(items, note)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-[#b89036]/35 bg-[#f4efe5] px-6 py-5 space-y-3">
                {user?.email && (
                  <div className="flex items-center gap-2 border border-[#3c554e]/25 bg-[#eef3ee] px-3 py-1.5 text-[11px] text-[#0c2b22]">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#3c554e]" />
                    <span className="truncate">
                      Recorded as:{' '}
                      <strong>{user.displayName || user.email.split('@')[0]}</strong> ({user.email})
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-[#3c554e] uppercase">
                    Choose WhatsApp Line
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedNumber('line1')}
                      className={`flex-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition-colors ${
                        selectedNumber === 'line1'
                          ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                          : 'border-[#3c554e]/40 bg-[#fcfaf6] text-[#0c2b22]'
                      }`}
                    >
                      {num1}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedNumber('line2')}
                      className={`flex-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition-colors ${
                        selectedNumber === 'line2'
                          ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                          : 'border-[#3c554e]/40 bg-[#fcfaf6] text-[#0c2b22]'
                      }`}
                    >
                      {num2}
                    </button>
                  </div>
                </div>

                <SendToSentButton
                  state={sendState}
                  idleLabel="Send Complete Enquiry on WhatsApp"
                  sentLabel="Opened in WhatsApp"
                  onClick={handleSendCompleteEnquiry}
                  className="w-full"
                />

                <button
                  type="button"
                  onClick={handleSendViaGmail}
                  className="w-full rounded-full border border-[#531420]/40 bg-transparent px-4 py-2 text-[11px] font-semibold tracking-[0.1em] text-[#531420] uppercase transition-colors hover:bg-[#531420] hover:text-[#f9f7f2]"
                >
                  Send Cart via Gmail ({gmail})
                </button>

                <div className="flex items-center justify-end text-[11px] text-[#5c5346]">
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="underline hover:text-[#531420]"
                  >
                    Clear cart
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
