import { useEffect, useRef } from 'react';
import { useInView, useSpring } from 'framer-motion';

interface SpringNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

export function SpringNumber({ value, decimals = 0, suffix = '', className = '' }: SpringNumberProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const springValue = useSpring(0, { stiffness: 110, damping: 24, mass: 0.8 });

  useEffect(() => {
    if (inView) {
      springValue.set(value);
    }
  }, [inView, value, springValue]);

  useEffect(() => {
    const unsubscribe = springValue.on('change', (latest) => {
      if (ref.current) {
        const formatted =
          decimals > 0
            ? latest.toLocaleString('en-US', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
              })
            : Math.round(latest).toLocaleString('en-US');
        ref.current.textContent = `${formatted}${suffix}`;
      }
    });
    return () => unsubscribe();
  }, [springValue, decimals, suffix]);

  return (
    <span ref={ref} className={`font-mono-tabular ${className}`}>
      {decimals > 0 ? value.toFixed(decimals) : value}
      {suffix}
    </span>
  );
}
