import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { MARQUEE_TILES, MarqueeTileItem } from '../data/marquee';
import { useVideoPlayLimit } from '../hooks/useVideoPlayLimit';

const row1Base = MARQUEE_TILES.slice(0, 11);
const row2Base = MARQUEE_TILES.slice(11);

const row1Tripled = [...row1Base, ...row1Base, ...row1Base];
const row2Tripled = [...row2Base, ...row2Base, ...row2Base];

// Each tile is w-[420px] + gap-3 (12px) = 432px per item.
const TILE_PITCH_PX = 432;
const ROW1_LOOP_PX = row1Base.length * TILE_PITCH_PX;
const ROW2_LOOP_PX = row2Base.length * TILE_PITCH_PX;

function wrapModulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function MarqueeTile({
  item,
  playId,
}: {
  item: MarqueeTileItem;
  playId: string;
}) {
  const tileRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { requestPlay, releasePlay } = useVideoPlayLimit();

  const [inView, setInView] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const hasVideo = Boolean(item.video) && !prefersReducedMotion && !videoFailed;

  useEffect(() => {
    if (!hasVideo) return;
    const el = tileRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasVideo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!hasVideo || !video) {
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
  }, [hasVideo, inView, playId, releasePlay, requestPlay]);

  return (
    <div
      ref={tileRef}
      className={`w-[420px] h-[270px] shrink-0 rounded-2xl border border-[#D7E2EA]/15 bg-gradient-to-br ${item.accent} p-6 flex flex-col justify-between select-none relative overflow-hidden`}
    >
      {/* Subtle grid texture for gradient placeholder */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(215, 226, 234, 0.25) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Optional tile video (shared play-limit capped across the whole page) */}
      {hasVideo && item.video ? (
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          poster={item.poster}
          aria-label={item.alt}
          onError={() => setVideoFailed(true)}
          className="absolute inset-0 z-10 w-full h-full object-cover"
        >
          <source src={item.video} type="video/mp4" />
        </video>
      ) : item.poster && !failed ? (
        <img
          src={item.poster}
          alt={item.alt}
          width={420}
          height={270}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 z-10 w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : item.image && !failed ? (
        <img
          src={item.image}
          alt={item.alt}
          width={420}
          height={270}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 z-10 w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : null}

      {/* Dark gradient overlay under the text */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(12, 12, 12, 0.15) 0%, rgba(12, 12, 12, 0.75) 100%)',
        }}
      />

      <div className="relative z-30 flex items-center justify-between">
        <span className="rounded-full border border-[#D7E2EA]/30 bg-[#0C0C0C]/75 px-3 py-1 text-[11px] uppercase tracking-widest text-[#D7E2EA]">
          {item.tag}
        </span>
        <span className="text-xs font-mono text-[#D7E2EA]/50">
          #{String(item.id).padStart(2, '0')}
        </span>
      </div>

      <div className="relative z-30">
        <p className="text-xs uppercase tracking-widest text-[#D7E2EA]/65 mb-1">
          Sutravia Showcase
        </p>
        <p className="text-xl font-bold uppercase tracking-tight text-[#D7E2EA]">
          {item.title}
        </p>
      </div>
    </div>
  );
}

export function MarqueeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [offset, setOffset] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) {
      setOffset(0);
      return;
    }

    const updateOffset = () => {
      const el = sectionRef.current;
      if (!el) return;
      const sectionTop = el.offsetTop;
      const nextOffset = (window.scrollY - sectionTop + window.innerHeight) * 0.3;
      setOffset(nextOffset);
    };

    updateOffset();
    window.addEventListener('scroll', updateOffset, { passive: true });
    return () => window.removeEventListener('scroll', updateOffset);
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-label="Selected work showcase"
      className="bg-[#0C0C0C] pt-24 sm:pt-32 md:pt-40 pb-10 overflow-hidden"
    >
      <p className="text-[#D7E2EA] uppercase tracking-widest text-xs sm:text-sm text-center mb-8 sm:mb-10 px-4">
        Selected work across Web, AI &amp; CGI
      </p>

      <div className="flex flex-col gap-3">
        {/* Row 1: moves RIGHT seamlessly on scroll with zero left/right edge gap */}
        <div
          className="flex gap-3 w-max"
          style={{
            transform: `translate3d(${
              prefersReducedMotion
                ? 0
                : -ROW1_LOOP_PX + wrapModulo(offset, ROW1_LOOP_PX)
            }px, 0, 0)`,
            willChange: 'transform',
          }}
        >
          {row1Tripled.map((item, idx) => (
            <MarqueeTile
              key={`row1-${item.id}-${idx}`}
              item={item}
              playId={`marquee-r1-${idx}-${item.id}`}
            />
          ))}
        </div>

        {/* Row 2: moves LEFT seamlessly on scroll with zero left/right edge gap */}
        <div
          className="flex gap-3 w-max"
          style={{
            transform: `translate3d(${
              prefersReducedMotion ? 0 : -wrapModulo(offset, ROW2_LOOP_PX)
            }px, 0, 0)`,
            willChange: 'transform',
          }}
        >
          {row2Tripled.map((item, idx) => (
            <MarqueeTile
              key={`row2-${item.id}-${idx}`}
              item={item}
              playId={`marquee-r2-${idx}-${item.id}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
