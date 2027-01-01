import { TABS, MENU } from '../data/index.mjs';
import { createState, setMode, move, open, enter, back, jump, screen, setValue, resetAll, refresh, restore, showValue, pathOf, pressInfo, pressQuick, pressColor } from '../lib/menu.mjs';
import { buildIndex, caption, placesOf } from '../lib/search.mjs';
import { route } from '../lib/route.mjs';
import { named, plain } from '../lib/symbols.mjs';
import { address, linked } from '../lib/keys.mjs';
import { icon, rich } from './icons.mjs';
import { drawScreen } from './screen.mjs';
import { drawPanel } from './panel.mjs';
import { searchBox } from './searchbox.mjs';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const STEP_MS = 1500;
const finger = window.matchMedia('(pointer: coarse)');
const help = () => (finger.matches ? 'Einträge antippen oder die Räder und Tasten benutzen.' : 'Einträge anklicken oder die Räder und Tasten benutzen. Tastatur: Pfeile, Enter für SET, Esc für MENU, Schrägstrich für die Suche.');
const $ = id => document.getElementById(id);
const camera = $('camera'), lcd = $('lcd'), slip = $('slip'), hint = $('hint'), reset = $('reset'), brief = $('brief'), tripKey = $('trip');

const store = (() => { try { return window.localStorage; } catch { return undefined; } })();
const s = createState(MENU, store);
const index = buildIndex(TABS, MENU);
let lang = 'de';
// Solange ein Weg gezeigt wird, bleibt der Zettel beim Ziel, auch wenn der Bildschirm Zwischenschritte zeigt
let trip = null; // { path, step, timer }

const nodeAt = path => path.sub.reduce((node, id) => node.children.find(c => c.id === id), MENU[path.mode][path.tab][path.page].items[path.row]);
function stepsTo(path) {
  const places = placesOf(index, path.tab, nodeAt(path).id);
  const single = !places.photo || !places.movie;
  return route(TABS, MENU, path, single ? (path.mode === 'photo' ? 'movie' : 'photo') : path.mode, lang);
}

function draw({ focus = false } = {}) {
  const inside = lcd.contains(document.activeElement), turned = inside && document.activeElement.dataset.turn;
  lcd.lang = lang;
  drawScreen(lcd, s, lang);
  const path = trip?.path ?? pathOf(s), node = nodeAt(path), steps = stepsTo(path);
  const stepFocus = slip.contains(document.activeElement) ? document.activeElement.dataset : null;
  drawPanel(slip, { s, node, path, places: placesOf(index, path.tab, node.id), steps, current: trip?.step ?? -1, playing: Boolean(trip?.timer), lang });
  if (stepFocus?.step) slip.querySelector(`[data-step="${stepFocus.step}"]`)?.focus({ preventScroll: true });
  else if (stepFocus && 'play' in stepFocus) slip.querySelector('[data-play]')?.focus({ preventScroll: true });
  // Der gedrückte Knopf kann mit dem Neuzeichnen verschwunden sein; dann bekommt der Zettel den Fokus
  if (stepFocus && !slip.contains(document.activeElement)) slip.focus({ preventScroll: true });
  // Pfeile am Regler behalten den Fokus, sonst würde das nächste Enter schon speichern
  if (focus || inside) (lcd.querySelector(`[data-turn="${turned || '-'}"]`) ?? lcd.querySelector('[data-focus]')).focus({ preventScroll: true });
  light(trip && trip.step >= 0 ? steps[trip.step].control : null);
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode)));
  reset.hidden = !Object.keys(s.values).length;
  tripKey.hidden = !trip;
  tripKey.textContent = trip?.timer ? 'Anhalten' : 'Zur Liste';
  const { name, where } = caption({ ...index.entries.get(`${path.tab}/${node.id}`), path, option: path.option }, lang);
  $('brief-name').innerHTML = rich(named(name));
  $('brief-where').textContent = where;
  if (moved) remember(path);
  moved = true;
}

// Der gewählte Punkt steht in der Adresse, damit er das Neuladen übersteht und sich verschicken lässt. Beim ersten Zeichnen
// bleibt sie, wie sie ist, und schnelles Drehen schreibt nur einmal: Safari erlaubt nicht beliebig viele Änderungen.
let moved = false, writing = 0;
function remember(path) {
  clearTimeout(writing);
  writing = setTimeout(() => { const hash = address(index, path); if (hash !== location.hash) try { history.replaceState(null, '', hash); } catch { /* dann ohne */ } }, 250);
}

