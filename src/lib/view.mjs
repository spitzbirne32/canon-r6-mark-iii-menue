// Blick auf das Modell: Standort, Projektion, Sichtbarkeit der Tasten und Platz für die Beschriftung. Läuft ohne Browser.
import { solid, march } from './shape.mjs';
import { hidden, opened } from './openings.mjs';
import { SPOTS } from './keyspots.mjs';
import { KEYS } from '../data/keys.mjs';

export const CENTER = [0, 47, 5];
export const FOV = 20;
// open: Diese Ansicht öffnet die Klappen, hinter denen Anschlüsse und Karten liegen
export const VIEWS = {
  front: { name: 'Vorn', yaw: -0.32, pitch: 0.24 },
  back: { name: 'Hinten', yaw: Math.PI + 0.12, pitch: 0.12 },
  top: { name: 'Oben', yaw: Math.PI, pitch: 1.4 },
  grip: { name: 'Griffseite', yaw: -Math.PI / 2 - 0.36, pitch: 0.3, open: 1 },
  ports: { name: 'Anschlussseite', yaw: Math.PI / 2 + 0.25, pitch: 0.3, open: 1 },
};
export const PITCH = [-1.2, 1.45];
export const ZOOM = 4;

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
  { kind: 'number', w: 26, h: 20, from: 0 },    // schräg von hinten mit offenen Klappen sind es am Handy bis zu 25
];
const room = (h, size) => Math.floor((h - 2 * EDGE + GAP) / (size.h + GAP));
export const sizeFor = ({ w, h }, count, sizes = SIZES) => {
  const fitting = sizes.filter(s => w >= s.from);
  return fitting.find(s => count <= 2 * room(h, s)) ?? fitting.at(-1);
};

// Bildpunkte je Millimeter: Die Kamera soll zwischen die beiden Spalten der Beschriftung passen
export const scaleFor = ({ w, h }) => Math.min((w - 2 * SIZES.find(s => w >= s.from).w - 24) / 152, (h - 24) / 122);

// zoom vergrößert das Bild, ohne dass die Kamera näher rückt. So bleibt sichtbar, was vorher sichtbar war, und nichts verzerrt.
// focus ist der Punkt, der dabei in der Mitte stehen soll, soweit der Ausschnitt (crop) noch im ganzen Bild liegt.
export function lens(view, { w, h, scale = scaleFor({ w, h }) }) {
  const reach = h / scale / 2 / Math.tan((FOV * Math.PI) / 360), eye = eyeAt(view, reach);
  const { yaw, pitch, zoom = 1, focus = CENTER } = view, focal = reach * scale;
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], rise = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
  const back = eye.map((v, i) => (v - CENTER[i]) / reach), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const depth = p => reach - dot(p.map((v, i) => v - CENTER[i]), back);
  const flat = p => { const q = p.map((v, i) => v - CENTER[i]), far = depth(p); return [w / 2 + (dot(q, right) * focal) / far, h / 2 - (dot(q, rise) * focal) / far]; };
  const [mx, my] = flat(focus), cw = w / zoom, ch = h / zoom, keep = (v, most) => Math.max(0, Math.min(most, v));
  const crop = [keep(mx - cw / 2, w - cw), keep(my - ch / 2, h - ch), cw, ch];
  return {
    eye, reach, zoom, crop, depth, scale: scale * zoom,
    project: p => { const [x, y] = flat(p); return [(x - crop[0]) * zoom, (y - crop[1]) * zoom]; },
    // Umkehrung: der Punkt, der in der Tiefe far unter dem Bildpunkt liegt
    lift: ([x, y], far) => { const a = ((crop[0] + x / zoom - w / 2) * far) / focal, b = ((h / 2 - crop[1] - y / zoom) * far) / focal; return CENTER.map((v, i) => v + right[i] * a + rise[i] * b + back[i] * (reach - far)); },
  };
}

