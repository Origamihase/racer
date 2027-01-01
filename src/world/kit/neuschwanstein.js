// Neuschwanstein über Schwangau, vom Tal und von der Pöllatschlucht aus (Foto in plan/ORTE.md).
import { schlossfelsen } from './berge.js';
import { arch } from './haus-bau.js';

const C = {
  wand: 0xeee9df, sockel: 0xd9d2c4, kalk: 0xfff4da, gesims: 0xb9ac98, schatten: 0x8c8277,
  schiefer: 0x56627a, ziegel: 0xc89470, glas: 0x42546b, gold: 0xe2b84e,
};
const H = 26;
const MASS = 1.45;

// Zwei schmale Rundbögen mit heller Mittelsäule. Die Steinbank wirft einen
// Schatten unter die Fenster. In der Ferne bleibt nur die dunkle Öffnung.
function fenster(b, x, y, w, h, paar = false) {
  const { G } = b;
  const br = paar ? 0.435 * w : w;
  for (const dx of paar ? [-0.28 * w, 0.28 * w] : [0]) {
    const umriss = arch(x + dx, br, y, h, b.lod ? 2 : 5);
    G.extrude(umriss, 0.05, 0.06, C.glas, { caps: 'f', sides: false, g: [1.32, 0.62] });
  }
  if (!b.lod) {
    G.rect(x, y - 0.31, 0.055, w + 0.43, 0.16, C.schatten);
    G.rect(x, y - 0.15, 0.065, w + 0.54, 0.15, C.kalk);
    if (paar) G.rect(x, y + h - br * 0.55, 0.08, w * 0.24, 0.16, C.kalk);
  }
}

// Ursprung der vier Wandebenen ist jeweils die Mitte der Außenfläche.
function waende(b, x, z, w, d, fn) {
  b.at(x, 0, z + d / 2, 0, () => b.sides(w, d, fn));
}

// Der zweigeschossige Erker am Giebel hat eigene Fenster. Hinter ihm bleibt
// die Wand geschlossen, damit keine zweite Scheibe durch die Brüstung ragt.
function erker(b, y) {
  const { F } = b;
  F.frust(0, y - 1.7, 0.53, 5.6, 1.12, 8.6, 2.84, 1.7, C.gesims, { skip: 'kt' });
  F.box(0, y, 0.86, 8.6, 11.6, 2.16, C.wand, { skip: 'kb' });
  for (const h of [0, 5.9, 11.6]) {
    F.box(0, y + h, 0.94, 9.1, 0.4, 2.32, C.kalk, { skip: 'k' });
  }
  b.at(0, 0, 1.94, 0, () => {
    for (const h of [1.32, 7.32]) for (const x of [-2.7, 0, 2.7]) fenster(b, x, y + h, 1.74, 3.3, true);
  });
  b.dach(() => F.frust(0, y + 12, 0.97, 9.5, 2.56, 6.4, 0.3, 1.1, C.schiefer, { skip: 'k' }));
}

