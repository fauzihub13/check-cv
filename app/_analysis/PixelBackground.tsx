'use client';

import { useEffect, useRef } from 'react';

// Deterministic integer-snapped emerald pixel signal anchored along the outer hero rails.
function drawSignal(canvas: HTMLCanvasElement, phase: number) {
  const context = canvas.getContext('2d');
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!context || !width || !height) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);

  const color = getComputedStyle(canvas).color;
  context.fillStyle = color;

  const compact = width < 760;
  const step = compact ? 10 : 12;
  const gutter = Math.max(36, (width - 1200) / 2);
  const targetReach = compact ? width * 0.08 : Math.min(width * 0.12, gutter + 36);
  const reach = Math.max(step * 3, Math.floor(targetReach / step) * step);
  const center = compact ? 90 : 240;

  for (let x = 0; x < reach; x += step) {
    const fade = (1 - x / Math.max(reach, 1)) ** 1.45;
    for (let y = 0; y < height; y += step) {
      const col = x / step;
      const row = y / step;
      const diagonal = (y + x - center) / step;
      const distance = Math.min(
        Math.abs(diagonal),
        Math.abs(diagonal - 10),
        Math.abs(diagonal + 10)
      );
      const raw = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
      const noise = raw - Math.floor(raw);
      const pulse = 0.85 + 0.15 * Math.sin(phase + col * 0.55 + row * 0.35);
      const density = Math.max(0, 1 - distance / 5.2) * noise * pulse;
      if (density < 0.18) continue;

      const size = density > 0.42 ? step - 4 : density > 0.28 ? step - 6 : 4;
      const inset = Math.floor((step - size) / 2);
      context.globalAlpha = Math.min(0.72, fade * density * 0.82);

      const leftX = x + inset;
      const rightX = Math.floor(width - x - step + inset);
      const drawY = y + inset;
      context.fillRect(leftX, drawY, size, size);
      context.fillRect(rightX, drawY, size, size);
    }
  }
}

export default function PixelBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    let phase = 0;
    const render = () => drawSignal(canvas, phase);
    render();

    const resizeObserver = new ResizeObserver(render);
    resizeObserver.observe(canvas);

    const themeObserver = new MutationObserver(render);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    const syncMotion = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
      if (!reducedMotion.matches) {
        timer = window.setInterval(() => {
          phase = (phase + 0.45) % (Math.PI * 2);
          render();
        }, 900);
      }
    };
    syncMotion();
    reducedMotion.addEventListener('change', syncMotion);

    return () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
      reducedMotion.removeEventListener('change', syncMotion);
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, []);

  return <canvas id="signal" ref={ref} aria-hidden="true" />;
}
