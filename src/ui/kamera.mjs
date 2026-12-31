// Seite „Tasten in 3D“: Drehen, Beschriften, Antippen. Gezeichnet wird nur, wenn sich etwas ändert.
import { THREE } from '../vendor/three.mjs';
import { KEYS } from '../data/keys.mjs';
import { CENTER, FOV, PITCH, VIEWS, layout, lens, nearest, seen } from '../lib/view.mjs';
import { buildModel, studio } from './model.mjs';

const $ = id => document.getElementById(id);
const stage = $('stage'), tags = $('tags'), hint = $('hint'), list = $('keys');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), small = window.matchMedia('(max-width: 45rem)');
const rows = new Map([...list.querySelectorAll('[data-id]')].map(r => [r.dataset.id, r]));
const byId = new Map(KEYS.map((k, i) => [k.id, { ...k, nr: i + 1 }]));

// Schild am Modell; bei wenig Platz blendet die Gestaltung alles bis auf die Nummer aus
const plate = key => `<span class="tag-name"><b>${key.nr}</b> ${key.tag ?? key.name}</span><small>${key.short}</small>`;

const view = { yaw: VIEWS.front.yaw, pitch: VIEWS.front.pitch };
let size = { w: 0, h: 0 }, scene3d = null, frame = 0, glide = 0;
let shown = [], picked = null, onlySeen = small.matches;
let drag = null, turned = false, keyTurn = false;

