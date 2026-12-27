import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Play, X } from 'lucide-react';
import { ContactButton } from '../components/ContactButton';
import { FadeIn } from '../components/FadeIn';
import { ADS, AdItem } from '../data/ads';
import {
  calculateDiscountPercent,
  CUSTOM_AUTOMATION_ADDON,
  formatINR,
  PRICING_ADDON,
} from '../data/pricing';
import { useVideoPlayLimit } from '../hooks/useVideoPlayLimit';

type AdsFilter = 'all' | 'ugc-cgi' | 'automation';

interface AdsSectionProps {
  onSelectAdsAddon: () => void;
  onSelectCustomAutomation: () => void;
  offerExpired?: boolean;
}

interface AdCardProps {
  ad: AdItem;
  index: number;
  playId: string;
  className?: string;
  onOpen: (ad: AdItem, triggerEl: HTMLButtonElement | null) => void;
}

function AdVideoCard({
  ad,
  index,
  playId,
  className = '',
  onOpen,
}: AdCardProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { requestPlay, releasePlay } = useVideoPlayLimit();

  const [inView, setInView] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const showPosterOnly = Boolean(prefersReducedMotion) || videoFailed;

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || showPosterOnly) {
      releasePlay(playId);
      return;
    }

    if (inView) {
      const allowed = requestPlay(playId, video);
      if (allowed) {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            releasePlay(playId);
          });
        }
      }
    } else {
      releasePlay(playId);
    }

    return () => {
      releasePlay(playId);
    };
  }, [inView, playId, releasePlay, requestPlay, showPosterOnly]);

  const aspectClass =
    ad.orientation === 'portrait'
      ? 'aspect-[9/16] max-h-[560px]'
      : 'aspect-[16/9]';

  return (
    <FadeIn delay={index * 0.08} y={24} className={className}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onOpen(ad, buttonRef.current)}
        aria-label={`Play ${ad.title} preview`}
        className={`group relative block w-full ${aspectClass} rounded-[32px] overflow-hidden border-2 border-[#D7E2EA]/30 hover:border-[#D7E2EA] transition-all duration-300 hover:scale-[1.02] bg-[#0C0C0C] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0C0C0C]`}
      >
        {!showPosterOnly ? (
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            poster={posterFailed ? undefined : ad.poster}
            aria-label={ad.alt}
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover"
          >
            <source src={ad.mp4} type="video/mp4" />
          </video>
        ) : !posterFailed ? (
          <img
            src={ad.poster}
            alt={ad.alt}
            loading="lazy"
            onError={() => setPosterFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="sutravia-gradient w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <span className="text-xs uppercase tracking-widest text-white/75 mb-2">
              {ad.category}
            </span>
            <span className="text-xl font-black uppercase tracking-tight text-white">
              {ad.title}
            </span>
          </div>
        )}

        {/* Bottom Gradient Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0C0C0C]/90 via-[#0C0C0C]/40 to-transparent"
        />

        {/* Top-Left Category Pill */}
        <span className="absolute top-4 left-4 z-10 inline-flex items-center rounded-full border border-[#D7E2EA]/40 bg-[#0C0C0C]/75 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#D7E2EA]">
          {ad.category}
        </span>

        {/* Subtle Center Play Indicator on Hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        >
          <span className="w-14 h-14 rounded-full border-2 border-[#D7E2EA] bg-[#0C0C0C]/75 flex items-center justify-center text-[#D7E2EA]">
            <Play className="w-5 h-5 fill-[#D7E2EA] ml-0.5" />
          </span>
        </span>

        {/* Bottom Overlay: Title */}
        <div className="absolute inset-x-4 bottom-4 z-10 flex items-end justify-start">
          <span className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-[#D7E2EA] text-left leading-tight">
            {ad.title}
          </span>
        </div>
      </button>
    </FadeIn>
  );
}

const FILTER_OPTIONS: { id: AdsFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ugc-cgi', label: 'UGC & CGI' },
  { id: 'automation', label: 'AI Agents & Automation' },
];

