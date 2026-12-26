import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Clock } from 'lucide-react';
import { OFFER_MINUTES } from '../hooks/useOfferTimer';

export { OFFER_MINUTES };

interface OfferTimerProps {
  formattedTime: string;
  offerExpired: boolean;
}

export function OfferTimer({ formattedTime, offerExpired }: OfferTimerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="sticky top-0 z-30 bg-[#0C0C0C] pt-3 pb-4 mb-6 sm:mb-8 -mx-5 px-5 sm:-mx-8 sm:px-8 md:-mx-10 md:px-10 border-b border-[#D7E2EA]/10">
      <motion.div
        role="status"
        aria-live="polite"
        animate={
          prefersReducedMotion || offerExpired
            ? undefined
            : {
                boxShadow: [
                  '0 0 18px rgba(255, 45, 61, 0.25)',
                  '0 0 34px rgba(255, 45, 61, 0.55)',
                  '0 0 18px rgba(255, 45, 61, 0.25)',
                ],
              }
        }
        transition={
          prefersReducedMotion || offerExpired
            ? undefined
            : {
                duration: 2.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="w-full rounded-2xl border-2 px-3 py-2.5 sm:px-6 sm:py-3.5 flex items-center justify-center gap-2 sm:gap-3 text-center shadow-xl"
        style={{
          backgroundColor: '#7a0010',
          borderColor: '#ff2d3d',
        }}
      >
        {offerExpired ? (
          <div className="flex items-center gap-2 text-white">
            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#ff8f98]" />
            <p className="font-medium tracking-wide text-xs sm:text-base">
              Offer expired, full prices now apply
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 sm:gap-3 text-white">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#ff8f98] hidden min-[400px]:inline-block" />
            <p className="font-medium tracking-wide text-xs sm:text-base leading-snug">
              Offer ends in{' '}
              <span className="inline-block font-black tabular-nums text-base sm:text-xl md:text-2xl tracking-wider px-2 py-0.5 rounded-lg bg-black/35 border border-[#ff2d3d]/60 ml-1 mr-0 align-middle">
                {formattedTime}
              </span>
              {'. Book within '}
              {OFFER_MINUTES}
              {' minutes or pay the full price.'}
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
