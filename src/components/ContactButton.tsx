import { CSSProperties, MouseEventHandler } from 'react';
import { Magnet } from './Magnet';

interface ContactButtonProps {
  href?: string;
  label?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  external?: boolean;
}

const buttonStyle: CSSProperties = {
  background:
    'linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)',
  boxShadow:
    '0px 4px 4px rgba(181, 1, 167, 0.25), 4px 4px 12px #7721B1 inset',
  outline: '2px solid #FFFFFF',
  outlineOffset: '-3px',
};

const baseClasses =
  'contact-btn inline-flex items-center justify-center rounded-full text-white font-medium uppercase tracking-widest px-8 py-3 sm:px-10 sm:py-3.5 md:px-12 md:py-4 text-xs sm:text-sm md:text-base transition-transform duration-200 select-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

export function ContactButton({
  href = '#contact',
  label = 'Contact Me',
  onClick,
  type,
  disabled = false,
  className = '',
  external = false,
}: ContactButtonProps) {
  if (type) {
    return (
      <Magnet
        padding={60}
        strength={4}
        disabled={disabled}
        className={className.includes('w-full') ? 'w-full' : ''}
      >
        <button
          type={type}
          disabled={disabled}
          onClick={onClick}
          className={`${baseClasses} ${
            disabled
              ? 'opacity-45 cursor-not-allowed'
              : 'hover:scale-[1.03] active:scale-[0.98] cursor-pointer'
          } ${className}`}
          style={buttonStyle}
        >
          {label}
        </button>
      </Magnet>
    );
  }

  return (
    <Magnet padding={60} strength={4}>
      <a
        href={href}
        onClick={onClick}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className={`${baseClasses} hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${className}`}
        style={buttonStyle}
      >
        {label}
      </a>
    </Magnet>
  );
}
