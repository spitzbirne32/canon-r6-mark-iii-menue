// Seite „Kamera in 3D“: Drehen, Zoomen, Beschriften, Antippen, Klappen öffnen. Gezeichnet wird nur, wenn sich etwas ändert.
import { THREE } from '../vendor/three.mjs';
import { KEYS } from '../data/keys.mjs';
import { CENTER, FOV, PITCH, VIEWS, ZOOM, label, lens, marks, nearest, seen, wanted } from '../lib/view.mjs';
import { anchor, blend, grab, notch, step } from '../lib/zoom.mjs';
import { buildModel, studio } from './model.mjs';

const $ = id => document.getElementById(id);
const stage = $('stage'), tags = $('tags'), hint = $('hint'), list = $('keys');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), small = window.matchMedia('(max-width: 45rem)'), finger = window.matchMedia('(pointer: coarse)');
const rows = new Map([...list.querySelectorAll('[data-id]')].map(r => [r.dataset.id, r]));
const byId = new Map(KEYS.map((k, i) => [k.id, { ...k, nr: i + 1 }]));
// Was hinter den Klappen liegt, ist auf schmalen Flächen nur wenige Bildpunkte groß und wird beim Auswählen herangeholt
const ASIDE = new Set(['ports', 'grip']), CLOSE = 2.2;
const nearer = id => (size.w < 620 && ASIDE.has(byId.get(id).side) ? CLOSE : 1);

// Schild am Modell; bei wenig Platz blendet die Gestaltung alles bis auf die Nummer aus
const plate = key => `<span class="tag-name"><b>${key.nr}</b> ${key.tag ?? key.name}</span><small>${key.short}</small>`;

// open: 0 sind die Klappen zu, 1 sind sie offen, dazwischen schwingen sie gerade
const view = { yaw: VIEWS.front.yaw, pitch: VIEWS.front.pitch, zoom: 1, focus: CENTER, open: 0 };
let size = { w: 0, h: 0 }, scene3d = null, frame = 0, glide = 0;
// shown: was man von hier sieht, ob mit Schild oder ohne; dots: wo die Linien der Schilder enden; every: alle Schilder zeigen
let shown = [], dots = [], picked = null, every = false, onlySeen = small.matches;
let goal = null, grip = null, swiped = false, keyTurn = false, pause = 0;

// ---- Zeichnen ----
function draw() { if (scene3d && !frame) frame = requestAnimationFrame(paint); }
function paint() {
  frame = 0;
  const { renderer, scene, camera, swing } = scene3d, { eye, crop } = lens(view, size);
  swing(view.open);
  camera.position.set(...eye);
  camera.lookAt(...CENTER);
  camera.setViewOffset(size.w, size.h, ...crop);
  renderer.render(scene, camera);
}

