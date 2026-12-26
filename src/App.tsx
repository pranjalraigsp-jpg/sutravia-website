import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AdvancePaymentModal } from './components/AdvancePaymentModal';
import { ChatbotWidget } from './components/ChatbotWidget';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import {
  BookableItem,
  CUSTOM_AUTOMATION_ADDON,
  getBookableItemByOption,
  PRICING_ADDON,
} from './data/pricing';
import { useOfferTimer } from './hooks/useOfferTimer';
import { VideoPlayLimitProvider } from './hooks/useVideoPlayLimit';
import { AboutSection } from './sections/AboutSection';
import { AdsSection } from './sections/AdsSection';
import { ContactFooterSection } from './sections/ContactFooterSection';
import { HeroSection } from './sections/HeroSection';
import { MarqueeSection } from './sections/MarqueeSection';
import { PricingSection } from './sections/PricingSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { ReviewsSection } from './sections/ReviewsSection';
import { ServicesSection } from './sections/ServicesSection';

const LEGACY_REMOVED_PATH_PREFIXES = [
  '/login',
  '/signup',
  '/sign-in',
  '/sign-up',
  '/signin',
  '/register',
  '/welcome',
  '/admin',
];

function clearStaleBrowserStorage(): void {
  try {
    const keysToRemove = [
      'sutravia_welcome_gate',
      'sutravia_returning',
      'sutravia_supabase_public_config',
    ];
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      if (k && /^sb-[a-z0-9]+-auth-token/i.test(k)) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
}

function redirectLegacyPathsToHome(): void {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const rawPath = window.location.pathname || '/';
  const relativePath =
    normalizedBase !== '/' && rawPath.startsWith(normalizedBase.slice(0, -1))
      ? rawPath.slice(normalizedBase.length - 1) || '/'
      : rawPath;
  const lower = relativePath.toLowerCase();

  const isRemovedLegacyRoute = LEGACY_REMOVED_PATH_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix}/`)
  );

  // Fixed internal redirect only (never uses query parameters)
  if (isRemovedLegacyRoute) {
    window.history.replaceState(null, '', normalizedBase);
  }
}

export default function App() {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [bookingItem, setBookingItem] = useState<BookableItem | null>(null);
  const [bookingBanner, setBookingBanner] = useState<string>('');
  const [selectedService, setSelectedService] = useState<string | undefined>(
    undefined
  );
  const [selectionNonce, setSelectionNonce] = useState(0);
  const [openContactNonce, setOpenContactNonce] = useState(0);

  useEffect(() => {
    clearStaleBrowserStorage();
    redirectLegacyPathsToHome();
    window.addEventListener('popstate', redirectLegacyPathsToHome);
    return () => window.removeEventListener('popstate', redirectLegacyPathsToHome);
  }, []);

  const { formattedTime, offerExpired } = useOfferTimer(true);

  function handleOpenContact() {
    setOpenContactNonce((n) => n + 1);
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      contactEl.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }

  function handleSelectQuote(option: string) {
    setBookingBanner('');
    setSelectedService(option);
    setSelectionNonce((n) => n + 1);
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleOpenBooking(option: string) {
    const item = getBookableItemByOption(option);
    if (item) {
      setBookingItem(item);
      return;
    }
    handleSelectQuote(option);
  }

  function handleBookedWithoutLink(details: {
    contactOption: string;
    planName: string;
    advanceFormatted: string;
  }) {
    setBookingItem(null);
    setSelectedService(details.contactOption);
    setSelectionNonce((n) => n + 1);
    setBookingBanner(
      `Booking request received for ${details.planName}. Complete the form below so we can send payment instructions for the 40% advance (${details.advanceFormatted}).`
    );
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <VideoPlayLimitProvider>
        <div
          className="min-h-screen bg-[#0C0C0C] text-[#D7E2EA]"
          style={{ overflowX: 'clip' }}
        >
          <main>
            <HeroSection />
            <MarqueeSection />
            <AboutSection />
            <ServicesSection />
            <ProjectsSection />
            <AdsSection
              onSelectAdsAddon={() =>
                handleSelectQuote(PRICING_ADDON.contactOption)
              }
              onSelectCustomAutomation={() =>
                handleSelectQuote(CUSTOM_AUTOMATION_ADDON.contactOption)
              }
              offerExpired={offerExpired}
            />
            <PricingSection
              onBookItem={handleOpenBooking}
              onSelectQuote={handleSelectQuote}
              offerExpired={offerExpired}
              formattedTime={formattedTime}
            />
            <ReviewsSection />
          </main>
          <ContactFooterSection
            selectedService={selectedService}
            selectionNonce={selectionNonce}
            openContactNonce={openContactNonce}
            offerExpired={offerExpired}
            bookingBanner={bookingBanner}
            onOpenPrivacy={() => setPrivacyOpen(true)}
          />
          <ChatbotWidget
            offerExpired={offerExpired}
            onContactClick={handleOpenContact}
          />
          <AdvancePaymentModal
            item={bookingItem}
            offerExpired={offerExpired}
            formattedTime={formattedTime}
            onClose={() => setBookingItem(null)}
            onBookedWithoutLink={handleBookedWithoutLink}
          />
          <PrivacyPolicy
            isOpen={privacyOpen}
            onClose={() => setPrivacyOpen(false)}
          />
        </div>
      </VideoPlayLimitProvider>
    </MotionConfig>
  );
}
