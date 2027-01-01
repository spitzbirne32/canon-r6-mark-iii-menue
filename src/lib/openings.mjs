// Was hinter den Klappen steckt: Anschlüsse und Kartenschacht, und wie die Klappen aufgehen. Maße in Millimetern, läuft ohne Browser.
//
// Im Handbuch belegt (cam.start.canon/de/C022/manual/html): Art der Anschlüsse und Karten (UG-11_Reference_0090), ihre Reihenfolge
// (Teileliste UG-00_Before_0120, Zeichnungen in UG-11_Reference_0040 und UG-06_Playback_0090), die eigene Klappe der Fernbedienung, die nach
// vorn schwingt (UG-05_AF-Drive_0140), Karte 1 hinten und Karte 2 vorn, die Tür vorn angeschlagen, erst schieben, dann schwenken (UG-01_Preparations_0040).
// Genormt: die Öffnungen von HDMI Typ A, USB-C und 3,5-mm-Klinke, die Größe der Karten.
// Geschätzt nach den Zeichnungen, Canon nennt keine Maße: die Lage der Buchsen und Schächte, die Tiefe der Mulden, der Winkel der Klappen.
// Vereinfacht: Die Gummiklappen hängen am Gerät an einer Lasche, hier schwingen sie zur Seite. Die Karten ragen weiter heraus als am Gerät.
import { body, march, normal, outline, polygon, rounded, solid, up } from './shape.mjs';

const ports = points => rounded(points.map(([D, Y, r]) => [49.5 - D, up(Y), r]), 3);
const clamp = v => Math.max(0, Math.min(1, v));

// Boden der Mulden hinter den Anschlussklappen und des Kartenschachts, Rand des Schachts auf der Rückseite
export const FLOOR = 66.8;
export const SHAFT = { floor: -57.5, rim: -59.2, back: -20, front: 11.5, low: up(90), high: up(40.8) };
// So weit reicht die Kartentür höchstens um die Ecke auf die Rückseite
const WRAP = -27;

// line: Umriss als [z, y]; hinge: Drehachse [x, z]; swing: Winkel offen; slide: Weg nach hinten davor; thick: Wandstärke
const flap = f => { const shape = outline(f.line); return { ...f, shape: (z, y) => polygon(shape, z, y) }; };
export const FLAPS = {
  audio: flap({ side: 1, line: ports([[31.4, 35], [43.8, 35], [43.8, 77, 0], [28.4, 77, 0], [28.4, 44]]), hinge: [67.4, 20.8], swing: -2.6, slide: 0, thick: 1.5 }),
  remote: flap({ side: 1, line: ports([[43.8, 77, 0], [43.8, 92.6, 0], [29.3, 92.6, 0], [28.4, 91, 1], [28.4, 77, 0]]), hinge: [67.4, 20.8], swing: -2.6, slide: 0, thick: 1.5 }),
  digital: flap({ side: 1, line: ports([[45, 37.2], [57, 37.2], [63, 42.6], [63, 95.4], [47.6, 95.4], [45, 92]]), hinge: [69.1, -13.4], swing: 2.6, slide: 0, thick: 1.5 }),
  card: flap({ side: -1, line: [[SHAFT.front, SHAFT.high], [SHAFT.front, SHAFT.low], [WRAP, SHAFT.low], [WRAP, SHAFT.high]], hinge: [-69.2, SHAFT.front], swing: 2.2, slide: 3, thick: 1.4 }),
};

// Buchsen: Mitte der Öffnung [D von vorn, Y von oben], Höhe und Breite der Öffnung
const port = (name, D, Y, tall, wide) => ({ flap: name, z: 49.5 - D, y: up(Y), tall, wide });
export const PORTS = {
  mic: port('audio', 36.6, 46, 3.5, 3.5),
  phones: port('audio', 36.6, 68, 3.5, 3.5),
  remote: port('remote', 36.2, 86, 2.5, 2.5),
  usb: port('digital', 54.6, 48.6, 8.34, 2.56),
  hdmi: port('digital', 54.6, 79, 14, 4.55),
};
// Karten: long zeigt in den Schacht, tip ist das äußere Ende bei geschlossener und bei offener Tür
export const CARDS = {
  card1: { y: up(61.4), z: -14.5, long: 38.5, tall: 29.6, thick: 3.8, tip: [-64.4, -73] },
  card2: { y: up(58.6), z: -5.5, long: 32, tall: 24, thick: 2.1, tip: [-66, -73.6] },
};

// ---- Bewegung: open läuft von 0 (zu) bis 1 (offen) ----
export const pose = ({ slide, swing }, open) => ({ slide: slide * clamp(open / 0.2), angle: swing * clamp(slide ? (open - 0.2) / 0.8 : open) });
// Die Karten kommen erst, wenn die Tür aus dem Weg ist
export const tipOf = ({ tip: [shut, out] }, open) => shut + (out - shut) * clamp((open - 0.5) / 0.5);

const spin = ([x, y, z], [hx, hz], a) => { const u = x - hx, v = z - hz; return [hx + u * Math.cos(a) + v * Math.sin(a), y, hz - u * Math.sin(a) + v * Math.cos(a)]; };
// Wohin ein Punkt der geschlossenen Klappe beim Öffnen wandert
export function moved(f, open, p) { const { slide, angle } = pose(f, open), [x, y, z] = spin(p, f.hinge, angle); return [x, y, z - slide]; }
const unmoved = (f, open, [x, y, z]) => { const { slide, angle } = pose(f, open); return spin([x, y, z + slide], f.hinge, -angle); };