// ---- Beschriften ----
// Die Schilder, wie sie jetzt stehen oder nach der laufenden Drehung stehen werden
const labels = (v = glide ? goal : view) => label(marks(v, size), size, v.zoom, wanted(every, picked));
function hideTags() { tags.hidden = true; }
function settle() {
  // Mit zwei Fingern trifft niemand die ganze Kamera genau
  if (view.zoom < 1.01) view.zoom = 1;
  const { kind, boxes } = labels(), all = every ? boxes : label(marks(view, size), size, view.zoom).boxes, n = v => v.toFixed(1);
  const ends = b => { const [x1, y1, x2, y2] = b.line.map(n); return `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`; };
  shown = [...new Set([...all, ...boxes].map(b => b.id))];
  dots = boxes.map(b => [b.id, b.line[2], b.line[3]]);
  tags.dataset.kind = kind;
  tags.innerHTML = `<svg>${boxes.map(b => `<line class="halo" ${ends(b)}/><line ${ends(b)}/>`).join('')}${boxes.map(b => `<circle cx="${n(b.line[2])}" cy="${n(b.line[3])}" r="3"/>`).join('')}</svg>${
    boxes.map(b => `<span class="tag${b.left ? ' left' : ''}" data-id="${b.id}" style="width:${b.w}px;height:${b.h}px;transform:translate(${n(b.x)}px,${n(b.y)}px)">${plate(byId.get(b.id))}</span>`).join('')}`;
  tags.hidden = !scene3d;
  limitZoom(view.zoom);
  markPicked();
  filterList();
}
function markPicked() {
  tags.querySelectorAll('.tag').forEach(t => t.classList.toggle('is-picked', t.dataset.id === picked));
  const how = !finger.matches ? 'Ziehen dreht, Scrollen zoomt, Anklicken erklärt.' : small.matches ? 'Ziehen dreht, Antippen erklärt.' : 'Ziehen dreht, zwei Finger zoomen, Antippen erklärt.';
  // Von der Seite sieht man geschlossene Klappen, sonst gibt es dahinter nichts zu entdecken
  const behind = !view.open && marks({ ...view, open: 1 }, size).some(m => !shown.includes(m.id) && ASIDE.has(byId.get(m.id).side)), lift = `Klappe ${finger.matches ? 'antippen' : 'anklicken'} öffnet sie.`;
  hint.textContent = shown.length
    ? `Zu sehen: ${shown.length} von ${KEYS.length}. ${shown.includes(picked) ? `Nochmal ${finger.matches ? 'antippen' : 'anklicken'} wählt ab.` : behind ? lift : how}`
    : `${view.zoom > 1 ? 'In diesem Ausschnitt' : 'Von hier'} ist keine Taste zu sehen. ${behind ? lift : 'Ziehen dreht weiter.'}`;
}
// Beschriftet wird erst, wenn niemand mehr dreht oder zoomt
const still = () => !held.size && !glide && !keyTurn && !pause;
function rest() { if (still()) settle(); }
$('all').addEventListener('click', () => { every = !every; $('all').setAttribute('aria-checked', String(every)); rest(); });

// ---- Liste ----
function filterList() {
  for (const [id, row] of rows) row.hidden = onlySeen && !shown.includes(id) && id !== picked;
  list.querySelectorAll('.key-side').forEach(side => { side.hidden = !side.querySelector('[data-id]:not([hidden])'); });
  $('none').hidden = !onlySeen || shown.length > 0;
  document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.filter === 'seen') === onlySeen)));
}

// Ausgewählte Taste am Modell einfärben
const tinted = new Map();
function tint(id, on) {
  scene3d?.keys[id]?.traverse(o => {
    if (!o.isMesh || !o.material.emissive) return;
    if (!on) { o.material = o.userData.plain ?? o.material; return; }
    o.userData.plain = o.material;
    if (!tinted.has(o.material)) { const m = o.material.clone(); m.emissive.set(0xd8452f); m.emissiveIntensity = 0.75; tinted.set(o.material, m); }
    o.material = tinted.get(o.material);
  });
}
function pick(id) {
  if (picked) tint(picked, false);
  picked = id;
  for (const [key, row] of rows) row.open = key === id;
  if (id) tint(id, true);
  if (id && (!labels().boxes.some(b => b.id === id) || (glide ? goal : view).zoom < nearer(id))) bring(id);
  else {
    // Mit der Auswahl wechselt auch ihr Schild. Bewegt sich noch etwas, kommt es danach.
    if (still()) settle(); else { markPicked(); filterList(); }
    draw();
  }
  if (id) rows.get(id).scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}
list.addEventListener('toggle', e => {
  const id = e.target.dataset?.id;
  if (!id) return;
  if (e.target.open && id !== picked) pick(id);
  else if (!e.target.open && id === picked) pick(null);
}, true);
$('filter').addEventListener('click', e => {
  const which = e.target.closest('button')?.dataset.filter;
  if (which) { onlySeen = which === 'seen'; filterList(); }
});

