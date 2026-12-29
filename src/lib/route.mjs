// Bedienschritte an der Kamera bis zu einem Menüpunkt oder einer Option.
// Rückgabe: [{ control, text }]; control ist 'switch' | 'menu' | 'dial2' | 'main' | 'dial1' | 'set' | 'info' | 'quick' | 'color' | 'here'.
// Bezeichnungen können Symbole wie {still} enthalten, die Oberfläche zeichnet sie.
const TEXT = {
  de: {
    switch: mode => `Umschalter für Foto- und Movie-Aufnahme auf ${mode === 'movie' ? 'Movie' : 'Foto'} stellen`,
    menu: 'MENU-Taste drücken',
    tab: (name, n) => `Schnellwahlrad 2 drehen bis „${name}“, die ${n}. Registerkarte`,
    page: (n, of, name) => `Hauptwahlrad drehen bis Seite ${n} von ${of}, „${name}“`,
    row: (name, n) => `Schnellwahlrad 1 drehen bis „${name}“, ${n}. Zeile`,
    option: name => `Schnellwahlrad 1 drehen bis „${name}“`,
    set: 'SET drücken',
    info: name => `INFO-Taste drücken: „${name}“`,
    quick: name => `Q-Taste drücken: „${name}“`,
    color: name => `Farbmodus-Taste drücken: Parameter von „${name}“`,
    here: name => `„${name}“ auf diesem Bildschirm einstellen`,
  },
  en: {
    switch: mode => `Set the still photo/movie switch to ${mode === 'movie' ? 'movie' : 'still photo'}`,
    menu: 'Press the MENU button',
    tab: (name, n) => `Turn Quick control dial 2 to “${name}”, main tab ${n}`,
    page: (n, of, name) => `Turn the Main dial to page ${n} of ${of}, “${name}”`,
    row: (name, n) => `Turn Quick control dial 1 to “${name}”, row ${n}`,
    option: name => `Turn Quick control dial 1 to “${name}”`,
    set: 'Press SET',
    info: name => `Press the INFO button: “${name}”`,
    quick: name => `Press the Q button: “${name}”`,
    color: name => `Press the color mode button: parameters of “${name}”`,
    here: name => `Set “${name}” on this screen`,
  },
};

export function route(tabs, menu, path, currentMode, lang = 'de') {
  const t = TEXT[lang], pages = menu[path.mode][path.tab], page = pages[path.page];
  const steps = [];
  const add = (control, text) => steps.push({ control, text });
  const enter = node => {
    if (node.enter !== 'info') add('set', t.set);
    if (node.enter) add(node.enter, t[node.enter](node[lang]));
  };

  if (path.mode !== currentMode) add('switch', t.switch(path.mode));
  add('menu', t.menu);
  add('dial2', t.tab(tabs[path.tab][lang], path.tab + 1));
  add('main', t.page(path.page + 1, pages.length, page[lang]));

  let node = page.items[path.row], opened = false;
  add('dial1', t.row(node[lang], path.row + 1));
  for (const id of path.sub ?? []) {
    if (!opened) enter(node);
    const index = node.children.findIndex(c => c.id === id);
    node = node.children[index];
    opened = Boolean(node.via);
    if (node.via === 'direct') add('here', t.here(node[lang]));
    else if (node.via) add(node.via, t[node.via](node[lang]));
    else add('dial1', t.row(node[lang], index + 1));
  }

  if (path.option !== undefined) {
    if (!opened) enter(node);
    add('dial1', t.option(node.options[path.option][lang]));
    add('set', t.set);
  } else if (!opened) enter(node);
  else if (node.via === 'direct') add('set', t.set);
  return steps;
}
