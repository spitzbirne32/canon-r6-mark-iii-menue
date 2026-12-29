import { finish, label } from './dsl.mjs';
import * as shooting from './shooting.mjs';
import * as af from './af.mjs';
import { pages as playback } from './playback.mjs';
import { pages as network } from './network.mjs';
import { pages as setup } from './setup.mjs';
import * as customize from './customize.mjs';
import { customPages, myMenuPages } from './custom.mjs';

const both = pages => ({ photo: pages, movie: pages });
const SOURCE = { shooting, af, playback: both(playback), network: both(network), setup: both(setup), customize, custom: both(customPages), mymenu: both(myMenuPages) };

export const TABS = [
  ['shooting', 'Aufnahme'], ['af', 'Autofokus'], ['playback', 'Wiedergabe'], ['network', 'Kommunikationsfunktionen'],
  ['setup', 'Einstellung'], ['customize', 'Anpassbare Steuerung'], ['custom', 'Individualfunktionen'], ['mymenu', 'My Menu|My Menu'],
].map(([id, name]) => ({ id, ...label(name) }));

const build = mode => TABS.map(({ id }) => SOURCE[id][mode].map(page => ({ ...page, items: finish(page.items, id) })));
export const MENU = { photo: build('photo'), movie: build('movie') };