const light = control => camera.querySelectorAll('[data-key]').forEach(k => k.classList.toggle('is-next', k.dataset.key === control));
const say = text => { hint.textContent = text; };
// Auf kleinen Bildschirmen liegt der Schritt eine Weile über dem Suchfeld (.on-trip), weil der Zettel dort außer Sicht ist
let banner = 0;
function showBanner(on) {
  clearTimeout(banner);
  document.body.classList.toggle('on-trip', on);
  if (on) banner = setTimeout(() => showBanner(document.activeElement === tripKey && tripKey.matches(':focus-visible')), 6000);
}
function stopTrip() { clearTimeout(trip?.timer); trip = null; showBanner(false); }
function act(change, message = help()) { stopTrip(); change(); say(message); draw(); }

const reveal = (el, block) => el.scrollIntoView({ block, behavior: calm.matches ? 'auto' : 'smooth' });
const isShown = el => el.getClientRects().length > 0;
// Kamera nur dann ins Bild holen, wenn sie oben oder unten heraushängt
function showCamera() {
  const { top } = camera.getBoundingClientRect();
  if (top < 0 || top > window.innerHeight / 2) reveal(camera, 'start');
}
// Nach einem einzelnen Schritt zählt der Kamerabildschirm. Liegt der Zettel daneben, genügt die Hälfte, sonst spränge die Liste unter dem Zeiger weg.
function showScreen() {
  const { top, bottom, height } = lcd.getBoundingClientRect(), seen = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  if (seen < (isShown(tripKey) ? height - 1 : height / 2)) reveal(camera, 'start');
}

// ---- Weg zeigen ----
function showStep(step) {
  const { at, text } = stepsTo(trip.path)[step];
  trip.step = step;
  showBanner(true);
  jump(s, at.path);
  if (at.open) enter(s);
  say(`Schritt ${step + 1}: ${plain(text)}`);
}
function play() {
  const path = trip?.path ?? pathOf(s);
  stopTrip();
  trip = { path, step: -1, timer: 0 };
  (function next() {
    showStep(trip.step + 1);
    trip.timer = trip.step + 1 < stepsTo(path).length ? setTimeout(next, STEP_MS) : 0;
    draw();
  })();
  showCamera();
}
function halt() { clearTimeout(trip.timer); trip.timer = 0; showBanner(true); draw(); }
tripKey.addEventListener('click', () => {
  if (trip.timer) return halt();
  showBanner(false);
  const step = slip.querySelector(`[data-step="${trip.step}"]`);
  step.focus({ preventScroll: true });
  reveal(step, 'center');
});

// ---- Tasten und Räder ----
function spin(dir) {
  if (calm.matches) return;
  const kind = dir.slice(0, -1), way = dir.endsWith('+') ? 1 : -1;
  const face = camera.querySelector({ page: '[data-key="main"] .wheel-face', tab: '[data-key="dial2"] .wheel-face', row: '.ring-face' }[kind]);
  face.animate(kind === 'row' ? [{ transform: 'rotate(0)' }, { transform: `rotate(${way * 15}deg)` }] : [{ transform: 'translateX(0)' }, { transform: `translateX(${way * 12}px)` }], { duration: 120, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
}
function turn(dir) {
  spin(dir);
  const { node } = screen(s);
  if (node && !dir.startsWith('row')) return act(() => {}, 'In einem geöffneten Punkt wechselt dieses Rad keine Seite. Mit MENU geht es zurück.');
  act(() => move(s, dir));
}
function confirm() {
  act(() => open(s));
  const { node, items, cursor } = screen(s);
  if (!node && items[cursor].cases) say(`„${items[cursor][lang]}“ ist ausgewählt. Die Parameter öffnet die Farbmodus-Taste.`);
}
const PRESS = {
  set: confirm,
  menu: () => act(() => { if (!back(s)) return; }, s.stack.length ? help() : 'An der Kamera beendet MENU hier das Menü.'),
  info: () => {
    let opened;
    act(() => { opened = pressInfo(s); });
    if (!opened) showSlip('nearest');
  },
  quick: () => { let done; act(() => { done = pressQuick(s); }); if (!done) say('Die Q-Taste hat hier keine Funktion.'); },
  color: () => { let done; act(() => { done = pressColor(s); }); if (!done) say('Die Farbmodus-Taste hat hier im Menü keine Funktion.'); },
};

function showSlip(block) {
  slip.focus({ preventScroll: true });
  reveal(slip, block);
}
$('to-slip').addEventListener('click', () => showSlip('start'));

function pickRow(row) {
  if (s.stack.length) s.cursor = row; else s.row = row;
  confirm();
}

camera.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.turn) turn(d.turn);
  else if (d.mode) act(() => setMode(s, d.mode));
  else if (d.tab) act(() => jump(s, { mode: s.mode, tab: Number(d.tab), page: 0, row: 0 }));
  else if (d.page) act(() => jump(s, { mode: s.mode, tab: s.tab, page: Number(d.page), row: 0 }));
  else if (d.row) pickRow(Number(d.row));
  else PRESS[d.press ?? d.key]?.();
});

