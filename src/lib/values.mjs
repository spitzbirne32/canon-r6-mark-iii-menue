// Werte so, wie die Kamera sie rechts in der Menüzeile zeigt
import { getValue, isChanged } from './menu.mjs';

export function formatNumber({ min, step }, value) {
  const text = Math.abs(value).toFixed(Number.isInteger(step) ? 0 : 1).replace('.', ',');
  if (!Number(text.replace(',', '.'))) return '0';
  return (value < 0 ? '−' : min < 0 ? '+' : '') + text;
}

const own = (s, node, lang) => {
  if (node.type === 'choice') return node.options[getValue(s, node)][lang];
  if (node.type === 'range') return formatNumber(node, getValue(s, node));
  return node.value ?? '';
};

const changed = (s, node) => ('def' in node && isChanged(s, node)) || (node.children ?? []).some(c => changed(s, c));

// quiet: Zeile ohne Wert, main: Hauptschalter des Untermenüs, dash: Sammlung, von der die Kamera nur zeigt, ob etwas geändert ist
export function valueText(s, node, lang) {
  if (node.only) return lang === 'de' ? `nur in ${node.only}` : `${node.only} only`;
  if (node.quiet) return '';
  if (node.dash || (node.type === 'multi' && !node.via)) return changed(s, node) ? '*' : '-';
  if (node.type !== 'menu') return own(s, node, lang);
  const main = node.children.find(c => c.main || (c.type === 'choice' && c.de === node.de));
  if (main) return own(s, main, lang);
  const direct = node.children.filter(c => c.via === 'direct' && c.type === 'choice');
  return direct.map(c => own(s, c, lang)).filter(v => v !== '–').join(direct[0]?.de === 'Minimum' ? '–' : ' ');
}
