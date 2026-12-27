// Hero pieces about building and designing for the web, drawn in 3D with dots and fine lines on a
// 640 x 480 stage: an endless page on a roller, a keyboard that types the domain, the frames from a phone
// to a wide screen, a fan of swatches, the frames of an animation, a curve with its handles, the layers
// of a page, a carousel, a paragraph reflowing, a grid of twelve, a card with its shadow and rounding corners.
type Ctx = CanvasRenderingContext2D;
type Point = readonly [x: number, y: number, scale: number, depth: number];
type RGB = [number, number, number];

const W = 640, H = 480, TAU = Math.PI * 2, GROUND = "#151514";
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
const bump = (x: number, width: number) => Math.exp(-((x / width) ** 2));

// Dusty blue in the shade; in the light, warm ivory (0), gold (1) or orange (2).
const SHADE: RGB = [98, 116, 146], LIGHTS: RGB[] = [[250, 236, 210], [250, 206, 142], [244, 160, 84]];
const INKS = LIGHTS.map((light, warm) => Array.from({ length: 17 }, (_, i) => `rgb(${light.map((v, n) => Math.round(mix(SHADE[n]!, v, warm ? Math.sqrt(i / 16) : i / 16))).join(" ")})`));
const ink = (tone: number, warm = 0) => INKS[warm]![Math.round(clamp(tone) * 16)]!;

const camera = (yaw: number, pitch: number, distance: number, middle: number, zoom: number) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (x: number, y: number, z: number): Point => {
    const u = x * cy + z * sy, v = z * cy - x * sy, depth = y * sp + v * cp, scale = zoom / (distance - depth);
    return [W / 2 + u * scale, H * middle - (y * cp - v * sp) * scale, scale, depth];
  };
};
const stage = (ctx: Ctx) => {
  ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, W, H);
};
const dot = (ctx: Ctx, x: number, y: number, radius: number, tone: number, alpha: number, warm = 0) => {
  if (alpha < 0.02) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = ink(tone, warm);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
};
const trace = (ctx: Ctx, points: Point[], close = false) => {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  if (close) ctx.closePath();
};
const fill = (ctx: Ctx, style: string | CanvasGradient, alpha: number) => {
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = style;
  ctx.fill();
};
const stroke = (ctx: Ctx, style: string, alpha: number, width: number) => {
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.stroke();
};
// Outline of a rounded rectangle around the origin, from its half sizes.
const rounded = (w: number, h: number, radius: number, steps = 5) =>
  ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).flatMap(([a, b], corner) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const angle = ((corner + i / steps) * Math.PI) / 2;
      return [a * (w - radius) + Math.cos(angle) * radius, b * (h - radius) + Math.sin(angle) * radius] as const;
    }),
  );

