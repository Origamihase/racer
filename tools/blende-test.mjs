// BrunnenTV Sport endet schwarz. Keine Szene darf beim nächsten Kamerabild diese Blende übernehmen.
// Die Folge selbst prüft brunnenlauf-test, Sport und Einparken nacheinander die Szenen-Probe.
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera } from 'three';
import * as kamera from '../src/main/kameras.js';
import { setSceneContext } from '../src/scenes/context.js';
import { chargeRun, chargeStep } from '../src/scenes/start.js';
import { stopRun, stopPlace } from '../src/scenes/stop.js';
import { mkPlace, mkRun } from '../src/scenes/marktkauf.js';
import { kgPlace, kgRun } from '../src/scenes/kaugummi.js';
import { SCENE } from '../src/world/xxl/charge.js';
import { KG_FADE } from '../src/scenes/aussteigen.js';

globalThis.window ??= { innerWidth: 1920, innerHeight: 1080 };
const nix = () => {};
const m = {
  ...kamera, camera: new PerspectiveCamera(), tesla: { root: new Group(), adam: { root: new Group() } },
  cockpit: { root: new Group(), placeCamera: nix }, game: { player: {}, t: 0, akku: { sceneT: () => 0 } },
  view: 'cockpit', updateCarMatrix: nix, placeDrone: nix, fxState: {}, stateT: 1 / 60,
};
setSceneContext(m);
function bild(wo, aufnahme, erwartet = 0) {
  m.fxState.fade = 1;
  aufnahme(1 / 60);
  assert.ok(Math.abs(m.fxState.fade - erwartet) < 1e-8, wo + ': Blende ' + m.fxState.fade + ' statt ' + erwartet);
}

// In der Startszene beginnt das Bild absichtlich fast schwarz, dann wird es heller.
const town = { group: new Group(), charge: { set: nix }, plan: { charge: { u: 100 } } };
Object.assign(chargeRun, { town, port: { set: nix } });
bild('Start', chargeStep, 1 - m.stateT / 0.6);
assert.equal(chargeRun.town, town);
// Nach der Übergabe gehört der Startort nicht mehr der Szene: Sie hielt ihn bis zum nächsten Laden im Speicher fest, 38 MB.
{
  const { stateT } = m;
  let gefahren = 0;
  Object.assign(m, { stateT: SCENE.end, toDrive: () => gefahren++, audio: { unplug: nix, gear: nix, nomiChime: nix } });
  Object.assign(chargeRun, { keep: {}, hello: true });
  chargeStep(1 / 60);
  assert.equal(gefahren, 1, 'Start: Am Ende der Szene beginnt die Fahrt');
  assert.equal(chargeRun.town, null, 'Start: Die Szene hält den Startort nach der Übergabe fest');
  m.stateT = stateT;
}
Object.assign(stopRun, { town, c: { plan: { d0: 3, at: (t) => 3 + t } }, q: { x: 9, u: 100, yaw: 0 } });
bild('Ladestopp', stopPlace);

Object.assign(kgRun, { A: { kammer: nix }, adam: { root: new Group() }, karton: new Group() });
m.game.automat = { phase: 'aus', phaseT: 0 };
mkRun.rahmen = new Group();
for (const view of ['cockpit', 'drone']) {
  m.view = view;
  bild('Kaugummiautomat ' + view, kgPlace);
  for (const phase of ['einparken', 'ausparken', 'aus', 'ein']) {
    // Auch vor und nach dem Schnitt die beabsichtigte Blende prüfen, solange die Kamera im Wagen ist.
    const tp = phase === 'aus' ? KG_FADE / 2 : phase === 'ein' ? KG_FADE * 1.5 : 0;
    mkRun.run = { phase, phaseT: -tp };
    bild(phase + ' ' + view, mkPlace, tp ? 0.5 : 0);
  }
}
console.log('Start, Ladestopp, Automat und beide Parkmanöver setzen die eigene Blende.');
