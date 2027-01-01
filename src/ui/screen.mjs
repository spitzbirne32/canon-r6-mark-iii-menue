// Zeichnet den Kamerabildschirm: Menüseite, Untermenü, Auswahl, Regler, Vorgang oder Anzeige.
// data-focus trägt der Knopf, den Enter an der Tastatur auslösen soll: die markierte Zeile, sonst SET.
import { TABS, MENU } from '../data/index.mjs';
import { activeCase, currentPage, screen, getValue } from '../lib/menu.mjs';
import { valueText, formatNumber } from '../lib/values.mjs';
import { plain } from '../lib/symbols.mjs';
import { icon, rich, spoken } from './icons.mjs';

function menuHead(s, lang) {
  const pages = MENU[s.mode][s.tab];
  const tabs = TABS.map((t, i) => `<button type="button" class="tab tab-${t.id}" data-tab="${i}" ${i === s.tab ? 'aria-current="true"' : ''} aria-label="${spoken(t[lang])}" title="${spoken(t[lang])}">${icon(`tab-${t.id}`)}</button>`).join('');
  const dashes = pages.map((p, i) => `<button type="button" data-page="${i}" ${i === s.page ? 'aria-current="true"' : ''} aria-label="Seite ${i + 1}: ${spoken(p[lang])}" title="${spoken(p[lang])}"></button>`).join('');
  return `<div class="lcd-tabs">${tabs}</div><div class="lcd-pages">${dashes}</div>
    <p class="lcd-page"><span>${rich(currentPage(s)[lang])}</span><span class="num">${s.page + 1}/${pages.length}</span></p>`;
}

function rows(s, view, lang) {
  const { node, items, cursor } = view;
  const value = node && node.type !== 'menu' ? getValue(s, node) : undefined;
  return items.map((item, i) => {
    const active = i === cursor;
    const on = item.cases ? item === activeCase(s) : Array.isArray(value) ? value.includes(i) : value === i;
    const right = value === undefined ? valueText(s, item, lang) : '';
    const box = Array.isArray(value) ? `<span class="box${on ? ' box-on' : ''}">${on ? icon('check') : ''}</span>` : '';
    const tick = on && !box ? `<span class="tick">${icon('check')}</span>` : '';
    const state = value === undefined && !item.cases ? '' : `aria-pressed="${on}"`;
    return `<li><button type="button" class="row${active ? ' row-active' : ''}${on ? ' row-on' : ''}${item.only ? ' row-only' : ''}" data-row="${i}" tabindex="${active ? 0 : -1}" ${active ? 'aria-current="true" data-focus' : ''} ${state}
      aria-label="${spoken(item[lang])}${right ? `: ${spoken(right)}` : ''}">${box}<span class="row-name">${rich(item[lang])}</span>${right ? `<span class="row-value${plain(right).length > 20 ? ' long' : ''}">${rich(right)}</span>` : ''}${tick}</button></li>`;
  }).join('');
}

function body(s, view, lang) {
  const { node, cursor } = view;
  if (node?.type === 'range') {
    const part = (cursor - node.min) / (node.max - node.min);
    return `<div class="gauge"><p class="gauge-value num">${formatNumber(node, cursor)}<span>${node.unit ?? ''}</span></p>
      <div class="gauge-line"><button type="button" data-turn="row-" aria-label="Kleiner">${icon('left')}</button>
        <div class="gauge-track" style="--part:${part}"><i></i></div>
        <button type="button" data-turn="row+" aria-label="Größer">${icon('right')}</button></div>
      <p class="gauge-ends num"><span>${formatNumber(node, node.min)}</span><span>${formatNumber(node, node.max)}</span></p></div>`;
  }
  if (node?.type === 'action') return `<div class="note"><p>Ab hier führt die Kamera durch den Vorgang.</p><button type="button" data-press="set">OK</button></div>`;
  if (node?.type === 'info') return `<div class="note"><p>${node.value ? rich(node.value) : 'Die Kamera zeigt hier ihre eigenen Daten an.'}</p><button type="button" data-press="set">OK</button></div>`;
  return `<ul class="rows">${rows(s, view, lang)}</ul>`;
}

export function drawScreen(lcd, s, lang) {
  const view = screen(s), { node } = view, list = lcd.querySelector('.rows');
  const set = node && !view.items?.length ? `data-focus aria-label="SET OK${node.type === 'range' ? `: ${formatNumber(node, view.cursor)}` : ''}"` : '';
  const place = `${s.mode}/${s.tab}/${s.page}/${s.stack.join('/')}`;
  const scroll = lcd.dataset.place === place && list ? list.scrollTop : 0;
  const head = node ? `<p class="lcd-title">${rich(node[lang])}</p>` : menuHead(s, lang);
  // Zu den Parametern eines Cases und zurück führt dieselbe Taste
  const foot = node
    ? `${node.cases ? `<button type="button" data-press="color"><b>COLOR</b>${icon('back')}</button>` : `<button type="button" data-press="menu"><b>MENU</b>${icon('back')}</button>`}${node.type === 'menu' ? '' : `<button type="button" data-press="set" ${set}><b>SET</b>${node.type === 'multi' ? icon('check') : 'OK'}</button>`}`
    : `${view.items[view.cursor].cases ? '<button type="button" data-press="color"><b>COLOR</b>Parameter</button>' : '<button type="button" data-press="info"><b>INFO</b>Hilfe</button>'}<button type="button" data-press="set"><b>SET</b>OK</button>`;
  lcd.innerHTML = `${head}<div class="lcd-body">${body(s, view, lang)}</div><div class="lcd-foot">${foot}</div>`;
  lcd.dataset.place = place;
  lcd.dataset.tab = TABS[s.tab].id;
  lcd.classList.toggle('lcd-sub', Boolean(node));

  // markierte Zeile in der Liste sichtbar halten, ohne die Seite zu verschieben
  const fresh = lcd.querySelector('.rows'), active = lcd.querySelector('.row-active');
  if (!fresh || !active) return;
  fresh.scrollTop = scroll;
  const top = active.offsetTop - fresh.offsetTop, end = top + active.offsetHeight;
  if (top < fresh.scrollTop) fresh.scrollTop = top;
  else if (end > fresh.scrollTop + fresh.clientHeight) fresh.scrollTop = end - fresh.clientHeight;
}