function palas(b, y) {
  const { F } = b;
  F.box(-10, y, -4, 14, 28, 26, C.wand, { g: [0.83, 1.06] });
  b.gable(-10, y + 28, -4, 14, 26, 10, C.schiefer, { axis: 'z', oe: 0.43, og: 0.34, ridge: !b.lod, giebel: C.wand });
  waende(b, -10, -4, 14, 26, (breite, seite) => {
    const quer = seite === 'f' || seite === 'k';
    const achsen = quer ? [-4, 0, 4] : [-9, -4.5, 0, 4.5, 9];
    for (const x of achsen) {
      for (const h of [4, 10, 16, 22]) {
        if (seite === 'f' && h >= 16) continue;
        fenster(b, x, y + h, h >= 16 ? 2.45 : 1.35, h === 22 ? 3.35 : 2.85, h >= 16);
      }
    }
    if (seite === 'f') erker(b, y + 14.76);
    if (quer) {
      fenster(b, 0, y + 29.2, 2.35, 3.9, true);
      if (!b.lod) b.G.disc(0, y + 34.35, 0.06, 0.47, C.schiefer, { seg: 10 });
    } else if (!b.lod) {
      // Schlanke Vorlagen gliedern die lange Fassade. Darüber die Gauben auf dem Schieferdach.
      for (const x of [-6.75, 6.75]) F.box(x, y + 0.3, 0.11, 0.54, 26.65, 0.38, C.kalk, { skip: 'k' });
      // Auf den kleinen Gauben würde das Traufbrett des Hauptdachs genau in der Dachhaut enden.
      for (const x of [-8, 0, 8]) {
        F.box(x, y + 29.1, -1.65, 1.6, 2.45, 1.98, C.sockel, { skip: 'kb' });
        b.at(x, 0, -0.66, 0, () => fenster(b, 0, y + 30.1, 0.68, 1.18));
        b.gable(x, y + 31.55, -1.65, 1.6, 1.98, 1.55, C.schiefer, { axis: 'z', oe: 0.12, og: 0.12, ridge: false, giebel: C.kalk });
      }
    }
    if (!b.lod) for (let x = -breite / 2 + 0.65; x < breite / 2; x += 1.12) {
      if (seite === 'f' && Math.abs(x) < 4.8) continue;
      F.frust(x, y + 26.25, 0.1, 0.32, 0.26, 0.54, 0.55, 0.78, C.gesims, { skip: 'kt' });
    }
  });
  for (const h of [2.4, 14.3, 26.95]) F.box(-10, y + h, -4, 14.72, 0.44, 26.72, C.gesims);
  F.box(-10, y + 27.39, -4, 14.65, 0.16, 26.65, C.kalk, { skip: 'b' }); // (höher kam es an den Traufen aus dem Dach)
}

function viereckturm(b, y, T) {
  const { F } = b;
  const x = -26;
  const z = -6;
  F.box(x, y, z, 7, 37, 7, C.wand, { g: [0.8, 1.02], skip: 't' });
  waende(b, x, z, 7, 7, () => {
    for (const h of [5, 12, 19, 26, 32]) fenster(b, 0, y + h, h === 32 ? 2.65 : 1.32, 2.9, h === 32);
  });
  // Der auskragende Umgang sitzt auf einer Reihe breiter Konsolen.
  F.frust(x, y + 37, z, 7, 7, 9.5, 9.5, 2.4, C.gesims, { skip: 'bt' });
  F.box(x, y + 39.4, z, 9.5, 0.72, 9.5, C.kalk, { skip: 'b' });
  F.box(x, y + 40.12, z, 6.1, 5.38, 6.1, C.sockel, { skip: 'bt' });
  waende(b, x, z, 6.1, 6.1, () => {
    for (const dx of [-1.34, 1.34]) fenster(b, dx, y + 41.15, 1.46, 3.15);
  });
  if (!b.lod) waende(b, x, z, 7, 7, () => {
    for (const dx of [-3, -1, 1, 3]) F.frust(dx, y + 35.25, 0.12, 0.68, 0.32, 1.2, 2.7, 4.15, C.kalk, { skip: 'kt' });
  });
  F.box(x, y + 45.5, z, 7.24, 0.58, 7.24, C.gesims);
  // Verbindung vom Turm zum Palas mit einem niedrigen Wehrgang.
  F.box(-19.75, y, z, 5.8, 8.5, 4, C.sockel, { skip: 'lr' });
  F.box(-19.75, y + 8.5, z, 5.8, 0.45, 4.6, C.schiefer, { skip: 'lr' });
  T.spire(F, T.chamfer(7.85, 7.85, 0, x, z), y + 46.08, y + 52, C.schiefer, { ax: x, az: z, bottom: true });
}

