// Unterhalb der Tabelle schreibt das Menü eigene Tipps. Die müssen auch nach einem Wechsel
// der Belegung dieselbe Aktionstaste zeigen wie die Tastenkappen und die Hinweise im Spiel.
import assert from 'node:assert/strict';
import { all, installDom, node } from './lib/fakedom.mjs';
import { setKeyLayout } from '../src/ui/controls.js';
import { Menus } from '../src/ui/menus.js';

installDom();
for (const taste of ['E', '.']) {
  setKeyLayout(new Map([['KeyE', taste.toLowerCase()]]));
  const seite = node('div');
  Object.create(Menus.prototype).render_controls(seite);
  assert.doesNotMatch(seite.textContent, /undefined/);
  const tipps = all(seite).find((e) => e.className === 'tips');
  for (const knopf of ['BrunnenTV hier', 'Jetzt laden', 'Einparken', 'Kaugummi ziehen']) {
    const tipp = tipps.kids.find((e) => e.textContent?.includes('„' + knopf + '“'))?.textContent;
    assert(tipp?.includes('„' + taste + '“') && tipp.includes('RB'), knopf + ' mit ' + taste + ' und RB fehlt im Tipp');
  }
}
setKeyLayout(null);
console.log('Steuerung: alle vier Halte mit E, Dvorak, RB und Handy');
