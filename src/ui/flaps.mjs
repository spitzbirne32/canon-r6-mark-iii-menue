// Was erst bei offenen Klappen zu sehen ist: die Klappen selbst, Mulden, Buchsen, Kartenschacht und Karten.
// Lage, Maße und Bewegung stehen in lib/openings.mjs, samt dem, was davon belegt und was geschätzt ist.
import { THREE } from '../vendor/three.mjs';
import { CARDS, FLAPS, FLOOR, PORTS, SHAFT, patch, pose, tipOf } from '../lib/openings.mjs';
import { M, box, canvas, geometry, lathe, paint, panel, place, print, slabShape, upright } from './kit.mjs';

const { Mesh, Group } = THREE;
const OUT = [1, 0, 0], IN = [-1, 0, 0];
const both = { side: THREE.DoubleSide };
const well = paint(0x1b1c1e, 0.72, 0, both), deep = paint(0x141516, 0.8, 0, both), bore = paint(0x08080a, 0.6, 0, both), lining = paint(0x3c3e42, 0.5, 0.6), edge = paint(0x242528, 0.62, 0, both), inner = paint(0x2b2c2f, 0.66), rubber = paint(0x3a3b3f, 0.78);
const grey = paint(0x8d9095, 0.5), cardSkin = paint(0x1d1e22, 0.45), sdSkin = paint(0x22304a, 0.45);

// ---- Flächen aus Punkten ----
const faces = list => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.flat()), 3)); g.computeVertexNormals(); return g; };
// Band zwischen zwei gleich langen, geschlossenen Linien
const band = (a, b, material) => new Mesh(faces(a.flatMap((p, i) => { const j = (i + 1) % a.length; return [p, a[j], b[j], p, b[j], b[i]]; })), material);
// Rand eines Gitters, einmal herum
const border = rows => [...rows[0], ...rows.slice(1, -1).map(r => r.at(-1)), ...[...rows.at(-1)].reverse(), ...rows.slice(1, -1).reverse().map(r => r[0])];

// Gitter als Fläche. lift versetzt sie nach innen, dann zeigt sie auch dorthin.
function surface(rows, lift = 0) {
  const all = rows.flat(), n = rows[0].length, way = lift ? -1 : 1, index = [];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = i + j * n, b = a + 1, c = a + n, d = c + 1; index.push(...(lift ? [a, b, d, a, d, c] : [a, d, b, a, c, d])); }
  return { position: new Float32Array(all.flatMap(({ at, dir }) => at.map((v, k) => v - dir[k] * lift))), normal: new Float32Array(all.flatMap(({ dir }) => dir.map(v => v * way))), index: new Uint32Array(index) };
}

const shape = points => { const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
const round = (r, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2); return s; };
const moveShape = (s, x, y) => shape(s.getPoints(8).map(p => [p.x + x, p.y + y]));
const block = (s, depth, material) => new Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 }), material);
const ring = (out, hole, depth, material) => { out.holes.push(hole); return block(out, depth, material); };

// Viele gleiche Kontakte als ein einziges Teil
function pins(list, [w, h, d]) {
  const one = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = one.attributes.position, points = [];
  for (const [x, y, z] of list) for (let i = 0; i < p.count; i++) points.push([p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z]);
  return new Mesh(faces(points), M.gold);
}