// Wischen blättert wie am Touchscreen
let touch = null;
lcd.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
lcd.addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
  if (Math.abs(dx) > 50 && Math.abs(dy) < 40 && !s.stack.length) turn(dx < 0 ? 'page+' : 'page-');
}, { passive: true });

const KEYS = { ArrowUp: 'row-', ArrowDown: 'row+', ArrowLeft: 'page-', ArrowRight: 'page+', PageUp: 'tab-', PageDown: 'tab+' };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input')) return;
  if (e.key === '/') { e.preventDefault(); box.focus(); return; }
  // Direkt nach dem Laden hat noch nichts den Fokus: Die Pfeiltasten bedienen dann gleich den Kamerabildschirm
  if (e.target === document.body && e.key.startsWith('Arrow')) lcd.querySelector('[data-focus]').focus({ preventScroll: true });
  else if (!camera.contains(e.target)) return;
  let dir = KEYS[e.key];
  if (dir && screen(s).node?.type === 'range') dir = { ArrowLeft: 'row-', ArrowRight: 'row+', ArrowUp: 'row+', ArrowDown: 'row-' }[e.key];
  if (dir) { e.preventDefault(); turn(dir); } else if (e.key === 'Escape') { e.preventDefault(); PRESS.menu(); }
});

// ---- Zettel ----
slip.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, path = trip?.path ?? pathOf(s);
  if (d.step) { stopTrip(); trip = { path, step: -1, timer: 0 }; showStep(Number(d.step)); draw(); showScreen(); }
  else if ('play' in d) { if (trip?.timer) halt(); else play(); }
  else if ('elsewhere' in d) act(() => jump(s, placesOf(index, path.tab, nodeAt(path).id)[path.mode === 'photo' ? 'movie' : 'photo']));
  else if ('default' in d) act(() => { const node = nodeAt(path); setValue(s, node, node.def); showValue(s); });
});
const preview = e => { const step = e.target.closest?.('.step'); if (step && !trip) light(step.dataset.for); };
slip.addEventListener('mouseover', preview);
slip.addEventListener('focusin', preview);
slip.addEventListener('mouseout', () => { if (!trip) light(null); });
slip.addEventListener('focusout', () => { if (!trip) light(null); });

reset.addEventListener('click', () => {
  const before = s.values;
  act(() => { resetAll(s); showValue(s); }, 'Alle Werte stehen wieder auf Standard.');
  const undo = document.createElement('button');
  undo.type = 'button'; undo.className = 'link'; undo.textContent = 'Rückgängig';
  undo.addEventListener('click', () => {
    act(() => { restore(s, before); showValue(s); }, 'Die eigenen Werte sind wieder da.');
    reset.focus({ preventScroll: true });
  });
  hint.append(' ', undo);
  undo.focus({ preventScroll: true });
});
// Ein zweites Fenster mit dieser Seite hat etwas eingestellt
window.addEventListener('storage', () => { if (refresh(s)) draw(); });

document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  document.querySelectorAll('[data-lang]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  box.refresh(); draw();
}));

// Safari auf dem iPhone zeigt gedrückte Knöpfe erst, wenn jemand auf Berührungen hört
document.addEventListener('touchstart', () => {}, { passive: true });

document.querySelectorAll('[data-icon]').forEach(el => { el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)); });
const box = searchBox({
  index, getMode: () => s.mode, getLang: () => lang,
  onPick: hit => goTo(hit.path),
});
function goTo(path) {
  stopTrip();
  jump(s, path);
  say(help());
  brief.hidden = false;
  draw({ focus: true });
  const row = lcd.querySelector('.row-active');
  row?.classList.add('found');
  row?.addEventListener('animationend', () => row.classList.remove('found'), { once: true });
  // Die Kurzinfo gibt es nur, wo der Zettel unter der Kamera liegt. Dort kommt sie mit ins Bild.
  if (isShown(brief)) reveal(brief, 'start'); else showCamera();
}

// Sprung von der 3D-Seite: index.html#kennung öffnet den Menüpunkt
function follow() { const path = linked(index, location.hash, s.mode); if (path) goTo(path); return Boolean(path); }
window.addEventListener('hashchange', follow);
if (!follow()) { say(help()); draw(); }