// Holt eine Taste ins Bild. Ist sie vergrößert nur aus dem Ausschnitt gerutscht, genügt Verschieben, sonst dreht sich die Kamera.
function bring(id) {
  const spot = v => seen(id, lens(v, size).eye, v.open)?.at, side = VIEWS[byId.get(id).side], from = glide ? goal : view, zoom = Math.max(from.zoom, nearer(id)), here = zoom > 1 && spot(from);
  turnTo(here ? { ...from, zoom, focus: here } : { ...side, zoom, focus: spot(side) });
}

// ---- Drehen ----
const same = (a, b) => Math.abs(nearest(a.yaw, b.yaw) - a.yaw) < 1e-6 && Math.abs(a.pitch - b.pitch) < 1e-6;
const pressView = name => document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
function stopGlide() {
  if (!glide) return;
  cancelAnimationFrame(glide);
  glide = 0;
  if (!same(view, goal)) pressView(null);
  // Wer mitten im Schwenk zufasst, soll keine halb offenen Klappen behalten
  view.open = goal.open;
}
function turnBy(yaw, pitch) {
  view.yaw = yaw;
  view.pitch = Math.max(PITCH[0], Math.min(PITCH[1], pitch));
  pressView(null);
  hideTags();
  draw();
}
function turnTo({ yaw, pitch, zoom = 1, focus = CENTER, open = 0 }) {
  const from = { ...view };
  stopGlide();
  const start = performance.now(), ms = calm.matches || !scene3d ? 0 : 450;
  goal = { yaw: nearest(from.yaw, yaw), pitch, zoom, focus, open };
  $('flaps').setAttribute('aria-pressed', String(open > 0));
  pressView(Object.keys(VIEWS).find(name => same(VIEWS[name], goal)));
  limitZoom(zoom);
  hideTags();
  (function move(now) {
    const t = ms ? Math.max(0, Math.min(1, (now - start) / ms)) : 1;
    Object.assign(view, blend(from, goal, 1 - (1 - t) ** 3));
    draw();
    glide = t < 1 ? requestAnimationFrame(move) : 0;
    if (!glide) rest();
  })(start);
}
$('views').addEventListener('click', e => { const name = e.target.closest('button')?.dataset.view; if (name) turnTo(VIEWS[name]); });
// Klappen auf oder zu, ohne dass sich sonst etwas bewegt
function toggleFlaps() { const from = glide ? goal : view; turnTo({ ...from, open: from.open ? 0 : 1 }); }
$('flaps').addEventListener('click', toggleFlaps);

// Ein Zeiger dreht, zwei Finger zoomen und verschieben. held merkt sich, wo sie gerade sind, grip, wie es beim Zufassen war.
const held = new Map();
const points = () => { const box = stage.getBoundingClientRect(); return [...held.values()].map(([x, y]) => [x - box.left, y - box.top]); };
const middle = p => [0, 1].map(i => p.reduce((sum, q) => sum + q[i], 0) / p.length);
const spread = ([a, b]) => Math.max(30, Math.hypot(a[0] - b[0], a[1] - b[1]));
function take() {
  const p = points();
  grip = p.length ? { at: middle(p), wide: p.length === 2 ? spread(p) : 0, turning: false, view: { ...view } } : null;
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  if (e.isPrimary) { held.clear(); swiped = false; }
  if (held.size === 2) return;
  stopGlide();
  held.set(e.pointerId, [e.clientX, e.clientY]);
  take();
  if (held.size < 2) return;
  swiped = true;
  for (const id of held.keys()) stage.setPointerCapture(id);
});
stage.addEventListener('pointermove', e => {
  if (!held.has(e.pointerId)) return;
  if (!e.buttons) return drop(e);
  held.set(e.pointerId, [e.clientX, e.clientY]);
  const p = points(), at = middle(p);
  if (p.length === 2) {
    Object.assign(view, grab(grip.view, size, (grip.view.zoom * spread(p)) / grip.wide, grip.at, at));
    hideTags();
    return draw();
  }
  const dx = at[0] - grip.at[0], dy = at[1] - grip.at[1];
  if (!grip.turning) {
    // Ein kurzes Verwackeln beim Antippen soll noch nichts drehen
    if (Math.hypot(dx, dy) < 6) return;
    grip.turning = swiped = true;
    view.focus = anchor(view, size);
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-turning');
  }
  const speed = Math.PI / Math.min(size.w, 560);
  turnBy(grip.view.yaw - dx * speed, grip.view.pitch + dy * speed);
});
function drop(e) {
  if (!held.delete(e.pointerId)) return;
  stage.classList.remove('is-turning');
  take();
  if (tags.hidden) rest();
}
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, drop);
// Ohne das hält Chrome schnelles Wischen für angestoßenes Scrollen und verschluckt den nächsten Tipp, auch den auf einen Knopf
stage.addEventListener('touchmove', e => { if (swiped) e.preventDefault(); }, { passive: false });
// Ein Finger gehört zuerst dem Bild darunter. Übernimmt ihn die Fläche, meldet das Bild den Verlust, losgelassen ist er damit nicht.
stage.addEventListener('lostpointercapture', e => { if (e.target === stage) drop(e); });

