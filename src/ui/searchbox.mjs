// Suchfeld mit Trefferliste (Combobox: Pfeile, Enter, Esc)
import { search } from '../lib/search.mjs';
import { named, plain } from '../lib/symbols.mjs';
import { rich, spoken } from './icons.mjs';

const COMMON = ['Augen-AF', 'Serienbild', 'Karte formatieren', 'Canon Log', 'Handy verbinden', 'Focus Stacking', 'Zebra', 'Tasten belegen'];
const MODE = { photo: 'Foto', movie: 'Movie' };

export function searchBox({ index, getMode, getLang, onPick }) {
  const $ = id => document.getElementById(id);
  const input = $('q'), box = $('hits-box'), list = $('hits'), head = $('hits-head'), clear = $('clear');
  let hits = [], active = 0;

  const picked = ({ node, option }) => (option === undefined ? node : node.options[option]);
  const where = ({ path, trail, option, node }, lang) => {
    const names = [`${plain(trail[0][lang])}, Seite ${path.page + 1}`, ...trail.slice(1).map(n => plain(n[lang]))];
    if (option !== undefined) names.push(plain(node[lang]));
    return names.join(' › ');
  };
  const item = (hit, i) => {
    const lang = getLang(), only = hit.modes.length === 1 ? `<span class="only-mode">nur ${MODE[hit.modes[0]]}</span>` : '';
    return `<li role="option" id="hit-${i}" data-hit="${i}" aria-label="${spoken(picked(hit)[lang])}, ${where(hit, lang).replaceAll(' › ', ', ')}${hit.modes.length === 1 ? `, nur ${MODE[hit.modes[0]]}` : ''}" aria-selected="${i === active}"><span class="hit-name">${rich(named(picked(hit)[lang]))}${only}</span><span class="hit-path">${where(hit, lang)}</span></li>`;
  };

  function draw() {
    const text = input.value.trim();
    clear.hidden = !input.value;
    hits = text ? search(index, text, { mode: getMode(), limit: 40 }) : [];
    active = text ? Math.min(Math.max(active, 0), Math.max(hits.length - 1, 0)) : -1; // ein Vorschlag ist erst nach einer Pfeiltaste markiert
    if (!text) head.textContent = 'Oft gesucht';
    else if (hits.length) head.textContent = hits.length === 1 ? '1 Treffer' : hits.length === 40 ? 'Die 40 besten Treffer' : `${hits.length} Treffer`;
    else head.textContent = `Nichts gefunden zu „${text}“. Ein anderes Wort hilft oft, zum Beispiel die Funktion statt des Namens.`;
    list.innerHTML = text ? hits.map(item).join('') : COMMON.map((c, i) => `<li role="option" id="hit-${i}" data-common="${c}" aria-selected="false"><span class="hit-name">${c}</span></li>`).join('');
    mark();
  }
  function mark() {
    const options = [...list.children];
    options.forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    const li = options[active];
    if (li) input.setAttribute('aria-activedescendant', li.id); else input.removeAttribute('aria-activedescendant');
    if (!li) return;
    if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight;
  }
  const show = on => { box.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (on) draw(); };
  function suggest(text) { input.value = text; active = 0; draw(); }
  function pick(i) {
    const hit = hits[i];
    if (!hit) return;
    show(false);
    input.blur();
    onPick(hit);
  }

  input.addEventListener('focus', () => { show(true); input.select(); });
  input.addEventListener('input', () => { active = 0; list.scrollTop = 0; show(true); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (box.hidden) return show(true);
      const n = list.children.length;
      if (n) { active = e.key === 'ArrowDown' ? (active + 1) % n : (Math.max(active, 0) - 1 + n) % n; mark(); }
    } else if (e.key === 'Enter') { e.preventDefault(); if (input.value.trim()) pick(active); else if (active >= 0) suggest(COMMON[active]); }
    else if (e.key === 'Escape') { e.stopPropagation(); if (box.hidden || !input.value) { show(false); input.blur(); } else { input.value = ''; show(true); } }
  });
  // mousedown statt click, damit das Feld den Fokus nicht vorher verliert
  list.addEventListener('mousedown', e => e.preventDefault());
  list.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (li?.dataset.common) { suggest(li.dataset.common); input.focus(); } else if (li) pick(Number(li.dataset.hit));
  });
  clear.addEventListener('click', () => { input.value = ''; input.focus(); show(true); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.find')) show(false); });
  document.addEventListener('focusin', e => { if (!e.target.closest('.find')) show(false); });
  return { focus: () => input.focus(), refresh: () => { if (!box.hidden) draw(); clear.hidden = !input.value; } };
}