// ---- Buchsen: gezeichnet nach +z, x zeigt am eingebauten Teil nach hinten zum Bildschirm ----
function jack(r, rim) {
  const g = new Group();
  g.add(upright(lathe([[rim, -1.2], [rim, 0.45], [rim - 0.3, 0.75], [rim - 0.9, 0.75], [rim - 1.1, 0.3]], M.key)), upright(lathe([[rim - 1, 0.3], [r + 0.15, 0.3], [r, 0.1], [r, -0.8]], M.steel)),
    upright(lathe([[r, -9], [r, -0.7]], bore, 32)), upright(lathe([[r, -9], [0, -9]], bore, 32)), upright(lathe([[r - 0.02, -3.4], [r - 0.3, -3], [r - 0.02, -2.6]], M.gold, 32)));
  return g;
}
// Breite Seite zum Objektiv, schmale zum Bildschirm
const HDMI = g => [[-2.275 - g, 7 + g], [0.2, 7 + g], [2.275 + g, 5.1 + g * 0.6], [2.275 + g, -5.1 - g * 0.6], [0.2, -7 - g], [-2.275 - g, -7 - g]];
const SOCKET = {
  mic: () => jack(PORTS.mic.tall / 2, 3.5),
  phones: () => jack(PORTS.phones.tall / 2, 3.5),
  remote() {
    const g = jack(PORTS.remote.tall / 2, 2.9);
    g.add(ring(slabShape(9.2, 9.6, 2.2), slabShape(7.6, 8, 1.6), 0.5, M.key));
    return g;
  },
  usb() {
    const { tall, wide } = PORTS.usb, g = new Group(), shell = ring(slabShape(wide + 0.7, tall + 0.7, (wide + 0.69) / 2), slabShape(wide, tall, wide / 2 - 0.01), 6.3, M.steel), at = [-1, 1].flatMap(s => Array.from({ length: 12 }, (_, i) => [s * 0.38, (i - 5.5) * 0.5, -2.9]));
    shell.position.z = -6;
    g.add(shell, box(wide, tall, 0.2, bore, 0, 0, -5.8), box(0.7, 6.69, 4.6, M.dark, 0, 0, -3.3), pins(at, [0.14, 0.26, 3.6]));
    return g;
  },
  hdmi() {
    const g = new Group(), shell = ring(shape(HDMI(0.5)), shape(HDMI(0)), 7.3, M.steel), row = (n, x) => Array.from({ length: n }, (_, i) => [x, (i - (n - 1) / 2) * 1, -3]);
    shell.position.z = -7;
    g.add(shell, box(4.4, 13.6, 0.2, bore, 0, 0, -6.6), box(1.6, 11.4, 5.4, M.dark, -0.1, 0, -3.8), pins([...row(10, -0.98), ...row(9, 0.78)], [0.2, 0.42, 4]));
    return g;
  },
};
// Aussparung im Boden der Mulde, in der die Buchse sitzt
const CUTOUT = { mic: () => round(3.4), phones: () => round(3.4), remote: () => round(2.8), usb: () => slabShape(3.2, 9, 1.59), hdmi: () => shape(HDMI(0.45)) };

// ---- Mulde mit Boden in der Tiefe x. into sagt, wo die Wand unten ankommt. Sie reicht durch den Boden hindurch, sonst blitzt in der Kante der Hintergrund durch. ----
function tub(f, rows, x, into, holes, material) {
  const g = new Group(), rim = border(rows).map(p => p.at), dir = f.side > 0 ? OUT : IN, flat = f.side > 0 ? ([z, y]) => [-z, y] : ([z, y]) => [z, y];
  const plate = shape(f.line.map(([z, y]) => flat([Math.max(z, f.side > 0 ? z : SHAFT.back), y])));
  for (const h of holes) plate.holes.push(h);
  g.add(band(rim, rim.map(p => [x - f.side * 0.6, ...into(p)]), material), place(block(plate, 1, material), [x - f.side, 0, 0], dir));
  return g;
}

function terminals() {
  const g = new Group(), keys = {};
  for (const name of ['audio', 'remote', 'digital']) {
    const mine = Object.entries(PORTS).filter(([, p]) => p.flap === name);
    g.add(tub(FLAPS[name], patch(FLAPS[name]).rows, FLOOR, ([, y, z]) => [y, z], mine.map(([id, { y, z }]) => moveShape(CUTOUT[id](), -z, y)), well));
    for (const [id, { y, z }] of mine) g.add(keys[id] = place(SOCKET[id](), [FLOOR, y, z], OUT));
  }
  const on = (what, { y, z }, back, rise, size, more) => g.add(print(what, [FLOOR + 0.06, y + rise, z - back], OUT, size, more));
  on('MIC', PORTS.mic, 0, 6.2, 2.5); on('{headphones}', PORTS.phones, 0, 6.6, 3.8); on('{release-cable}', PORTS.remote, 5.1, 2.6, 2.9);
  on('{usb}', PORTS.usb, 0, -8.4, 4.4); on('HDMI OUT', PORTS.hdmi, -5, 0, 1.9, { turn: Math.PI / 2 });
  return { group: g, keys };
}

