import { Star } from 'lucide-react';
import { FadeIn } from '../components/FadeIn';
import { REVIEWS, REVIEWS_SUMMARY } from '../data/reviews';

function StarRating({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((index) => {
        const isFull = rating >= index;
        const isHalf = !isFull && rating >= index - 0.5;

        if (isHalf) {
          return (
            <span key={index} className="relative inline-flex w-4 h-4">
              <Star className="w-4 h-4 text-[#F5B301]" />
              <span className="absolute inset-0 overflow-hidden w-1/2">
                <Star className="w-4 h-4 text-[#F5B301] fill-[#F5B301]" />
              </span>
            </span>
          );
        }

        return (
          <Star
            key={index}
            className={`w-4 h-4 ${
              isFull
                ? 'text-[#F5B301] fill-[#F5B301]'
                : 'text-[#F5B301]/40'
            }`}
          />
        );
      })}
    </div>
  );
}

function CountryFlag({ country }: { country: 'India' | 'USA' }) {
  if (country === 'India') {
    return (
      <svg
        viewBox="0 0 24 16"
        className="inline-block w-4 h-3 rounded-[2px] shrink-0 align-middle border border-white/15"
        aria-hidden="true"
      >
        <rect width="24" height="5.33" y="0" fill="#FF9933" />
        <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.33" y="10.67" fill="#138808" />
        <circle cx="12" cy="8" r="1.8" fill="#000080" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 16"
      className="inline-block w-4 h-3 rounded-[2px] shrink-0 align-middle border border-white/15"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#FFFFFF" />
      <rect width="24" height="2.3" y="0" fill="#B22234" />
      <rect width="24" height="2.3" y="4.6" fill="#B22234" />
      <rect width="24" height="2.3" y="9.2" fill="#B22234" />
      <rect width="24" height="2.3" y="13.7" fill="#B22234" />
      <rect width="10.5" height="9.2" x="0" y="0" fill="#3C3B6E" />
      <circle cx="3" cy="2.6" r="0.6" fill="#FFFFFF" />
      <circle cx="5.5" cy="2.6" r="0.6" fill="#FFFFFF" />
      <circle cx="8" cy="2.6" r="0.6" fill="#FFFFFF" />
      <circle cx="4.2" cy="4.6" r="0.6" fill="#FFFFFF" />
      <circle cx="6.8" cy="4.6" r="0.6" fill="#FFFFFF" />
      <circle cx="3" cy="6.6" r="0.6" fill="#FFFFFF" />
      <circle cx="5.5" cy="6.6" r="0.6" fill="#FFFFFF" />
      <circle cx="8" cy="6.6" r="0.6" fill="#FFFFFF" />
    </svg>
  );
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function ReviewsSection() {
  return (
    <section
      id="reviews"
      className="bg-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32 relative z-20"
    >
      <div className="max-w-6xl mx-auto">
        <FadeIn delay={0} y={40} className="text-center mb-14 sm:mb-20">
          <h2
            className="hero-heading font-black uppercase leading-none tracking-tight text-center"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            Reviews
          </h2>

          <p className="text-[#D7E2EA] font-light uppercase tracking-wide text-sm sm:text-base md:text-lg mt-4">
            What our clients say
          </p>

          <div className="inline-flex flex-wrap items-center justify-center gap-3 mt-6 px-5 py-2.5 rounded-full border border-[#D7E2EA]/25 bg-[#121212]">
            <StarRating rating={5} />
            <span className="text-xs sm:text-sm text-[#D7E2EA] font-medium tracking-wide">
              {REVIEWS_SUMMARY.label}
            </span>
          </div>
        </FadeIn>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {REVIEWS.map((review, i) => (
            <FadeIn
              key={review.id}
              delay={i * 0.1}
              y={30}
              className="h-full flex flex-col justify-between rounded-[32px] border-2 border-[#D7E2EA]/30 hover:border-[#D7E2EA] transition-colors duration-200 bg-[#0C0C0C] p-6 md:p-8"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <StarRating rating={review.rating} />
                  <span className="text-xs font-medium text-[#D7E2EA]/60">
                    {review.rating.toFixed(1)}
                  </span>
                </div>

                <p className="text-[#D7E2EA] font-light leading-relaxed text-sm sm:text-base">
                  &ldquo;{review.text}&rdquo;
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-[#D7E2EA]/15 flex items-center gap-3.5">
                <div
                  aria-hidden="true"
                  className="sutravia-gradient w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-white font-semibold text-sm tracking-wider"
                >
                  {getInitials(review.name)}
                </div>

                <div className="min-w-0">
                  <p className="text-[#D7E2EA] font-medium text-sm sm:text-base">
                    {review.name}
                  </p>
                  <p className="text-[#D7E2EA]/65 text-xs sm:text-sm leading-snug">
                    {review.role}, {review.company} ·{' '}
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span>{review.country}</span>
                      <CountryFlag country={review.country} />
                    </span>
                  </p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