/* ---------- Scroll: a page that never ends, rolling over a cylinder ---------- */
// Left, top, right, bottom (the page is 2 wide and repeats every 4), brightness and warmth.
const BLOCKS: [number, number, number, number, number, number][] = [
  [-0.86, 0.1, -0.62, 0.22, 0.75, 0], [0.36, 0.12, 0.86, 0.2, 0.4, 0], [-0.86, 0.46, 0.3, 0.68, 0.9, 0], [-0.86, 0.78, -0.05, 0.86, 0.42, 0],
  [-0.86, 0.98, -0.42, 1.14, 1, 1], [-0.86, 1.38, 0.86, 2.24, -1, 1], [-0.86, 2.46, 0.6, 2.54, 0.42, 0], [-0.86, 2.64, 0.74, 2.72, 0.42, 0],
  [-0.86, 2.82, 0.2, 2.9, 0.42, 0], [-0.86, 3.12, -0.34, 3.74, 0.6, 0], [-0.26, 3.12, 0.26, 3.74, 0.6, 0], [0.34, 3.12, 0.86, 3.74, 0.6, 0],
];
const page = (x: number, down: number) => {
  const y = ((down % 4) + 4) % 4;
  let tone = 0, warm = 0;
  for (const [left, top, right, bottom, bright, w] of BLOCKS) {
    const cover = smooth(Math.min(x - left, right - x, y - top, bottom - y) / 0.03 + 0.5);
    if (!cover) continue;
    // The picture (-1) has light and shade of its own.
    const value = cover * (bright < 0 ? 0.3 + 0.55 * smooth(0.5 + 0.7 * Math.sin(x * 2.1 + y * 3.4) * Math.cos(y * 2.2 - x)) : bright);
    if (value > tone) [tone, warm] = [value, w];
  }
  return [tone, warm] as const;
};
export const drawScroll = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.42 + 0.06 * Math.sin(time * 0.2), 0.42, 5.4, 0.6, 1010);
  const R = 0.66, FLAT = 2.7, ARC = Math.PI * R, STEP = 0.05, gone = time * 0.22, whole = Math.floor(gone / STEP) * STEP;
  const dots: [Point, number, number, number, number][] = [];
  for (let s = -FLAT; s < ARC + FLAT * 0.8; s += STEP) {
    const along = s - (gone - whole), angle = clamp(along / ARC) * Math.PI, ny = Math.cos(angle), nz = Math.sin(angle);
    const y = R * ny, z = along < 0 ? along : along < ARC ? R * nz : ARC - along;
    const lit = clamp(0.42 + 0.5 * ny + 0.42 * nz), fade = smooth((s + FLAT) / 0.9) * (s > ARC ? 0.35 * smooth(ARC + FLAT * 0.8 - s) : 1);
    for (let x = -1; x <= 1.001; x += STEP) {
      const [tone, warm] = page(x, s + whole), lift = tone * 0.05;
      dots.push([project(x, y + ny * lift, z + nz * lift), 0.0071 + 0.0062 * tone, 0.1 + tone * lit * 1.05, fade * (0.1 + 0.12 * lit + tone * (0.15 + 0.8 * lit)), warm]);
    }
  }
  dots.sort((a, b) => a[0][3] - b[0][3]);
  for (const [[x, y, scale], radius, tone, alpha, warm] of dots) dot(ctx, x, y, radius * scale, tone, alpha, warm);
};

/* ---------- Keys: a keyboard that types the address of this site ---------- */
const WORD = "sebastianjf.com", UNIT = 0.3;
const KEYS: [x: number, row: number, width: number, letter: string][] = [
  ...["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"].flatMap((row, y) => [...row].map((letter, i): [number, number, number, string] => [[0.5, 1, 1.25, 1.75][y]! + i, y, 1, letter])),
  [0.5, 1, 0.42, ""], [0.5, 2, 0.67, ""], [0.5, 3, 1.17, ""], [3.6, 4, 5.2, ""], [1.05, 4, 1.15, ""], [2.3, 4, 1.15, ""], [8.9, 4, 1.15, ""], [10.15, 4, 1.15, ""],
];
export const drawKeys = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.38 + 0.05 * Math.sin(time * 0.2), 0.8, 5.5, 0.49, 850);
  const beat = time * 2.6, loop = WORD.length + 7, STEP = 0.043; // seven beats of rest between words
  for (const [x, row, width, letter] of KEYS) {
    let down = 0;
    for (let i = Math.max(0, Math.floor(beat) - 2); i <= beat; i++) {
      if (!letter || WORD[i % loop] !== letter) continue;
      const since = beat - i;
      down = Math.max(down, since < 0.18 ? since / 0.18 : Math.exp((0.18 - since) * 1.7));
    }
    const across = Math.round((width * UNIT - 0.06) / STEP), deep = Math.round((UNIT - 0.06) / STEP), wave = 0.5 + 0.5 * Math.sin(x * 0.55 + row * 0.9 - time * 0.5);
    for (let a = 0; a <= across; a++) for (let b = 0; b <= deep; b++) {
      const sideA = a === 0 || a === across, sideB = b === 0 || b === deep, rim = sideA || sideB;
      if (sideA && sideB) continue; // round corners
      const [px, py, scale] = project((x - 6.6) * UNIT + a * STEP, 0.1 - 0.13 * down, (row - 2) * UNIT * 1.02 + b * STEP);
      dot(ctx, px, py, (0.0104 + 0.004 * down + (rim ? 0.0016 : 0)) * scale, 0.22 + 0.55 * wave * (rim ? 1 : 0.6) + down, (rim ? 0.85 : 0.42) + 0.7 * down, down > 0.12 ? 2 : 0);
    }
    if (down < 0.05) continue;
    const [px, py] = project((x - 6.6 + width / 2) * UNIT, 0, (row - 1.6) * UNIT), light = ctx.createRadialGradient(px, py, 0, px, py, 75);
    light.addColorStop(0, `rgb(240 165 90 / ${(0.26 * down).toFixed(3)})`);
    light.addColorStop(1, "rgb(240 165 90 / 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = light;
    ctx.fillRect(px - 75, py - 75, 150, 150);
  }
};

