import { SITE } from '../data/site';

interface LogoProps {
  variant?: 'icon' | 'full';
  className?: string;
  iconClassName?: string;
}

/**
 * Renders the Sutravia logo for dark backgrounds.
 * - variant="icon": crops only the rounded-square teal-to-blue "S" icon from /assets/sutravia-logo.png
 *   so the dark-navy PNG wordmark never disappears against #0C0C0C.
 * - variant="full": pairs the cropped icon with crisp #D7E2EA Kanit text.
 */
export function Logo({
  variant = 'icon',
  className = '',
  iconClassName = 'h-9 md:h-11',
}: LogoProps) {
  const iconElement = (
    <span
      className={`relative inline-block aspect-square overflow-hidden rounded-[22%] shrink-0 ${
        variant === 'icon' ? className || iconClassName : iconClassName
      }`}
    >
      <img
        src={SITE.logo.src}
        alt={SITE.logo.alt}
        draggable={false}
        className="pointer-events-none select-none max-w-none absolute"
        style={{
          width: '509.45%',
          height: '165.17%',
          left: '-6.47%',
          top: '-12.94%',
        }}
      />
    </span>
  );

  if (variant === 'icon') {
    return iconElement;
  }

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {iconElement}
      <span className="flex flex-col leading-none">
        <span className="font-black text-xl sm:text-2xl tracking-tight text-[#D7E2EA]">
          {SITE.brandName}
        </span>
        <span className="text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.22em] text-[#D7E2EA]/60 mt-1">
          IT GLOBAL · WEB &amp; AI AUTOMATION
        </span>
      </span>
    </span>
  );
}
