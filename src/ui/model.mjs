// Das sichtbare Modell: Gehäusenetz, Tasten, Räder und die Teile, an denen man die Kamera erkennt
import { THREE } from '../vendor/three.mjs';
import { body, cup, normal, up, fromFront, fromRear, fromAbove, MOUNT, DRUMS, MAIN, SHOE } from '../lib/shape.mjs';
import { surfaceNet } from '../lib/mesh.mjs';
import { SPOTS, WHEEL, LEVER } from '../lib/keyspots.mjs';
import { shapes } from './icons.mjs';

const { Mesh, Group, Vector3 } = THREE;
const Z = new Vector3(0, 0, 1);

const paint = (color, roughness, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
const M = {
  key: paint(0x303135, 0.4), dark: paint(0x0c0c0d, 0.7), knurl: paint(0x303134, 0.38, 0.35, { flatShading: true }), rubber: paint(0x232326, 0.82),
  silver: paint(0xb9bbbf, 0.34, 1), steel: paint(0x9b9da1, 0.36, 1), rail: paint(0x8e9095, 0.5, 0.9), plate: paint(0x55575b, 0.55, 0.7), gold: paint(0xd9a942, 0.3, 1), red: paint(0xc4202b, 0.35),
  glass: paint(0x121418, 0.16, 0.2), sensor: paint(0x2f6f6b, 0.12, 0.55), lens: paint(0x4a3a68, 0.12, 0.75), plastic: paint(0x292a2d, 0.56),
};

// ---- Flächen und Aufdrucke ----
function canvas(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g, w, h);
  return new THREE.CanvasTexture(c);
}
const FONT = '"Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';

