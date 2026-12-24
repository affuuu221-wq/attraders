import React from 'react';
import { MessageCircle, ArrowUpRight, Lock } from 'lucide-react';
import { BRAND_LOGO_PATH } from '../data/seedCatalog';
import type { Category, RouteView, SiteSettings } from '../types';
import { buildWhatsAppUrl, openExternalWhatsApp } from '../lib/whatsapp';

interface FooterProps {
  settings: SiteSettings;
  categories: Category[];
  isAuthorizedAdmin: boolean;
  onNavigate: (view: RouteView) => void;
  onReplayIntro: () => void;
  onWhatsAppGeneral?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  categories,
  isAuthorizedAdmin,
  onNavigate,
  onReplayIntro,
  onWhatsAppGeneral,
}) => {
  const handleGeneralWhatsApp = () => {
    if (onWhatsAppGeneral) {
      onWhatsAppGeneral();
      return;
    }
    const url = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Hello ${settings.businessName}, I would like to enquire about your wholesale agricultural product catalog and trading terms.`
    );
    openExternalWhatsApp(url);
  };

  return (
    <footer className="pleat-burgundy relative border-t border-[#b89036]/55 text-[#f8f5ee]">
      <div className="gold-rule w-full opacity-70" />

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-4">
              <img
                src={BRAND_LOGO_PATH}
                alt="AT TRADERS"
                className="h-16 w-16 rounded-full border border-[#cfa94d]/60 bg-[#f6f1e6] object-cover shadow-lg"
              />
              <div>
                <h2 className="font-serif text-3xl font-semibold tracking-[0.06em] text-[#ead395]">
                  {settings.businessName}
                </h2>
                <p className="text-xs tracking-[0.14em] text-[#f8f5ee]/80 uppercase">
                  Quality · Trust · Together
                </p>
              </div>
            </div>

            <p className="max-w-sm text-sm leading-relaxed text-[#f8f5ee]/80">
              {settings.tagline} Traditional Indian grains, pulses, wheat varieties, rice, natural jaggery, and Nilgiris spices curated for household pantries and wholesale trading enquiries.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleGeneralWhatsApp}
                className="inline-flex items-center gap-2 rounded-full border border-[#cfa94d]/60 bg-[#b89036] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#26231e] uppercase transition-colors hover:bg-[#cfa94d]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Enquiry</span>
              </button>
              <button
                type="button"
                onClick={onReplayIntro}
                className="border-b border-[#ead395]/50 pb-0.5 text-xs tracking-[0.08em] text-[#ead395] hover:opacity-80"
              >
                Replay Logo Reveal
              </button>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-serif text-xl text-[#ead395]">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-[#f8f5ee]/80">
              {[
                { label: 'Home', view: { page: 'home' } as RouteView },
                { label: 'All Products', view: { page: 'catalog' } as RouteView },
                { label: 'About Us', view: { page: 'about' } as RouteView },
                { label: 'Contact Us', view: { page: 'contact' } as RouteView },
                { label: 'Saved Wishlist', view: { page: 'wishlist' } as RouteView },
              ].map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.view)}
                    className="transition-colors hover:text-[#ead395]"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Product Categories */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-xl text-[#ead395]">Product Categories</h3>
            <ul className="grid grid-cols-1 gap-2 text-sm text-[#f8f5ee]/80 sm:grid-cols-2 lg:grid-cols-1">
              {categories.slice(0, 8).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'catalog', categoryId: cat.id })}
                    className="text-left transition-colors hover:text-[#ead395]"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-xl text-[#ead395]">Contact</h3>
            <dl className="space-y-2.5 text-sm text-[#f8f5ee]/80">
              <div>
                <dt className="text-[11px] tracking-[0.12em] text-[#ead395]/80 uppercase">
                  WhatsApp / Phone
                </dt>
                <dd className="tabular-nums">{settings.whatsappNumber}</dd>
                {settings.whatsappNumber2 && (
                  <dd className="tabular-nums">{settings.whatsappNumber2}</dd>
                )}
              </div>
              <div>
                <dt className="text-[11px] tracking-[0.12em] text-[#ead395]/80 uppercase">
                  Gmail
                </dt>
                <dd>
                  <a
                    href={`mailto:${settings.email}`}
                    className="break-all transition-colors hover:text-[#ead395]"
                  >
                    {settings.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-[0.12em] text-[#ead395]/80 uppercase">
                  Address
                </dt>
                <dd>{settings.address}</dd>
              </div>
            </dl>

            <div className="pt-2">
              <p className="text-[11px] tracking-[0.12em] text-[#ead395]/80 uppercase">
                Connect
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#f8f5ee]/80">
                <button
                  type="button"
                  onClick={handleGeneralWhatsApp}
                  className="inline-flex items-center gap-1 hover:text-[#ead395]"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'contact' })}
                  className="inline-flex items-center gap-1 hover:text-[#ead395]"
                >
                  <span>Enquiry Form</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="gold-rule mt-14 mb-6 opacity-50" />

        <div className="flex flex-col items-center justify-between gap-4 text-xs text-[#f8f5ee]/65 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.businessName}. Rooted in Agriculture. Built on Trust.
          </p>
          {isAuthorizedAdmin && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="inline-flex items-center gap-1.5 text-[#ead395]/80 transition-colors hover:text-[#ead395]"
            >
              <Lock className="h-3 w-3" />
              <span>Admin Dashboard</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
