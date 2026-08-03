import { useEffect, useRef, useState } from "react";

/**
 * Layered hero backdrop: point grid, faint terminal text, drifting glow nodes,
 * scan lines. Canvas particle field degrades to static layers when the visitor
 * prefers reduced motion.
 */
export function HeroBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [motionOk, setMotionOk] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMotionOk(!mq.matches);
    const onChange = () => setMotionOk(!mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!motionOk) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const particles = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      r: Math.random() * 1.5 + 0.5,
      hue: Math.random() > 0.5 ? 262 : 200,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
      }
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x * width;
        const ay = a.y * height;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const bx = b.x * width;
          const by = b.y * height;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < 130) {
            ctx.strokeStyle = `hsla(230, 90%, 70%, ${0.1 * (1 - dist / 130)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `hsla(${a.hue}, 92%, 70%, 0.55)`;
        ctx.beginPath();
        ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [motionOk]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 grid-backdrop opacity-60" />
      <canvas ref={canvasRef} className="absolute inset-0 size-full opacity-70" />
      <div
        className="absolute -left-24 top-10 size-[460px] rounded-full opacity-50 blur-[130px] animate-drift"
        style={{ background: "radial-gradient(circle, hsl(232 90% 58% / 0.55), transparent 65%)" }}
      />
      <div
        className="absolute -bottom-32 right-1/4 size-[380px] rounded-full opacity-40 blur-[120px] animate-drift"
        style={{ background: "radial-gradient(circle, hsl(262 90% 62% / 0.5), transparent 65%)", animationDelay: "2.5s" }}
      />
      <pre className="absolute bottom-6 left-4 hidden max-w-md select-none whitespace-pre-wrap font-instrument text-[10px] leading-5 text-blue-brand/15 lg:block">
{`$ artemis deploy --env production
✓ typecheck  ✓ tests 428/428  ✓ bundle 92kb
→ edge regions: iad1 sfo1 fra1  latency 38ms`}
      </pre>
      <div className="absolute inset-0 scanlines opacity-60" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-site" />
    </div>
  );
}