// Der Zielpunkt der Taste, der dem Betrachter am besten zugewandt und nicht verdeckt ist, sonst null.
// Anschlüsse und Karten sind erst zu sehen, wenn die Klappen mehr als halb offen stehen (open von 0 bis 1).
const FACING = 0.34;
export function seen(id, eye, open = 0) {
  const wide = open > 0.5;
  if (SPOTS[id].flap && !wide) return null;
  const turned = SPOTS[id].tips.map(({ at, dir }) => {
    const way = eye.map((v, i) => v - at[i]), far = Math.hypot(...way), to = way.map(v => v / far);
    return { at, to, turn: to[0] * dir[0] + to[1] * dir[1] + to[2] * dir[2] };
  }).filter(t => t.turn > FACING).sort((a, b) => b.turn - a.turn);
  // Die Linie zum Schild endet links oder rechts am Rand der Taste, auch dort darf keine offene Klappe davor stehen
  const covered = ({ at, to, turn }) => { const reach = (SPOTS[id].inset * turn) / Math.hypot(to[0], to[2]); return [-1, 0, 1].some(k => hidden([at[0] + to[2] * k * reach, at[1], at[2] - to[0] * k * reach], to)); };
  const free = turned.find(t => !march(wide ? opened : solid, t.at.map((v, i) => v + t.to[i] * 0.4), t.to, 200) && !(wide && covered(t)));
  return free ? { at: free.at, inset: SPOTS[id].inset * free.turn } : null;
}

const cross = (a, b) => {
  const turn = ([px, py], [qx, qy], [rx, ry]) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return turn(a[0], a[1], b[0]) !== turn(a[0], a[1], b[1]) && turn(b[0], b[1], a[0]) !== turn(b[0], b[1], a[1]);
};

// Ende der Linie, um inset Bildpunkte vor dem Ziel
const short = (from, { at, inset = 0 }) => { const far = Math.hypot(from[0] - at[0], from[1] - at[1]) || 1; return at.map((v, i) => v + ((from[i] - v) / far) * Math.min(inset, far)); };

// Verteilt die Beschriftungen auf eine linke und eine rechte Spalte, jede möglichst auf Höhe ihrer Taste.
export function layout(items, { w, h }, sizes = SIZES) {
  const size = sizeFor({ w, h }, items.length, sizes), most = room(h, size), pitch = size.h + GAP;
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
    return list.map((item, i) => ({ id: item.id, left, w: size.w, h: size.h, x, y: slots[i] - size.h / 2, line: [edge, slots[i], ...short([edge, slots[i]], item)] }));
  };
  return { kind: size.kind, w: size.w, h: size.h, boxes: [...column(sorted.slice(0, split), true), ...column(sorted.slice(split), false)] };
}

// ---- Vergrößert: Die Kamera reicht unter die Spalten, dafür ist zwischen den Tasten Platz für die Namen ----
const LINE = 24, FRAME = 10;
const RINGS = [5, 18, 34, 54, 80, 110, 150, 200];
const WAYS = [[1, 0, 0], [-1, 0, 0], [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], ...[0, 0.25, -0.25, 0.48, -0.48].flatMap(shift => [[0, 1, shift], [0, -1, shift]])];
const clash = (a, b) => a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;
const edgeOf = (b, [x, y]) => [Math.max(b.x, Math.min(b.x + b.w, x)), Math.max(b.y, Math.min(b.y + b.h, y))];
const cuts = (line, b) => { const c = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]; return c.some((p, i) => cross(line, [p, c[(i + 1) % 4]])); };
const gapTo = ([p, q], at) => { const way = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((at[0] - p[0]) * way[0] + (at[1] - p[1]) * way[1]) / (way[0] ** 2 + way[1] ** 2 || 1))); return Math.hypot(p[0] + way[0] * t - at[0], p[1] + way[1] * t - at[1]); };

// Alle Plätze rund um eine Taste, die im Bild liegen und keine Taste verdecken, die nächsten zuerst
function places(item, seen, { w, h, text = 1 }) {
  const line = LINE * text, all = RINGS.flatMap(ring => WAYS.map(([dx, dy, shift]) => {
    const far = (item.r + ring) * (dx && dy ? 0.72 : 1);
    const b = { id: item.id, w: item.w, h: line, x: item.at[0] + dx * (far + item.w / 2) + (shift - 0.5) * item.w, y: item.at[1] + dy * (far + line / 2) - line / 2 };
    b.ray = [edgeOf(b, item.at), item.at];
    // Eine Linie quer über eine andere Taste ist erlaubt, aber nur, wenn sonst nichts frei ist
    b.cost = ring + (dx ? 0 : 2) + (seen.some(o => o !== item && gapTo(b.ray, o.at) < o.r * 0.9) ? 60 : 0);
    return b;
  }));
  return all.filter(b => b.x >= EDGE && b.y >= EDGE && b.x + b.w <= w - EDGE && b.y + b.h <= h - EDGE
    && seen.every(o => { const [x, y] = edgeOf(b, o.at); return Math.hypot(x - o.at[0], y - o.at[1]) >= o.r; })).sort((a, b) => a.cost - b.cost);
}

