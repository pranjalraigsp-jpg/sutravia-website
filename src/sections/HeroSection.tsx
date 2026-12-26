import { ContactButton } from '../components/ContactButton';
import { FadeIn } from '../components/FadeIn';
import { HeroPortrait } from '../components/HeroPortrait';
import { Logo } from '../components/Logo';
import { NAV_LINKS, SITE } from '../data/site';
import { HERO_STATS } from '../data/stats';

export function HeroSection() {
  return (
    <section
      className="h-screen min-h-[640px] flex flex-col justify-between relative bg-[#0C0C0C]"
      style={{ overflowX: 'clip' }}
    >
      {/* Top Navbar */}
      <FadeIn delay={0} y={-20} className="relative z-20">
        <nav
          aria-label="Primary navigation"
          className="flex items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 md:px-10 pt-5 sm:pt-6 md:pt-8"
        >
          <a
            href="#"
            aria-label="Sutravia home"
            className="shrink-0 flex items-center hover:opacity-85 transition-opacity duration-200"
          >
            <Logo variant="icon" className="h-8 sm:h-9 md:h-11" />
          </a>

          <ul className="flex flex-1 items-center justify-between max-w-4xl ml-2 sm:ml-6 md:ml-10">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-block py-1.5 text-[#D7E2EA] font-medium uppercase tracking-wider text-[10px] min-[390px]:text-[11px] min-[430px]:text-xs sm:text-base md:text-lg lg:text-[1.4rem] hover:opacity-70 transition-opacity duration-200 whitespace-nowrap"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </FadeIn>

      {/* Giant Brand Heading */}
      <div className="overflow-hidden relative z-0 px-2 sm:px-4">
        <FadeIn delay={0.15} y={40}>
          <h1 className="hero-heading font-black uppercase tracking-tight leading-none whitespace-nowrap w-full text-center text-[13vw] sm:text-[14vw] md:text-[15vw] lg:text-[16vw] mt-6 sm:mt-4 md:-mt-5 select-none">
            {SITE.brandName}
          </h1>
        </FadeIn>
      </div>

      {/* Centered Founder Portrait */}
      <HeroPortrait />

      {/* Bottom Scrim to blend portrait seamlessly behind bottom-bar text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 sm:h-40 bg-gradient-to-t from-[#0C0C0C] via-[#0C0C0C]/80 to-transparent z-[15]"
      />

      {/* Bottom Bar */}
      <div className="flex justify-between items-end gap-4 px-4 sm:px-6 md:px-10 pb-20 sm:pb-8 md:pb-10 sm:pr-24 md:pr-28 relative z-20 mt-auto">
        <FadeIn
          delay={0.35}
          y={20}
          className="flex flex-col md:flex-row md:items-end gap-4 md:gap-8"
        >
          <p
            className="text-[#D7E2EA] font-light uppercase tracking-wide leading-snug max-w-[175px] sm:max-w-[240px] md:max-w-[300px]"
            style={{ fontSize: 'clamp(0.75rem, 1.4vw, 1.5rem)' }}
          >
            {SITE.heroSubtext}
          </p>

          <div className="flex flex-wrap items-end gap-3 min-[400px]:gap-4 sm:gap-6">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col leading-none">
                <span className="text-[#D7E2EA] font-black text-lg sm:text-2xl tracking-tight">
                  {stat.value}
                </span>
                <span className="text-[#D7E2EA]/75 text-[9px] sm:text-xs font-medium uppercase tracking-wide mt-1 whitespace-nowrap">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </FadeIn>

        <FadeIn delay={0.5} y={20} className="shrink-0">
          <ContactButton href="#contact" />
        </FadeIn>
      </div>
    </section>
  );
}
