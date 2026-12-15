import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  radius: number;
  color: string;
  twinkles: boolean;
  phase: number;
  speed: number;
  baseOpacity: number;
}

export function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const STAR_COUNT = 180;
    const stars: Star[] = Array.from({ length: STAR_COUNT }, (_, i) => {
      const twinkles = i < Math.round(STAR_COUNT * 0.35);
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.8 + Math.random() * 1.0, // 0.8px to 1.8px
        color: Math.random() > 0.3 ? '#E2E8F0' : '#93C5FD',
        twinkles,
        phase: Math.random() * Math.PI * 2,
        speed: 0.0008 + Math.random() * 0.0016,
        baseOpacity: 0.35 + Math.random() * 0.45,
      };
    });

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      stars.forEach((s) => {
        s.x = Math.random() * width;
        s.y = Math.random() * height;
      });
    };

    window.addEventListener('resize', handleResize);

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        let opacity = s.baseOpacity;
        if (s.twinkles) {
          // Smooth sine wave between 0.15 and 0.85
          const wave = (Math.sin(time * s.speed + s.phase) + 1) * 0.5;
          opacity = 0.15 + wave * 0.7;
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = opacity;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
