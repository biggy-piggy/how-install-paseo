function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
function polygon(ctx, color, ...points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) {
    ctx.lineTo(points[i], points[i + 1]);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function roundedRect(ctx, color, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}
function tree(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  roundedRect(ctx, "#8e674d", -2, -4, 4, 5, 1);
  polygon(ctx, "#17614e", 0, -24, 11, -3, -11, -3);
  polygon(ctx, "#27856a", 0, -25, 8, -10, -8, -10);
  polygon(ctx, "#368f6e", 0, -25, 5, -16, -5, -16);
  polygon(
    ctx,
    "#f9d278",
    0,
    -29,
    1.6,
    -26,
    4,
    -25,
    1.6,
    -24,
    0,
    -21,
    -1.6,
    -24,
    -4,
    -25,
    -1.6,
    -26,
  );
  ellipse(ctx, -4, -10, 1.5, 1.5, "#ffc45a");
  ellipse(ctx, 3, -14, 1.5, 1.5, "#f88481");
  ellipse(ctx, 5, -6, 1.6, 1.6, "#9fddff");
  ctx.restore();
}
export function drawSanta(
  ctx,
  x,
  y,
  direction,
  phase,
  scraper,
  fallen = false,
) {
  const step = Math.sin(phase);
  const swing = (1 + step) / 2;
  ctx.save();
  ctx.translate(x, fallen ? y : y - Math.abs(step));
  ctx.scale(direction, 1);
  if (!fallen) ellipse(ctx, 2, 0, 16, 1.5, "#234a6633");
  for (const leg of [-1, 1]) {
    ctx.save();
    ctx.translate(4.5 * leg, -12);
    if (fallen) {
      // Kick the knees independently while lying on one side.
      ctx.rotate(0.38 + leg * step * 0.65);
    } else {
      ctx.translate(-leg * step * 3, 0);
    }
    roundedRect(ctx, "#314456", -2.5, 0, 5, 11, 2);
    roundedRect(ctx, "#182d3f", -2.5, 8, 7, 4, 2);
    ctx.restore();
  }
  roundedRect(ctx, "#dc5a49", -9, -27, 18, 17, 5);
  roundedRect(ctx, "#f68c3c", -8, -25, 15, 14, 3);
  roundedRect(ctx, "#ffe7a3", -8, -16, 15, 2, 1);
  ellipse(ctx, 1, -30, 7, 7, "#ffcaab");
  ellipse(ctx, 4, -26, 6, 5, "#fff8ef");
  ellipse(ctx, 6, -31, 0.8, 0.8, "#34435a");
  polygon(ctx, "#b63843", -8, -33, -8, -40, -1, -44, 7, -40, 8, -33);
  roundedRect(ctx, "#fffdf8", -8, -36, 17, 4, 2);
  ellipse(ctx, -2, -44, 2.7, 2.7, "#fffdf8");
  if (fallen) {
    ctx.translate(7, -23);
    ctx.rotate(-0.2 - swing * 0.85);
    ctx.translate(-7, 23);
  }
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(7, -23);
  ctx.lineTo(12, -19 + swing * 3);
  ctx.strokeStyle = "#d85a49";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(7, -24 + swing * 3);
  ctx.lineTo(21, -5 - swing * (scraper ? 2 : 6));
  ctx.strokeStyle = "#886243";
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, 12, -19 + swing * 3, 2.4, 2.4, "#fff8ef");
  const bladeY = -swing * (scraper ? 2 : 6);
  if (scraper) {
    polygon(
      ctx,
      "#6e8f9e",
      18,
      bladeY - 7,
      24,
      bladeY - 7,
      28,
      bladeY - 1,
      19,
      bladeY,
    );
  } else {
    polygon(
      ctx,
      "#6e8f9e",
      18,
      bladeY - 7,
      24,
      bladeY - 6,
      26,
      bladeY - 2,
      23,
      bladeY,
      19,
      bladeY - 3,
    );
  }
  ctx.restore();
}
const bulbPalettes = [
  ["#ed6262", "#ffc151", "#69b8e6", "#5acaa0"],
  ["#e98d64", "#ffd885", "#ed6262"],
  ["#887ce4", "#9fddff", "#63a8d4", "#f4d7f4"],
  ["#74b596", "#f4cd6d", "#ffd9ae"],
];
export function drawGarland(ctx, left, top, width, seed, time) {
  const palette = bulbPalettes[seed % bulbPalettes.length];
  const spanCount = Math.max(2, Math.round(width / 74));
  const span = (width - 22) / spanCount;
  for (let i = 0; i < spanCount; i++) {
    const x = left + 11 + i * span;
    const depth = 9 + ((seed + i) % 7);
    ctx.beginPath();
    ctx.moveTo(x, top + 1);
    ctx.quadraticCurveTo(x + span / 2, top + depth, x + span, top + 1);
    ctx.strokeStyle = "#437563";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (let bulb = 0; bulb < 3; bulb++) {
      const along = (bulb + 0.5) / 3;
      const bx = x + span * along;
      const by = top + 3 + 2 * (depth - 1) * along * (1 - along);
      const color = palette[(seed + i + bulb) % palette.length];
      ctx.globalAlpha = 0.2 + 0.07 * Math.sin(time * 2.1 + i + bulb + seed);
      ellipse(ctx, bx, by, 4.5, 4.5, color);
      ctx.globalAlpha = 1;
      ellipse(ctx, bx, by, 2.2, 2.8, color);
      ellipse(ctx, bx - 0.5, by - 1, 0.6, 0.7, "#fff9e9");
    }
  }
  const mirrored = seed % 2 === 0;
  const treeX = mirrored ? left + width - 24 : left + 24;
  tree(ctx, treeX, top, 1.35);
  if (seed % 3) {
    tree(ctx, treeX + (mirrored ? -23 : 23), top, 0.89);
  }
  const ornamentX = mirrored ? left + 12 : left + width - 12;
  for (let i = 0; i <= seed % 3; i++) {
    const x = ornamentX + (mirrored ? 10 : -10) * i;
    const y = top + 6 + ((seed + i) % 5);
    roundedRect(ctx, "#8f7241", x - 0.7, top, 1.4, y - top, 0.5);
    ellipse(ctx, x, y, 3.2, 3.2, palette[i]);
    ellipse(ctx, x - 1, y - 1, 1, 1, "#fff6db");
  }
}

export function drawSnowLedge(ctx, length, seed, time) {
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
}
