import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ProjectItem } from '../data/projects';

interface ProjectVideoCardProps {
  project: ProjectItem;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function ProjectVideoCard({ project }: ProjectVideoCardProps) {
  const containerRef = useRef<HTMLAnchorElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const [inView, setInView] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const domain = useMemo(() => getDomain(project.url), [project.url]);
  const showStaticPosterOnly = Boolean(prefersReducedMotion) || videoFailed;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.4 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || showStaticPosterOnly) return;

    if (inView) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay blocked or media not ready; poster stays visible
        });
      }
    } else {
      video.pause();
    }
  }, [inView, showStaticPosterOnly]);

  return (
    <a
      ref={containerRef}
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${project.name} live website`}
      className="group block w-full rounded-[32px] sm:rounded-[40px] border-2 border-[#D7E2EA] bg-[#111111] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0C0C0C]"
    >
      {/* Slim Browser Frame Top Bar */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 sm:py-3 border-b border-[#D7E2EA]/20 bg-[#151515]">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D7E2EA]/35" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#D7E2EA]/35" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#D7E2EA]/35" />
        </div>

        <span className="rounded-full border border-[#D7E2EA]/25 bg-[#0C0C0C] px-3.5 py-0.5 text-[11px] sm:text-xs font-medium tracking-wide text-[#D7E2EA]/85 truncate max-w-[220px] sm:max-w-xs">
          {domain}
        </span>

        <span className="w-8 shrink-0 hidden sm:block" aria-hidden="true" />
      </div>

      {/* 16:10 Media Viewport */}
      <div
        className="relative w-full overflow-hidden bg-[#0C0C0C]"
        style={{
          aspectRatio: '16 / 10',
          height: 'clamp(220px, 40vw, 520px)',
        }}
      >
        {!showStaticPosterOnly ? (
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            poster={posterFailed ? undefined : project.poster}
            aria-label={`${project.name} website scroll preview video`}
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.02]"
          >
            <source src={project.video.webm} type="video/webm" />
            <source src={project.video.mp4} type="video/mp4" />
          </video>
        ) : !posterFailed ? (
          <img
            src={project.poster}
            alt={`${project.name} website preview`}
            loading="lazy"
            onError={() => setPosterFailed(true)}
            className="w-full h-full object-cover object-top transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.02]"
          />
        ) : (
          <div className="sutravia-gradient w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <span className="text-xs uppercase tracking-widest text-white/75 mb-2">
              {domain}
            </span>
            <span className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
              {project.name}
            </span>
          </div>
        )}

        {/* Desktop Hover Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0C0C0C]/55 opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
        >
          <span className="inline-flex items-center justify-center rounded-full border-2 border-[#D7E2EA] bg-[#0C0C0C]/85 text-[#D7E2EA] font-medium uppercase tracking-widest px-6 py-2.5 sm:px-8 sm:py-3 text-xs sm:text-sm">
            Visit Live Site ↗
          </span>
        </div>

        {/* Touch Device Corner Badge */}
        <span
          aria-hidden="true"
          className="hidden [@media(hover:none)]:inline-flex items-center rounded-full border border-[#D7E2EA]/60 bg-[#0C0C0C]/85 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#D7E2EA] absolute bottom-3 right-3"
        >
          Tap to open ↗
        </span>
      </div>
    </a>
  );
}
