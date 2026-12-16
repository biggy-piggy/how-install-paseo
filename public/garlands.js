import { drawSanta, drawSnowLedge } from "./artwork.js";
import { drawTumble } from "./cleaners.js";

// Each string scrolls with its heading. Only a knocked-off Santa moves to the
// fixed winter canvas, so the page can keep scrolling underneath him.
export function createGarlands(page, refresh) {
  const player = document.querySelector(".player");
  const rows = new Map();
  const visible = new Set();
  const fallen = [];
  let time = 0;
  let playerHeight = player.offsetHeight;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const row = rows.get(entry.target);
        if (entry.isIntersecting) visible.add(row);
        else visible.delete(row);
      }
      refresh();
    },
    { rootMargin: "100px 0px" },
  );
  new ResizeObserver(() => {
    playerHeight = player.offsetHeight;
    refresh();
  }).observe(player);

  // Keep the row above the player tidy even after rotating the phone.
  function arrange(width) {
    if (!fallen.length) return;
    const slots = Math.max(1, Math.floor(width / 55));
    if (fallen.length > slots) fallen.splice(0, fallen.length - slots);
    const free = Array.from({ length: slots }, (_, i) => (i + 0.5) / slots);
    for (const actor of fallen) {
      actor.target = free.reduce((a, b) =>
        Math.abs(a - actor.target) <= Math.abs(b - actor.target) ? a : b,
      );
      free.splice(free.indexOf(actor.target), 1);
    }
  }

  function knockOff(walker) {
    const { button, side, turn, phase } = walker;
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const width = document.documentElement.clientWidth;
    fallen.push({ x, y, side, turn, phase, target: x / width, hit: time });
    arrange(width);
    player.classList.add("has-fallen");
    button.hidden = true;
    setTimeout(
      () => {
        button.hidden = false;
        refresh();
      },
      4000 + Math.random() * 2000,
    );
    refresh();
  }

  for (const heading of page.querySelectorAll("h1, h2")) {
    const host = heading.closest(".hero, aside, section, footer");
    const strip = document.createElement("div");
    strip.className = "garland";
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    strip.append(canvas);
    const seed = rows.size + 5;
    const walkers = [0, 1].map((side) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute(
        "aria-label",
        side ? "Сбить правого деда" : "Сбить левого деда",
      );
      const walker = { button, side, phase: seed * 1.7 + side * 2.4 };
      // A native click leaves vertical swipes and pinch zoom to the browser.
      button.addEventListener("click", () => knockOff(walker));
      strip.append(button);
      return walker;
    });
    host.prepend(strip);
    rows.set(strip, { ctx: canvas.getContext("2d"), seed, walkers });
    observer.observe(strip);
  }

  function resize(width) {
    const scale = Math.min(devicePixelRatio, 2);
    for (const [strip, row] of rows) {
      const length = strip.clientWidth;
      if (row.length === length && row.scale === scale) continue;
      row.length = length;
      row.scale = scale;
      row.ctx.canvas.width = length * scale;
      row.ctx.canvas.height = strip.clientHeight * scale;
      row.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    arrange(width);
  }

  function paint(ctx, now, width, height, reduced) {
    time = now;
    for (const row of visible) drawRow(row, reduced ? 0 : now);
    const floor = height - playerHeight - 14;
    for (const actor of fallen) {
      drawTumble(
        ctx,
        actor,
        reduced ? actor.hit + 2 : time,
        actor.target * width,
        floor,
        1,
      );
    }
    return visible.size > 0 || fallen.length > 0;
  }
  return { resize, paint };
}

function drawRow({ ctx, length, seed, walkers }, time) {
  ctx.clearRect(0, 0, length, 72);
  ctx.save();
  ctx.translate(0, 54);
  drawSnowLedge(ctx, length, seed, time);
  // Leave the trees at one end and give each walker his own stretch of snow.
  const start = seed % 2 ? 64 : 10;
  const lane = (length - 74) / 2;
  for (const walker of walkers) {
    const { button, side, phase } = walker;
    if (button.hidden) continue;
    const swing = time * (0.63 + side * 0.1) + phase;
    const x =
      start +
      lane * (side + 0.5) +
      Math.min(87, lane / 2 - 28) * Math.sin(swing);
    walker.turn = Math.cos(swing) < 0 ? -1 : 1;
    drawSanta(ctx, x, -4, walker.turn, time * 8 + phase, !side);
    button.style.transform = `translateX(${x - 28}px)`;
  }
  ctx.restore();
}