// ---- Zoomen ----
function limitZoom(zoom) { for (const [way, end] of [['in', ZOOM], ['out', 1]]) $('zoom').querySelector(`[data-zoom="${way}"]`).setAttribute('aria-disabled', String(zoom === end)); }
function zoomAt(e, by) {
  const box = stage.getBoundingClientRect(), next = grab(view, size, view.zoom * by, [e.clientX - box.left, e.clientY - box.top]);
  if (next.zoom === view.zoom) return;
  stopGlide();
  Object.assign(view, next, { yaw: view.yaw, pitch: view.pitch, open: view.open });
  hideTags();
  draw();
  clearTimeout(pause);
  pause = setTimeout(() => { pause = 0; rest(); }, 180);
}
// Ist die ganze Kamera zu sehen, scrollt das Mausrad nach unten weiter die Seite. Eine Bewegung bleibt bei dem, womit sie angefangen hat.
let rolled = -Infinity, zooming = false;
stage.addEventListener('wheel', e => {
  const by = notch(e);
  if (by === 1) return;
  if (e.timeStamp - rolled > 250) zooming = view.zoom > 1 || by > 1;
  rolled = e.timeStamp;
  if (!zooming && !e.ctrlKey) return;
  e.preventDefault();
  zoomAt(e, by);
}, { passive: false });
// Safari auf dem Mac meldet das Auseinanderziehen auf dem Touchpad als eigene Geste, auf dem iPhone zusätzlich zu den Fingern
let pulled = 1;
stage.addEventListener('gesturestart', e => { e.preventDefault(); pulled = 1; });
stage.addEventListener('gesturechange', e => { e.preventDefault(); if (!held.size) zoomAt(e, e.scale / pulled); pulled = e.scale; });
// Knöpfe und Tastatur: auf die ausgewählte Taste zu, wenn sie im Bild ist, sonst auf die Bildmitte
function zoomStep(way) {
  const from = glide ? goal : view, zoom = step(from.zoom, way), { eye, project } = lens(from, size), spot = picked && seen(picked, eye, from.open);
  if (zoom === from.zoom) return;
  const [x, y] = spot ? project(spot.at) : [-1, -1];
  turnTo(grab(from, size, zoom, x > 0 && x < size.w && y > 0 && y < size.h ? [x, y] : [size.w / 2, size.h / 2]));
}
$('zoom').addEventListener('click', e => { const way = e.target.closest('button')?.dataset.zoom; if (way) zoomStep(way === 'in' ? 1 : -1); });

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, SIGNS = { '+': 1, '=': 1, '-': -1 };
stage.addEventListener('keydown', e => {
  const way = ARROWS[e.key];
  if (!way && !SIGNS[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  if (!way) return zoomStep(SIGNS[e.key]);
  stopGlide();
  if (!keyTurn) view.focus = anchor(view, size);
  keyTurn = true;
  turnBy(view.yaw - way[0] * 0.14, view.pitch + way[1] * 0.14);
});
const keyDone = () => { if (keyTurn) { keyTurn = false; rest(); } };
stage.addEventListener('keyup', keyDone);
stage.addEventListener('blur', keyDone);

// ---- Antippen wählt aus, noch einmal wählt wieder ab: Schild oder sein Punkt, sonst die Taste am Modell, sonst die nächste in Fingerbreite.
// Erst wenn dort keine ist, gilt es der Klappe darunter. ----
const nearby = (list, x, y, far) => list.map(([id, px, py]) => [Math.hypot(px - x, py - y), id]).filter(([d]) => d < far).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
function keyAt(e) {
  const box = stage.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, { eye, project } = lens(view, size);
  const middles = shown.map(id => [id, ...project(seen(id, eye, view.open).at)]);
  // Flach von der Seite ragt am Modell manchmal schon die Nachbartaste vor die beschriftete Stelle
  const labelled = nearby([...dots, ...middles], x, y, 6);
  if (labelled) return { key: labelled };
  const { camera, hit } = scene3d, ray = new THREE.Raycaster();
  camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
  const { key, flap } = hit(ray);
  return { key: key ?? nearby(middles, x, y, 22), flap };
}
stage.addEventListener('click', e => {
  if (swiped || !scene3d) return;
  const tag = e.target.closest('[data-id]')?.dataset.id, { key: id, flap } = tag ? { key: tag } : keyAt(e);
  if (id) pick(id === picked ? null : id);
  else if (flap) toggleFlaps();
});

// Safari auf dem iPhone zeigt gedrückte Knöpfe erst, wenn jemand auf Berührungen hört
document.addEventListener('touchstart', () => {}, { passive: true });

// ---- Start: erst die Seite zeigen, dann das Modell aufbauen ----
function measure() {
  size = { w: stage.clientWidth, h: stage.clientHeight, text: Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16) };
  if (!size.w || !size.h) return;
  if (scene3d) {
    const { renderer } = scene3d, dense = Math.min(window.devicePixelRatio, 2);
    if (renderer.getPixelRatio() !== dense) renderer.setPixelRatio(dense);
    renderer.setSize(size.w, size.h, false);
  }
  rest();
  draw();
}
// Zoomen im Browser und ein anderer Bildschirm ändern die Pixeldichte, nicht immer auch die Fläche
function watchDensity() {
  window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', () => { watchDensity(); measure(); }, { once: true });
}
function start() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, alpha: true }); } catch {
    $('show').hidden = $('filter').hidden = true;
    $('no-model').hidden = false;
    onlySeen = false;
    return filterList();
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 9000), lamp = new THREE.DirectionalLight(0xffffff, 1.7);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.8;
  // Die Lampe hängt an der Kamera, damit jede Seite gut zu sehen ist
  lamp.position.set(-140, 260, 0);
  camera.add(lamp);
  const { model, ...parts } = buildModel(small.matches ? 2 : 1.5);
  scene.add(camera, model);
  scene3d = { renderer, scene, camera, ...parts };
  // Gibt der Browser den Grafikspeicher frei, ist auch das Umgebungslicht weg
  $('canvas').addEventListener('webglcontextrestored', () => { scene.environment = studio(renderer); draw(); });
  if (picked) tint(picked, true);
  $('wait').hidden = true;
  measure();
}
pressView('front');
// Der Schalter wird mit der Schrift breiter: So fällt auf, wenn jemand sie größer stellt, ohne dass sich die Fläche ändert
const sizes = new ResizeObserver(measure);
sizes.observe(stage);
sizes.observe($('all'));
watchDensity();
requestAnimationFrame(() => setTimeout(start));
