// Werkstoffe, Aufdrucke und Grundkörper, aus denen das Modell gebaut ist
import { THREE } from '../vendor/three.mjs';
import { shapes } from './icons.mjs';

const { Mesh, Group, Vector3 } = THREE;

export const paint = (color, roughness, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
export const M = {
  key: paint(0x303135, 0.4), dark: paint(0x0c0c0d, 0.7), knurl: paint(0x303134, 0.38, 0.35, { flatShading: true }), rubber: paint(0x232326, 0.82),
  silver: paint(0xb9bbbf, 0.34, 1), steel: paint(0x9b9da1, 0.36, 1), rail: paint(0x8e9095, 0.5, 0.9), plate: paint(0x55575b, 0.55, 0.7), gold: paint(0xd9a942, 0.3, 1), red: paint(0xc4202b, 0.35),
  glass: paint(0x121418, 0.16, 0.2), sensor: paint(0x2f6f6b, 0.12, 0.55), lens: paint(0x4a3a68, 0.12, 0.75), plastic: paint(0x292a2d, 0.56),
};

export function canvas(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g, w, h);
  return new THREE.CanvasTexture(c);
}
const FONT = '"Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';

// Zeichnet Text oder eines der eigenen Symbole mittig in das Feld
export function stamp(g, what, x, y, size, color) {
  g.fillStyle = g.strokeStyle = color;
  if (what.startsWith('{')) {
    g.save();
    g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
    g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
    for (const { path, filled } of shapes(what.slice(1, -1))) { if (filled) g.fill(path, 'evenodd'); else g.stroke(path); }
    g.restore();
  } else if (what === 'Q') {
    // Q im Rahmen, wie auf der Taste
    g.lineWidth = size * 0.1; g.beginPath(); g.roundRect(x - size * 0.52, y - size * 0.52, size * 1.04, size * 1.04, size * 0.2); g.stroke();
    g.font = `700 ${size * 0.82}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Q', x, y);
  } else {
    g.font = `600 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(what, x, y);
  }
}

export const WHITE = '#eef0f2';
export const BLUE = '#7fc4ee';
export function print(what, at, dir, size, { color = WHITE, turn = 0, wide = what === 'Q' ? 1.1 : what.length * 0.72 } = {}) {
  const w = what.startsWith('{') ? size * 1.1 : size * wide + 1, h = size * 1.35;
  const map = canvas(w, h, 28, g => stamp(g, what, w / 2, h / 2, size, color));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  place(mesh, at, dir);
  mesh.rotateZ(turn);
  return mesh;
}

// Stellt etwas, das nach +z zeigt, auf die Fläche; oben bleibt oben. Auf waagerechten Flächen zeigt oben nach vorn, wie beim Blick von hinten.
export function place(object, at, dir) {
  const d = new Vector3(...dir).normalize(), rise = Math.abs(d.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  const x = rise.clone().cross(d).normalize(), y = d.clone().cross(x), m = object.matrix.makeBasis(x, y, d);
  object.quaternion.setFromRotationMatrix(m);
  object.position.set(...at);
  return object;
}

export function geometry({ position, normal: n, index }, shade) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  if (shade) g.setAttribute('shade', new THREE.BufferAttribute(shade, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

// Punkte [Halbmesser, Höhe] von außen unten nach innen oben, sonst zeigen die Flächen nach innen
export const lathe = (points, material, segments = 48) => new Mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), segments), material);
export const box = (w, h, d, material, x = 0, y = 0, z = 0) => { const m = new Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); return m; };
// Drehteile entstehen um die y-Achse; hier zeigt ihre Achse nach +z, damit place() sie aufsetzen kann
export const upright = mesh => { const g = new Group(); mesh.rotation.x = Math.PI / 2; g.add(mesh); return g; };

export function slabShape(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export const panel = (w, h, depth, r, material, bevel = 0.4) => new Mesh(new THREE.ExtrudeGeometry(slabShape(w - bevel * 2, h - bevel * 2, r), { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }), material);
