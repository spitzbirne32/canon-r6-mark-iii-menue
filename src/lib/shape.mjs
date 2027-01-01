// Gehäuseform als Abstandsfunktion: negativ innen, positiv außen, in Millimetern.
// Achsen: x nach rechts von vorn gesehen (der Griff liegt bei -x), y nach oben ab Gehäuseboden, z nach vorn zum Objektiv.
// Außenmaße nach dem Handbuch (138,4 x 98,4 x 88,4 mm). Die Umrisse sind von Hand nachgezeichnet, kein Bauplan.

// Ausgemessen wird in Blattkoordinaten je Ansicht, Ursprung oben links; hier die Umrechnung
const HEIGHT = 98.4, SQUASH = 0.97;
export const up = Y => HEIGHT - Y * SQUASH;
const front = ([X, Y]) => [X - 69.2, up(Y)];
const rear = ([X, Y]) => [69.2 - X, up(Y)];
const above = ([X, D]) => [69.2 - X, 49.5 - D];
const side = ([B, Y]) => [B - 38.9, up(Y)];
export const fromFront = (X, Y) => front([X, Y]);
export const fromRear = (X, Y) => rear([X, Y]);
export const fromAbove = (X, D) => above([X, D]);

// Umriss mit gerundeten Ecken: Jede Ecke wird durch einen Bogen mit höchstens r Abstand zur Ecke ersetzt. Ein dritter Wert am Punkt gilt nur für ihn.
export function rounded(points, round) {
  const n = points.length, out = [];
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], r = p[2] ?? round;
    if (!r) { out.push([p[0], p[1]]); return; }
    const cut = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(r, l * 0.45) / l; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    const s = cut(a), e = cut(b);
    for (const t of [0, 1 / 3, 2 / 3, 1]) out.push([0, 1].map(k => (1 - t) ** 2 * s[k] + 2 * t * (1 - t) * p[k] + t * t * e[k]));
  });
  return out;
}
export const outline = (points, round = 0) => raster(Float64Array.from(rounded(points, round).flat()));

// Der Abstand zum Umriss wird einmal auf ein Raster gelegt und danach nur noch abgelesen; das ist rund 30-mal schneller
const CELL = 0.8, MARGIN = 14;
function raster(v) {
  const xs = v.filter((_, i) => i % 2 === 0), ys = v.filter((_, i) => i % 2), x0 = Math.min(...xs) - MARGIN, y0 = Math.min(...ys) - MARGIN;
  const w = Math.ceil((Math.max(...xs) + MARGIN - x0) / CELL) + 1, h = Math.ceil((Math.max(...ys) + MARGIN - y0) / CELL) + 1;
  const grid = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[i + j * w] = measure(v, x0 + i * CELL, y0 + j * CELL);
  return { grid, w, h, x0, y0 };
}

// Abstand zum Umriss, innen negativ
export function polygon({ grid, w, h, x0, y0 }, x, y) {
  const u = (x - x0) / CELL, t = (y - y0) / CELL;
  const cu = u < 0 ? 0 : u > w - 1.001 ? w - 1.001 : u, ct = t < 0 ? 0 : t > h - 1.001 ? h - 1.001 : t;
  const i = cu | 0, j = ct | 0, fu = cu - i, ft = ct - j, n = i + j * w;
  const d = (grid[n] * (1 - fu) + grid[n + 1] * fu) * (1 - ft) + (grid[n + w] * (1 - fu) + grid[n + w + 1] * fu) * ft;
  return cu === u && ct === t ? d : Math.max(d, Math.hypot(u - cu, t - ct) * CELL);
}

function measure(v, x, y) {
  let best = Infinity, inside = false;
  for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) {
    const ex = v[j] - v[i], ey = v[j + 1] - v[i + 1], wx = x - v[i], wy = y - v[i + 1];
    const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    const dx = wx - ex * t, dy = wy - ey * t, d = dx * dx + dy * dy;
    if (d < best) best = d;
    if ((v[i + 1] > y) !== (v[j + 1] > y) && x < (ex * (y - v[i + 1])) / ey + v[i]) inside = !inside;
  }
  return inside ? -Math.sqrt(best) : Math.sqrt(best);
}

// Schnitt und Vereinigung mit Rundung r an der Kante
const cut = (a, b, r) => { const u = Math.max(r + a, 0), v = Math.max(r + b, 0); return Math.min(-r, Math.max(a, b)) + Math.sqrt(u * u + v * v); };
const join = (a, b, r) => { const u = Math.max(r - a, 0), v = Math.max(r - b, 0); return Math.max(r, Math.min(a, b)) - Math.sqrt(u * u + v * v); };
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const slab = (v, a, b) => Math.max(a - v, v - b);

