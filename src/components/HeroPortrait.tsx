import { useEffect } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { FadeIn } from './FadeIn';
import { SITE } from '../data/site';

/**
 * HeroPortrait
 * Structured as a standalone component so a WebGL Living Portrait engine
 * can be plugged in cleanly later without touching HeroSection.
 */
export function HeroPortrait() {
  const prefersReducedMotion = useReducedMotion();

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 120, damping: 18 });
  const rotateY = useSpring(rawRotateY, { stiffness: 120, damping: 18 });

  useEffect(() => {
    if (prefersReducedMotion) {
      rawRotateX.set(0);
      rawRotateY.set(0);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1 .. 1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2; // -1 .. 1
      const maxTilt = 6;
      rawRotateY.set(nx * maxTilt);
      rawRotateX.set(-ny * maxTilt);
    };

    const handleMouseLeave = () => {
      rawRotateX.set(0);
      rawRotateY.set(0);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [prefersReducedMotion, rawRotateX, rawRotateY]);

  return (
    <div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[400px] sm:w-[500px] md:w-[600px] lg:w-[clamp(640px,78vh,46vw)] max-w-[92vw] pointer-events-none select-none"
      style={{ perspective: 1000 }}
    >
      <FadeIn delay={0.6} y={30}>
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  y: [0, -12, 0],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: 6,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          style={{
            rotateX: prefersReducedMotion ? 0 : rotateX,
            rotateY: prefersReducedMotion ? 0 : rotateY,
            transformStyle: 'preserve-3d',
            willChange: 'transform',
          }}
          className="relative flex items-center justify-center"
        >
          {/* Soft purple/magenta radial glow matching the ContactButton gradient */}
          <div
            aria-hidden="true"
            className="absolute inset-4 sm:inset-8 rounded-full blur-3xl opacity-75 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(182, 0, 168, 0.36) 0%, rgba(118, 33, 176, 0.34) 42%, rgba(190, 76, 0, 0.14) 70%, transparent 82%)',
            }}
          />

          <img
            src={SITE.founder.photoSrc}
            alt={SITE.founder.photoAlt}
            draggable={false}
            className="relative z-10 block w-full h-auto object-contain select-none"
            style={{
              filter:
                'drop-shadow(0 0 24px rgba(118, 33, 176, 0.55)) drop-shadow(0 0 2px rgba(215, 226, 234, 0.5))',
              maskImage:
                'radial-gradient(ellipse 88% 84% at 50% 38%, black 52%, transparent 94%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 88% 84% at 50% 38%, black 52%, transparent 94%)',
            }}
          />
        </motion.div>
      </FadeIn>
    </div>
  );
}