// ---- Karten ----
const TYPES = {
  card1: { skin: cardSkin, lines: [['CFexpress', 4.6], ['Typ B', 3.6]], ground: '#e6e4de', ink: '#17181a', edge: 'CFexpress' },
  card2: { skin: sdSkin, lines: [['SD', 7], ['UHS-II', 3.4]], ground: '#e6e4de', ink: '#17181a', edge: 'SD' },
};
function card(id) {
  const { long, tall, thick, tip } = CARDS[id], { skin, lines, ground, ink, edge: word } = TYPES[id], g = new Group(), bevel = 0.3;
  const shell = new Mesh(new THREE.ExtrudeGeometry(moveShape(slabShape(long - bevel * 2, tall - bevel * 2, 1), long / 2, 0), { depth: thick - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }), skin);
  shell.position.z = bevel - thick / 2;
  // Der Aufkleber zeigt nach hinten zum Betrachter, so wie das Handbuch die Karten einsetzen lässt
  const w = SHAFT.floor - tip[1] - 2.4, h = tall - 3, map = canvas(w, h, 24, c => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h);
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2);
    const full = lines.reduce((sum, [, size]) => sum + size * 1.15, 0);
    let y = -full / 2;
    for (const [text, size] of lines) { c.font = `700 ${size}px "Segoe UI", system-ui, Arial, sans-serif`; c.fillText(text, 0, y + size * 0.6); y += size * 1.15; }
  });
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const label = new Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
  g.add(shell, place(label, [w / 2 + 1.2, 0, -thick / 2 - 0.03], [0, 0, -1]), print(word, [-0.03, 0, 0], IN, thick * 0.62, { turn: Math.PI / 2 }));
  g.position.set(0, CARDS[id].y, CARDS[id].z);
  return g;
}

function shaft() {
  const g = new Group(), { floor, back, front } = SHAFT, rows = patch(FLAPS.card).rows, slots = Object.entries(CARDS), keys = {}, slides = {};
  g.add(tub(FLAPS.card, rows, floor, ([, y, z]) => [y, Math.max(back, Math.min(front, z))], slots.map(([, { y, z, tall, thick }]) => moveShape(slabShape(thick + 0.7, tall + 0.7, 0.4), z, y)), deep));
  slots.forEach(([id, { y, z, tall, thick }]) => {
    const lip = place(ring(slabShape(thick + 2.6, tall + 2.6, 0.9), slabShape(thick + 0.7, tall + 0.7, 0.4), 0.9, lining), [floor, y, z], IN);
    g.add(lip, box(1, tall + 2, thick + 1, bore, floor + 9, y, z));
    slides[id] = card(id);
    keys[id] = new Group(); keys[id].add(slides[id]); g.add(keys[id]);
  });
  // Graue Auswurftaste unter der CFexpress-Karte, sie steht heraus, solange die Karte steckt
  const { y, z, tall } = CARDS.card1;
  keys.card1.add(place(panel(3.4, 4.6, 6, 0.6, grey, 0.3), [floor, y - tall / 2 - 4.4, z], IN));
  return { group: g, keys, slide: open => { for (const [id, part] of Object.entries(slides)) part.position.x = tipOf(CARDS[id], open); } };
}

// ---- Klappen ----
function lid(name, skin, shades) {
  const f = FLAPS[name], { rows } = patch(f), arm = new Group(), hold = new Group(), loop = border(rows), outside = surface(rows), [hx, hz] = f.hinge;
  hold.add(new Mesh(geometry(outside, shades(outside)), skin), new Mesh(geometry(surface(rows, f.thick)), f.side > 0 ? rubber : inner), band(loop.map(p => p.at), loop.map(({ at, dir }) => at.map((v, k) => v - dir[k] * f.thick)), edge));
  if (f.side > 0) {
    // Gummistopfen, die in die Buchsen greifen
    for (const { flap, y, z, tall, wide } of Object.values(PORTS)) if (flap === name) hold.add(place(panel(Math.max(1.6, wide - 0.5), tall - 0.5, 1.2, Math.min(wide, tall) / 2 - 0.55, M.rubber, 0.25), [69.3 - f.thick, y, z], IN));
  } else {
    // Rippen und die Zeichen der beiden Karten: 1 nah am Scharnier, 2 versetzt darüber, wie in der Zeichnung im Handbuch
    for (const y of [20, 27, 34, 41, 48]) hold.add(box(0.7, 0.8, 11, inner, -67.5, y, -3));
    for (const [what, y, z] of [['1', 15.2, 7.6], ['2', 17.4, 2.6]]) hold.add(print('{card1}', [-67.3, y, z], OUT, 4.4), print(what, [-67.25, y - 0.5, z], OUT, 1.9));
  }
  hold.traverse(o => { o.userData.flap = name; });
  hold.position.set(-hx, 0, -hz);
  arm.add(hold);
  return { arm, turn: open => { const { slide, angle } = pose(f, open); arm.rotation.y = angle; arm.position.set(hx, 0, hz - slide); } };
}

// skin: Außenhaut des Gehäuses ohne Löcher, shades: wie frei eine Stelle liegt
export function buildFlaps(skin, shades) {
  const group = new Group(), ports = terminals(), cards = shaft(), lids = Object.keys(FLAPS).map(name => lid(name, skin, shades));
  group.add(ports.group, cards.group, ...lids.map(l => l.arm));
  return { group, keys: { ...ports.keys, ...cards.keys }, swing: open => { lids.forEach(l => l.turn(open)); cards.slide(open); } };
}