const BODY_XY = outline([[0.3, 36], [1.4, 28.5], [6, 22.6], [14, 21.4], [60, 20], [113, 17.6], [130, 20.4], [136, 25], [138.4, 33], [138.4, 94], [133, 100.4], [7, 100.4], [0.3, 94]].map(front), 4);
const BODY_XZ = outline([[0, 33], [2.6, 27.6], [12, 26.4], [24, 27.4], [84, 28.6], [96, 32], [110, 36], [137.6, 36], [138.4, 48], [137.6, 61], [134.6, 68], [128, 72.4], [118, 73.2], [110, 71.8], [4.5, 71.8], [0.3, 67]].map(above), 5);
const BODY_ZY = outline([[14.8, 100.6], [16.6, 98], [16.6, 46], [16.2, 38], [17.8, 31], [21.6, 24.6], [27, 20], [36, 15], [62.5, 15], [62.5, 100.6]].map(side), 4);
const GRIP_XY = outline([[0, 33], [1.6, 27.6], [6.4, 20.4], [13, 16.4], [22, 15.2], [33.5, 15.2], [38.4, 17], [41.4, 21.4], [42, 30], [37, 35.6], [33, 42], [32, 60], [32.4, 97], [29.4, 101.4], [5, 101.4], [0.8, 97.4]].map(front), 5);
const GRIP_ZY = outline([[88.4, 31.6], [87.9, 28.4], [85.4, 25], [78.2, 16.8], [75, 15.2], [56, 15.4], [50, 19.6], [40, 21], [34, 40], [34, 101.4], [88.4, 101.4]].map(side), 3);
const HEAD_XZ = outline([[138.4, 44], [137.6, 29], [135.2, 19.6], [130.8, 11], [124.4, 4.2], [116, 0.6], [110, 0], [105.2, 1.6], [102.4, 6], [100, 16], [98.2, 25], [95, 33], [95, 56], [138.4, 56]].map(above), 6);
const GRIP_XZ = outline([[138.4, 44], [137.4, 30], [134.4, 17.6], [128.6, 7], [121, 0.8], [114, 0.4], [109, 4], [106.6, 12], [106, 26], [104, 34], [104, 56], [138.4, 56]].map(above), 8);
const HUMP_XY = outline([[58, 26], [64.5, 17.2], [69.6, 9.6], [73.4, 4.2], [77, 2.5], [88, 2.1], [100, 2.5], [103.8, 4.4], [107.6, 9.6], [112.6, 16], [118, 21], [121, 30], [121, 48], [58, 48]].map(front), 4);
const HUMP_ZY = outline([[6.6, 7.6], [20, 7.2], [27, 5.2], [33, 3.4], [45, 2.4], [54, 3.6], [58.8, 5], [61.4, 9], [64.8, 14.6], [67.6, 20.6], [67.6, 48], [6.6, 48]].map(side), 3);
const HUMP_XZ = outline([[13, 34], [18, 28], [27, 24.4], [38, 21.2], [64, 21.2], [74, 24.2], [82, 28.4], [86, 34], [84, 50], [75, 62], [73.6, 72], [73.6, 82], [28.8, 82], [28.8, 72], [27, 62], [15, 50]].map(above), 4);
const EYE_XY = outline([[37, 7], [65.5, 7], [71.4, 13], [74, 21], [74, 30], [69.4, 38.4], [34, 38.4], [28.8, 30], [28.8, 21], [31.4, 13]].map(rear), 5);
const CUP_XY = outline([[40, 11.4], [62.4, 11.4], [64.2, 13.4], [64.2, 36.4], [38.2, 36.4], [38.2, 13.4]].map(rear), 2);

// Mulde für den Mittelfinger: wie weit die Vorderkante des Griffs in dieser Höhe hinter der Griffnase liegt
const notch = y => { const Y = (HEIGHT - y) / SQUASH, t = (Y - 44) / (Y < 44 ? 7.5 : 12); return 4.8 * Math.exp(-t * t) + 2.2 * smooth(33, 60, Y); };

export const MOUNT = { x: 88 - 69.2, y: up(56.4), z: 49.5 - 20.8, r: 34.2, inner: 26 };
const COLLAR = { at: above([107.6, 33.6]), top: up(15.4) };
const STICK = rear([88.8, 32.7]), THUMB = [...rear([126, 48]), 49.5 - 68.6];

