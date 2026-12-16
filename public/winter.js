import { drawGarland, drawSanta } from "./artwork.js";

const canvas = document.querySelector(".winter");
const ctx = canvas.getContext("2d");
// On narrow screens the player has room for a small evergreen scene.
const mini = document.querySelector(".mini").getContext("2d");
mini.scale(1.45, 1.45);
drawGarland(mini, 0, 49, 148, 5, 0);
drawSanta(mini, 102, 49, -1, 0, true);

const page = document.querySelector("main");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let width, height, margin, flakes, ledges;
let frame,
  lastTime = 0,
  time = 0;

function layout() {
  width = document.documentElement.clientWidth;
  height = innerHeight;
  margin = page.getBoundingClientRect().left;
  const scale = Math.min(
    devicePixelRatio,
    2,
    Math.sqrt(4000000 / (width * height)),
  );
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  flakes = Array.from({ length: Math.round((width * height) / 4200) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 0.8 + Math.random() * 2.4,
    phase: Math.random() * Math.PI * 2,
  }));
  ledges = [];
  if (margin >= 84 && height > 360) {
    const rows = Math.max(1, Math.min(5, Math.round((height - 110) / 255)));
    const span = Math.min(margin - 24, 230);
    for (let i = 0; i < rows; i++) {
      for (let side = 0; side < 2; side++) {
        const seed = i * 2 + side + 4;
        const center = side ? width - margin / 2 : margin / 2;
        const y = 104 + ((height - 185) * (i + (side ? 0.66 : 0.42))) / rows;
        const scale = Math.min(1.45, span / 142);
        ledges.push({
          x: center - span / 2,
          y,
          scale,
          length: span / scale,
          seed,
          side,
          row: i,
        });
      }
    }
  }
  refresh();
}

function drawLedge({ x, y, scale, length, seed, side, row }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawGarland(ctx, 0, 0, length, seed, time);
  // A low drift above each string of lights.
  ctx.beginPath();
  ctx.moveTo(10, 0);
  for (let i = 10; i < length - 10; i += 2) {
    const edge = Math.min(1, (i - 10) / 14, (length - 10 - i) / 14);
    ctx.lineTo(
      i,
      -edge * (4 + 1.6 * Math.sin(seed + i / 13) + 1.2 * Math.cos(i / 7)),
    );
  }
  ctx.lineTo(length - 10, 0);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#bdd3df";
  ctx.lineWidth = 0.8;
  ctx.fill();
  ctx.stroke();
  if (row === side && !motion.matches) {
    const phase = time * 0.52 + side * 2;
    const t = (1 + Math.sin(phase)) / 2;
    const start = side ? 58 : 26;
    drawSanta(
      ctx,
      start + t * (length - 84),
      -4,
      Math.sign(Math.cos(phase)) || 1,
      time * 9,
      side === 0,
    );
  }
  ctx.restore();
}

function paint(now) {
  if (lastTime && now - lastTime < 32) {
    frame = requestAnimationFrame(paint);
    return;
  }
  const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.065) : 0;
  time += dt;
  lastTime = now;
  ctx.clearRect(0, 0, width, height);
  ctx.beginPath();
  for (const snow of flakes) {
    snow.y = (snow.y + snow.size * 17 * dt) % height;
    snow.x = (snow.x + Math.sin(time + snow.phase) * 14 * dt + width) % width;
    if (snow.x > margin && snow.x < width - margin) continue;
    ctx.moveTo(snow.x + snow.size, snow.y);
    ctx.arc(snow.x, snow.y, snow.size, 0, Math.PI * 2);
  }
  ctx.fillStyle = "#ffffffed";
  ctx.strokeStyle = "#bad0dc88";
  ctx.lineWidth = 0.65;
  ctx.fill();
  ctx.stroke();
  ledges.forEach(drawLedge);
  if (!motion.matches && ledges.length) frame = requestAnimationFrame(paint);
}

function refresh() {
  cancelAnimationFrame(frame);
  lastTime = 0;
  if (!document.hidden) paint(performance.now());
}
window.addEventListener("resize", layout);
motion.addEventListener("change", refresh);
document.addEventListener("visibilitychange", refresh);
layout();
