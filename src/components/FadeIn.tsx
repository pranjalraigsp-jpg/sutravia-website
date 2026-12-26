import { CSSProperties, ElementType, ReactNode, useMemo } from 'react';
import { motion } from 'framer-motion';

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  className?: string;
  style?: CSSProperties;
  as?: ElementType;
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.45,
  x = 0,
  y = 24,
  className = '',
  style,
  as = 'div',
}: FadeInProps) {
  const MotionTag = useMemo(() => motion.create(as), [as]);

  return (
    <MotionTag
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '0px 0px 80px 0px', amount: 0.02 }}
      transition={{
        duration,
        delay: Math.min(delay, 0.35),
        ease: [0.25, 0.1, 0.25, 1],
      }}
      className={className}
      style={style}
    >
      {children}
    </MotionTag>
  );
}