/* ---------- Sizes: every frame from a phone to a wide screen ---------- */
export const drawSizes = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.52 + 0.1 * Math.sin(time * 0.19), 0.2, 6, 0.51, 740), COUNT = 26, at = 0.5 - 0.62 * Math.cos(time * 0.4);
  for (let i = COUNT - 1; i >= 0; i--) { // from the back to the front
    const k = i / (COUNT - 1), light = bump(k - at, 0.13);
    const points = rounded(mix(0.4, 1.95, k ** 1.25), mix(0.82, 0.98, Math.sin((k * Math.PI) / 2)), mix(0.13, 0.06, k), 6).map(([x, y]) => project(x, y, 1.35 - k * 2.7));
    trace(ctx, points, true);
    fill(ctx, GROUND, 0.1 + 0.2 * light);
    if (light > 0.03) {
      const glass = ctx.createLinearGradient(0, points[0]![1], 0, points[20]![1]);
      glass.addColorStop(0, "rgb(250 206 142 / 0.42)");
      glass.addColorStop(1, "rgb(120 140 175 / 0.03)");
      fill(ctx, glass, light * 0.8);
    }
    stroke(ctx, ink(0.12 + 0.88 * light, light > 0.2 ? 1 : 0), 0.3 + 0.75 * light - 0.1 * k, 1.3 + 0.9 * light);
  }
};

/* ---------- Swatches: a fan of colours that opens and closes ---------- */
const COLORS: RGB[] = [[172, 74, 50], [214, 120, 66], [240, 176, 102], [246, 220, 170], [214, 214, 204], [146, 168, 188], [92, 118, 154], [62, 76, 112]];
export const drawSwatches = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.3 + 0.08 * Math.sin(time * 0.2), 0.34, 6.2, 0.56, 720), COUNT = 15, open = mix(0.045, 0.155, smooth(0.5 - 0.62 * Math.cos(time * 0.42)));
  for (let i = 0; i < COUNT; i++) {
    const angle = ((COUNT - 1) / 2 - i) * open, cos = Math.cos(angle), sin = Math.sin(angle);
    const place = (x: number, y: number) => project(x * cos - y * sin, x * sin + y * cos - 1.35, i * 0.075 - 0.5);
    const u = (i / (COUNT - 1)) * (COLORS.length - 1), n = Math.min(COLORS.length - 2, Math.floor(u)), color = COLORS[n]!.map((v, c) => mix(v, COLORS[n + 1]![c]!, u - n));
    const outline = rounded(0.3, 1.35, 0.07).map(([x, y]) => place(x, y + 1.15));
    trace(ctx, outline, true);
    fill(ctx, GROUND, 0.93);
    for (let row = 0; row < 5; row++) {
      const style = `rgb(${color.map((v) => Math.round(v * (0.42 + 0.145 * row))).join(" ")})`;
      for (let line = 0; line < 9; line++) {
        const y = 0.36 + row * 0.42 + line * 0.041;
        trace(ctx, [place(-0.25, y), place(0.25, y)]);
        stroke(ctx, style, 0.95, 2.1);
      }
    }
    trace(ctx, outline, true);
    stroke(ctx, ink(0.62), 0.55, 1.2);
    const [x, y] = place(0, 0.06);
    dot(ctx, x, y, 2.6, 0.8, 0.9);
  }
};

