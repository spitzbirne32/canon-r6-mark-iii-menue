// Zieht über die Nullfläche einer Abstandsfunktion ein Netz (Surface Nets): ein Punkt je Zelle, durch die die Fläche geht.
import { normal } from './shape.mjs';

const BLOCK = 4;

export function surfaceNet(f, [low, high], step) {
  const size = low.map((v, i) => Math.ceil((high[i] - v) / step / BLOCK) * BLOCK + 1);
  const [nx, ny, nz] = size, at = (i, j, k) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz).fill(NaN), blocks = [];
  // Blöcke weit weg von der Oberfläche überspringen
  const reach = (Math.sqrt(3) / 2) * BLOCK * step * 1.6;
  for (let k = 0; k < nz - 1; k += BLOCK) for (let j = 0; j < ny - 1; j += BLOCK) for (let i = 0; i < nx - 1; i += BLOCK) {
    const c = (BLOCK * step) / 2;
    if (Math.abs(f(low[0] + i * step + c, low[1] + j * step + c, low[2] + k * step + c)) > reach) continue;
    blocks.push([i, j, k]);
    for (let c2 = k; c2 <= k + BLOCK; c2++) for (let b = j; b <= j + BLOCK; b++) for (let a = i; a <= i + BLOCK; a++) {
      const n = at(a, b, c2);
      if (Number.isNaN(field[n])) field[n] = f(low[0] + a * step, low[1] + b * step, low[2] + c2 * step);
    }
  }
  const points = [], index = [], cell = new Map();
  // Richtung der Fläche in einer Zelle aus ihren acht Ecken
  const slope = (i, j, k) => {
    const g = [0, 0, 0];
    for (let c = 0; c < 8; c++) { const o = [c & 1, (c >> 1) & 1, c >> 2], v = field[at(i + o[0], j + o[1], k + o[2])]; for (let m = 0; m < 3; m++) g[m] += o[m] ? v : -v; }
    const l = Math.hypot(...g) || 1;
    return g.map(v => v / l);
  };
  const edges = [];
  for (let axis = 0; axis < 3; axis++) for (const u of [0, 1]) for (const v of [0, 1]) {
    const a = [0, 0, 0]; a[(axis + 1) % 3] = u; a[(axis + 2) % 3] = v;
    const b = [...a]; b[axis] = 1;
    edges.push([a, b, axis]);
  }
  for (const [bi, bj, bk] of blocks) for (let k = bk; k < bk + BLOCK; k++) for (let j = bj; j < bj + BLOCK; j++) for (let i = bi; i < bi + BLOCK; i++) {
    let n = 0, x = 0, y = 0, z = 0;
    for (const [a, b, axis] of edges) {
      const p = field[at(i + a[0], j + a[1], k + a[2])], q = field[at(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q);
      n++; x += a[0] + (axis === 0 ? t : 0); y += a[1] + (axis === 1 ? t : 0); z += a[2] + (axis === 2 ? t : 0);
    }
    if (!n) continue;
    let q = [low[0] + (i + x / n) * step, low[1] + (j + y / n) * step, low[2] + (k + z / n) * step];
    // Auf die wahre Fläche schieben, sonst wirken Rundungen kantig
    const g = slope(i, j, k), d = Math.max(-step, Math.min(step, f(...q)));
    q = q.map((v, m) => v - g[m] * d);
    cell.set(at(i, j, k), points.length);
    points.push(q);
  }
  // Jede Gitterkante, an der das Vorzeichen wechselt, verbindet die vier Zellen um sie herum
  const steps = [1, nx, nx * ny];
  for (const n of cell.keys()) for (let axis = 0; axis < 3; axis++) {
    const p = field[n], q = field[n + steps[axis]];
    if (p < 0 === q < 0) continue;
    const du = steps[(axis + 1) % 3], dv = steps[(axis + 2) % 3];
    const quad = [n, n - du, n - du - dv, n - dv].map(c => cell.get(c));
    if (quad.some(c => c === undefined)) continue;
    const [a, b, c, d] = p < 0 ? quad : [...quad].reverse();
    index.push(a, b, c, a, c, d);
  }
  const position = new Float32Array(points.length * 3), normals = new Float32Array(points.length * 3);
  points.forEach((q, i) => { position.set(q, i * 3); normals.set(normal(f, ...q, step * 0.4), i * 3); });
  return { position, normal: normals, index: Uint32Array.from(index) };
}
