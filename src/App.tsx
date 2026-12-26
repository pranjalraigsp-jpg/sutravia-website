import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AdvancePaymentModal } from './components/AdvancePaymentModal';
import { ChatbotWidget } from './components/ChatbotWidget';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { WelcomeGate, WelcomeVisitor } from './components/WelcomeGate';
import { GATE_ENABLED, readStoredGateVisitor } from './config/gate';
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

export default function App() {
  const [storedVisitor] = useState(() => readStoredGateVisitor());
  const [gateOpen, setGateOpen] = useState<boolean>(
    () => GATE_ENABLED && !storedVisitor
  );
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const [visitor, setVisitor] = useState<{
    name: string;
    email: string;
    phone: string;
  } | null>(() =>
    storedVisitor
      ? {
          name: storedVisitor.name,
          email: storedVisitor.email,
          phone: storedVisitor.phone,
        }
      : null
  );

  const [bookingItem, setBookingItem] = useState<BookableItem | null>(null);
  const [bookingBanner, setBookingBanner] = useState<string>('');
  const [selectedService, setSelectedService] = useState<string | undefined>(
    undefined
  );
  const [selectionNonce, setSelectionNonce] = useState(0);

  const { formattedTime, offerExpired } = useOfferTimer(!gateOpen);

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
      `Booking request received for ${details.planName}. We will send the payment details for the 40% advance (${details.advanceFormatted}) to your email/WhatsApp shortly.`
    );
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleGateComplete(v: WelcomeVisitor) {
    setVisitor({
      name: v.name,
      email: v.email,
      phone: v.phone ? `${v.countryCode}${v.phone}` : '',
    });
    setGateOpen(false);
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
            offerExpired={offerExpired}
            prefillVisitor={visitor}
            bookingBanner={bookingBanner}
            onOpenPrivacy={() => setPrivacyOpen(true)}
          />
          <ChatbotWidget
            offerExpired={offerExpired}
            visitorName={visitor?.name}
          />
          <WelcomeGate
            isOpen={gateOpen}
            isPrivacyOpen={privacyOpen}
            onOpenPrivacy={() => setPrivacyOpen(true)}
            onComplete={handleGateComplete}
            onSkip={() => setGateOpen(false)}
          />
          <AdvancePaymentModal
            item={bookingItem}
            offerExpired={offerExpired}
            formattedTime={formattedTime}
            visitor={visitor}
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
