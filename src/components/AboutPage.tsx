import React from 'react';
import { ArrowLeft, Home, MessageCircle } from 'lucide-react';
import type { RouteView, SiteSettings } from '../types';
import { BRAND_LOGO_PATH } from '../data/seedCatalog';
import { ScrollReveal, SqueezeButton } from './PremiumInteractions';

interface AboutPageProps {
  settings: SiteSettings;
  onNavigate: (view: RouteView) => void;
  onWhatsAppGeneral: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  settings,
  onNavigate,
  onWhatsAppGeneral,
}) => {
  const pillars = [
    { num: '01', title: 'Our Story', body: settings.aboutStory },
    { num: '02', title: 'Our Commitment', body: settings.aboutCommitment },
    { num: '03', title: 'Our Products', body: settings.aboutProducts },
    { num: '04', title: 'Our Approach to Quality', body: settings.aboutQuality },
    { num: '05', title: 'Our Vision', body: settings.aboutVision },
  ];

  return (
    <div className="min-h-screen pleat-ivory">
      {/* Pleated Header */}
      <section className="pleat-sage border-b border-[#b89036]/40 text-[#f8f5ee]">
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
            <span>About Us</span>
          </div>

          <div className="mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#ead395] uppercase">
                {settings.tagline}
              </p>
              <h1 className="mt-2 font-serif text-4xl font-semibold text-[#fcfaf6] sm:text-5xl">
                About {settings.businessName}
              </h1>
              <p className="mt-4 max-w-2xl font-serif text-xl italic leading-relaxed text-[#f5e9c8]">
                “{settings.heroQuote}”
              </p>
            </div>
            <div className="flex lg:col-span-4 lg:justify-end">
              <img
                src={BRAND_LOGO_PATH}
                alt="AT TRADERS original logo"
                className="h-32 w-32 rounded-full border border-[#cfa94d]/60 bg-[#f6f1e6] object-cover shadow-xl sm:h-40 sm:w-40"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Feature Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden border border-[#b89036]/35 bg-[#fcfaf6]">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            <div className="fluted-hero-emerald flex min-h-[300px] items-center justify-center p-10 lg:col-span-6">
              <div className="rounded-full border border-[#ead395]/50 bg-[#f6f1e6] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                <img
                  src={BRAND_LOGO_PATH}
                  alt="AT TRADERS — Quality, Trust, Together"
                  className="h-44 w-44 rounded-full object-contain sm:h-52 sm:w-52"
                />
              </div>
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#496342] uppercase">
                Rooted in Agriculture
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#531420] sm:text-4xl">
                Honest Trading Built on Lasting Relationships
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#4f483d] sm:text-base">
                {settings.aboutStory}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <SqueezeButton
                  type="button"
                  variant="burgundy"
                  onClick={() => onNavigate({ page: 'catalog' })}
                >
                  Explore Catalogue
                </SqueezeButton>
                <SqueezeButton
                  type="button"
                  variant="outline"
                  onClick={onWhatsAppGeneral}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Us</span>
                </SqueezeButton>
              </div>
            </div>
          </div>
        </div>

        {/* Five Core Pillars */}
        <div className="mt-16 divide-y divide-[#b89036]/30 border-y border-[#b89036]/30">
          {pillars.map((pillar, idx) => (
            <ScrollReveal key={pillar.num} delay={idx * 0.05}>
              <div className="grid grid-cols-1 gap-4 py-10 md:grid-cols-12 md:gap-8">
                <div className="md:col-span-4">
                  <span className="font-serif text-base font-medium text-[#b89036] tabular-nums">
                    {pillar.num}
                  </span>
                  <h3 className="mt-1 font-serif text-3xl font-semibold text-[#531420]">
                    {pillar.title}
                  </h3>
                </div>
                <div className="md:col-span-8 flex items-center">
                  <p className="max-w-2xl text-sm leading-relaxed text-[#3e3830] sm:text-base">
                    {pillar.body}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <div className="mt-12 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.1em] text-[#531420] uppercase hover:text-[#3a4f35]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </button>
          <SqueezeButton
            type="button"
            variant="sage"
            onClick={() => onNavigate({ page: 'contact' })}
          >
            Contact AT TRADERS
          </SqueezeButton>
        </div>
      </section>
    </div>
  );
};
