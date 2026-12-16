import {
  populate,
  drawWalker,
  drawFallen,
  swipe,
  resetPointer,
} from "./cleaners.js";
import { drawGarland, drawSanta, drawSnowLedge } from "./artwork.js";
import { createGarlands } from "./garlands.js";

const canvas = document.querySelector(".winter");
const ctx = canvas.getContext("2d");
// On narrow screens the player has room for a small evergreen scene.
const mini = document.querySelector(".mini").getContext("2d");
mini.scale(1.45, 1.45);
drawGarland(mini, 0, 49, 148, 5, 0);
drawSanta(mini, 102, 49, -1, 0, true);

const page = document.querySelector("main");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 967px)");
let garlands;
let width, height, margin, flakes;
let ledges = [],
  visible = [];
let scrolled = false;
let frame,
  lastTime = 0,
  time = 0;

function layout() {
  width = document.documentElement.clientWidth;
  height = innerHeight;
  if (mobile.matches) {
    garlands ??= createGarlands(page, refresh);
    garlands.resize(width);
  }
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
  layoutLedges();
}

// Keep the zones in document space even when a section expands or collapses.
function layoutLedges() {
  const previous = ledges;
  ledges = [];
  if (!mobile.matches && margin >= 84 && height > 360) {
    const span = Math.min(margin - 24, 230);
    const scale = Math.min(1.45, span / 142);
    const bottom = document.body.scrollHeight - 80;
    for (let row = 0; 195 + row * 225 < bottom; row++) {
      for (let side = 0; side < 2; side++) {
        const index = row * 2 + side;
        const center = side ? width - margin / 2 : margin / 2;
        ledges.push({
          x: center - span / 2,
          top: 195 + row * 225 + side * 64,
          scale,
          length: span / scale,
          seed: index + 4,
          side,
          row,
          walker: previous[index]?.walker,
          ready: previous[index]?.ready ?? 0,
        });
      }
    }
  }
  refresh();
}

function drawLedge(ledge) {
  const { x, y, scale, length, seed } = ledge;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawSnowLedge(ctx, length, seed, time);
  if (!motion.matches && ledge.walker) drawWalker(ctx, ledge, time);
  ctx.restore();
}

function paint(now) {
  frame = 0;
  if (!scrolled && lastTime && now - lastTime < 32) {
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
  if (mobile.matches && garlands) {
    scrolled = false;
    const active = garlands.paint(ctx, time, width, height, motion.matches);
    if (active && !motion.matches) frame = requestAnimationFrame(paint);
    return;
  }
  if (scrolled) {
    const offset = window.scrollY;
    visible = ledges.filter((ledge) => {
      ledge.y = ledge.top - offset;
      return ledge.y >= -22 && ledge.y <= height + 80;
    });
    scrolled = false;
  }
  if (!motion.matches) populate(visible, time, height);
  visible.forEach(drawLedge);
  if (!motion.matches && ledges.length)
    drawFallen(ctx, time, width, height, margin, ledges[0].scale);
  if (!motion.matches && ledges.length) frame = requestAnimationFrame(paint);
}

function refresh() {
  resetPointer();
  scrolled = true;
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = 0;
  if (!document.hidden) paint(performance.now());
}
window.addEventListener(
  "scroll",
  () => {
    if (mobile.matches) return;
    resetPointer();
    scrolled = true;
    if (!frame && ledges.length && !document.hidden)
      frame = requestAnimationFrame(paint);
  },
  { passive: true },
);
window.addEventListener(
  "pointermove",
  (event) => {
    if (!mobile.matches && !motion.matches && !scrolled && visible.length)
      swipe(event, visible, time);
  },
  { passive: true },
);
document.documentElement.addEventListener("pointerleave", resetPointer);
window.addEventListener("resize", layout);
new ResizeObserver(layoutLedges).observe(page);
motion.addEventListener("change", refresh);
document.addEventListener("visibilitychange", refresh);
layout();
