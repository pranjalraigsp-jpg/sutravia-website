import { AnimatedText } from '../components/AnimatedText';
import { ContactButton } from '../components/ContactButton';
import { FadeIn } from '../components/FadeIn';
import { ABOUT_CORNER_IMAGES, SITE } from '../data/site';

const ABOUT_PARAGRAPH =
  "I'm Pranjal, founder of Sutravia. I help businesses grow online by combining three things: high-end website development, AI automation with custom AI agents, and AI-powered UGC and CGI ad creatives. From idea to launch, I focus on clean design, smart technology and results you can measure. Let's build something incredible together!";

export function AboutSection() {
  return (
    <section
      id="about"
      className="min-h-screen px-5 sm:px-8 md:px-10 py-20 relative flex flex-col items-center justify-center bg-[#0C0C0C]"
    >
      {/* Decorative 3D Corner Images */}
      {ABOUT_CORNER_IMAGES.map((item) => (
        <FadeIn
          key={item.src}
          delay={item.delay}
          x={item.x}
          y={item.y}
          duration={0.9}
          className={`absolute pointer-events-none select-none z-0 opacity-85 ${item.className}`}
        >
          <img
            src={item.src}
            alt={item.alt}
            loading="lazy"
            className="w-full h-auto object-contain"
          />
        </FadeIn>
      ))}

      {/* Main Centered Content */}
      <div className="relative z-10 flex flex-col items-center w-full max-w-4xl">
        <div className="flex flex-col items-center gap-10 sm:gap-14 md:gap-16">
          <FadeIn delay={0} y={40}>
            <h2
              className="hero-heading font-black uppercase leading-none tracking-tight text-center"
              style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
            >
              About me
            </h2>
          </FadeIn>

          {/* Founder Photo + Name & Role */}
          <FadeIn delay={0.15} y={30} className="flex flex-col items-center gap-4">
            <div
              className="w-[140px] h-[140px] md:w-[200px] md:h-[200px] rounded-3xl overflow-hidden border border-[#D7E2EA]/80 bg-[#141414]"
              style={{
                boxShadow:
                  '0 0 38px rgba(118, 33, 176, 0.45), 0 0 18px rgba(182, 0, 168, 0.25)',
              }}
            >
              <img
                src={SITE.founder.photoSrc}
                alt={SITE.founder.photoAlt}
                loading="lazy"
                className="w-full h-full object-cover object-top select-none"
              />
            </div>

            <p className="text-[#D7E2EA]/85 font-medium uppercase tracking-wider text-xs sm:text-sm text-center">
              {SITE.founder.name} &middot; {SITE.founder.role}
            </p>
          </FadeIn>

          <AnimatedText
            text={ABOUT_PARAGRAPH}
            className="text-[#D7E2EA] font-medium text-center leading-relaxed max-w-[560px]"
          />
        </div>

        {/* Stat Chips + CTA */}
        <div className="flex flex-col items-center gap-16 sm:gap-20 md:gap-24 mt-10 sm:mt-12">
          <FadeIn delay={0.2} y={20}>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {SITE.aboutStats.map((stat) => (
                <span
                  key={stat}
                  className="inline-flex items-center justify-center rounded-full border-2 border-[#D7E2EA]/60 text-[#D7E2EA] font-medium uppercase tracking-widest px-5 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm bg-[#0C0C0C]/70"
                >
                  {stat}
                </span>
              ))}
            </div>
          </FadeIn>

          <FadeIn delay={0.25} y={20}>
            <ContactButton href="#contact" />
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