// ---- Gehäuse mit offenen Klappen ----
const WELLS = ['audio', 'remote', 'digital'].map(name => FLAPS[name].shape);
const inShaft = (x, y, z) => Math.max(SHAFT.low - y, y - SHAFT.high, z - SHAFT.front, Math.min(x - SHAFT.rim, Math.max(x - SHAFT.floor, SHAFT.back - z)));
const inCard = ({ y, z, tall, thick, long }, out, px, py, pz) => Math.max(out - px, px - out - long, Math.abs(py - y) - tall / 2, Math.abs(pz - z) - thick / 2);
export function opened(x, y, z) {
  let d = solid(x, y, z);
  if (x > 55) { let well = Infinity; for (const shape of WELLS) well = Math.min(well, shape(z, y)); return Math.max(d, -Math.max(well, FLOOR - x)); }
  if (x < -50) {
    d = Math.max(d, -inShaft(x, y, z));
    for (const card of Object.values(CARDS)) d = Math.min(d, inCard(card, card.tip[1], x, y, z));
  }
  return d;
}

// Liegt ein Punkt der Hülle dort, wo bei offenen Klappen ein Loch ist?
export const pierced = (x, y, z) => (x > 60 ? WELLS.some(shape => shape(z, y) < 0) : x < SHAFT.rim && z < SHAFT.front && y > SHAFT.low && y < SHAFT.high);

// ---- Außenfläche einer Klappe als Gitter aus Reihen gleicher Höhe, abgenommen vom geschlossenen Gehäuse.
// Von außen gesehen laufen die Reihen von rechts nach links und stapeln sich nach oben, danach richtet sich die Vorderseite der Fläche. ----
const spread = (from, to, step) => { const n = Math.max(1, Math.ceil(Math.abs(to - from) / step)); return Array.from({ length: n }, (_, i) => from + ((to - from) * i) / n); };
// Am Griff schießt der Strahl bis zu 0,4 mm über die Oberfläche hinaus, darum wird der Treffer eingegabelt
function cell(from, dir) {
  const on = t => from.map((v, i) => v + dir[i] * t), { t } = march(body, from, dir, 120);
  let near = t - 2, far = t;
  for (let i = 0; i < 12; i++) { const mid = (near + far) / 2; if (body(...on(mid)) > 0) near = mid; else far = mid; }
  return { at: on(far), dir: normal(body, ...on(far), 0.6) };
}

export function patch(f) {
  const stops = [...new Set(f.line.map(([, y]) => y))].sort((a, b) => a - b).filter((y, i, all) => !i || y - all[i - 1] > 1e-6);
  const heights = [...stops.slice(1).flatMap((y, i) => spread(stops[i], y, 3.5)), stops.at(-1)];
  if (f === FLAPS.card) {
    // Strahlen von außen auf die innere Ecke der Öffnung zu: der erste trifft genau die Vorderkante, der letzte den Rand auf der Rückseite
    const turns = Array.from({ length: 37 }, (_, i) => (i / 36) * (Math.PI / 2));
    return { rows: heights.map(y => turns.map(a => cell([SHAFT.rim - Math.cos(a) * 60, y, SHAFT.front - Math.sin(a) * 60], [Math.cos(a), 0, Math.sin(a)]))) };
  }
  const span = y => {
    const zs = f.line.flatMap(([z, h], i) => { const [z2, h2] = f.line[(i + 1) % f.line.length]; return Math.min(h, h2) > y + 1e-9 || Math.max(h, h2) < y - 1e-9 ? [] : Math.abs(h - h2) < 1e-9 ? [z, z2] : [z + ((z2 - z) * (y - h)) / (h2 - h)]; });
    return [Math.min(...zs), Math.max(...zs)];
  };
  return { rows: heights.map(y => { const [a, b] = span(y); return Array.from({ length: 13 }, (_, i) => cell([72, y, a + ((b - a) * i) / 12], [-1, 0, 0])); }) };
}

// ---- Was offene Klappen verdecken ----
// Jede Klappe als Linienzug im Grundriss [x, z], einmal außen und einmal innen, abgenommen in halber Höhe
const WALLS = Object.values(FLAPS).map(f => {
  const { rows } = patch(f), row = rows[rows.length >> 1].filter((_, i) => i % 3 === 0), line = lift => row.map(({ at, dir }) => [at[0] - dir[0] * lift, at[2] - dir[2] * lift]);
  return { f, edges: [0, f.thick].flatMap(lift => line(lift).slice(1).map((b, i) => [line(lift)[i], b])) };
});
// Steht eine offene Klappe zwischen dem Punkt und dem Betrachter? dir zeigt zu ihm.
export function hidden(at, dir, open = 1) {
  return WALLS.some(({ f, edges }) => {
    const [x, y, z] = unmoved(f, open, at), q = unmoved(f, open, at.map((v, i) => v + dir[i])), u = q[0] - x, v = q[1] - y, w = q[2] - z;
    return edges.some(([a, b]) => {
      const ex = b[0] - a[0], ez = b[1] - a[1], ax = a[0] - x, az = a[1] - z, det = u * ez - w * ex, t = (ax * ez - az * ex) / det, s = (ax * w - az * u) / det;
      return t > 0.5 && s >= 0 && s <= 1 && f.shape(z + w * t, y + v * t) < 0;
    });
  });
}