/* ---------- Motion: the frames of an animation that eases in and out ---------- */
const ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
export const drawMotion = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.34 + 0.08 * Math.sin(time * 0.2), 0.22, 6, 0.62, 700), COUNT = 25, now = (time * 0.24) % 1.35;
  for (let i = 0; i <= 70; i++) {
    const [x, y] = project(-1.75 + i / 20, -0.95, 0.75 - (1.5 * i) / 70);
    dot(ctx, x, y, 1.3, 0.4, 0.35);
  }
  for (let i = 0; i < COUNT; i++) {
    const k = i / (COUNT - 1), u = ease(k), since = now - k, light = since >= 0 ? Math.exp(-since * 5.5) : Math.exp(since * 40);
    const x = -1.75 + 3.5 * u, y = -0.42 + 1.38 * Math.sin(u * Math.PI), z = 0.75 - 1.5 * u, cos = Math.cos(u * Math.PI), sin = -Math.sin(u * Math.PI);
    trace(ctx, rounded(0.4, 0.4, 0.11).map(([a, b]) => project(x + a * cos - b * sin, y + a * sin + b * cos, z)), true);
    fill(ctx, GROUND, 0.35);
    if (light > 0.04) {
      const [ax, ay] = project(x - 0.3, y + 0.4, z), [bx, by] = project(x + 0.3, y - 0.4, z), glass = ctx.createLinearGradient(ax, ay, bx, by);
      glass.addColorStop(0, "rgb(250 214 158 / 0.62)");
      glass.addColorStop(1, "rgb(210 110 60 / 0.16)");
      fill(ctx, glass, light);
    }
    stroke(ctx, ink(0.25 + 0.75 * light, light > 0.25 ? 1 : 0), 0.26 + 0.7 * light, 1.2 + light);
    const [fx, fy] = project(x, -0.95, z);
    dot(ctx, fx, fy, 2.2 + 2 * light, 0.5 + light, 0.6 + 0.4 * light, light > 0.25 ? 2 : 0);
  }
};

/* ---------- Curve: the handles of the pen tool move a whole surface ---------- */
export const drawCurve = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.4 + 0.06 * Math.sin(time * 0.2), 0.5, 5.6, 0.52, 780), COUNT = 34, STEPS = 44;
  const first = 1.25 * Math.sin(time * 0.45), second = 1.25 * Math.sin(time * 0.45 + 2.1), force = (z: number) => 0.55 + 0.45 * Math.cos(z * 1.25);
  ctx.lineJoin = "round";
  for (let i = 0; i < COUNT; i++) {
    const depth = i / (COUNT - 1), z = -1.3 + 2.6 * depth, light = bump(depth - 0.5 - 0.5 * Math.sin(time * 0.38), 0.16);
    trace(ctx, Array.from({ length: STEPS + 1 }, (_, n) => {
      const k = n / STEPS, q = 1 - k;
      return project(1.55 * (k ** 3 - q ** 3) + 1.95 * q * k * (k - q), 3 * q * k * (q * first + k * second) * force(z), z);
    }));
    stroke(ctx, ink(0.12 + 0.3 * depth + 0.6 * light, light > 0.35 ? 1 : 0), 0.2 + 0.3 * depth + 0.5 * light, 1.3 + light);
  }
  for (const [side, pull] of [[-1, first], [1, second]] as const) {
    const anchor = project(side * 1.55, 0, 1.3), handle = project(side * 0.65, pull * force(1.3), 1.3);
    trace(ctx, [anchor, handle]);
    stroke(ctx, ink(1, 2), 0.95, 1.6);
    dot(ctx, handle[0], handle[1], 6, 1, 1, 2);
    ctx.beginPath();
    ctx.rect(anchor[0] - 5, anchor[1] - 5, 10, 10);
    fill(ctx, GROUND, 1);
    stroke(ctx, ink(1), 1, 2);
  }
};

