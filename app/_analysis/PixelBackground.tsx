import { useEffect, useRef } from 'react';

// Fixed seed keeps the same tiles in place when the form changes height.
function drawSignal(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!context || !width || !height) return;
  const scale = Math.min(window.devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  context.fillStyle = getComputedStyle(canvas).color;

  const compact = width < 660;
  const step = compact ? 9 : 18;
  const reach = width * (compact ? 0.2 : 0.27);
  const center = compact ? 108 : 414;
  for (let x = 0; x < reach; x += step) {
    const fade = (1 - x / reach) ** 1.5;
    for (let y = 0; y < height; y += step) {
      const diagonal = (y + x - center) / step;
      const distance = Math.min(Math.abs(diagonal), Math.abs(diagonal - 8), Math.abs(diagonal + 8));
      const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const density = Math.max(0, 1 - distance / 4) * (seed - Math.floor(seed));
      if (density < 0.15) continue;
      const size = density > 0.32 ? step - 2 : step / 3;
      const inset = (step - size) / 2;
      context.globalAlpha = fade * density * density * 0.85;
      context.fillRect(x + inset, y + inset, size, size);
      context.fillRect(width - x - step + inset, y + inset, size, size);
    }
  }
}

export default function PixelBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => drawSignal(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return <canvas id="signal" ref={ref} aria-hidden="true" />;
}
