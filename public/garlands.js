import { drawSanta, drawSnowLedge } from "./artwork.js";
import { arrangePile, drawTumble } from "./cleaners.js";

// Each string scrolls with its heading. Only a knocked-off Santa moves to the
// fixed winter canvas, so the page can keep scrolling underneath him.
export function createGarlands(page, refresh) {
  const player = document.querySelector(".player");
  const rows = new Map();
  const visible = new Set();
  const fallen = [];
  let time = 0;
  let span, playerHeight;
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
    measurePile();
    refresh();
  }).observe(player);

  function measurePile() {
    // At mobile widths the player is a full-width bar below the pile.
    const bar = player.offsetWidth === document.documentElement.clientWidth;
    playerHeight = bar ? player.offsetHeight : 0;
    span = bar ? player.offsetWidth : page.clientWidth;
    arrange();
  }

  function arrange() {
    if (!fallen.length) return;
    document.documentElement.style.setProperty(
      "--pile-height",
      arrangePile(fallen, span) + "px",
    );
  }

  function knockOff(walker) {
    const { button, scraper, turn, phase } = walker;
    if (button.hidden) return;
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const origin = 0.5 + (x - document.documentElement.clientWidth / 2) / span;
    fallen.push({ x, y, scraper, turn, phase, origin, hit: time });
    arrange();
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

  // Test the whole stroke, even if a quick flick skips over a button.
  let previous;
  function resetPointer() {
    previous = null;
  }
  window.addEventListener("scroll", resetPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener(
    "pointermove",
    (event) => {
      if (
        event.pointerType !== "mouse" ||
        event.target.closest("header, .player")
      ) {
        resetPointer();
        return;
      }
      const { clientX: x, clientY: y, timeStamp: now } = event;
      const from = previous && now - previous.now < 120 ? previous : { x, y };
      previous = { x, y, now };
      const dx = x - from.x;
      const dy = y - from.y;
      if (!dx && !dy && !event.movementX && !event.movementY) return;
      for (const { ctx, walkers } of visible) {
        const rect = ctx.canvas.getBoundingClientRect();
        const cy = rect.top + 28;
        if (cy < Math.min(from.y, y) - 22 || cy > Math.max(from.y, y) + 22)
          continue;
        for (const walker of walkers) {
          if (walker.button.hidden) continue;
          const cx = rect.left + walker.x;
          const dot = (cx - from.x) * dx + (cy - from.y) * dy;
          const t = Math.max(0, Math.min(1, dot / (dx * dx + dy * dy || 1)));
          if (Math.hypot(cx - from.x - t * dx, cy - from.y - t * dy) < 22) {
            knockOff(walker);
          }
        }
      }
    },
    { passive: true },
  );

  for (const heading of page.querySelectorAll("h1, h2")) {
    const host = heading.closest(".hero, aside, section, footer");
    const strip = document.createElement("div");
    strip.className = "garland";
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    strip.append(canvas);
    const seed = rows.size + 5;
    const walkers = ["левого", "среднего", "правого"].map((position, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", `Сбить ${position} деда`);
      const walker = {
        button,
        index,
        scraper: index !== 1,
        phase: seed * 1.7 + index * 2.4,
      };
      // A native click leaves vertical swipes and pinch zoom to the browser.
      button.addEventListener("click", () => knockOff(walker));
      strip.append(button);
      return walker;
    });
    host.prepend(strip);
    rows.set(strip, { ctx: canvas.getContext("2d"), seed, walkers });
    observer.observe(strip);
  }

  function resize() {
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
    resetPointer();
    measurePile();
  }

  function paint(ctx, now, width, height, reduced) {
    time = now;
    for (const row of visible) drawRow(row, reduced ? 0 : now);
    const floor = height - playerHeight;
    for (const actor of fallen) {
      if (reduced) actor.hit = Math.min(actor.hit, time - 2);
      drawTumble(
        ctx,
        actor,
        time,
        width / 2 + actor.offset,
        floor - actor.lift,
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
  const lane = (length - 74) / walkers.length;
  for (const walker of walkers) {
    const { button, index, phase, scraper } = walker;
    if (button.hidden) continue;
    const swing = time * (0.63 + index * 0.1) + phase;
    const x =
      start +
      lane * (index + 0.5) +
      Math.min(87, lane / 2 - 28) * Math.sin(swing);
    walker.x = x;
    walker.turn = Math.cos(swing) < 0 ? -1 : 1;
    drawSanta(ctx, x, -4, walker.turn, time * 8 + phase, scraper);
    button.style.transform = `translateX(${x - 28}px)`;
  }
  ctx.restore();
}
