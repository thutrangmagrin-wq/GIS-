import type { Variants } from 'framer-motion';

export const EASE_ORBITAL = [0.16, 1, 0.3, 1] as const;

export const SPRING_SMOOTH = {
  stiffness: 110,
  damping: 24,
  mass: 0.8,
} as const;

export const revealItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
    filter: 'blur(6px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.65,
      ease: EASE_ORBITAL,
    },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};
