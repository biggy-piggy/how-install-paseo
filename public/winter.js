import { drawGarland, drawSanta } from "./artwork.js";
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
const garlands = createGarlands(page, refresh);
let width, height, margin, flakes;
let frame,
  lastTime = 0,
  time = 0;

function layout() {
  width = document.documentElement.clientWidth;
  height = innerHeight;
  garlands.resize();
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
  refresh();
}

function paint(now) {
  frame = 0;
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
  const active = garlands.paint(ctx, time, width, height, motion.matches);
  // Snow is still visible in the wide margins between heading strips.
  if ((active || margin >= 84) && !motion.matches)
    frame = requestAnimationFrame(paint);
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