export function AdsSection({
  onSelectAdsAddon,
  onSelectCustomAutomation,
  offerExpired = false,
}: AdsSectionProps) {
  const availableAds = useMemo(() => ADS.filter((ad) => ad.available), []);
  const ugcAds = useMemo(
    () => availableAds.filter((ad) => ad.group === 'ugc-cgi'),
    [availableAds]
  );
  const ugcPortraitAds = useMemo(
    () => ugcAds.filter((ad) => ad.orientation === 'portrait'),
    [ugcAds]
  );
  const ugcLandscapeAds = useMemo(
    () => ugcAds.filter((ad) => ad.orientation === 'landscape'),
    [ugcAds]
  );
  const automationAds = useMemo(
    () => availableAds.filter((ad) => ad.group === 'automation'),
    [availableAds]
  );

  const [activeFilter, setActiveFilter] = useState<AdsFilter>('all');
  const [activeAd, setActiveAd] = useState<AdItem | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Lock body scroll & manage focus trap / Escape while lightbox is open
  useEffect(() => {
    if (!activeAd) return;

    const prevOverflow = document.body.style.overflow;
    const alreadyLocked = prevOverflow === 'hidden';
    if (!alreadyLocked) {
      document.body.style.overflow = 'hidden';
    }

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveAd(null);
        return;
      }

      if (e.key === 'Tab' && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], video[controls], [tabindex]:not([tabindex="-1"])'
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

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      if (!alreadyLocked) {
        document.body.style.overflow = prevOverflow;
      }
      lastTriggerRef.current?.focus();
    };
  }, [activeAd]);

  if (availableAds.length === 0) {
    return null;
  }

  const showUgcGroup =
    ugcAds.length > 0 &&
    (activeFilter === 'all' || activeFilter === 'ugc-cgi');
  const showAutoGroup =
    automationAds.length > 0 &&
    (activeFilter === 'all' || activeFilter === 'automation');

  const addonDiscount = calculateDiscountPercent(
    PRICING_ADDON.originalPrice,
    PRICING_ADDON.discountedPrice
  );

  const handleOpenLightbox = (
    ad: AdItem,
    triggerEl: HTMLButtonElement | null
  ) => {
    lastTriggerRef.current = triggerEl;
    setActiveAd(ad);
  };

  return (
    <section
      id="ads"
      className="bg-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32 relative z-20"
    >
      <div className="max-w-6xl mx-auto">
        <FadeIn delay={0} y={40} className="text-center mb-10 sm:mb-12">
          <h2
            className="hero-heading font-black uppercase leading-none tracking-tight text-center"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            UGC &amp; CGI
          </h2>
          <p className="text-[#D7E2EA] font-light uppercase tracking-wide text-sm sm:text-base md:text-lg mt-4">
            AI ads that stop the scroll
          </p>
        </FadeIn>

        {/* Filter Pills (shown when both groups have available items) */}
        {ugcAds.length > 0 && automationAds.length > 0 ? (
          <div
            role="group"
            aria-label="Filter showcase videos"
            className="flex flex-wrap items-center justify-center gap-3 mb-12 sm:mb-16"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = activeFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveFilter(option.id)}
                  className={`inline-flex items-center justify-center rounded-full border-2 font-medium uppercase tracking-widest px-5 py-2 sm:px-7 sm:py-2.5 text-xs sm:text-sm transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0C0C] ${
                    isSelected
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] border-[#D7E2EA]'
                      : 'border-[#D7E2EA]/50 text-[#D7E2EA] hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <motion.div
          key={activeFilter}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
        >
            {/* GROUP 1: AI UGC & CGI Ads */}
            {showUgcGroup ? (
              <div>
                <div className="flex items-center gap-4 mb-8 sm:mb-10">
                  <h3 className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm sm:text-base shrink-0">
                    AI UGC &amp; CGI Ads
                  </h3>
                  <div
                    aria-hidden="true"
                    className="h-px flex-1 bg-[#D7E2EA]/20"
                  />
                </div>

                {/* Mobile (< 640px): horizontal scroll-snap carousel for portrait ads + stacked landscape ads */}
                <div className="sm:hidden flex flex-col gap-6">
                  {ugcPortraitAds.length > 0 ? (
                    <div
                      className="flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory gap-4 pb-2 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      aria-label="Portrait AI ad videos carousel"
                    >
                      {ugcPortraitAds.map((ad, i) => (
                        <AdVideoCard
                          key={ad.slug}
                          ad={ad}
                          index={i}
                          playId={`ugc-mobile-${ad.slug}`}
                          className="w-[70vw] shrink-0 snap-center"
                          onOpen={handleOpenLightbox}
                        />
                      ))}
                    </div>
                  ) : null}

                  {ugcLandscapeAds.length > 0 ? (
                    <div className="flex flex-col gap-4 w-full">
                      {ugcLandscapeAds.map((ad, i) => (
                        <AdVideoCard
                          key={ad.slug}
                          ad={ad}
                          index={ugcPortraitAds.length + i}
                          playId={`ugc-mobile-${ad.slug}`}
                          className="w-full"
                          onOpen={handleOpenLightbox}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Tablet (sm: 2 cols) & Desktop (lg: 6-col equivalent centered flex wrap) */}
                <div className="hidden sm:grid sm:grid-cols-2 sm:gap-6 lg:flex lg:flex-wrap lg:justify-center lg:gap-6">
                  {ugcAds.map((ad, i) => (
                    <AdVideoCard
                      key={ad.slug}
                      ad={ad}
                      index={i}
                      playId={`ugc-desktop-${ad.slug}`}
                      className={
                        ad.orientation === 'portrait'
                          ? 'w-full lg:w-[calc((100%-3rem)/3)]'
                          : 'w-full sm:col-span-2 lg:w-[calc((100%-1.5rem)/2)]'
                      }
                      onOpen={handleOpenLightbox}
                    />
                  ))}
                </div>

                {/* CTA Below Group 1 reading live discounted price from /src/data/pricing.ts */}
                <FadeIn
                  delay={0.2}
                  y={20}
                  className="mt-12 sm:mt-14 flex flex-col items-center text-center gap-4"
                >
                  <ContactButton
                    type="button"
                    label="Get 10 AI Ad Videos"
                    onClick={onSelectAdsAddon}
                  />
                  <p className="text-xs sm:text-sm text-[#D7E2EA]/75 font-light tracking-wide">
                    {PRICING_ADDON.videoCount} videos for{' '}
                    <span className="text-white font-semibold tabular-nums">
                      {formatINR(
                        offerExpired
                          ? PRICING_ADDON.originalPrice
                          : PRICING_ADDON.discountedPrice
                      )}
                    </span>
                    {!offerExpired ? (
                      <>
                        {' '}
                        <span className="line-through text-[#D7E2EA]/45 tabular-nums">
                          {formatINR(PRICING_ADDON.originalPrice)}
                        </span>{' '}
                        ({addonDiscount}% OFF)
                      </>
                    ) : null}{' '}
                    · Add to any plan
                  </p>
                </FadeIn>
              </div>
            ) : null}

            {/* GROUP 2: AI Agents & Automation */}
            {showAutoGroup ? (
              <div className={showUgcGroup ? 'pt-16 sm:pt-20' : ''}>
                <div className="mb-8 sm:mb-10">
                  <div className="flex items-center gap-4">
                    <h3 className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm sm:text-base shrink-0">
                      AI Agents &amp; Automation
                    </h3>
                    <div
                      aria-hidden="true"
                      className="h-px flex-1 bg-[#D7E2EA]/20"
                    />
                  </div>
                  <p className="text-[#D7E2EA]/75 font-light text-sm sm:text-base mt-3 max-w-2xl">
                    Chatbots, WhatsApp agents and workflow automation that work
                    for your business 24/7.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {automationAds.map((ad, i) => (
                    <AdVideoCard
                      key={ad.slug}
                      ad={ad}
                      index={i}
                      playId={`auto-${ad.slug}`}
                      className="w-full"
                      onOpen={handleOpenLightbox}
                    />
                  ))}
                </div>

                <FadeIn
                  delay={0.2}
                  y={20}
                  className="mt-12 sm:mt-14 flex flex-col items-center text-center gap-3"
                >
                  <ContactButton
                    type="button"
                    label="Get a Custom Quote"
                    onClick={onSelectCustomAutomation}
                  />
                  <p className="text-xs sm:text-sm text-[#D7E2EA]/70 font-light tracking-wide">
                    {CUSTOM_AUTOMATION_ADDON.title} · Scoped to your workflow
                  </p>
                </FadeIn>
              </div>
            ) : null}
          </motion.div>
      </div>

      {/* Shared Accessible Video Lightbox (UGC/CGI + AI Agents & Automation) */}
      <AnimatePresence>
        {activeAd ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeAd.title} video preview`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setActiveAd(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              ref={lightboxRef}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative rounded-[28px] border-2 border-[#D7E2EA]/40 bg-[#0C0C0C] overflow-hidden shadow-2xl ${
                activeAd.orientation === 'portrait'
                  ? 'w-full max-w-[420px] max-h-[88vh]'
                  : 'w-full max-w-4xl max-h-[88vh]'
              }`}
            >
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#D7E2EA]/15 bg-[#111111]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="rounded-full border border-[#D7E2EA]/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#D7E2EA] shrink-0">
                    {activeAd.category}
                  </span>
                  <span className="text-sm font-medium text-[#D7E2EA] truncate">
                    {activeAd.title}
                  </span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setActiveAd(null)}
                  aria-label="Close video preview"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#D7E2EA]/80 hover:text-white hover:bg-[#D7E2EA]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-black flex items-center justify-center">
                <video
                  key={activeAd.slug}
                  controls
                  autoPlay
                  loop
                  playsInline
                  poster={activeAd.poster}
                  className={`w-full max-h-[75vh] object-contain ${
                    activeAd.orientation === 'portrait'
                      ? 'aspect-[9/16]'
                      : 'aspect-[16/9]'
                  }`}
                >
                  <source src={activeAd.mp4} type="video/mp4" />
                </video>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