function bare(x, y, z) {
  // An den Seiten liegen beide Umrisse aufeinander, dort nimmt die Rundung 1 mm weg. Die Streckung gleicht das aus.
  const main = cut(cut(polygon(BODY_XY, x * 0.985, y), polygon(BODY_XZ, x * 0.985, z), 3.5), polygon(BODY_ZY, z, y), 3);
  let d = main;
  if (x < -18) {
    // Oben der Kopf mit dem Auslöser, ab der Mulde der schlankere Griff
    const t = smooth(up(41), up(29), y);
    const across = t >= 1 ? polygon(HEAD_XZ, x, z + notch(y)) : t <= 0 ? polygon(GRIP_XZ, x, z + notch(y)) : mix(polygon(GRIP_XZ, x, z + notch(y)), polygon(HEAD_XZ, x, z + notch(y)), t);
    d = join(d, cut(cut(polygon(GRIP_XY, x, y), z > 30 ? across - 1.7 * smooth(30, 47, z) : across, 4), polygon(GRIP_ZY, z - 1.7 * smooth(30, 47, z), y), 4), 5);
    // Kragen um die rote Taste
    d = join(d, cut(Math.hypot(x - COLLAR.at[0], z - COLLAR.at[1]) - 5.7, slab(y, COLLAR.top - 8, COLLAR.top), 0.8), 1.6);
    // Daumenauflage
    if (z < 0) d = join(d, (Math.hypot((x - THUMB[0]) / 11, (y - THUMB[1]) / 17, (z - THUMB[2]) / 7.4) - 1) * 7.4, 4);
  }
  if (x > -32 && y > 30) {
    const hump = cut(cut(polygon(HUMP_XY, x, y), polygon(HUMP_ZY, z, y), 4), polygon(HUMP_XZ, x, z), 4);
    d = join(d, hump, 6);
    if (z < 0) d = join(d, cut(polygon(EYE_XY, x, y), slab(z, 49.5 - 82, 0), 1.6), 3);
  }
  if (z < 0) d = join(d, cut(Math.hypot(x - STICK[0], y - STICK[1]) - 7.6, slab(z, 49.5 - 73, 0), 1.4), 2);
  return d;
}

export function body(x, y, z) {
  let d = bare(x, y, z);
  // Bajonett: Sockel davor, Lichtschacht hinein
  if (z > 0) {
    const r = Math.hypot(x - MOUNT.x, y - MOUNT.y);
    d = join(d, cut(r - MOUNT.r - 0.8, slab(z, 0, MOUNT.z - 1.4), 1), 3);
    d = Math.max(d, -cut(r - MOUNT.inner, -(z - (49.5 - 41)), 1));
  }
  // Durchblick durch den Sucher
  if (z < -20 && y > 55) d = Math.max(d, -cut(polygon(CUP_XY, x, y), z - (49.5 - 79.6), 1));
  return d;
}

// Augenmuschel aus Gummi, an den Seiten weiter nach hinten gezogen
export function cup(x, y, z) {
  const mid = rear([51.4, 24]), bow = ((x - mid[0]) / 22) ** 2 * 1.9 + Math.max(0, (y - mid[1]) / 15) * 0.8;
  const shell = cut(polygon(EYE_XY, x, y) + 0.2, slab(z, 49.5 - 86.4 - bow, 49.5 - 81.4), 1.7);
  const waist = polygon(EYE_XY, x, y) + 2.4, groove = Math.max(-waist, Math.abs(z - (49.5 - 83.2)) - 0.7);
  return Math.max(shell, -cut(polygon(CUP_XY, x, y) - 0.6, z - (49.5 - 80), 1), -groove);
}

// Aufbauten, die Tasten verdecken können
const cylinder = (x, y, z, c) => cut(Math.hypot(x - c.x, z - c.z) - c.r, slab(y, c.from, c.to), 0.3);
const drum = ([X, D], r, from, to) => { const [x, z] = above([X, D]); return { x, z, r, from: up(from), to: up(to) }; };
export const DRUMS = {
  mode: drum([87.8, 47.8], 10.8, 19.6, 12.6),
  dial2: drum([112, 57.4], 9.3, 21.6, 15.8),
  switch: drum([18, 59], 6, 20.4, 17.2),
};
// Hauptwahlrad: liegt quer im Griffkopf, nur der obere Rand schaut heraus
const MAIN_AT = above([119, 22]);
export const MAIN = { x: MAIN_AT[0], y: up(12.6) - 9.4, z: MAIN_AT[1], r: 9.4, half: 2.1 };
export const SHOE = { x: 69.2 - 50.3, from: 49.5 - 72, to: 49.5 - 45.4, half: 10.5, top: HEIGHT };

export function solid(x, y, z) {
  let d = Math.min(body(x, y, z), z < -28 ? cup(x, y, z) : Infinity);
  if (y > 70) {
    d = Math.min(d, Math.max(Math.hypot(y - MAIN.y, z - MAIN.z) - MAIN.r, Math.abs(x - MAIN.x) - MAIN.half * 2));
    for (const c of Object.values(DRUMS)) d = Math.min(d, cylinder(x, y, z, c));
    d = Math.min(d, Math.max(Math.abs(x - SHOE.x) - SHOE.half, slab(z, SHOE.from, SHOE.to), slab(y, 80, SHOE.top)));
  }
  return d;
}

export function normal(f, x, y, z, e = 0.05) {
  // Vier Proben an den Ecken eines Tetraeders statt sechs entlang der Achsen
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
  const g = [a - b - c + d, c + d - a - b, b + d - a - c];
  const l = Math.hypot(...g) || 1;
  return g.map(v => v / l);
}

// Erster Treffer auf dem Weg von p in Richtung dir, sonst null. Der Faktor gleicht aus, dass die Mulde die Abstände leicht überschätzt.
export function march(f, p, dir, far) {
  for (let t = 0; t < far;) {
    const q = p.map((v, i) => v + dir[i] * t), d = f(...q);
    if (d < 0.02) return { t, at: q };
    t += Math.max(d * 0.7, 0.02);
  }
  return null;
}
