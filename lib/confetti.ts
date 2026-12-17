/* Selah Coding and Robotics - lightweight canvas confetti. */

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
};

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let pieces: Piece[] = [];
let raf: number | null = null;

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  document.body.appendChild(canvas);
  ctx = canvas.getContext("2d");
  resize();
  window.addEventListener("resize", resize);
}

function resize() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

const COLORS = [
  "#f06292",
  "#e8443f",
  "#f59f0a",
  "#ffd23f",
  "#22a06b",
  "#4ba3e3",
  "#7b4bd6",
];

export function confetti(count = 120, { spread = Math.PI } = {}) {
  ensureCanvas();
  if (!canvas || !ctx) return;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.35;
  for (let i = 0; i < count; i++) {
    const angle = Math.PI + (Math.random() - 0.5) * spread * 2;
    const speed = 6 + Math.random() * 9;
    pieces.push({
      x: cx + (Math.random() - 0.5) * 80,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      w: 6 + Math.random() * 8,
      h: 8 + Math.random() * 10,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 90 + Math.random() * 60,
    });
  }
  if (!raf) tick();
}

function tick() {
  const c = canvas;
  const context = ctx;
  if (!c || !context) return;
  raf = requestAnimationFrame(tick);
  context.clearRect(0, 0, c.width, c.height);
  pieces = pieces.filter((p) => p.life > 0 && p.y < c.height + 40);
  if (!pieces.length) {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    return;
  }
  for (const p of pieces) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.rot += p.vr;
    p.life--;
    context.save();
    context.translate(p.x, p.y);
    context.rotate(p.rot);
    context.fillStyle = p.color;
    context.globalAlpha = Math.min(1, p.life / 40);
    context.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    context.restore();
  }
}
