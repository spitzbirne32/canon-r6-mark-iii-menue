// Blick auf das Modell: Standort, Projektion, Sichtbarkeit der Tasten und Platz für die Beschriftung. Läuft ohne Browser.
import { solid, march } from './shape.mjs';
import { SPOTS } from './keyspots.mjs';

export const CENTER = [0, 47, 5];
export const FOV = 20;
export const VIEWS = {
  front: { name: 'Vorn', yaw: -0.32, pitch: 0.24 },
  back: { name: 'Hinten', yaw: Math.PI + 0.12, pitch: 0.12 },
  top: { name: 'Oben', yaw: Math.PI, pitch: 1.4 },
  grip: { name: 'Griffseite', yaw: -Math.PI / 2 - 0.25, pitch: 0.3 },
  ports: { name: 'Anschlussseite', yaw: Math.PI / 2 + 0.25, pitch: 0.3 },
};
export const PITCH = [-1.2, 1.45];

// yaw 0 blickt von vorn auf das Objektiv, positive Winkel gehen zur Anschlussseite; pitch hebt den Blick nach oben
export const eyeAt = ({ yaw, pitch }, distance) => [
  CENTER[0] + Math.sin(yaw) * Math.cos(pitch) * distance, CENTER[1] + Math.sin(pitch) * distance, CENTER[2] + Math.cos(yaw) * Math.cos(pitch) * distance,
];

// Nächster gleichwertiger Winkel, damit ein Knopfdruck nie die lange Runde dreht
export const nearest = (from, to) => to + Math.round((from - to) / (2 * Math.PI)) * 2 * Math.PI;

// ---- Beschriftung: Größen je nach Platz ----
const GAP = 4, EDGE = 4;
const SIZES = [
  { kind: 'full', w: 190, h: 36, from: 780 },   // Name und was die Taste macht
  { kind: 'name', w: 190, h: 24, from: 620 },   // nur der Name
  { kind: 'number', w: 32, h: 32, from: 0 },    // Nummer aus der Liste
  { kind: 'number', w: 26, h: 24, from: 0 },
];
const room = (h, size) => Math.floor((h - 2 * EDGE + GAP) / (size.h + GAP));
export const sizeFor = ({ w, h }, count) => {
  const fitting = SIZES.filter(s => w >= s.from);
  return fitting.find(s => count <= 2 * room(h, s)) ?? fitting.at(-1);
};

// Bildpunkte je Millimeter: Die Kamera soll zwischen die beiden Spalten der Beschriftung passen
export const scaleFor = ({ w, h }) => Math.min((w - 2 * SIZES.find(s => w >= s.from).w - 24) / 152, (h - 24) / 122);

export function lens(view, { w, h, scale = scaleFor({ w, h }) }) {
  const reach = h / scale / 2 / Math.tan((FOV * Math.PI) / 360), eye = eyeAt(view, reach);
  const { yaw, pitch } = view, focal = reach * scale;
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], rise = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
  const back = eye.map((v, i) => (v - CENTER[i]) / reach), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { eye, reach, scale, project: p => { const q = p.map((v, i) => v - CENTER[i]), depth = reach - dot(q, back); return [w / 2 + (dot(q, right) * focal) / depth, h / 2 - (dot(q, rise) * focal) / depth]; } };
}

// Der Zielpunkt der Taste, der dem Betrachter am besten zugewandt und nicht verdeckt ist, sonst null
const FACING = 0.34;
export function seen(id, eye) {
  const open = SPOTS[id].tips.map(({ at, dir }) => {
    const way = eye.map((v, i) => v - at[i]), far = Math.hypot(...way), to = way.map(v => v / far);
    return { at, to, turn: to[0] * dir[0] + to[1] * dir[1] + to[2] * dir[2] };
  }).filter(t => t.turn > FACING).sort((a, b) => b.turn - a.turn);
  const free = open.find(({ at, to }) => !march(solid, at.map((v, i) => v + to[i] * 0.4), to, 200));
  return free ? { at: free.at, inset: SPOTS[id].inset * free.turn } : null;
}

const cross = (a, b) => {
  const turn = ([px, py], [qx, qy], [rx, ry]) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return turn(a[0], a[1], b[0]) !== turn(a[0], a[1], b[1]) && turn(b[0], b[1], a[0]) !== turn(b[0], b[1], a[1]);
};

// Ende der Linie, um inset Bildpunkte vor dem Ziel
const short = (from, { at, inset = 0 }) => { const far = Math.hypot(from[0] - at[0], from[1] - at[1]) || 1; return at.map((v, i) => v + ((from[i] - v) / far) * Math.min(inset, far)); };

// Verteilt die Beschriftungen auf eine linke und eine rechte Spalte, jede möglichst auf Höhe ihrer Taste.
export function layout(items, { w, h }) {
  const size = sizeFor({ w, h }, items.length), most = room(h, size), pitch = size.h + GAP;
  const sorted = [...items].sort((a, b) => a.at[0] - b.at[0]);
  let split = sorted.findIndex(i => i.at[0] >= w / 2);
  if (split < 0) split = sorted.length;
  split = Math.min(Math.max(split, sorted.length - most), most);
  const column = (group, left) => {
    const list = group.sort((a, b) => a.at[1] - b.at[1]), n = list.length, x = left ? EDGE : w - EDGE - size.w, edge = left ? x + size.w : x;
    // Benachbarte Wünsche, die sich drängen, teilen sich einen Block um ihren Mittelwert
    const blocks = [];
    list.forEach((item, i) => {
      blocks.push({ sum: item.at[1] - i * pitch, n: 1 });
      while (blocks.length > 1 && blocks.at(-2).sum / blocks.at(-2).n >= blocks.at(-1).sum / blocks.at(-1).n) { const b = blocks.pop(); blocks.at(-1).sum += b.sum; blocks.at(-1).n += b.n; }
    });
    const low = EDGE + size.h / 2, high = h - EDGE - size.h / 2 - (n - 1) * pitch;
    const slots = blocks.flatMap(b => Array(b.n).fill(b.sum / b.n)).map((y, i) => Math.max(low, Math.min(high, y)) + i * pitch);
    // Kreuzen sich zwei Linien, tauschen sie den Platz. Das verkürzt die Linien jedes Mal, endet also sicher.
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cross([[edge, slots[i]], list[i].at], [[edge, slots[j]], list[j].at])) { [list[i], list[j]] = [list[j], list[i]]; again = true; }
    }
    return list.map((item, i) => ({ id: item.id, left, x, y: slots[i] - size.h / 2, line: [edge, slots[i], ...short([edge, slots[i]], item)] }));
  };
  return { ...size, boxes: [...column(sorted.slice(0, split), true), ...column(sorted.slice(split), false)] };
}