/* ---------- Layers: the same page pulled apart, as in a 3D inspector ---------- */
type Box = readonly [left: number, top: number, right: number, bottom: number];
const cover = (x: number, y: number, [left, top, right, bottom]: Box) => smooth(Math.min(x - left, right - x, y - top, bottom - y) / 0.03 + 0.5);
const LAYERS: { base: number; boxes: [Box, number][] }[] = [
  { base: 0.11, boxes: [] },
  { base: 0, boxes: [[[-0.1, -0.72, 1.3, 0.22], 0.7], ...[0, 1, 2].map((i): [Box, number] => [[-1.3 + i * 0.9, 0.42, -0.5 + i * 0.9, 0.84], 0.45])] },
  { base: 0, boxes: [[[-1.3, -0.7, -0.35, -0.48], 0.9], [[-1.3, -0.32, -0.45, -0.22], 0.6], [[-1.3, -0.12, -0.65, -0.02], 0.6]] },
  { base: 0, boxes: [[[-1.3, 0.1, -0.85, 0.27], 1]] },
];
const CORNERS = [[-1.5, -1], [1.5, -1], [1.5, 1], [-1.5, 1]] as const;
export const drawLayers = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.62 + 0.1 * Math.sin(time * 0.17), 0.52, 5.4, 0.53, 600), STEP = 0.075;
  const open = mix(0.1, 0.62, smooth(0.5 - 0.62 * Math.cos(time * 0.42)));
  const at = (x: number, y: number, i: number) => project(x, (i - 1.5) * open, y);
  LAYERS.forEach(({ base, boxes }, i) => {
    if (i) for (const [a, b] of CORNERS) {
      trace(ctx, [at(a, b, i - 1), at(a, b, i)]);
      stroke(ctx, ink(0.5), 0.16, 1.2);
    }
    trace(ctx, CORNERS.map(([a, b]) => at(a, b, i)), true);
    fill(ctx, GROUND, 0.3);
    stroke(ctx, ink(0.25 + 0.22 * i), 0.22 + 0.1 * i, 1.2);
    for (let y = -0.94; y < 1; y += STEP) for (let x = -1.44; x < 1.47; x += STEP) {
      const value = Math.max(0, ...boxes.map(([box, bright]) => cover(x, y, box) * bright));
      const [px, py, scale] = at(x, y, i);
      dot(ctx, px, py, (0.017 + 0.016 * value) * scale, 0.12 + value * 0.95, base + (i ? 0.05 : 0.12) + value * 0.85, i === 3 || (i === 1 && y < 0.3) ? 1 : 0);
    }
  });
};

/* ---------- Carousel: cards in a ring that light up as they pass in front ---------- */
export const drawCarousel = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(0, 0.3, 6.2, 0.52, 820), COUNT = 11, LINES = 26, RING = 1.72;
  const cards = Array.from({ length: COUNT }, (_, i) => ({ i, angle: (i / COUNT) * TAU + time * 0.16 })).sort((a, b) => Math.cos(a.angle) - Math.cos(b.angle));
  for (const { i, angle } of cards) {
    const sin = Math.sin(angle), cos = Math.cos(angle), light = smooth((cos + 0.15) / 1.15);
    const at = (u: number, v: number) => project(sin * RING + u * 0.46 * cos, v * 0.64 + 0.05 * Math.sin(time * 0.5 + i), cos * RING - u * 0.46 * sin);
    trace(ctx, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], true);
    fill(ctx, GROUND, 0.84);
    for (let k = 0; k <= LINES; k++) {
      const v = 1 - (2 * k) / LINES, picture = k < 15, edge = k === 0 || k === LINES;
      // Under the picture: a title and two lines of text.
      const reach = picture || edge ? 1 : k < 18 ? 0 : k < 20 ? 0.45 : k < 22 ? 0.7 : k < 24 ? 0.1 : 0;
      if (!reach) continue;
      const shade = picture ? 0.5 + 0.5 * Math.sin(k * 0.42 - time * 0.7 + i * 1.7) : 0.35;
      trace(ctx, [at(edge ? -1 : -0.86, v), at(edge ? 1 : reach * 0.86, v)]);
      stroke(ctx, ink((0.15 + 0.85 * light) * (picture ? shade : 0.8), picture && i % 3 === 0 ? 2 : picture && i % 3 === 1 ? 1 : 0), edge ? 0.25 + 0.6 * light : (0.1 + 0.75 * light * shade) * (picture ? 1 : 0.8), (picture ? 2.1 : 2.6) * at(0, 0)[2] * 0.0042);
    }
    for (const side of [-1, 1]) {
      trace(ctx, [at(side, -1), at(side, 1)]);
      stroke(ctx, ink(0.2 + 0.7 * light), 0.16 + 0.6 * light, 1.3);
    }
  }
};