// Stellt jeden Namen an seine Taste. Der Reihe nach bekommt jede den besten noch freien Platz. Bleibt für eine keiner übrig,
// kommt sie beim nächsten Versuch zuerst dran. Von den gelungenen Anordnungen gewinnt die mit den kürzesten Wegen.
function beside(items, seen, size) {
  const all = items.map(item => ({ at: item.at, item, open: places(item, seen, size) }));
  if (all.some(a => !a.open.length)) return null;
  let best = null, least = Infinity;
  const attempt = order => {
    const done = [];
    let sum = 0;
    for (const one of order) {
      const b = one.open.find(o => done.every(d => !clash(o, d) && !cross(o.ray, d.ray) && !cuts(o.ray, d) && !cuts(d.ray, o)));
      if (!b) return one;
      sum += b.cost;
      done.push({ ...b, line: [...b.ray[0], ...short(b.ray[0], one.item)] });
    }
    if (sum < least) { least = sum; best = done; }
    return null;
  };
  for (const order of [(a, b) => a.at[0] - b.at[0], (a, b) => b.at[0] - a.at[0], (a, b) => a.at[1] - b.at[1], (a, b) => b.at[1] - a.at[1]]) attempt([...all].sort(order));
  let order = [...all].sort((a, b) => a.open.length - b.open.length);
  for (let stuck = attempt(order), tries = 0; stuck && !best && tries < 24; tries++) { order = [stuck, ...order.filter(o => o !== stuck)]; stuck = attempt(order); }
  return best;
}

// Breite eines Schilds, nach schmalen, breiten und übrigen Zeichen geschätzt. Reicht in Segoe UI und Arial für alle Namen.
const textWidth = text => Math.ceil([...text].reduce((sum, c) => sum + (/[iljtfr,./ -]/.test(c) ? 5 : /[mwMW]/.test(c) ? 12.5 : 8.2), 18));
// Die Tasten, die man von hier sieht, mit ihrem Ort im Bild; r ist der Platz, den ein Schild frei lassen muss.
// size.text sagt, wievielmal so groß wie üblich die Schrift eingestellt ist.
const WIDTH = Object.fromEntries(KEYS.map((k, i) => [k.id, textWidth(`${i + 1} ${k.tag ?? k.name}`)]));
export function marks(view, size) {
  const { eye, scale, project } = lens(view, size);
  return KEYS.flatMap(({ id }) => {
    const spot = seen(id, eye, view.open);
    return spot ? [{ id, spot: spot.at, at: project(spot.at), inset: spot.inset * scale, r: (SPOTS[id].inset ? SPOTS[id].r : 3) * scale, w: WIDTH[id] * (size.text ?? 1) }] : [];
  });
}

// Was beschriftet werden soll: alles (null) oder nur die ausgewählte Taste und was hinter offenen Klappen zum Vorschein kommt
export const wanted = (all, picked) => (all ? null : id => id === picked || Boolean(SPOTS[id].flap));

// Beschriftet, was im Ausschnitt liegt: mit Namen in den Spalten, solange alle Tasten dazwischen passen, sonst direkt daneben,
// und wo dafür kein Platz ist, mit Nummern am Rand. only wählt aus, was ein Schild bekommt; frei bleiben müssen trotzdem alle Tasten.
export function label(items, size, zoom, only = null) {
  const some = only ? items.filter(i => only(i.id)) : items, { kind, w } = sizeFor(size, some.length);
  // Auf schmalen Flächen reicht es für alle nur zu Nummern, und bei großer Schrift sind die Spalten zu eng. Ein paar einzelne Namen passen dann neben ihre Tasten.
  const tight = only && (kind === 'number' || size.text > 1.1);
  if (zoom === 1 && !tight) return layout(some, size);
  const inside = (list, edge) => list.filter(({ at: [x, y] }) => x > edge && x < size.w - edge && y > FRAME && y < size.h - FRAME);
  const numbers = SIZES.filter(s => s.kind === 'number');
  if (kind !== 'number' && !tight && inside(items, EDGE + w + 6).length === items.length) return layout(some, size);
  const boxes = beside(inside(some, FRAME), items, size);
  return boxes ? { kind: 'near', boxes } : layout(inside(some, EDGE + numbers[0].w + 6), size, numbers);
}