// Die Fenster liegen auf den ebenen Seiten des Turms. Ein gemeinsamer
// achteckiger Schaft hält ihre Lage beim Umschalten zwischen nah und fern fest.
function rundturm(b, x, y, z, r, h) {
  const { F } = b;
  const a = Math.PI / 8;
  const seg = 8;
  const fuss = h - 5.6;
  const profil = [
    [r, 0], [r, fuss], [r + 0.62, fuss + 1.05], [r + 0.62, fuss + 1.53],
    [r + 0.22, fuss + 1.53], [r + 0.22, h - 0.54], [r + 0.52, h - 0.54], [r + 0.52, h],
  ];
  F.lathe(x, y, z, profil, [C.wand, C.gesims, C.kalk, C.gesims, C.wand, C.gesims, C.kalk], { seg, a0: a, facet: true, top: false });
  for (let i = 0; i < seg; i++) {
    const winkel = i * 2 * a;
    const anWand = (radius, fn) => b.at(x + Math.sin(winkel) * radius * Math.cos(a), y, z + Math.cos(winkel) * radius * Math.cos(a), winkel, fn);
    anWand(r + 0.22, () => fenster(b, 0, h - 3.27, r * 0.38, 1.94));
    if (i % 2 === 0) anWand(r, () => {
      for (let u = fuss - 4.6; u > 2; u -= 7) fenster(b, 0, u, r * 0.37, 1.95);
    });
  }
  const spitze = r * 2.88;
  b.dach(() => F.lathe(x, y + h, z, [[r + 0.84, 0], [r + 0.31, 0.82], [0.09, spitze]], C.schiefer, { seg, a0: a, bottom: true }));
  F.ball(x, y + h + spitze + 0.12, z, 0.29, C.gold, { ws: 6, hs: 3 });
}

function torbau(b, y, T) {
  const { F, G } = b;
  F.box(16, y, 8, 18, 14, 10, C.wand, { g: [0.86, 1.04] });
  b.gable(16, y + 14, 8, 18, 10, 5, C.schiefer, { axis: 'x', oe: 0.3, og: 0.2, ridge: !b.lod, giebel: C.wand });
  waende(b, 16, 8, 18, 10, (w) => {
    if (w === 18) for (const x of [-6.3, -2.1, 2.1, 6.3]) {
      fenster(b, x, y + 3, 1.12, 2.43);
      fenster(b, x, y + 9, 2.12, 2.65, true);
    }
  });
  F.box(16, y + 7.5, 8, 18.4, 0.31, 10.4, C.gesims);
  F.box(30, y, 10, 12, 18, 12, C.ziegel, { g: [0.82, 1.05] });
  for (const sx of [-1, 1]) {
    const x = 30 + sx * 5.5;
    F.cyl(x, y + 18, 15.5, 1, 1, 3, C.ziegel, { seg: 8, bottom: true });
    T.spire(F, T.ngon(8, 1.2, 0, 0, 0, x, 15.5), y + 21, y + 25, C.schiefer, { ax: x, az: 15.5, bottom: true });
  }
  waende(b, 30, 10, 12, 12, (w, seite) => {
    if (seite === 'l') return;
    if (seite === 'f') {
      const tor = arch(0, 3.6, y, 5.4, b.lod ? 5 : 8);
      G.extrude(tor, 0.04, 0.05, 0x3b322c, { caps: 'f', sides: false });
      // Das Tor reicht bis zum Boden. Laibung und Bogen bilden deshalb
      // einen unten offenen Umriss, keinen geschlossenen Rahmen mit Loch.
      const aussen = arch(0, 4.8, y, 6, b.lod ? 5 : 8);
      F.extrude([...aussen.slice(1), aussen[0], tor[0], ...tor.slice(1).reverse()], -0.02, 0.3, C.kalk, { caps: 'f' });
    }
    for (const x of [-3.6, 0, 3.6]) fenster(b, x, y + 9.2, 1.35, 2.74);
  });
  for (const h of [7.6, 16.8]) F.box(30, y + h, 10, 12.52, 0.42, 12.52, C.kalk);
  F.box(8, y - 3, 14, 50, 3.5, 1.6, C.sockel);
}

export function registerNeuschwanstein(T) {
  T.landmark('neuschwanstein', { places: ['Schwangau'], slot: 'skyline', far: true, title: 'Neuschwanstein', strahler: H, quader: [C.wand, C.sockel], nah: true }, function* (b) {
    yield* schlossfelsen(b, { top: H, x0: -51, x1: 47, z0: -29, z1: -82, halb: 74, tief: 96 });
    const teil = (fn) => b.xf([-7, 0, -55], [0, 0, 0], MASS, () => fn(b, H / MASS, T));
    yield;
    teil(palas);
    yield;
    teil(viereckturm);
    for (const [x, z, r, h] of [[1.5, 7, 2.4, 40], [-18, 9, 2, 32], [-2, -16, 2.6, 36], [12, 2, 1.7, 26]]) {
      yield;
      teil((bau, y) => rundturm(bau, x, y, z, r, h));
    }
    yield;
    teil(torbau);
    return { w: 148, d: 96, h: 101.4 };
  });
}
