"use client";

import { useEffect, useRef } from "react";

/**
 * Scene 2 — a cheap 2D canvas starfield so the early scenes never pay for a
 * WebGL context. Slow parallax drift + twinkle + an occasional shooting star.
 */
export default function StarfieldCanvas({ dim = false }: { dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    type Star = { x: number; y: number; r: number; tw: number; depth: number };
    let stars: Star[] = [];
    const shooting: { x: number; y: number; vx: number; vy: number; life: number }[] = [];

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.floor((w * h) / 3400);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() < 0.85 ? Math.random() * 0.9 + 0.3 : Math.random() * 1.4 + 1,
        tw: Math.random() * Math.PI * 2,
        depth: Math.random() * 0.8 + 0.2,
      }));
    };
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    let nextShoot = 2000 + Math.random() * 4000;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      ctx.fillStyle = "#030604";
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        s.tw += dt * (0.6 + s.depth);
        s.x -= s.depth * 1.6 * dt; // slow drift
        if (s.x < -2) s.x = w + 2;
        const alpha = (0.35 + 0.65 * Math.abs(Math.sin(s.tw))) * s.depth;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#cfeee0";
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }

      nextShoot -= dt * 1000;
      if (nextShoot <= 0) {
        nextShoot = 3500 + Math.random() * 6000;
        const sx = Math.random() * w * 0.7 + w * 0.15;
        shooting.push({ x: sx, y: Math.random() * h * 0.3, vx: -(320 + Math.random() * 260), vy: 150 + Math.random() * 90, life: 0.9 });
      }
      for (let i = shooting.length - 1; i >= 0; i--) {
        const p = shooting[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) {
          shooting.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.min(1, p.life) * 0.9;
        ctx.strokeStyle = "#eafff2";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.08, p.y - p.vy * 0.08);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="starfield" aria-hidden>
      <canvas ref={ref} />
      <div className="fade-layer" style={{ opacity: dim ? 1 : 0, transitionDuration: "0.9s" }} />
    </div>
  );
}
