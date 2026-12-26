import { useMemo, useRef } from 'react';
import { motion, MotionValue, useScroll, useTransform } from 'framer-motion';

interface AnimatedCharProps {
  char: string;
  progress: MotionValue<number>;
  range: [number, number];
}

function AnimatedChar({ char, progress, range }: AnimatedCharProps) {
  const opacity = useTransform(progress, range, [0.2, 1]);

  return (
    <span className="relative inline-block">
      <span className="opacity-0 select-none" aria-hidden="true">
        {char}
      </span>
      <motion.span
        style={{ opacity }}
        className="absolute left-0 top-0"
      >
        {char}
      </motion.span>
    </span>
  );
}

interface AnimatedTextProps {
  text: string;
  className?: string;
}

export function AnimatedText({ text, className = '' }: AnimatedTextProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.2'],
  });

  const tokens = useMemo(() => {
    const words = text.split(' ');
    const totalChars = text.length;
    let cursor = 0;

    return words.map((word, wordIdx) => {
      const chars = word.split('').map((char) => {
        const start = cursor / totalChars;
        const end = (cursor + 1) / totalChars;
        cursor += 1;
        return { char, start, end };
      });
      if (wordIdx < words.length - 1) {
        cursor += 1; // space
      }
      return { word, chars };
    });
  }, [text]);

  return (
    <p
      ref={containerRef}
      aria-label={text}
      className={className}
      style={{ fontSize: 'clamp(1rem, 2vw, 1.35rem)' }}
    >
      {tokens.map((token, wordIdx) => (
        <span key={`${token.word}-${wordIdx}`} className="inline-block whitespace-nowrap">
          {token.chars.map((c, charIdx) => (
            <AnimatedChar
              key={`${wordIdx}-${charIdx}`}
              char={c.char}
              progress={scrollYProgress}
              range={[c.start, c.end]}
            />
          ))}
          {wordIdx < tokens.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </p>
  );
}
