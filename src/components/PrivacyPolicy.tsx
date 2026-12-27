import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { SITE } from '../data/site';

interface PrivacyPolicyProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyPolicy({ isOpen, onClose }: PrivacyPolicyProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    const lockedByParent = prevOverflow === 'hidden';
    if (!lockedByParent) {
      document.body.style.overflow = 'hidden';
    }

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown, true);
      if (!lockedByParent) {
        document.body.style.overflow = prevOverflow;
      }
      lastFocusedRef.current?.focus();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-policy-title"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            ref={dialogRef}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[32px] border-2 border-[#D7E2EA]/30 bg-[#0C0C0C] p-6 sm:p-8 shadow-2xl text-[#D7E2EA]"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D7E2EA]/15">
              <h2
                id="privacy-policy-title"
                className="text-lg sm:text-xl font-semibold uppercase tracking-wider text-[#D7E2EA]"
              >
                Privacy Policy
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close Privacy Policy"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#D7E2EA]/80 hover:text-white hover:bg-[#D7E2EA]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TODO: owner to review and finalize this Privacy Policy text before launch */}
            <div className="mt-5 space-y-4 text-xs sm:text-sm text-[#D7E2EA]/80 font-light leading-relaxed max-h-[65vh] overflow-y-auto pr-1">
              <p>
                <strong className="font-medium text-[#D7E2EA]">
                  1. Information We Collect:
                </strong>{' '}
                When you submit an enquiry or booking request on{' '}
                {SITE.brandName}, we collect your name, email address, phone
                number, selected package, and project requirements to prepare
                your quote and reply directly.
              </p>
              <p>
                <strong className="font-medium text-[#D7E2EA]">
                  2. How We Use It:
                </strong>{' '}
                We use these details solely to reply to your project enquiry,
                share custom quotes, and coordinate project updates on email or
                WhatsApp/phone.
              </p>
              <p>
                <strong className="font-medium text-[#D7E2EA]">
                  3. No Visitor Accounts Required:
                </strong>{' '}
                {SITE.brandName} does not require public account registration or
                login. Only the project details you voluntarily submit through
                our enquiry forms are processed.
              </p>
              <p>
                <strong className="font-medium text-[#D7E2EA]">
                  4. Data Sharing:
                </strong>{' '}
                Your personal information is never sold, rented, or traded to
                third parties.
              </p>
              <p>
                <strong className="font-medium text-[#D7E2EA]">
                  5. Deletion &amp; Contact:
                </strong>{' '}
                You may request access to or deletion of your submitted enquiry
                details at any time by emailing{' '}
                <a
                  href={`mailto:${SITE.contact.email}`}
                  className="underline text-[#D7E2EA] hover:text-white"
                >
                  {SITE.contact.email}
                </a>
                .
              </p>
              <p className="text-[11px] text-[#D7E2EA]/50 italic">
                TODO: owner to review before launch (add business address and any
                jurisdiction-specific disclosures if required).
              </p>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