/* ---------- Text: a paragraph that reflows as the page changes width ---------- */
let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Each word eases towards its place, so it remembers where it is and when it was last drawn.
const words = Array.from({ length: 150 }, (_, i) => ({ length: 0.09 + random() * 0.24, link: i % 17 === 9 || i % 17 === 10, x: NaN, y: NaN }));
let drawnAt = -1;
export const drawText = (ctx: Ctx, time: number) => {
  stage(ctx);
  const width = mix(1.15, 2.75, smooth(0.5 - 0.6 * Math.cos(time * 0.45)));
  const project = camera(-0.36 + 0.05 * Math.sin(time * 0.2), 0.74, 5.6, 0.5, 760);
  const step = drawnAt < 0 || Math.abs(time - drawnAt) > 0.5 ? 1 : 1 - Math.exp(-(time - drawnAt) * 5);
  drawnAt = time;
  let next = 0, row = 0;
  for (const word of words) {
    if (next + word.length > width) [next, row] = [0, row + 1];
    const tx = next - width / 2, ty = row;
    next += word.length + 0.075;
    word.x = Number.isNaN(word.x) ? tx : mix(word.x, tx, step);
    word.y = Number.isNaN(word.y) ? ty : mix(word.y, ty, step);
    const z = -1.5 + word.y * 0.205, move = clamp(Math.hypot(tx - word.x, ty - word.y) * 1.6), fade = smooth((1.75 - z) / 0.5);
    const wave = 0.5 + 0.5 * Math.sin(word.x * 1.3 - word.y * 0.5 + time * 0.5);
    for (let u = 0; u <= word.length + 0.001; u += 0.036) for (const v of [-0.036, 0, 0.036]) {
      const [px, py, scale] = project(word.x + u, 0.3 * Math.sin(move * Math.PI), z + v);
      dot(ctx, px, py, (0.0105 + 0.0039 * move) * scale, word.link ? 1 : 0.32 + 0.45 * wave + 0.3 * move, fade * (word.link ? 0.95 : 0.45 + 0.35 * wave), word.link ? 2 : 0);
    }
  }
  for (const side of [-1, 1]) {
    trace(ctx, [project(side * (width / 2 + 0.1), 0, -1.62), project(side * (width / 2 + 0.1), 0, 1.6)]);
    stroke(ctx, ink(0.6, 1), 0.42, 1.4);
  }
};

/* ---------- Columns: the blocks of a page finding their place on a grid of twelve ---------- */
// First column, columns wide, top and height of each block, in three layouts.
const GRIDS = [
  [[0, 12, 0, 3], [0, 4, 3.3, 3], [4, 4, 3.3, 3], [8, 4, 3.3, 3], [0, 7, 6.6, 2], [7, 5, 6.6, 2]],
  [[0, 5, 0, 5.2], [5, 7, 0, 2.45], [5, 7, 2.75, 2.45], [0, 3, 5.5, 3.1], [3, 3, 5.5, 3.1], [6, 6, 5.5, 3.1]],
  [[3, 6, 0, 1.6], [0, 8, 1.9, 4.2], [8, 4, 1.9, 2], [8, 4, 4.2, 1.9], [0, 4, 6.4, 2.2], [4, 8, 6.4, 2.2]],
];
const BRIGHT = [0.85, 0.6, 0.45, 0.45, 0.7, 0.5];
export const drawColumns = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.46 + 0.06 * Math.sin(time * 0.2), 0.74, 5.8, 0.5, 790), U = 0.262, HOLD = 5;
  const turn = Math.floor(time / HOLD), from = GRIDS[turn % 3]!, to = GRIDS[(turn + 1) % 3]!;
  for (let column = 0; column < 12; column++) {
    const left = (column - 6) * U + 0.022, right = left + U - 0.044;
    trace(ctx, [project(left, 0, -1.4), project(right, 0, -1.4), project(right, 0, 1.4), project(left, 0, 1.4)], true);
    fill(ctx, ink(0.7, 2), 0.07);
    stroke(ctx, ink(0.5, 2), 0.26, 1);
  }
  from.forEach((block, i) => {
    const moved = smooth((time - turn * HOLD - 2.6 - i * 0.13) / 1.3), lift = Math.sin(moved * Math.PI), up = 0.05 + 0.34 * lift;
    const [first, span, top, tall] = block.map((v, n) => mix(v, to[i]![n]!, moved)) as [number, number, number, number];
    const left = (first - 6) * U + 0.022, right = (first + span - 6) * U - 0.022, near = -1.28 + top * 0.295, far = near + tall * 0.295;
    const warm = i === 1 || i === 4 ? 1 : 0;
    const edge = [project(left, up, near), project(right, up, near), project(right, up, far), project(left, up, far)];
    trace(ctx, edge, true);
    fill(ctx, GROUND, 0.8);
    const across = Math.max(2, Math.round((right - left) / 0.062)), deep = Math.max(2, Math.round((far - near) / 0.062));
    for (let a = 0; a <= across; a++) for (let b = 0; b <= deep; b++) {
      const [px, py, scale] = project(mix(left, right, a / across), up, mix(near, far, b / deep));
      const tone = BRIGHT[i]! * (0.62 + 0.38 * Math.sin(a * 0.22 + b * 0.3 - time * 0.6 + i));
      dot(ctx, px, py, (0.0078 + 0.0039 * tone) * scale, tone + 0.1, 0.3 + 0.65 * tone, warm);
    }
    trace(ctx, edge, true);
    stroke(ctx, ink(0.8, warm), 0.35 + 0.5 * lift, 1.3);
  });
};

