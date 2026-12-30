'use client';

import { useEffect, useRef, useState } from 'react';

const LOGICAL_W = 1160;
const LOGICAL_H = 210;
const SAMPLE_STEP = 3;
const CURSOR_RADIUS = 105;
const ICON_X = 16;
const ICON_Y = 40;
const ICON_SIZE = 128;

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Samples pixel coordinates from the TradeForge icon + wordmark into physics particles
 * so the watermark renders deterministically across fonts and screen sizes.
 */
function createParticles(reducedMotion) {
  const offscreen = document.createElement('canvas');
  offscreen.width = LOGICAL_W;
  offscreen.height = LOGICAL_H;
  const ctx = offscreen.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Draw TradeForge rounded square emblem + heartbeat pulse
  ctx.save();
  ctx.strokeStyle = '#5ef316';
  ctx.lineWidth = 6.5;
  drawRoundedRectPath(ctx, ICON_X, ICON_Y, ICON_SIZE, ICON_SIZE, 34);
  ctx.stroke();

  ctx.fillStyle = 'rgba(94, 243, 22, 0.22)';
  drawRoundedRectPath(
    ctx,
    ICON_X + 6,
    ICON_Y + 6,
    ICON_SIZE - 12,
    ICON_SIZE - 12,
    28
  );
  ctx.fill();

  ctx.strokeStyle = '#8bff4d';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ICON_X + 24, ICON_Y + 66);
  ctx.lineTo(ICON_X + 44, ICON_Y + 66);
  ctx.lineTo(ICON_X + 58, ICON_Y + 30);
  ctx.lineTo(ICON_X + 74, ICON_Y + 98);
  ctx.lineTo(ICON_X + 90, ICON_Y + 50);
  ctx.lineTo(ICON_X + 106, ICON_Y + 66);
  ctx.stroke();
  ctx.restore();

  // Measure & fit "TradeForge" dynamically so it never clips on any OS font
  const textStartX = ICON_X + ICON_SIZE + 34;
  const maxTextWidth = LOGICAL_W - textStartX - 18;
  let fontSize = 156;
  const fontFamily =
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.font = `800 ${fontSize}px ${fontFamily}`;

  const fullWidth = ctx.measureText('TradeForge').width;
  if (fullWidth > maxTextWidth && fullWidth > 0) {
    fontSize = Math.floor((fontSize * maxTextWidth) / fullWidth);
    ctx.font = `800 ${fontSize}px ${fontFamily}`;
  }

  const tradeWidth = ctx.measureText('Trade').width;
  const textBaselineY = 156;

  // "Trade" in crisp neutral pixels, "Forge" marked in red/green channel separation
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Trade', textStartX, textBaselineY);

  ctx.fillStyle = '#5ef316';
  ctx.fillText('Forge', textStartX + tradeWidth, textBaselineY);

  const imageData = ctx.getImageData(0, 0, LOGICAL_W, LOGICAL_H).data;
  const particles = [];

  for (let y = 0; y < LOGICAL_H; y += SAMPLE_STEP) {
    for (let x = 0; x < LOGICAL_W; x += SAMPLE_STEP) {
      const idx = (y * LOGICAL_W + x) * 4;
      const alpha = imageData[idx + 3];
      if (alpha < 70) continue;

      const green = imageData[idx + 1];
      const red = imageData[idx];
      const isAccent = green > red + 25;

      const jitterX = (Math.random() - 0.5) * 1.4;
      const jitterY = (Math.random() - 0.5) * 1.4;
      const homeX = x + jitterX;
      const homeY = y + jitterY;

      particles.push({
        hx: homeX,
        hy: homeY,
        x: reducedMotion ? homeX : homeX + (Math.random() - 0.5) * 44,
        y: reducedMotion ? homeY : homeY + (Math.random() - 0.5) * 32,
        vx: 0,
        vy: 0,
        size: 1.05 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        energy: 0,
        isAccent,
      });
    }
  }

  return particles;
}

/**
 * Interactive cursor-reactive particle canvas for the giant TradeForge footer watermark.
 */