// ---- Zeichnen ----
function draw() { if (scene3d && !frame) frame = requestAnimationFrame(paint); }
function paint() {
  frame = 0;
  const { renderer, scene, camera } = scene3d, { eye } = lens(view, size);
  camera.aspect = size.w / size.h;
  camera.position.set(...eye);
  camera.lookAt(...CENTER);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

// ---- Beschriften ----
function hideTags() { tags.hidden = true; }
function settle() {
  const { eye, scale, project } = lens(view, size);
  const items = KEYS.flatMap(k => { const spot = seen(k.id, eye); return spot ? [{ id: k.id, at: project(spot.at), inset: spot.inset * scale }] : []; });
  shown = items.map(i => i.id);
  const { kind, w, h, boxes } = layout(items, size), n = v => v.toFixed(1);
  const ends = b => { const [x1, y1, x2, y2] = b.line.map(n); return `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`; };
  tags.dataset.kind = kind;
  tags.innerHTML = `<svg>${boxes.map(b => `<line class="halo" ${ends(b)}/><line ${ends(b)}/>`).join('')}${boxes.map(b => `<circle cx="${n(b.line[2])}" cy="${n(b.line[3])}" r="3"/>`).join('')}</svg>${
    boxes.map(b => `<span class="tag${b.left ? ' left' : ''}" data-id="${b.id}" style="width:${w}px;height:${h}px;transform:translate(${n(b.x)}px,${n(b.y)}px)">${plate(byId.get(b.id))}</span>`).join('')}`;
  tags.hidden = !scene3d;
  hint.textContent = shown.length
    ? `Zu sehen: ${shown.length} von ${KEYS.length}. Ziehen dreht, Antippen erklärt.`
    : 'Von hier ist keine Taste zu sehen. Ziehen dreht weiter.';
  markPicked();
  filterList();
}
function markPicked() { tags.querySelectorAll('.tag').forEach(t => t.classList.toggle('is-picked', t.dataset.id === picked)); }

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
  if (id && !shown.includes(id)) turnTo(VIEWS[byId.get(id).side]);
  else { markPicked(); filterList(); draw(); }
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

// ---- Drehen ----
const pressView = name => document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
function stopGlide() { const was = glide !== 0; cancelAnimationFrame(glide); glide = 0; return was; }
function turnBy(yaw, pitch) {
  view.yaw = yaw;
  view.pitch = Math.max(PITCH[0], Math.min(PITCH[1], pitch));
  pressView(null);
  hideTags();
  draw();
}
function turnTo(goal) {
  stopGlide();
  const from = { ...view }, yaw = nearest(from.yaw, goal.yaw), start = performance.now(), ms = calm.matches || !scene3d ? 0 : 450;
  pressView(Object.keys(VIEWS).find(name => VIEWS[name] === goal));
  hideTags();
  (function step(now) {
    const t = ms ? Math.max(0, Math.min(1, (now - start) / ms)) : 1, e = 1 - (1 - t) ** 3;
    view.yaw = from.yaw + (yaw - from.yaw) * e;
    view.pitch = from.pitch + (goal.pitch - from.pitch) * e;
    draw();
    glide = t < 1 ? requestAnimationFrame(step) : 0;
    if (!glide) settle();
  })(start);
}
$('views').addEventListener('click', e => { const name = e.target.closest('button')?.dataset.view; if (name) turnTo(VIEWS[name]); });

stage.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  turned = false;
  drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: stopGlide(), ...view };
});
stage.addEventListener('pointermove', e => {
  if (drag?.pointer !== e.pointerId) return;
  if (!e.buttons) return drop(e);
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!turned) {
    // Ein kurzes Verwackeln beim Antippen soll noch nichts drehen
    if (Math.hypot(dx, dy) < 6) return;
    turned = drag.moved = true;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-turning');
  }
  const speed = Math.PI / Math.min(size.w, 560);
  turnBy(drag.yaw - dx * speed, drag.pitch + dy * speed);
});
function drop(e) {
  if (drag?.pointer !== e.pointerId) return;
  const { moved } = drag;
  drag = null;
  stage.classList.remove('is-turning');
  if (moved) settle();
}
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, drop);
// Ein Finger gehört zuerst dem Bild darunter. Übernimmt ihn die Fläche, meldet das Bild den Verlust, losgelassen ist er damit nicht.
stage.addEventListener('lostpointercapture', e => { if (e.target === stage) drop(e); });

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
stage.addEventListener('keydown', e => {
  const way = ARROWS[e.key];
  if (!way || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  stopGlide();
  keyTurn = true;
  turnBy(view.yaw - way[0] * 0.14, view.pitch + way[1] * 0.14);
});
const keyDone = () => { if (keyTurn) { keyTurn = false; settle(); } };
stage.addEventListener('keyup', keyDone);
stage.addEventListener('blur', keyDone);

// ---- Antippen: Schild, sonst die Taste am Modell, sonst die nächste in Fingerbreite ----
function keyAt(e) {
  const box = stage.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
  const { camera, model } = scene3d, ray = new THREE.Raycaster();
  camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
  const hit = ray.intersectObject(model, true)[0]?.object.userData.key;
  if (hit) return hit;
  const { eye, project } = lens(view, size);
  const near = shown.map(id => { const [px, py] = project(seen(id, eye).at); return [Math.hypot(px - x, py - y), id]; }).sort((a, b) => a[0] - b[0])[0];
  return near && near[0] < 22 ? near[1] : null;
}
stage.addEventListener('click', e => {
  if (turned || !scene3d) return;
  const id = e.target.closest('[data-id]')?.dataset.id ?? keyAt(e);
  if (id) pick(id);
});

// ---- Start: erst die Seite zeigen, dann das Modell aufbauen ----
function measure() {
  size = { w: stage.clientWidth, h: stage.clientHeight };
  if (!size.w || !size.h) return;
  scene3d?.renderer.setSize(size.w, size.h, false);
  if (!drag && !glide && !keyTurn) settle();
  draw();
}
function start() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, alpha: true }); } catch {
    $('show').hidden = $('filter').hidden = true;
    $('no-model').hidden = false;
    onlySeen = false;
    return filterList();
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 9000), lamp = new THREE.DirectionalLight(0xffffff, 1.7);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.8;
  // Die Lampe hängt an der Kamera, damit jede Seite gut zu sehen ist
  lamp.position.set(-140, 260, 0);
  camera.add(lamp);
  const { model, keys } = buildModel(small.matches ? 2 : 1.5);
  scene.add(camera, model);
  scene3d = { renderer, scene, camera, model, keys };
  // Gibt der Browser den Grafikspeicher frei, ist auch das Umgebungslicht weg
  $('canvas').addEventListener('webglcontextrestored', () => { scene.environment = studio(renderer); draw(); });
  if (picked) tint(picked, true);
  $('wait').hidden = true;
  measure();
}
$('show').hidden = $('filter').hidden = false;
pressView('front');
new ResizeObserver(measure).observe(stage);
requestAnimationFrame(() => setTimeout(start));
