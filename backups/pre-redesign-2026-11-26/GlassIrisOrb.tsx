'use client';

import { useEffect, useRef } from 'react';

export function GlassIrisOrb() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 145;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = rm ? 0 : ((now - start) % 4000) / 4000;
      const angle = t * Math.PI * 2;
      const pulse = 1 + Math.sin(angle) * 0.045;
      const cx = size / 2;
      const cy = size / 2;
      const r = 46;

      ctx.clearRect(0, 0, size, size);

      // Ambient dark backdrop halo (faded via CSS radial mask)
      const bgGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 70);
      bgGlow.addColorStop(0, 'rgba(64, 110, 255, 0.36)');
      bgGlow.addColorStop(0.55, 'rgba(90, 76, 245, 0.16)');
      bgGlow.addColorStop(1, 'rgba(14, 14, 14, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, size, size);

      // Outer glass sphere clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Deep dark glass interior
      const baseSphere = ctx.createRadialGradient(cx - 10, cy - 14, 4, cx, cy, r);
      baseSphere.addColorStop(0, '#1D2954');
      baseSphere.addColorStop(0.55, '#11162B');
      baseSphere.addColorStop(1, '#090B14');
      ctx.fillStyle = baseSphere;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Swirling core lobes (4s seamless loop)
      ctx.globalCompositeOperation = 'screen';

      const lx1 = cx + Math.cos(angle) * 11 * pulse;
      const ly1 = cy + Math.sin(angle) * 9 * pulse;
      const lobe1 = ctx.createRadialGradient(lx1, ly1, 2, lx1, ly1, 34 * pulse);
      lobe1.addColorStop(0, 'rgba(147, 197, 253, 0.95)');
      lobe1.addColorStop(0.4, 'rgba(47, 107, 255, 0.85)');
      lobe1.addColorStop(1, 'rgba(47, 107, 255, 0)');
      ctx.fillStyle = lobe1;
      ctx.beginPath();
      ctx.arc(lx1, ly1, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      const lx2 = cx + Math.cos(angle + Math.PI * 0.85) * 13;
      const ly2 = cy + Math.sin(angle + Math.PI * 0.85) * 11;
      const lobe2 = ctx.createRadialGradient(lx2, ly2, 2, lx2, ly2, 32);
      lobe2.addColorStop(0, 'rgba(196, 181, 253, 0.85)');
      lobe2.addColorStop(0.45, 'rgba(124, 72, 240, 0.78)');
      lobe2.addColorStop(1, 'rgba(90, 76, 245, 0)');
      ctx.fillStyle = lobe2;
      ctx.beginPath();
      ctx.arc(lx2, ly2, 32, 0, Math.PI * 2);
      ctx.fill();

      const lx3 = cx + Math.cos(-angle + 1.8) * 9;
      const ly3 = cy + Math.sin(-angle + 1.8) * 12;
      const lobe3 = ctx.createRadialGradient(lx3, ly3, 1, lx3, ly3, 24);
      lobe3.addColorStop(0, 'rgba(103, 232, 249, 0.72)');
      lobe3.addColorStop(0.6, 'rgba(59, 130, 246, 0.3)');
      lobe3.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = lobe3;
      ctx.beginPath();
      ctx.arc(lx3, ly3, 24, 0, Math.PI * 2);
      ctx.fill();

      // Inner swirling iris ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const ringGrad = ctx.createLinearGradient(-26, -26, 26, 26);
      ringGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      ringGrad.addColorStop(0.5, 'rgba(47, 107, 255, 0.2)');
      ringGrad.addColorStop(1, 'rgba(124, 72, 240, 0.65)');
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26 * pulse, 18 * pulse, 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Specular glass highlight at top-left
      const spec = ctx.createRadialGradient(cx - 14, cy - 18, 1, cx - 12, cy - 16, 22);
      spec.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      spec.addColorStop(0.35, 'rgba(224, 236, 255, 0.22)');
      spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 16, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Crisp glass rim refraction
      ctx.beginPath();
      ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
      const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      rim.addColorStop(0, 'rgba(191, 219, 254, 0.55)');
      rim.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
      rim.addColorStop(1, 'rgba(167, 139, 250, 0.45)');
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      if (!rm) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className="relative w-[145px] h-[145px] -my-[30.5px] mx-auto flex items-center justify-center iris-orb-mask select-none pointer-events-none"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-[145px] h-[145px] block" />
    </div>
  );
}