/* ---------- Elevation: a card rising and falling over its shadow ---------- */
// Signed distance to a rounded rectangle around the origin.
const outside = (x: number, y: number, w: number, h: number, radius: number) => {
  const a = Math.abs(x) - w + radius, b = Math.abs(y) - h + radius;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - radius;
};
export const drawElevation = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.52 + 0.06 * Math.sin(time * 0.2), 0.62, 5.8, 0.58, 800), raised = smooth(0.5 - 0.62 * Math.cos(time * 0.5));
  const height = mix(0.1, 1, raised), blur = 0.05 + 0.42 * raised;
  for (let z = -1.76; z < 1.8; z += 0.088) for (let x = -2.1; x < 2.12; x += 0.088) {
    const shadow = smooth(0.5 + outside(x - 0.22 * height, z - 0.16 * height, 0.92, 0.62, 0.16) / (2 * blur));
    const fade = smooth(Math.min((2.1 - Math.abs(x)) / 0.7, (1.76 - Math.abs(z)) / 0.6)), light = Math.exp(-((x + 1.1) ** 2 + (z + 0.9) ** 2) * 0.35);
    const [px, py, scale] = project(x, 0, z);
    dot(ctx, px, py, (0.004 + 0.008 * shadow) * scale, 0.1 + 0.62 * light * shadow, fade * (0.05 + shadow * (0.32 + 0.55 * light)));
  }
  const card = rounded(0.92, 0.62, 0.16, 8);
  for (const thick of [-0.045, 0]) {
    trace(ctx, card.map(([a, c]) => project(a, height + thick, c)), true);
    fill(ctx, "#191817", 0.94);
    stroke(ctx, ink(thick ? 0.4 : 0.95, 1), thick ? 0.4 : 0.9, 1.5);
  }
  for (let z = -0.54; z < 0.56; z += 0.058) for (let x = -0.84; x < 0.86; x += 0.058) {
    if (outside(x, z, 0.86, 0.56, 0.12) > 0) continue;
    const picture = z < 0.12, line = z > 0.2 && ((z < 0.29 && x < 0.35) || (z > 0.36 && z < 0.45 && x < -0.05));
    const tone = picture ? 0.45 + 0.5 * Math.sin(x * 2.2 + z * 3 + time * 0.4) * Math.cos(z * 2 - x) : line ? 0.9 : 0;
    const [px, py, scale] = project(x, height, z);
    dot(ctx, px, py, (0.0068 + 0.0044 * tone) * scale, 0.15 + tone * 0.9, 0.22 + 0.75 * Math.max(0, tone), picture ? 1 : 0);
  }
};

/* ---------- Corners: a wave that rounds squares into circles and back ---------- */
export const drawCorners = (ctx: Ctx, time: number) => {
  stage(ctx);
  const project = camera(-0.44 + 0.06 * Math.sin(time * 0.2), 0.78, 5.8, 0.5, 830);
  for (let row = 0; row < 5; row++) for (let column = 0; column < 7; column++) {
    const x = (column - 3) * 0.5, z = (row - 2) * 0.5, round = smooth(0.5 + 0.75 * Math.sin(x * 1.15 + z * 1.5 - time * 0.85));
    for (let ring = 0; ring < 5; ring++) {
      const size = 0.205 * (1 - ring * 0.19);
      trace(ctx, rounded(size, size, size * round, 7).map(([a, b]) => project(x + a, 0.02 + round * 0.2, z + b)), true);
      if (!ring) fill(ctx, GROUND, 0.9);
      stroke(ctx, ink(0.22 + 0.75 * round - ring * 0.05, round > 0.5 ? 1 : 0), (0.34 + 0.62 * round) * (1 - ring * 0.12), 1.25 + 0.5 * round);
    }
  }
};
