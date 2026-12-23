import type { CartItem } from '../types';

export function formatWhatsAppTarget(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  if (!digits) return '8903554140';
  // Preserve supplied number as-is without inventing a country code unless user supplied > 10 digits
  return digits;
}

export function buildWhatsAppUrl(rawNumber: string, message: string): string {
  const phone = formatWhatsAppTarget(rawNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export const ALLOWED_BAG_OPTIONS = ['30 kg Bag', '50 kg Bag'] as const;
export type AllowedBagOption = (typeof ALLOWED_BAG_OPTIONS)[number];

export function normalizeBagOption(value?: string): AllowedBagOption {
  if (typeof value === 'string' && /\b50\b/.test(value)) {
    return '50 kg Bag';
  }
  return '30 kg Bag';
}

export function buildProductEnquiryMessage(
  productName: string,
  variety?: string,
  _packaging?: string,
  _quantity?: number
): string {
  const details = variety ? ` (Variety: ${variety})` : '';
  return `Hello AT TRADERS, I want details about ${productName}${details}. Please share the pricing, availability, dispatch options, and your packaging standards (30 kg / 50 kg bags).`;
}

export function buildCartEnquiryMessage(items: CartItem[], note?: string): string {
  if (items.length === 0) {
    return 'Hello AT TRADERS, I want details about your agricultural product catalogue and your packaging standards (30 kg / 50 kg bags).';
  }

  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.productName} — Variety: ${item.variety}`
  );

  const parts = [
    `Hello AT TRADERS, I want details for these ${items.length} item${items.length === 1 ? '' : 's'} from my enquiry cart:`,
    '',
    ...lines,
    '',
    'Please share the pricing, availability, bulk delivery details, and your packaging standards (30 kg / 50 kg bags).',
  ];

  if (note && note.trim().length > 0) {
    parts.push('', `Additional Note: ${note.trim()}`);
  }

  return parts.join('\n');
}

export function openExternalWhatsApp(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function buildGmailComposeUrl(email: string, subject: string, body: string): string {
  const recipient = (email || 'abu37620@gmail.com').trim();
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    recipient
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function openExternalGmail(email: string, subject: string, body: string): void {
  const url = buildGmailComposeUrl(email, subject, body);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
