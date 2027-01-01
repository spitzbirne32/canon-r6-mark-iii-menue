// Symbole in Menübezeichnungen stehen als {name}. Hier stehen ihre Namen zum Vorlesen,
// gezeichnet werden sie in src/ui/icons.mjs.
export const SYMBOLS = {
  still: 'Foto', mov: 'Movie', playback: 'Wiedergabe', dial: 'Hauptwahlrad', 'sub-dial': 'Schnellwahlrad 1', dial2: 'Schnellwahlrad 2', controlring: 'Steuerungsring',
  'multi-controller': 'Multi-Controller', 'multi-controller-menu': 'Multi-Controller', 'arrows-left-right': '/', 'assigned-button': 'belegte Taste',
  'non-detect': 'ohne Motiverkennung', 'area-cross': 'Kreuz', 'area-frame': 'AF-Messfeldwahl', CP: 'Custom Picture', 'pic-style': 'Bildstil', 'exp-com': 'Belichtungskorrektur',
  'display-slash-finder': 'Bildschirm und Sucher', monitor: 'Bildschirm', viewfinder: 'Sucher', 'vari-angle': 'ausgeklappter Bildschirm', computer: 'Computer', smartphone: 'Smartphone',
  card1: 'Karte 1', card2: 'Karte 2', folder: 'Ordner', 'remote-ctrl': 'Fernbedienung', 'wifi-web-cloud': 'image.canon', 'ftp-server': 'FTP-Server', language: 'Sprache',
  'time-lapse': 'Zeitraffer', 'clean-now': 'Reinigung', 'grid-3x3': '3x3', 'grid-6x4': '6x4', 'grid-diag': '3x3+diag', fine: 'Fein', normal: 'Normal', raw: 'RAW', craw: 'CRAW',
  'hdr-mode': 'HDR', 'hdr-movie-shooting': 'HDR', es: 'Elektronisch', dof: 'Schärfentiefe', sf: 'Slow & Fast', 'shooting-high2': 'Schnellanzeige', q1: 'Quick 1', q2: 'Quick 2',
  'shutterbtn-halfpress': 'Auslöser', 'btn-rec': 'Movie-Aufnahmetaste', 'btn-mfn': 'Multifunktionstaste', 'btn-afon': 'AF-Start-Taste', 'btn-aelock': 'AE-Lock-Taste',
  'btn-afframe': 'Taste für AF-Messfeldwahl', 'btn-dof': 'Schärfentiefe-Prüftaste', 'btn-magnify': 'Vergrößern/Verkleinern-Taste', 'btn-color': 'Farbmodustaste', 'btn-set': 'Einstelltaste',
  'btn-lfn': 'Objektivfunktionstaste', 'btn-remote1': 'Taste 1 der Fernbedienung', 'btn-remote2': 'Taste 2 der Fernbedienung', 'btn-smn': 'Speedlite-Taste', erase: 'Löschen',
  headphones: 'Kopfhörer', 'release-cable': 'Auslösekabel', usb: 'USB',
};

export const parts = text => text.split(/(\{[^}]+\})/).filter(Boolean).map(t => (/^\{.+\}$/.test(t) ? { symbol: t.slice(1, -1) } : { text: t }));

// Reiner Text ohne Zeichnung. Ein Symbol, dessen Name ohnehin danebensteht, entfällt.
export function plain(text) {
  if (!text.includes('{')) return text;
  const rest = text.replace(/\{[^}]+\}/g, ' ').toLowerCase();
  let out = '', symbolBefore = false;
  for (const { symbol, text: words } of parts(text)) {
    if (symbol && rest.includes(SYMBOLS[symbol].toLowerCase())) continue;
    const next = symbol ? SYMBOLS[symbol] : words;
    const glued = !out || !(symbol || symbolBefore) || /[\s(/]$/.test(out) || /^[\s)/:.,-]/.test(next);
    out += (glued ? '' : ' ') + next;
    symbolBefore = Boolean(symbol);
  }
  return out.replace(/\s+/g, ' ').trim();
}

// Besteht die Bezeichnung nur aus Symbolen, kommt ihr Name dazu: {card1} → {card1} Karte 1.
// Ausgenommen sind Symbole wie {raw}, die selbst schon das Wort zeigen.
export function named(text) {
  const onlySymbols = text.includes('{') && !/[\p{L}\d]/u.test(text.replace(/\{[^}]+\}/g, ''));
  return onlySymbols && !/^[A-Z]+$/.test(plain(text)) ? `${text} ${plain(text)}` : text;
}