export default function ParticleBrandWatermark() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const particles = createParticles(reducedMotion);

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
    };
    const waves = [];

    let cssW = container.clientWidth || LOGICAL_W;
    let cssH = container.clientHeight || LOGICAL_H;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isVisible = true;
    let rafId = null;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      cssW = rect.width;
      cssH = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    };

    syncCanvasSize();

    const toLogicalCoords = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: -9999, y: -9999 };
      return {
        x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
        y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
      };
    };

    const drawFrame = (now) => {
      const scaleX = cssW / LOGICAL_W;
      const scaleY = cssH / LOGICAL_H;
      ctx.setTransform(scaleX * dpr, 0, 0, scaleY * dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle cursor radial aura behind particles
      if (pointer.active && !reducedMotion) {
        const aura = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          4,
          pointer.x,
          pointer.y,
          CURSOR_RADIUS * 1.45
        );
        aura.addColorStop(0, 'rgba(94, 243, 22, 0.14)');
        aura.addColorStop(0.55, 'rgba(94, 243, 22, 0.04)');
        aura.addColorStop(1, 'rgba(94, 243, 22, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, CURSOR_RADIUS * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Advance click shockwaves
      for (let w = waves.length - 1; w >= 0; w -= 1) {
        waves[w].r += 15;
        if (waves[w].r > 1300) {
          waves.splice(w, 1);
        }
      }

      const radiusSq = CURSOR_RADIUS * CURSOR_RADIUS;
      const pointerSpeed = Math.min(
        Math.hypot(pointer.vx, pointer.vy),
        28
      );
      const minLogicalRadius = 0.85 / Math.max(scaleX, 0.25);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (!reducedMotion) {
          const driftX = Math.sin(now * 0.0017 + p.phase) * 0.65;
          const driftY = Math.cos(now * 0.0014 + p.phase * 1.3) * 0.65;
          const targetX = p.hx + driftX;
          const targetY = p.hy + driftY;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < radiusSq) {
              const dist = Math.sqrt(distSq) || 0.001;
              const force = 1 - dist / CURSOR_RADIUS;
              const repel = force * (10.5 + pointerSpeed * 0.42);
              p.vx += (dx / dist) * repel + pointer.vx * force * 0.16;
              p.vy += (dy / dist) * repel + pointer.vy * force * 0.16;
              if (force > p.energy) p.energy = force;
            }
          }

          for (let w = 0; w < waves.length; w += 1) {
            const wave = waves[w];
            const wdx = p.x - wave.x;
            const wdy = p.y - wave.y;
            const wDist = Math.hypot(wdx, wdy) || 0.001;
            const band = Math.abs(wDist - wave.r);
            if (band < 42) {
              const waveForce = (1 - band / 42) * 8.5;
              p.vx += (wdx / wDist) * waveForce;
              p.vy += (wdy / wDist) * waveForce;
              p.energy = 1;
            }
          }

          p.vx = (p.vx + (targetX - p.x) * 0.085) * 0.83;
          p.vy = (p.vy + (targetY - p.y) * 0.085) * 0.83;
          p.x += p.vx;
          p.y += p.vy;
          p.energy *= 0.92;
        }

        const radius = Math.max(
          p.size * (1 + p.energy * 0.65),
          minLogicalRadius
        );
        const alpha = Math.min(1, 0.56 + p.energy * 0.44);

        if (p.energy > 0.22) {
          ctx.fillStyle = p.isAccent
            ? `rgba(185, 255, 148, ${alpha.toFixed(2)})`
            : `rgba(94, 243, 22, ${alpha.toFixed(2)})`;
        } else if (p.isAccent) {
          ctx.fillStyle = `rgba(94, 243, 22, ${Math.max(0.58, alpha * 0.82).toFixed(2)})`;
        } else {
          ctx.fillStyle = `rgba(203, 213, 225, ${(0.34 + p.energy * 0.5).toFixed(2)})`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      pointer.vx *= 0.72;
      pointer.vy *= 0.72;
    };

    const tick = (now) => {
      if (!isVisible) {
        rafId = null;
        return;
      }
      drawFrame(now);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId !== null) return;
      if (reducedMotion) {
        drawFrame(performance.now());
      } else if (isVisible) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e) => {
      const next = toLogicalCoords(e.clientX, e.clientY);
      if (pointer.active) {
        pointer.vx = next.x - pointer.x;
        pointer.vy = next.y - pointer.y;
      }
      pointer.x = next.x;
      pointer.y = next.y;
      pointer.active = true;
      setHovered(true);
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
      setHovered(false);
    };

    const handleClick = (e) => {
      if (reducedMotion) return;
      const pos = toLogicalCoords(e.clientX, e.clientY);
      waves.push({ x: pos.x, y: pos.y, r: 10 });
    };

    const handleMotionChange = (e) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        for (const p of particles) {
          p.x = p.hx;
          p.y = p.hy;
          p.vx = 0;
          p.vy = 0;
          p.energy = 0;
        }
        drawFrame(performance.now());
      } else {
        startLoop();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (reducedMotion) drawFrame(performance.now());
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          startLoop();
        } else if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('click', handleClick);
    motionQuery.addEventListener('change', handleMotionChange);

    startLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('click', handleClick);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="group relative my-10 w-full cursor-crosshair select-none overflow-hidden rounded-2xl border border-transparent py-2 transition-colors duration-300 hover:border-[#5ef316]/15 sm:my-12"
    >
      <span className="sr-only">TradeForge</span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block aspect-[1160/210] w-full"
      />
      <div
        className={`pointer-events-none absolute bottom-2 right-3 rounded-full border border-[#2a2c30] bg-[#0b0c0e]/85 px-2.5 py-0.5 font-mono text-[10px] tracking-wide transition-opacity duration-300 ${
          hovered ? 'text-[#5ef316] opacity-90' : 'text-slate-500 opacity-50'
        }`}
      >
        Move cursor or click to scatter particles
      </div>
    </div>
  );
}
