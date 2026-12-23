import React from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, MessageCircle, Phone, UserCheck, X } from 'lucide-react';
import type { SiteSettings } from '../types';
import { buildWhatsAppUrl, openExternalGmail, openExternalWhatsApp } from '../lib/whatsapp';

interface WhatsAppChooserModalProps {
  open: boolean;
  subject: string;
  message: string;
  settings: SiteSettings;
  user?: User | null;
  onLogEnquiry?: (channel: 'whatsapp' | 'gmail') => Promise<void> | void;
  onClose: () => void;
}

export const WhatsAppChooserModal: React.FC<WhatsAppChooserModalProps> = ({
  open,
  subject,
  message,
  settings,
  user,
  onLogEnquiry,
  onClose,
}) => {
  const num1 = settings.whatsappNumber || '8903554140';
  const num2 = settings.whatsappNumber2 || '9894874140';
  const email = settings.email || 'abu37620@gmail.com';

  const handleWhatsApp = (target: string) => {
    if (onLogEnquiry) {
      Promise.resolve(onLogEnquiry('whatsapp')).catch(() => {
        // Non-blocking: still launch WhatsApp
      });
    }
    openExternalWhatsApp(buildWhatsAppUrl(target, message));
    onClose();
  };

  const handleGmail = () => {
    if (onLogEnquiry) {
      Promise.resolve(onLogEnquiry('gmail')).catch(() => {
        // Non-blocking: still launch Gmail
      });
    }
    openExternalGmail(email, subject, message);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="wa-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[95] bg-[#06120e]/65 backdrop-blur-xs"
          />

          <motion.div
            key="wa-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Choose WhatsApp number or Gmail"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed left-1/2 top-1/2 z-[96] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-[#b89036]/55 bg-[#fcfaf6] p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.42)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#b89036]/25 pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#3c554e] uppercase">
                  AT TRADERS · Direct Enquiry
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#531420]">
                  Choose Contact Channel
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#b89036]/40 text-[#531420] hover:bg-[#f2ece0]"
                aria-label="Close contact chooser"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#5c5346]">
              Send your prepared enquiry message directly to either WhatsApp line or via Gmail:
            </p>

            {user?.email && (
              <div className="mt-3 flex items-center gap-2 border border-[#3c554e]/25 bg-[#eef3ee] px-3 py-1.5 text-[11px] text-[#0c2b22]">
                <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#3c554e]" />
                <span className="truncate">
                  Sending as: <strong>{user.displayName || user.email.split('@')[0]}</strong> ({user.email})
                </span>
              </div>
            )}

            {message && (
              <div className="mt-3 max-h-32 overflow-y-auto border border-[#b89036]/30 bg-[#f8f5ee] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#3d372f] whitespace-pre-wrap">
                {message}
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {/* WhatsApp Option 1 */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => handleWhatsApp(num1)}
                className="flex w-full items-center justify-between rounded-full border border-[#3c554e]/40 bg-[#0c2b22] px-5 py-3.5 text-left text-[#f9f7f2] transition-colors hover:bg-[#164235]"
              >
                <span className="inline-flex items-center gap-3">
                  <MessageCircle className="h-4 w-4 text-[#ead395]" />
                  <span>
                    <span className="block text-[11px] font-medium tracking-[0.1em] text-[#ead395] uppercase">
                      WhatsApp Line 1
                    </span>
                    <span className="block text-sm font-semibold tabular-nums">{num1}</span>
                  </span>
                </span>
                <Phone className="h-3.5 w-3.5 text-[#ead395]/80" />
              </motion.button>

              {/* WhatsApp Option 2 */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => handleWhatsApp(num2)}
                className="flex w-full items-center justify-between rounded-full border border-[#b89036]/55 bg-[#3c554e] px-5 py-3.5 text-left text-[#f9f7f2] transition-colors hover:bg-[#2c423c]"
              >
                <span className="inline-flex items-center gap-3">
                  <MessageCircle className="h-4 w-4 text-[#ead395]" />
                  <span>
                    <span className="block text-[11px] font-medium tracking-[0.1em] text-[#ead395] uppercase">
                      WhatsApp Line 2
                    </span>
                    <span className="block text-sm font-semibold tabular-nums">{num2}</span>
                  </span>
                </span>
                <Phone className="h-3.5 w-3.5 text-[#ead395]/80" />
              </motion.button>

              {/* Gmail Option */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleGmail}
                className="flex w-full items-center justify-between rounded-full border border-[#b89036]/60 bg-[#531420] px-5 py-3.5 text-left text-[#f9f7f2] transition-colors hover:bg-[#661a29]"
              >
                <span className="inline-flex items-center gap-3">
                  <Mail className="h-4 w-4 text-[#ead395]" />
                  <span>
                    <span className="block text-[11px] font-medium tracking-[0.1em] text-[#ead395] uppercase">
                      Email via Gmail
                    </span>
                    <span className="block truncate text-sm font-semibold">{email}</span>
                  </span>
                </span>
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
