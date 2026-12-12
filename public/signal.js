const canvas = document.getElementById('signal');
const context = canvas.getContext('2d');

// Draw one continuous field behind the upload form, fading toward the text.
function drawSignal() {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const scale = Math.min(window.devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  context.fillStyle = '#f15f57';

  const columns = Math.ceil(width / 7);
  const rows = Math.min(40, Math.round(height / 10));
  for (let col = 0; col <= columns; col++) {
    const x = col / columns;
    const edge = Math.abs(2 * x - 1);
    if (edge < 0.35) continue;
    for (let row = 0; row <= rows; row++) {
      const depth = row / rows;
      const phase = x * 15 + depth * 2.1;
      const y = 0.48 + (depth - 0.5) * 0.49 + Math.sin(phase) * 0.20 + Math.sin(x * 24 - depth) * 0.08;
      context.globalAlpha = Math.min(1, (edge - 0.35) * 2.5) * (0.14 + Math.sin(depth * Math.PI) * 0.56);
      context.beginPath();
      context.arc(x * width, y * height, 0.75 + depth * 0.4, 0, 2 * Math.PI);
      context.fill();
    }
  }
}

new ResizeObserver(drawSignal).observe(canvas);
