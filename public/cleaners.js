import { drawSanta } from "./artwork.js";

// Keep each layer in landing order. After the last free spot, start a
// new layer on the shoulders of the previous one, including after a resize.
export function arrangePile(fallen, span) {
  const columns = Math.max(1, Math.floor(span / 55));
  const layers = Math.ceil(fallen.length / columns);
  const step = 17;
  for (let layer = 0; layer < layers; layer++) {
    const free = Array.from({ length: columns }, (_, i) => (i + 0.5) / columns);
    const start = layer * columns;
    for (const actor of fallen.slice(start, start + columns)) {
      const spot = free.reduce((a, b) =>
        Math.abs(a - actor.origin) <= Math.abs(b - actor.origin) ? a : b,
      );
      free.splice(free.indexOf(spot), 1);
      const shift = layer ? 4 * Math.sin(actor.phase + layer) : 0;
      actor.offset = (spot - 0.5) * span + shift;
      actor.lift = 14 + layer * step;
    }
  }
  return layers ? 52 + (layers - 1) * step : 0;
}

export function drawTumble(ctx, actor, time, endX, endY) {
  const { scraper, turn, phase } = actor;
  const age = time - actor.hit;
  // Initial upward impulse, gravity, then a short damped bounce.
  const distance = Math.max(0, endY - actor.y);
  const duration = (110 + Math.sqrt(110 ** 2 + 2 * 1900 * distance)) / 1900;
  const progress = Math.min(1, age / duration);
  const after = Math.max(0, age - duration);
  const bounce = Math.abs(Math.sin(after * 14)) * Math.exp(-after * 7) * 24;
  const x = actor.x + (endX - actor.x) * progress;
  const y =
    actor.y +
    (endY - actor.y) * progress -
    950 * duration ** 2 * progress * (1 - progress) -
    bounce;
  const wiggle = Math.sin(age * 10 + phase);
  ctx.save();
  ctx.translate(x, y);
  if (after > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 11, 28, 2.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#294e6426";
    ctx.fill();
  }
  ctx.rotate(turn * ((Math.PI / 2) * progress + (after ? wiggle * 0.11 : 0)));
  drawSanta(ctx, 0, 22, -turn, age * 14 + phase, scraper, true);
  ctx.restore();
}
