import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
  delay: number;
}

const COLORS = ['#1769FF', '#398BFF', '#DCEBFF', '#20C997', '#72B0FF'];

export function VictoryConfetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window === 'undefined' ||
      document.documentElement.classList.contains('reduce-motion') ||
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        !document.documentElement.classList.contains('force-motion'))
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const pool: Particle[] = Array.from({ length: 72 }).map((_, idx) => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * (0.15 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 8,
      vy: -Math.random() * 7 - 2,
      size: 5 + Math.random() * 6,
      color: COLORS[idx % COLORS.length],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      alpha: 1,
      delay: Math.floor(idx / 12) * 0.14 + Math.random() * 0.08,
    }));

    let rafId = 0;
    let elapsed = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = 0;
      for (const p of pool) {
        if (elapsed < p.delay) {
          alive += 1;
          continue;
        }
        p.vy += 12 * dt;
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.rotation += p.vRot;
        if (elapsed - p.delay > 1.8) {
          p.alpha = Math.max(0, p.alpha - dt * 0.9);
        }
        if (p.alpha <= 0 || p.y > canvas.height + 40) continue;
        alive += 1;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }

      if (alive > 0 && elapsed < 5.2) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none"
    />
  );
}
