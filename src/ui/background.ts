/** Slowly drifting translucent blocks and sparkles behind every screen. */
import { roundRect } from '../game/renderer.js';

export function startBackground(canvas: HTMLCanvasElement): void {
  const c = canvas.getContext('2d')!;
  const colors = ['#ff4d6d', '#3d8bff', '#35d07f', '#ffc93c', '#9b6bff', '#22d3ee'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = Array.from({ length: 34 }, (_, i) => ({
    x: Math.random(), y: Math.random(), size: i < 12 ? 24 + Math.random() * 44 : 2 + Math.random() * 3,
    speed: 0.008 + Math.random() * 0.022, spin: (Math.random() - 0.5) * 0.4, angle: Math.random() * 6, color: colors[i % 6]!,
  }));
  let last = 0;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (now - last < 33) return; // 30 fps is plenty for ambience
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const W = innerWidth, H = innerHeight;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    c.clearRect(0, 0, W, H);
    for (const p of items) {
      if (!still) {
        p.y -= p.speed * dt; p.angle += p.spin * dt;
        if (p.y < -0.1) { p.y = 1.1; p.x = Math.random(); }
      }
      c.save();
      c.translate(p.x * W, p.y * H); c.rotate(p.angle);
      c.fillStyle = p.color;
      c.globalAlpha = p.size > 10 ? 0.13 : 0.55;
      roundRect(c, -p.size / 2, -p.size / 2, p.size, p.size, p.size * 0.28); c.fill();
      c.restore();
    }
  };
  requestAnimationFrame(frame);
}