// Zeichnet Text oder eines der eigenen Symbole mittig in das Feld
function stamp(g, what, x, y, size, color) {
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
const WHITE = '#eef0f2', BLUE = '#7fc4ee';
function print(what, at, dir, size, { color = WHITE, turn = 0, wide = what === 'Q' ? 1.1 : what.length * 0.72 } = {}) {
  const w = what.startsWith('{') ? size * 1.1 : size * wide + 1, h = size * 1.35;
  const map = canvas(w, h, 28, g => stamp(g, what, w / 2, h / 2, size, color));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  place(mesh, at, dir);
  mesh.rotateZ(turn);
  return mesh;
}
// Stellt etwas, das nach +z zeigt, auf die Fläche; oben bleibt oben. Auf waagerechten Flächen zeigt oben nach vorn, wie beim Blick von hinten.
function place(object, at, dir) {
  const d = new Vector3(...dir).normalize(), rise = Math.abs(d.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  const x = rise.clone().cross(d).normalize(), y = d.clone().cross(x), m = object.matrix.makeBasis(x, y, d);
  object.quaternion.setFromRotationMatrix(m);
  object.position.set(...at);
  return object;
}
const beside = (id, dx, dy, lift = 0.3) => {
  const probe = place(new Group(), SPOTS[id].at, SPOTS[id].dir), p = new Vector3(dx, dy, 0).applyQuaternion(probe.quaternion).add(probe.position);
  const n = normal(body, p.x, p.y, p.z, 0.6), d = body(p.x, p.y, p.z);
  return { at: [p.x - n[0] * (d - lift), p.y - n[1] * (d - lift), p.z - n[2] * (d - lift)], dir: n };
};

// Welche Stellen Leder tragen (rot) und wo Fugen laufen (grün), je Ansicht als Bild
const SHEET = 7;
function sheet(draw) {
  const map = canvas(140, 104, SHEET, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 140, 104);
    g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    const path = (points, r = 3) => { g.beginPath(); points.forEach((p, i) => { const q = points[(i + 1) % points.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (i) g.arcTo(...p, ...m, r); else { const l = points.at(-1); g.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); g.arcTo(...p, ...m, r); } }); g.closePath(); };
    const seam = (width = 0.35) => { g.strokeStyle = '#0f0'; g.lineWidth = width; g.stroke(); };
    draw({ g, leather: (points, r) => { path(points, r); g.fillStyle = '#f00'; g.fill(); seam(); }, cover: (points, r) => { path(points, r); seam(0.45); }, line: (...points) => { g.beginPath(); points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); seam(); }, ring: (x, y, r, w = 0.8) => { g.beginPath(); g.arc(x, y, r, 0, 7); seam(w); } });
  });
  map.anisotropy = 8;
  return map;
}
const sheets = () => ({
  front: sheet(({ leather, line }) => {
    leather([[-4, 30.8], [62, 30.8], [70, 40], [70, 56], [80, 76], [88, 82], [100, 80], [114, 79.6], [118, 83], [118, 98], [32.6, 98], [31, 99.4], [-4, 99.4]], 2.5);
    line([113.6, 98], [113.6, 104]); line([32.6, 98], [32.6, 104]);
    line([113, 30.6], [140, 30.6]);
  }),
  back: sheet(({ leather, cover, ring }) => {
    leather([[107.4, 30], [115.4, 29], [117.4, 36.6], [127, 38.4], [127.4, 90.6], [140, 90.6], [140, 99], [122, 99], [117.4, 94], [118.6, 84], [121, 74], [117, 64], [110.6, 60], [112, 53], [110, 49], [103, 47.6], [102.6, 38], [106, 36]], 2.5);
    cover([[128.4, 42.8], [142, 42.8], [142, 89.4], [128.4, 89.4]], 1);
    cover([[-3, 59.6], [8, 59.6], [8, 83.8], [-3, 83.8]], 0.6);
    for (const id of ['color', 'menu', 'afon', 'aelock', 'afpoint', 'magnify', 'info', 'quick', 'play', 'trash', 'stick']) ring(69.2 - SPOTS[id].at[0], (98.4 - SPOTS[id].at[1]) / 0.97, SPOTS[id].r + 0.45, 0.9);
    ring(104.2, 75.5, WHEEL.outer + 0.5, 1.1);
  }),
  top: sheet(({ g, cover, ring, line }) => {
    ring(108.8, 14.8, 2.7); ring(107.6, 33.6, 3.8, 0.9); ring(87.8, 47.8, 11.1, 1); ring(112, 57.4, 9.6, 1); ring(18, 59, 6.4, 1);
    cover([[105, 42.6], [109, 41.4], [115, 41.6], [121, 45.4], [121, 60], [104, 58]], 1.5);
    g.fillStyle = '#0f0'; g.fillRect(110.4, 19.4, 17.2, 5.2);
    for (const [x, y] of [[20.6, 42.6], [19.4, 43.9], [20.6, 45.2], [22, 43.9], [21, 34], [79, 34]]) { g.beginPath(); g.arc(x, y, 0.5, 0, 7); g.fill(); }
    line([28.6, 76.6], [74, 76.6]); line([0, 61], [6, 62.6], [10, 66], [28, 66.6]);
  }),
  grip: sheet(({ leather, cover, line }) => {
    leather([[50.4, 30.8], [92, 30.8], [92, 99.4], [50.4, 99.4]], 3);
    line([0, 40.8], [50, 40.8]); line([0, 90], [50.4, 90]); line([50.4, 40], [50.4, 101]);
    cover([[40.4, 53.4], [50.4, 53.4], [50.4, 77.6], [40.4, 77.6]], 1.2); cover([[26.4, 53], [39, 53], [39, 78], [26.4, 78]], 2.4);
    leather([[14, 91], [34.4, 91], [34.4, 99], [14, 99]], 1.5);
    line([22, 22.8], [29, 25], [33, 29], [50, 30.4]);
  }),
  ports: sheet(({ cover, line }) => {
    cover([[31.4, 35], [43.8, 35], [43.8, 95.4], [31, 95.4], [28.4, 91], [28.4, 44]], 3); line([28.4, 77], [43.8, 77]); line([28.8, 92.6], [43.8, 92.6]);
    cover([[45, 37.2], [57, 37.2], [63, 42.6], [63, 95.4], [47.6, 95.4], [45, 92]], 3);
    line([26, 30.4], [62, 30.4], [61, 36], [65.4, 42], [65.4, 100]);
  }),
});

// Lederkorn: Abstand zum nächsten Zufallspunkt, nahtlos gekachelt
function grain() {
  const n = 192, cells = 24, map = new Uint8ClampedArray(n * n * 4), at = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < cells * cells; i++) at.push([random(), random()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n) * cells, v = (y / n) * cells; let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = Math.floor(u) + i, cy = Math.floor(v) + j, p = at[((cx + cells) % cells) + ((cy + cells) % cells) * cells], d = Math.hypot(cx + p[0] - u, cy + p[1] - v);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    map.set([Math.min(255, (b - a) * 520), 0, 0, 255], (x + y * n) * 4);
  }
  const c = document.createElement('canvas'); c.width = c.height = n;
  c.getContext('2d').putImageData(new ImageData(map, n, n), 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = 1000; // RepeatWrapping
  return t;
}

