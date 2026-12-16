import { drawSanta } from "./artwork.js";

// A ledge owns at most one walker. A hit transfers it to viewport coordinates.
const fallen = [];
const counts = [0, 0];
let nextSpawn = 0;
let previous = null;

function spawn(ledge, time) {
  ledge.walker = {
    start: time,
    duration: 8 + Math.random() * 6,
    phase: Math.random() * Math.PI * 2,
  };
}

export function populate(visible, time, height) {
  let walking = 0;
  const vacant = [];
  for (const ledge of visible) {
    const { walker, y, scale } = ledge;
    if (walker && time >= walker.start + walker.duration) {
      ledge.walker = null;
      ledge.ready = time + 3;
    }
    if (y < 69 + 51 * scale || y > height - 76) continue;
    if (ledge.walker) walking++;
    else if (time >= ledge.ready) vacant.push(ledge);
  }
  if (!vacant.length || walking >= 3 || (walking && time < nextSpawn)) return;
  if (nextSpawn === 0) {
    spawn(vacant[0], time - 1);
    const opposite = vacant.find((l) => l.side === 1 && l.row === 1);
    if (opposite) spawn(opposite, time - 2);
  } else {
    spawn(vacant[Math.floor(Math.random() * vacant.length)], time);
  }
  nextSpawn = time + 2 + Math.random() * 2;
}

// Local coordinates on the snow, converted to screen space for hit testing.
export function drawWalker(ctx, ledge, time) {
  const { walker, length, side, scale } = ledge;
  const age = time - walker.start;
  const phase = age * 0.65 + walker.phase;
  const x = (side ? 59 : 28) + ((length - 87) * (1 + Math.sin(phase))) / 2;
  const direction = Math.cos(phase) < 0 ? -1 : 1;
  walker.x = ledge.x + x * scale;
  walker.y = ledge.y - 26 * scale;
  walker.direction = direction;
  ctx.globalAlpha = Math.min(1, age * 4, (walker.duration - age) * 4);
  drawSanta(ctx, x, -4, direction, age * 9, !side);
}

export function resetPointer() {
  previous = null;
}

export function swipe(event, visible, time) {
  if (event.pointerType === "touch") return;
  const { clientX: x, clientY: y, timeStamp: now } = event;
  const from = previous && now - previous.now < 120 ? previous : { x, y };
  previous = { x, y, now };
  const dx = x - from.x;
  const dy = y - from.y;
  if (!dx && !dy && !event.movementX && !event.movementY) return;
  for (const ledge of visible) {
    const { walker, side, scale } = ledge;
    if (!walker || walker.y < 69) continue;
    // Test the whole stroke so a fast flick can't skip the small sprite.
    const dot = (walker.x - from.x) * dx + (walker.y - from.y) * dy;
    const t = Math.max(0, Math.min(1, dot / (dx * dx + dy * dy || 1)));
    const distance = Math.hypot(
      walker.x - from.x - t * dx,
      walker.y - from.y - t * dy,
    );
    if (distance > Math.max(12, 21 * scale)) continue;
    fallen.push({
      ...walker,
      side,
      slot: counts[side]++,
      hit: time,
      turn: Math.sign(dx || event.movementX) || walker.direction,
    });
    ledge.walker = null;
    ledge.ready = time + 4 + Math.random() * 2;
  }
}

export function drawFallen(ctx, time, width, height, margin, scale) {
  // Reserve space for the speaker. Each new arrival takes a spot on its own side.
  for (const actor of fallen) {
    const { side, slot } = actor;
    const besideSpeaker = side && margin >= 90 + 57 * scale;
    const inset = besideSpeaker ? 80 : 5;
    const space = margin - inset - 5;
    const columns = Math.max(1, Math.floor(space / (57 * scale)));
    // Fill each row from the middle outwards.
    const i = slot % columns;
    const column = Math.floor(columns / 2) + (i % 2 ? -(i + 1) / 2 : i / 2);
    const offset = inset + ((column + 0.5) * space) / columns;
    const endX = side ? width - offset : offset;
    const row = Math.floor(slot / columns);
    const floor = height - (side && !besideSpeaker ? 80 : 6);
    const rows = Math.ceil(counts[side] / columns);
    const gap = Math.min(25 * scale, (height * 0.24) / rows);
    const endY = floor - 11 * scale - row * gap;

    drawTumble(ctx, actor, time, endX, endY, scale);
  }
}

export function drawTumble(ctx, actor, time, endX, endY, scale) {
  const { side, turn, phase } = actor;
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
  ctx.scale(scale, scale);
  if (after > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 11, 28, 2.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#294e6426";
    ctx.fill();
  }
  ctx.rotate(turn * ((Math.PI / 2) * progress + (after ? wiggle * 0.11 : 0)));
  drawSanta(ctx, 0, 22, -turn, age * 14 + phase, !side, true);
  ctx.restore();
}