function skin() {
  const material = paint(0x2c2d30, 0.56), maps = sheets();
  material.onBeforeCompile = shader => {
    for (const [name, map] of Object.entries(maps)) shader.uniforms[`u_${name}`] = { value: map };
    shader.uniforms.u_grain = { value: grain() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float shade; varying float vShade; varying vec3 vAt, vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; vAt = position; vOut = normal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying float vShade; varying vec3 vAt, vOut;
      uniform sampler2D u_front, u_back, u_top, u_grip, u_ports, u_grain;
      vec2 sheetUv(vec2 mm) { return vec2(mm.x / 140.0, 1.0 - mm.y / 104.0); }
      vec2 skinUv; vec2 zone;
      void findZone() {
        vec3 a = abs(vOut); float Y = (98.4 - vAt.y) / 0.97;
        if (a.z >= a.x && a.z >= a.y) { skinUv = vAt.xy; zone = vOut.z > 0.0 ? texture2D(u_front, sheetUv(vec2(vAt.x + 69.2, Y))).rg : texture2D(u_back, sheetUv(vec2(69.2 - vAt.x, Y))).rg; }
        else if (a.x >= a.y) { skinUv = vAt.zy; zone = vOut.x < 0.0 ? texture2D(u_grip, sheetUv(vec2(vAt.z + 38.9, Y))).rg : texture2D(u_ports, sheetUv(vec2(49.5 - vAt.z, Y))).rg; }
        else { skinUv = vAt.xz; zone = vOut.y > 0.0 ? texture2D(u_top, sheetUv(vec2(69.2 - vAt.x, 49.5 - vAt.z))).rg : vec2(0.0); }
      }`)
      .replace('#include <map_fragment>', 'findZone(); float grainAt = texture2D(u_grain, skinUv / 26.0).r;\ndiffuseColor.rgb *= mix(1.0, 0.62 + 0.3 * grainAt, zone.r) * (1.0 - 0.86 * zone.g);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.7, zone.r);')
      .replace('#include <normal_fragment_maps>', `
        float bump = grainAt * zone.r * 0.2;
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float side = dot(px, cross(py, normal)); vec3 g1 = cross(py, normal), g2 = cross(normal, px);
        normal = normalize(abs(side) * normal - sign(side) * (dFdx(bump) * g1 + dFdy(bump) * g2));`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vShade; reflectedLight.indirectSpecular *= vShade * (1.0 - 0.8 * zone.g); reflectedLight.directDiffuse *= 0.4 + 0.6 * vShade; reflectedLight.directSpecular *= vShade;');
  };
  return material;
}

function geometry({ position, normal: n, index }, shade) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  if (shade) g.setAttribute('shade', new THREE.BufferAttribute(shade, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}
// Wie frei eine Stelle liegt: In Kehlen kommt der Abstand zur Fläche langsamer hoch als im Freien
function shades({ position: p, normal: n }) {
  const out = new Float32Array(p.length / 3);
  for (let i = 0; i < out.length; i++) {
    let hidden = 0;
    for (const [h, w] of [[1.5, 0.3], [4, 0.14], [9, 0.06]]) hidden += w * Math.max(0, h - body(p[i * 3] + n[i * 3] * h, p[i * 3 + 1] + n[i * 3 + 1] * h, p[i * 3 + 2] + n[i * 3 + 2] * h));
    out[i] = Math.max(0.12, 1 - hidden);
  }
  return out;
}

// ---- Bauteile ----
// Punkte [Halbmesser, Höhe] von außen unten nach innen oben, sonst zeigen die Flächen nach innen
const lathe = (points, material, segments = 48) => new Mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), segments), material);
const box = (w, h, d, material, x = 0, y = 0, z = 0) => { const m = new Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); return m; };
// Drehteile entstehen um die y-Achse; hier zeigt ihre Achse nach +z, damit place() sie aufsetzen kann
const upright = mesh => { const g = new Group(); mesh.rotation.x = Math.PI / 2; g.add(mesh); return g; };

function slabShape(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
const panel = (w, h, depth, r, material, bevel = 0.4) => new Mesh(new THREE.ExtrudeGeometry(slabShape(w - bevel * 2, h - bevel * 2, r), { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }), material);

// Runder Knopf mit gewölbter Kante; crown < 0 ergibt eine Mulde
function cap(r, height, material = M.key, crown = 0.25) {
  const e = Math.min(0.6, r * 0.25), points = [[r, -2], [r, height - e]];
  for (let i = 1; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); points.push([r - e + Math.cos(a) * e, height - e + Math.sin(a) * e]); }
  for (let i = 1; i <= 6; i++) { const t = i / 6; points.push([(r - e) * (1 - t), height + crown * (1 - (1 - t) ** 2)]); }
  return upright(lathe(points, material, 40));
}

// Gerändelter Mantel: kreuz ergibt Rauten, sonst gerade Rillen
function knurled(r, half, { teeth = 90, depth = 0.45, rows = 8, cross = true } = {}) {
  const nu = teeth * 2, position = [], index = [], wave = t => Math.abs(((t % 1) + 1) % 1 - 0.5) * 2;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= nu; i++) {
    const v = j / rows, a = (i / nu) * Math.PI * 2, u = i / 2, edge = Math.min(1, Math.min(v, 1 - v) * rows);
    const pattern = cross ? Math.max(wave(u + j / 2), wave(u - j / 2)) : wave(u), q = r - depth * (1 - pattern) - (1 - edge) * 0.35;
    position.push(Math.cos(a) * q, (v * 2 - 1) * half, -Math.sin(a) * q);
    if (j < rows && i < nu) { const n = i + j * (nu + 1), m = n + nu + 1; index.push(n, n + 1, m, m, n + 1, m + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
  g.setIndex(index); g.computeVertexNormals();
  return new Mesh(g, M.knurl);
}
const disc = (r, material, y) => { const m = new Mesh(new THREE.CircleGeometry(r, 64), material); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };

// Gedrehtes Metall: helle und dunkle Strahlen aus der Mitte
function spun(r, draw) {
  const map = canvas(r * 2, r * 2, 24, g => {
    const c = g.createConicGradient(0.4, r, r);
    for (let i = 0; i <= 8; i++) c.addColorStop(i / 8, i % 2 ? '#33343a' : '#62646b');
    g.fillStyle = c; g.fillRect(0, 0, r * 2, r * 2);
    draw?.(g, r);
  });
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.55 });
}

// ---- Bedienelemente ----
const FACE = { color: 'RATE', menu: 'MENU', info: 'INFO', quick: 'Q', magnify: '{btn-magnify}', play: '{playback}', trash: '{erase}', set: 'SET' };
const MODES = ['M', 'B', 'S&F', 'C1', 'C2', 'C3', 'SCN', 'A+', 'Fv', 'P', 'Tv', 'Av'];

function round(id, height, crown) {
  const { at, dir, r } = SPOTS[id], g = place(cap(r, height, M.key, crown), at, dir);
  if (FACE[id]) {
    const small = { MENU: 1.75, INFO: 1.9, RATE: 1.75, SET: 2.1, Q: 2.8 }[FACE[id]] ?? 3.4;
    const label = print(FACE[id], [0, 0, height + Math.max(crown, 0) + 0.06], [0, 0, 1], small, { color: ['color', 'play', 'trash'].includes(id) ? BLUE : WHITE });
    g.add(label);
  }
  return g;
}

function drumKey(drum, top) {
  const g = new Group(), half = (drum.to - drum.from) / 2;
  g.position.set(drum.x, drum.from + half, drum.z);
  return { g, half, top: [0, half + 0.02, 0], add: (...m) => g.add(...m) };
}

const BUILD = {
  shutter() {
    const { at, dir, r } = SPOTS.shutter, g = place(new Group(), at, dir);
    const button = cap(r, 1, paint(0x3a3b3f, 0.16, 0.6), -0.5), ring = upright(lathe([[r + 2, -1], [r + 1.7, 0.1], [r + 0.9, 0.35], [r + 0.3, -1]], M.key));
    g.add(button, ring); g.scale.set(1.04, 0.94, 1);
    return g;
  },
  dof: () => { const { at, dir, r } = SPOTS.dof, g = place(cap(r, 1.7, M.key, -0.3), at, dir); g.add(upright(lathe([[r + 2.3, -1], [r + 1.6, 0.8], [r + 0.8, 0.5], [r + 0.5, -2]], M.plastic))); return g; },
  release() {
    const { at, dir } = SPOTS.release, s = new THREE.Shape();
    [[-7, 7.4], [1, 6.6], [3.6, 4.4], [4, 0], [3.6, -4.4], [1, -6.6], [-7, -7.4]].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
    return place(new Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 4 }), M.key), at, dir);
  },
  mfn: () => round('mfn', 0.8, 0.1),
  main() {
    const g = new Group(), wheel = new Group();
    wheel.rotation.x = Math.PI / 2;
    wheel.add(knurled(MAIN.r, MAIN.half, { teeth: 64, depth: 0.4, rows: 6 }), lathe([[0, -MAIN.half], [MAIN.r - 0.7, -MAIN.half]], M.dark), lathe([[MAIN.r - 0.7, MAIN.half], [0, MAIN.half]], M.dark));
    wheel.position.set(MAIN.x, MAIN.y, MAIN.z);
    g.add(wheel);
    return g;
  },
  rec() { const g = round('rec', 0.7, -0.15), dot = upright(lathe([[1.35, 0.4], [1.2, 0.72], [0, 0.78]], M.red, 24)); g.add(dot); return g; },
  mode() {
    const { g, half } = drumKey(DRUMS.mode), r = DRUMS.mode.r;
    const lid = disc(r - 0.9, spun(r - 0.9, (c, m) => MODES.forEach((text, i) => {
      // Tv steht an der weißen Marke links; die Reihenfolge läuft im Uhrzeigersinn
      c.save(); c.translate(m, m); c.rotate(((i - 10) / MODES.length) * Math.PI * 2); c.translate(-m + 2, 0);
      stamp(c, text, 0.3, 0, text.length > 2 ? 1.9 : 2.3, text === 'A+' ? '#7fe0c4' : WHITE);
      c.restore();
    })), half + 0.02);
    lid.rotation.z = Math.PI;
    g.add(knurled(r, half, { teeth: 100, rows: 8 }), lid, lathe([[r - 0.4, half - 0.35], [r - 0.9, half + 0.02]], M.key, 72), lathe([[r - 0.8, -half - 2.6], [r - 0.8, -half + 0.4]], M.dark, 48));
    return g;
  },
  power() {
    // Flacher Ring unter dem geriffelten Rad, daran der Hebel
    const { x, z, r } = DRUMS.dial2, g = new Group(), s = new THREE.Shape(), arm = LEVER.reach, foot = r + 0.4;
    s.moveTo(-2.8, foot); s.lineTo(2.6, foot); s.lineTo(2.6, arm - 1.4); s.quadraticCurveTo(2.2, arm, 0.6, arm); s.lineTo(-1.4, arm); s.quadraticCurveTo(-2.6, arm, -2.8, arm - 1.6); s.closePath();
    const lever = new Mesh(new THREE.ExtrudeGeometry(s, { depth: up(16.6) - up(20.6), bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 3, curveSegments: 24 }), M.key);
    lever.rotation.x = Math.PI / 2; lever.position.y = up(16.6);
    const collar = lathe([[r - 0.5, up(22)], [r + 0.5, up(22)], [r + 0.5, up(20.9)], [r + 0.2, up(20.6)], [r - 0.5, up(20.6)]], M.key, 72);
    const turn = new Group(); turn.add(lever, collar); turn.rotation.y = -LEVER.angle; turn.position.set(x, 0, z);
    g.add(turn);
    return g;
  },
  dial2() {
    const { g, half } = drumKey(DRUMS.dial2), r = DRUMS.dial2.r;
    g.add(knurled(r, half - 0.4, { teeth: 90, rows: 6 }), disc(r - 0.7, spun(r - 0.7), half + 0.02), lathe([[r - 0.2, half - 0.6], [r - 0.7, half + 0.02]], M.key, 72), lathe([[r - 1, -half - 1.4], [r - 1, -half + 0.4]], M.dark, 48));
    return g;
  },
  switch() {
    const { g, half } = drumKey(DRUMS.switch), r = DRUMS.switch.r;
    g.add(lathe([[r, -half - 1], [r, half - 0.5], [r - 0.5, half], [0, half]], M.key));
    const blade = panel(2.4, r * 2 + 2.6, 1.2, 1, M.knurl, 0.3);
    blade.rotation.x = -Math.PI / 2; blade.position.set(0, half - 0.2, -0.9);
    const mark = box(0.5, 0.1, 3.4, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, half + 1.36, 3.4);
    g.add(blade, mark);
    return g;
  },
  diopter() {
    const [x, y, z] = SPOTS.diopter.at, g = new Group(), wheel = knurled(5.4, 2, { teeth: 24, depth: 0.7, rows: 2, cross: false });
    const whole = new Group(); whole.rotation.x = Math.PI / 2; whole.position.set(x + 2.6, y, z);
    // Das Rad liegt in einer runden Fassung, die aus dem Gehäuse kommt
    whole.add(wheel, lathe([[0, -1.9], [4.6, -1.9]], M.key), lathe([[5.7, 1.6], [6.1, -0.9], [6.7, -1.2], [7.2, -0.7], [7.5, 2], [7.9, 14]], M.plastic, 64));
    g.add(whole);
    return g;
  },
  stick() {
    const { at, dir, r } = SPOTS.stick, g = place(new Group(), at, dir), dome = knurled(2.9, 0.5, { teeth: 20, depth: 0.3, rows: 2 });
    dome.rotation.x = Math.PI / 2; dome.position.z = 2;
    g.add(upright(lathe([[r, -1], [r, 0.7], [r - 0.6, 1.4], [r - 1.6, 1.5], [3, 1.1]], M.rubber)), dome, upright(lathe([[2.7, 2.3], [2.2, 2.75], [0, 2.9]], M.knurl, 14)));
    return g;
  },
  dial1() {
    const { x, y, z, outer, inner } = WHEEL, n = 44, position = [], index = [], rings = [[outer, 0], [outer, 1.1], [outer - 0.7, 1.8], [inner + 1.2, 1.5], [inner, 1]];
    for (const [r, h] of rings) for (let i = 0; i <= n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2, dip = r > inner && h > 0.5 && i % 4 > 1 ? 0.55 : 0;
      position.push(Math.cos(a) * (r - (r === outer ? dip : 0)), Math.sin(a) * (r - (r === outer ? dip : 0)), h - dip * 0.9);
    }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n * 4; i++) { const p = i + j * (n * 4 + 1), q = p + n * 4 + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3)); g.setIndex(index); g.computeVertexNormals();
    return place(new Mesh(g, M.knurl), [x, y, z], [0, 0, -1]);
  },
  set() { const g = round('set', 0.5, 0.15); g.add(upright(lathe([[5.7, -1], [5.5, 0.1], [4.9, 0.1], [4.4, -1.4]], M.dark))); return g; },
  color: () => round('color', 1, 0.15), menu: () => round('menu', 1, 0.15), afon: () => round('afon', 1.1, 0.35), aelock: () => round('aelock', 1.1, 0.35), afpoint: () => round('afpoint', 1.1, 0.35),
  magnify: () => round('magnify', 1, 0.15), info: () => round('info', 1, 0.15), quick: () => round('quick', 1, 0.15), play: () => round('play', 0.8, 0.15), trash: () => round('trash', 0.8, 0.15),
};

// ---- Was keine Taste ist ----
function mount() {
  const g = new Group(), { x, y, z, r, inner } = MOUNT;
  const ring = upright(lathe([[r, -2.6], [r, -0.3], [r - 0.3, 0], [r - 1.7, 0], [r - 1.8, -0.35], [r - 2.3, -0.35], [r - 2.4, 0], [inner + 0.7, 0], [inner + 0.4, -0.2], [inner + 0.4, -2.6]], M.silver, 128));
  ring.position.set(x, y, z);
  const tube = upright(lathe([[inner - 0.2, -20], [inner - 0.2, -8], [inner + 0.3, -7.6], [inner + 0.3, -0.6]].map(([a, b]) => [a, b]), paint(0x101113, 0.5, 0, { side: THREE.DoubleSide }), 96));
  tube.position.set(x, y, z);
  const back = box(54, 54, 0.4, M.dark, x, y, 49.5 - 41.2);
  const frame = panel(40.5, 29.5, 0.6, 1, paint(0x17181a, 0.4)), sensor = box(36, 24, 0.3, M.sensor, x, y, 49.5 - 39.4);
  frame.position.set(x, y, 49.5 - 40.8);
  g.add(ring, tube, back, frame, sensor);
  for (const a of [54, 126, 198, 270, 342]) {
    const t = ((a + (a === 198 || a === 342 ? 4 : 0)) * Math.PI) / 180, screw = new Group();
    screw.add(upright(lathe([[1.5, -0.1], [1.5, 0.12], [1.2, 0.2], [0, 0.2]], M.steel, 24)), box(1.7, 0.34, 0.1, M.dark, 0, 0, 0.2), box(0.34, 1.7, 0.1, M.dark, 0, 0, 0.2));
    screw.position.set(x + Math.cos(t) * (inner + 3.4), y + Math.sin(t) * (inner + 3.4), z); screw.rotation.z = a;
    g.add(screw);
  }
  const mark = panel(1.3, 3.2, 0.1, 0.4, M.red, 0.1); mark.position.set(x, y + r - 4.6, z);
  const pin = upright(lathe([[1.1, -1], [1.1, 1], [0.8, 1.3], [0, 1.3]], M.steel, 24)); pin.position.set(x + r - 4.4, y, z);
  g.add(mark, pin);
  const bar = new THREE.Shape(); bar.absarc(0, 0, inner, Math.PI * 1.24, Math.PI * 1.76, false); bar.absarc(0, 0, inner - 5, Math.PI * 1.74, Math.PI * 1.26, true);
  const rail = new Mesh(new THREE.ExtrudeGeometry(bar, { depth: 4, bevelSize: 0.3, bevelThickness: 0.3, curveSegments: 24 }), M.plastic); rail.position.set(x, y, z - 8);
  g.add(rail);
  for (let i = 0; i < 12; i++) { const a = Math.PI * (1.3 + (i / 11) * 0.4), p = upright(lathe([[0.5, 0], [0.5, 0.3], [0.3, 0.55], [0, 0.6]], M.gold, 12)); p.position.set(x + Math.cos(a) * (inner - 2.6), y + Math.sin(a) * (inner - 2.6), z - 3.7); g.add(p); }
  return g;
}

function shoe() {
  const g = new Group(), { x, from, to, half, top } = SHOE, mid = (from + to) / 2, deep = to - from, floor = top - 2.6;
  g.add(box(half * 2, 0.6, deep, M.dark, x, floor, mid));
  const plate = box(half * 1.3, 0.5, deep * 0.74, M.plate, x, floor + 0.4, mid - deep * 0.1); g.add(plate);
  for (const s of [-1, 1]) g.add(box(1, 2.6, deep, M.rail, x + s * (half - 0.5), top - 1.3, mid), box(4, 0.7, deep, M.rail, x + s * (half - 2), top - 0.35, mid));
  g.add(box(half * 2, 0.7, 5, M.rail, x, top - 0.35, to - 2.5));
  const contact = (dx, dz, r, m) => { const c = disc(r, m, floor + 0.72); c.position.x = x + dx; c.position.z = mid + dz; g.add(c); };
  contact(0, -1, 1.9, M.gold); contact(2, -5, 0.9, M.gold); contact(-2, -5, 0.9, M.gold); contact(2, -8.4, 0.9, M.gold); contact(-2, -8.4, 0.9, M.gold); contact(0, 5.4, 1.2, M.dark);
  g.add(box(half * 2 + 3, 3.4, deep + 3, M.plastic, x, top - 4.4, mid));
  return g;
}

function finder() {
  const g = new Group(), net = surfaceNet(cup, [[-10, 54, -42], [46, 98, -28]], 1.2);
  g.add(new Mesh(geometry(net), M.rubber));
  const [x, y] = fromRear(51.2, 21.8), glass = panel(20.4, 14.2, 0.3, 2, M.lens, 0.2), eye = box(9.6, 4.4, 0.4, M.glass);
  place(glass, [x, y, 49.5 - 80], [0, 0, -1]); eye.position.set(x, up(33.4), 49.5 - 80);
  const wall = panel(26, 25, 0.2, 1.4, M.plastic, 0.1); place(wall, [x, up(24), 49.5 - 79.5], [0, 0, -1]);
  g.add(wall, glass, eye);
  return g;
}

function monitor() {
  const g = new Group(), [x, y] = fromRear(49, 71), back = 49.5 - 71.6;
  const frame = place(panel(80.6, 56, 1, 1.6, M.plastic, 0.5), [x, y + 0.6, back], [0, 0, -1]);
  const glass = place(panel(73, 52.4, 0.2, 0.8, M.glass, 0.12), [fromRear(49.8, 0)[0], y + 0.6, back - 1.5], [0, 0, -1]);
  const [hx] = fromRear(4.2, 0), hinge = new Mesh(new THREE.CylinderGeometry(4, 4, 23.2, 32), M.plastic); hinge.position.set(hx, up(71.8), back + 3.2);
  const gap = place(panel(82, 57.2, 0.1, 2, M.dark, 0.1), [x, y + 0.6, back + 0.1], [0, 0, -1]);
  g.add(gap, frame, glass, hinge);
  return g;
}

function lugs() {
  const g = new Group();
  for (const s of [-1, 1]) {
    const shape = slabShape(13.4, 4.6, 1.6); shape.holes.push(slabShape(10.6, 2, 0.9));
    const loop = new Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelSize: 0.2, bevelThickness: 0.2, curveSegments: 8 }), M.steel);
    loop.rotation.y = Math.PI / 2; loop.position.set(s * 65.4 - 0.5, up(21.6), 49.5 - 47.8);
    g.add(loop);
  }
  return g;
}

function prints() {
  const g = new Group(), on = (what, X, D, size, more) => {
    const [x, z] = fromAbove(X, D); let y = 110; while (body(x, y, z) > 0.02) y -= Math.max(0.02, body(x, y, z) * 0.7);
    const n = normal(body, x, y, z, 1.4);
    g.add(print(what, [x + n[0] * 0.2, y + n[1] * 0.2, z + n[2] * 0.2], n, size, more));
  };
  on('M-Fn', 107.4, 18.9, 2); on('{smartphone}', 113, 14.6, 3.4, { color: BLUE });
  on('OFF', 105.2, 42, 1.9); on('LOCK', 115.4, 40, 1.9); on('ON', 124.6, 43.8, 1.9);
  on('{still}', 17.6, 50.2, 3); on('{mov}', 22.6, 50.6, 3);
  const near = (what, id, dx, dy, size, more) => { const { at, dir } = beside(id, dx, dy); g.add(print(what, at, dir, size, more)); };
  near('AF-ON', 'afon', 1, 5.4, 1.7); near('{btn-aelock}', 'aelock', 0, 5.2, 2.6); near('{btn-afframe}', 'afpoint', 0, 5.2, 3.2); near('COLOR', 'color', 0, -5.3, 1.9);
  // Marke am Modus-Wahlrad, Tally-Lampe, Kartenlampe
  const [tx, tz] = fromAbove(75.6, 47.8);
  g.add(box(2, 0.12, 1, new THREE.MeshBasicMaterial({ color: 0xffffff }), tx, up(17.6) + 0.1, tz));
  const lamp = beside('trash', 8.1, 4.3); g.add(place(panel(1.1, 2.4, 0.1, 0.4, paint(0xc9cbd0, 0.3), 0.1), lamp.at, lamp.dir));
  return g;
}

// step: Maschenweite des Gehäuses in Millimetern
export function buildModel(step = 1.5) {
  const model = new Group(), keys = {}, net = surfaceNet(body, [[-73, -4, -44], [73, 102, 54]], step);
  const shell = new Mesh(geometry(net, shades(net)), skin());
  model.add(shell, mount(), shoe(), finder(), monitor(), lugs(), prints());
  for (const [id, build] of Object.entries(BUILD)) {
    const part = build();
    part.traverse(o => { o.userData.key = id; });
    keys[id] = part;
    model.add(part);
  }
  return { model, keys };
}

// Weiches Studiolicht als Umgebung: große helle Flächen, die sich in den Kanten spiegeln
export function studio(renderer) {
  const room = new THREE.Scene(), wall = new Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x55524f, side: THREE.BackSide }));
  const light = (w, h, x, y, z, power) => { const m = new Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(wall);
  light(9, 9, 0, 9.6, 0, 4.6); light(5, 12, -9.4, 2, 5, 5); light(4, 12, 9.4, 1, 4, 4); light(5, 10, 8, 3, -8, 4.5); light(5, 10, -8, 3, -8, 4.5); light(12, 3, 0, 1, 9.6, 1.6);
  const pmrem = new THREE.PMREMGenerator(renderer), { texture } = pmrem.fromScene(room, 0.03);
  pmrem.dispose();
  return texture;
}
