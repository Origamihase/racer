// Blick vom Brunnen nach links. x längs der Promenade, z = 0 am Pflaster, z < 0 hinaus aufs Wasser.
// Die Spielorte sind verdichtet. Die Vorlage für Ufer, Dachformen und Hang je Ort steht in plan/ORTSNOTEN.md.
import * as THREE from 'three';
import { Bau, composeRaten } from './citycore.js';
import { mitUfer, riverWater } from './river.js';
import { hang, seitenweg, uferbaum, uferzeilen } from './uferrand.js';
import { HAFEN, PLATZUFER, UFER } from './palette.js';
import { herrenhausen } from './herrenhausen.js';
import { binnenhafen, bodensee, gracht, grachtenguertel, museumshafen } from './platzufer.js';

const { weiss: WEISS, tau: TAU, blau: BLAU, rot: ROT, eisen: EISEN } = HAFEN;
const SEE = 0.045;
const KAI = 0.12;

// Der Wasserspiegel liegt über der ebenen Wiese und unter der Kaimauer. Meter im UV wie beim Fluss.
// In Streifen unterteilen, damit auch die äußeren Ränder der Krümmung der Straße folgen.
function wasser(core, halb, key) {
  const meer = key === 'Binz' || key === 'Hirtshals';
  const weit = meer || key === 'Büsum' || key === 'Friedrichshafen';
  const kanal = { Göteborg: 35, Friedrichstadt: 21.4, Amsterdam: 26.4 }[key];
  const vorn = key === 'Binz' ? 13.85 : 2.14;
  const hinten = weit ? 370 : kanal ?? 78;
  // Erst jenseits der letzten Häuserzeile darf das Wasser seitlich über die Platzbreite hinaus.
  const fern = weit ? 170 : 95;
  const rand = meer ? 38 : 62;
  const reihen = kanal ? [hinten, 18, vorn] : [hinten, rand + 2, rand, 24, vorn];
  const geo = new THREE.PlaneGeometry(2, 2, 10, reihen.length - 1);
  geo.rotateX(-Math.PI / 2);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < uv.count; i++) {
    const d = reihen[Math.floor(i / 11)];
    const x = position.getX(i) * (d > rand ? fern : halb - 3.35);
    position.setXYZ(i, x, 0, -d);
    // Wie bei der Flussbrücke wächst die zweite Koordinate mit −z.
    // Daraus bestimmt der Shader +x für die Spiegelung der Fenster.
    uv.setXY(i, x, d - (hinten + vorn) / 2);
  }
  mitUfer(geo, [(hinten - vorn) / 2, KAI - SEE, weit ? 0.06 : 0]);
  geo.userData.merged = true;
  const see = new THREE.Mesh(geo, riverWater(core));
  see.name = 'Wasser am Platz';
  see.position.y = SEE;
  see.receiveShadow = true;
  return see;
}

function steg(b, x, start, lang, breit, gitter = false) {
  const F = b.F;
  F.box(x, 0.31, -start - lang / 2, breit, 0.24, lang, HAFEN.planken);
  const n = Math.ceil(lang / 3.6);
  for (const s of [-1, 1]) {
    const a = x + s * (breit / 2 - 0.06);
    for (let i = 0; i <= n; i++) {
      const z = -start - i * lang / n;
      F.cyl(a, 0, z, 0.13, 0.11, gitter ? 1.48 : 0.93, gitter ? WEISS : HAFEN.pfahl, { seg: 6 });
      F.cyl(a, gitter ? 1.48 : 0.93, z, 0.118, 0.045, 0.14, gitter ? BLAU : WEISS, { seg: 6 });
    }
    if (gitter) for (const h of [0.86, 1.37]) F.box(a, h, -start - lang / 2, 0.1, 0.08, lang, WEISS);
  }
}

// Rumpf nach oben breiter, spitzer Bug und abgesetzte Scheuerleiste. Die Wasserlinie schneidet den Kiel.
function boot(b, x, z, winkel, mass, farbe, art) {
  const { F, G } = b;
  b.xf([x, SEE, -z], [0, winkel, 0], mass, () => {
    const umriss = (y, breite) => [[-4.1, y, 0.75 * breite], [-1, y, breite], [2, y, breite * 0.92], [3.7, y + 0.08, breite * 0.56], [y < 0 ? 4.04 : 4.9, y + 0.25, 0]];
    const band = (a, c, ton) => {
      for (let i = 1; i < a.length; i++) F.quad(a[i - 1], a[i], c[i], c[i - 1], ton);
    };
    const fuss = umriss(-0.4, 0.76);
    const rand = umriss(0.73, 1.21);
    const deck = umriss(0.83, 1.24);
    for (const s of [-1, 1]) b.xf([0, 0, 0], [0, 0, 0], [1, 1, s], () => {
      band(fuss, rand, farbe);
      band(rand, deck, WEISS);
    });
    const hinten = (a) => [a[0], a[1], -a[2]];
    for (let i = 1; i < deck.length; i++) {
      const v = deck[i - 1], p = deck[i];
      if (p[2]) F.quad(v, p, hinten(p), hinten(v), TAU);
      else F.tri(v, p, hinten(v), TAU);
    }
    F.quad(hinten(fuss[0]), fuss[0], rand[0], hinten(rand[0]), farbe);
    F.quad(hinten(rand[0]), rand[0], deck[0], hinten(deck[0]), WEISS);
    if (art === 'kahn') {
      // Offenes Motorboot mit Sitzbank, Scheibe und weißem Sonnendach
      F.box(-1.9, 0.83, 0, 1.1, 0.34, 1.7, HAFEN.holz);
      F.box(0.9, 0.83, 0, 0.18, 0.62, 1.8, BLAU);
      F.box(2.2, 0.83, 0, 2.2, 0.16, 1.5, WEISS);
      for (const i of [-2.4, 0.7]) for (const s of [-1, 1]) F.rod([i, 0.83, s * 0.95], [i, 2.5, s * 0.95], 0.035, WEISS, { seg: 4 });
      F.box(-0.85, 2.5, 0, 3.5, 0.1, 2.2, WEISS);
      return;
    }
    if (art === 'rundfahrt' || art === 'hausboot') {
      // Rundfahrtboot: Glas bis unter das flache Dach. Hausboot: ein Holzhaus auf dem Rumpf, Blumen an Deck
      const haus = art === 'hausboot';
      const [mitte, lang, oben] = [-0.75, haus ? 5.6 : 6.6, haus ? 2.25 : 1.75];
      F.box(mitte, 0.81, 0, lang, haus ? oben - 0.81 : 0.24, 1.86, haus ? HAFEN.holz : WEISS);
      if (!haus) F.box(mitte, 1.03, 0, lang - 0.1, oben - 1.02, 1.74, BLAU);
      F.box(mitte, oben, 0, lang + 0.2, 0.1, 2, haus ? PLATZUFER.bootsdach : WEISS);
      const n = haus ? 5 : 11;
      for (const s of [-1, 1]) b.at(mitte, 0, 0, s < 0 ? Math.PI : 0, () => {
        for (let i = 0; i < n; i++) {
          const px = ((i + 0.5) / n - 0.5) * lang;
          if (haus) G.rect(px, 1.22, 1, 0.68, 0.66, WEISS);
          G.rect(px, haus ? 1.28 : 1.08, haus ? 1.05 : 0.95, haus ? 0.54 : lang / n - 0.1, haus ? 0.54 : 0.6, BLAU, { licht: true });
        }
      });
      if (haus) for (const i of [2.4, 2.9, 3.4]) F.ball(i, 1.0, 0.3 * Math.sin(i * 9), 0.24, i > 2.6 && i < 3 ? ROT : UFER.laub, { ws: 5, hs: 3 });
      return;
    }
    const faehre = art === 'faehre';
    const dampfer = art === 'schiff' || faehre;
    const segler = art === 'segel';
    const lang = dampfer ? 6.35 : segler ? 3.7 : 2.45;
    const h = faehre ? 2.04 : dampfer ? 1.43 : segler ? 1.25 : 2.28;
    const mitte = dampfer ? -0.4 : 0.35;
    F.box(mitte, 0.81, 0, lang, h - 0.81, 1.75, WEISS);
    F.box(mitte, h, 0, lang + 0.2, 0.08, 1.9, dampfer ? farbe : WEISS);
    const n = dampfer ? 10 : 4;
    const hoch = faehre ? 0.34 : (h - 0.84) * 0.6;
    for (const s of [-1, 1]) b.at(mitte, 0, 0, s < 0 ? Math.PI : 0, () => {
      for (let i = 0; i < n; i++) G.rect(((i + 0.5) / n - 0.5) * lang, h - hoch - 0.06, 0.88, lang * 0.79 / n, hoch, BLAU, { licht: dampfer });
      if (faehre) {
        G.rect(0, 1.42, 0.88, lang, 0.1, farbe);
        for (let i = 0; i < 15; i++) G.rect((i - 7) * 0.4, 1.01, 0.88, 0.24, 0.26, BLAU, { licht: true });
      }
      F.cyl(-0.83, 0.43, 1.14, 0.072, 0.072, 0.45, WEISS, { seg: 6 });
    });
    b.at(mitte + lang / 2 + 0.01, h - hoch - 0.06, 0, Math.PI / 2, () => G.rect(0, 0, 0, 1.49, hoch, BLAU, { licht: dampfer }));
    if (dampfer) {
      // Handlauf um Bug und Heck, kleine Rettungsringe an der Reling.
      for (const s of [-1, 1]) {
        const handlauf = [[-3.93, 1.11, 0.86 * s], [-2.66, 1.11, s], [2.4, 1.11, s], [3.48, 1.18, 0.61 * s], [4.51, 1.26, 0]];
        for (let i = 0; i < handlauf.length - 1; i++) {
          const p = handlauf[i];
          F.rod([p[0], 0.82, p[2]], p, 0.024, BLAU, { seg: 4 });
          F.rod(p, handlauf[i + 1], 0.028, WEISS, { seg: 4 });
        }
        for (const j of [-2.66, 2.4]) b.xf([j, 0.94, s * 1.075], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.16, 0.044, HAFEN.ring, { tube: 4, seg: 10 }));
      }
      F.rod([-3.93, 1.11, -0.86], [-3.93, 1.11, 0.86], 0.028, WEISS, { seg: 4 });
      F.box(1.7, h + 0.08, 0, 1.1, 0.48, 1.45, WEISS);
      F.box(1.7, h + 0.56, 0, 1.23, 0.055, 1.63, farbe);
      b.at(2.27, h + 0.19, 0, Math.PI / 2, () => G.rect(0, 0, 0, 1.29, 0.29, BLAU, { licht: true }));
      G.rect(1.7, h + 0.19, 0.73, 0.93, 0.29, BLAU, { licht: true });
      F.cyl(-1.85, h + 0.08, 0, 0.26, 0.22, 0.68, farbe, { seg: 8 });
      F.cyl(-1.85, h + 0.76, 0, 0.23, 0.23, 0.16, EISEN, { seg: 8 });
    }
    const mast = segler ? 9.7 : dampfer ? h + 1.42 : 4.7;
    F.cyl(0.6, h + 0.08, 0, 0.065, 0.038, mast - h, EISEN, { seg: 5 });
    F.tri([0.6, mast, 0], [-0.53, mast - 0.19, 0.1], [0.6, mast - 0.38, 0], ROT, { beide: true });
    if (segler) {
      F.tri([0.49, 1.8, 0], [0.49, 9.18, 0], [-3.61, 1.8, 0], WEISS, { beide: true });
      F.tri([0.75, 2.04, 0], [4.55, 1.28, 0], [0.75, 8.53, 0], HAFEN.segeltuch, { beide: true });
      F.rod([0.58, 1.78, 0], [-3.76, 1.78, 0], 0.06, farbe, { seg: 5 });
    } else if (!dampfer) {
      F.rod([-3, 0.83, 0], [-1.6, 3.6, 0], 0.09, TAU);
      F.rod([-1.6, 3.6, 0], [0.6, 4, 0], 0.04, EISEN);
      for (const i of [-3.3, -2.35]) F.box(i, 0.83, 0, 0.82, 0.62, 1.32, HAFEN.holz);
    }
  });
}

// Häuser auf der anderen Seite der Bucht. Am Alsterufer helle Fensterreihen mit Kupferdächern,
// in den Häfen schmale Giebel zur Wasserseite. Blickfang in Rostock ist die Turmspitze.
function zeile(b, farben, stock, dach, turm = false) {
  const { F, G } = b;
  F.box(0, -0.02, -62, 54, 0.84, 11, HAFEN.sockel);
  F.box(0, 0.82, -62, 54.3, 0.25, 11.3, HAFEN.mauer);
  const w = 53 / farben.length;
  for (const [i, ton] of farben.entries()) {
    const x = w * (i - (farben.length - 1) / 2);
    const n = stock + Number(i % 3 === 1);
    const h = n * 2.85 + 0.46;
    const z = -60 + (i % 3) * 0.29;
    F.box(x, 1.07, z - 3.2, w - 0.15, h, 6.4, ton, { g: [0.75, 1.08] });
    if (dach) b.gable(x, 1.07 + h, z - 3.2, w - 0.15, 6.4, w * 0.53, i % 2 ? HAFEN.rotziegel : HAFEN.schindel,
      { axis: 'z', giebel: ton, oe: 0.06, og: 0.28 });
    else b.hip(x, 1.07 + h, z - 3.2, w - 0.16, 6.4, 2.45, i % 2 ? HAFEN.schiefer : HAFEN.kupfer, { oe: 0.06 });
    const m = Math.floor(w / 2);
    for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) {
      const px = x + w * ((j + 0.5) / m - 0.5);
      const tor = k === 0 && j === 1;
      const y = tor ? 1.07 : 1.7 + k * 2.85;
      const breit = tor ? 1.63 : 1.14;
      const hoch = tor ? 2.43 : 1.8;
      if (dach) G.rect(px, y - 0.14, z + 0.04, breit + 0.29, hoch + 0.28, WEISS);
      G.rect(px, y, z + 0.13, breit, hoch, tor && dach ? HAFEN.tor : BLAU, { licht: !tor && b.brennt(px, k) });
    }
    F.box(x, h + 0.77, z, w - 0.1, 0.3, 0.3, WEISS);
    if (dach) {
      G.rect(x, h + 1.65, z + 0.33, 1.1, 1.2, BLAU);
      for (const seite of [-1, 1]) G.rect(x + seite * (w / 2 - 0.26), 1.07, z + 0.05, 0.24, h, WEISS);
    } else {
      F.box(x, 4.77, z, w - 0.13, 0.34, 0.71, WEISS);
      // Schmale Pfeiler an der Ladenzeile und Gesimse unter den oberen Fensterreihen.
      for (let j = 0; j <= m; j++) {
        const px = x + (w - 0.67) * (j / m - 0.5);
        F.box(px, 1.07, z + 0.2, 0.3, 3.7, 0.4, WEISS, { skip: 'tbk' });
      }
      for (let k = 2; k < n; k++) G.rect(x, 1.27 + k * 2.85, z + 0.04, w - 0.19, 0.17, WEISS);
    }
  }
  if (turm) {
    F.box(-11, 0, -72, 6, 18, 6, 0x9b5340);
    F.cyl(-11, 18, -72, 4.6, 0.14, 17, 0x3e504b, { seg: 4, facet: true });
    for (const j of [-1, 0, 1]) G.rect(-11 + j * 1.5, 14, -68.94, 0.7, 2.9, EISEN);
  }
}

function fischhalle(b) {
  // Die steilen weißen Dachflächen und die fünf Spitzfenster der Feskekôrka am Kanal.
  const { F, G } = b;
  F.box(0, 0, -42, 55, 1.3, 16, 0x867869);
  F.box(0, 1.3, -42, 37, 5, 9.5, 0xd7b481);
  b.gable(0, 6.3, -42, 37, 9.5, 9.3, 0xeaeae1, { giebel: 0xe2bf8d, glatt: true });
  for (let i = -2; i <= 2; i++) {
    const x = i * 7;
    F.box(x, 1.3, -38, 6, 4.8, 1.87, 0xe4c591);
    b.gable(x, 6.1, -38, 6, 2.2, 5.3, WEISS, { axis: 'z', giebel: 0xe4c591, oe: 0.25, og: 0.13, glatt: true });
    G.poly([[x - 1.85, 2.1, -36.83], [x + 1.85, 2.1, -36.83], [x + 1.85, 5.7, -36.83],
      [x, 9.3, -36.83], [x - 1.85, 5.7, -36.83]], BLAU, { licht: true });
    F.box(x, 2.1, -36.77, 0.15, 7.3, 0.15, EISEN);
    F.box(x, 5.45, -36.77, 3.8, 0.15, 0.15, EISEN);
  }
}

function mole(b, x, z, ton) {
  const { F } = b;
  F.box(x, 0, -z / 2, 3.8, 0.59, z, HAFEN.mole);
  F.cyl(x, 0, -z, 2.45, 2.34, 0.67, HAFEN.fuss, { seg: 12 });
  F.cyl(x, 0.67, -z, 1.08, 0.81, 5, WEISS);
  F.cyl(x, 5.67, -z, 1.14, 1.14, 0.29, ton);
  b.G.cyl(x, 5.96, -z, 0.7, 0.7, 1.22, HAFEN.feuer, { licht: true });
  F.cyl(x, 7.18, -z, 0.99, 0.06, 0.81, ton);
}

/** winter: Bei Frost sind die Sonnenschirme eingeräumt, die Strandkörbe bleiben. */
function strand(b, halb, winter) {
  const { F } = b;
  F.box(0, -0.02, -7, 2 * halb, 0.13, 14, 0xefdaae);
  F.box(0, -0.02, -14.6, 2 * halb - 7, 0.1, 1.2, 0xd7b781);
  for (const x of winter ? [] : [-18, 8, 17]) {
    const z = x === 8 ? -9.7 : -10.6;
    F.cyl(x, 0.11, z, 0.053, 0.054, 2.25, WEISS);
    F.cyl(x, 2.36, z, 1.56, 0.11, 0.74, x === 8 ? 0xe9933d : 0xef654b, { seg: 10, facet: true, bottom: true });
    F.cyl(x, 3.1, z, 0.13, 0.1, 0.14, WEISS);
  }
  steg(b, -6.5, 0.22, 48.78, 3.8, true);
  F.box(-6.5, 0.22, -51.4, 8, 0.33, 5, 0x967456);
  for (const i of [-1, 1]) for (const z of [-50, -53]) F.cyl(-6.5 + i * 3.5, 0, z, 0.21, 0.21, 1.25, WEISS);
  for (const x of [-21, -16, -12, 0, 5, 10, 15, 20]) {
    const farbe = x % 2 ? BLAU : 0x318986;
    b.at(x, 0.11, -6 + 2.6 * Math.sin(x), 0.74 + 0.92 * Math.cos(x), () => {
      F.box(0, 0, 0, 1.33, 0.55, 1.08, TAU);
      F.box(0, 0.54, -0.48, 1.34, 1.15, 0.09, TAU);
      for (const s of [-1, 1]) F.box(s * 0.63, 0.53, 0, 0.09, 0.96, 1.07, TAU);
      for (let j = -3; j <= 3; j++) {
        const farbton = j % 2 ? WEISS : farbe;
        F.box(j * 0.2, 1.67, 0, 0.2, 0.12, 1.35, farbton);
        F.box(j * 0.196, 0.61, -0.41, 0.196, 1.06, 0.055, farbton);
      }
    });
  }
}

function* ufer(b, key, halb, winter) {
  const { F } = b;
  const sand = key === 'Binz';
  yield* seitenweg(b, halb, key);
  if (['Hamburg', 'Rostock', 'Stavanger', 'Helsinki', 'Göteborg'].includes(key)) yield* uferzeilen(b, key === 'Rostock' || key === 'Stavanger');
  if (!sand) {
    F.box(0, -0.02, -0.93, halb * 2, 0.14, 1.86, HAFEN.pflaster);
    F.box(0, -0.02, -2.05, halb * 2, 0.21, 0.4, HAFEN.kante);
    for (const s of [-1, 1]) F.box(s * (halb - 3.6), -0.02, key === 'Hirtshals' ? -20 : -32, 0.42, 0.25, key === 'Hirtshals' ? 35.5 : 59.5, HAFEN.rand);
    for (let x = -24; x <= 24; x += 6) {
      F.cyl(x, KAI, -1.49, 0.12, 0.105, 0.6, EISEN, { seg: 6 });
      F.cyl(x, 0.72, -1.49, 0.16, 0.15, 0.09, TAU, { seg: 6 });
    }
  }
  yield;
  switch (key) {
    case 'Hamburg':
      zeile(b, HAFEN.hamburg, 5, false);
      yield;
      steg(b, 16, 1.8, 11, 3.1);
      boot(b, -4.1, 19.8, 0.25, 2.65, HAFEN.tannengruen, 'schiff');
      break;
    case 'Rostock':
      zeile(b, HAFEN.rostock, 3, true, true);
      yield;
      boot(b, -13, 18, 0.38, 1.4, BLAU, 'kutter');
      boot(b, 11, 33, -0.15, 1.8, ROT, 'segel');
      break;
    case 'Konstanz':
      yield* hang(b, [12, 9, 7, 6, 8, 12, 12], true);
      yield;
      mole(b, 16, 23, HAFEN.flaschengruen);
      boot(b, -9, 19, -0.2, 1.55, BLAU, 'segel');
      break;
    case 'Kreuzlingen':
      yield* hang(b, [6, 5, 7, 8, 7, 5], true);
      yield;
      steg(b, -14, 1.8, 15, 2.9);
      boot(b, 7, 32, -0.32, 1.18, HAFEN.petrol, 'segel');
      boot(b, -8, 24, 0.36, 0.94, ROT, 'segel');
      for (const x of [-23, -10, 14, 21]) uferbaum(b, x, KAI, -0.96, 1.8, 6.4, ({ ton = UFER.laub, form }) => {
        F.cyl(x, KAI, -0.96, 0.18, 0.13, 3.25, HAFEN.pfahl);
        F.ball(x, 4.5, -0.96, 1.82, ton, { laub: true, sy: 1.17, form });
      });
      break;
    case 'Genf':
      yield* hang(b, [15, 16, 12, 10, 13, 17, 16]);
      yield;
      boot(b, 10, 22, -0.12, 2.1, HAFEN.ocker, 'schiff');
      boot(b, -11, 37, 0.41, 1.4, HAFEN.azur, 'segel');
      break;
    case 'Bergen':
      yield* hang(b, [24, 22, 19, 13, 15, 18, 22]);
      yield;
      zeile(b, HAFEN.bergen, 2, true);
      yield;
      boot(b, 7, 24, 0.42, 1.78, BLAU, 'kutter');
      break;
    case 'Stavanger':
      zeile(b, HAFEN.stavanger, 2, true);
      yield;
      steg(b, 3, 1.8, 22, 2.9);
      boot(b, -6, 18, -0.5, 1.18, ROT, 'segel');
      boot(b, 14, 26, 0.42, 1.62, BLAU, 'segel');
      for (const x of [-12, 9, 19]) F.ball(x, 0.2, -11, 0.42, ROT);
      break;
    case 'Göteborg':
      fischhalle(b);
      yield;
      boot(b, 14, 10, 0.06, 1.24, HAFEN.seeblau, 'kutter');
      break;
    case 'Oslo':
      yield* hang(b, [11, 9, 6, 3, 6, 10, 12], true);
      yield;
      boot(b, -3, 32, -0.18, 3.7, BLAU, 'schiff');
      steg(b, 17, 1.8, 17, 3.2, true);
      break;
    case 'Helsinki':
      zeile(b, HAFEN.helsinki, 4, false);
      yield;
      steg(b, -16, 1.8, 18, 3.4);
      boot(b, -5, 19, 0.35, 1.9, ROT, 'kutter');
      boot(b, 9, 36, 0.13, 3.26, HAFEN.marine, 'faehre');
      break;
    case 'Hirtshals':
      mole(b, -22, 42, ROT);
      boot(b, 13, 13, -0.12, 1.67, HAFEN.tuerkis, 'kutter');
      boot(b, -7, 22, 0.18, 1.93, ROT, 'kutter');
      break;
    case 'Hellesylt':
      yield* hang(b, [39, 33, 19, 9, 17, 32, 41], true);
      yield;
      steg(b, 17, 1.8, 13, 5);
      boot(b, -6, 25, -0.33, 2.56, HAFEN.stahlblau, 'schiff');
      break;
    case 'Binz':
      strand(b, halb, winter);
      break;
    case 'Amsterdam':
      yield* grachtenguertel(b);
      yield;
      boot(b, -7, 12.5, 0.05, [1.85, 1.25, 1.75], HAFEN.marine, 'rundfahrt');
      boot(b, -15, 23.4, 0.01, [1.55, 1.2, 1.5], PLATZUFER.hausboot, 'hausboot');
      boot(b, 5.5, 23.8, -0.02, 0.85, HAFEN.seeblau, 'kahn');
      break;
    case 'Friedrichstadt':
      yield* gracht(b);
      yield;
      boot(b, -9, 18.7, 0.04, 0.95, HAFEN.seeblau, 'kahn');
      boot(b, 5, 18.8, -0.03, 0.88, WEISS, 'kahn');
      boot(b, -21, 18.8, 0.02, 0.82, HAFEN.tannengruen, 'kahn');
      break;
    case 'Friedrichshafen':
      yield* bodensee(b);
      yield;
      boot(b, -13, 33, 0.3, 2.35, PLATZUFER.faehre, 'faehre');
      boot(b, 17, 22, -0.3, 1.2, BLAU, 'segel');
      boot(b, 0, 74, 0.4, 1.3, ROT, 'segel');
      break;
    case 'Eckernförde':
      yield* binnenhafen(b);
      yield;
      boot(b, -16, 12, 0.22, 1.5, HAFEN.tuerkis, 'kutter');
      boot(b, 18.5, 14.5, -0.3, 1.25, HAFEN.kutterrot, 'segel');
      break;
    case 'Büsum':
      yield* museumshafen(b);
      yield;
      boot(b, -7.5, 17, 1.35, 1.75, ROT, 'kutter');
      boot(b, 8, 27, 1.72, 1.9, HAFEN.marine, 'kutter');
      boot(b, -7, 46, 1.5, 1.5, HAFEN.tannengruen, 'kutter');
      break;
  }
}

/** Ein Stück am Platz mit dem Material der Stadt und dem der Flüsse. Der Ort räumt beides wieder ab. laub: das Laub am Ort (xxl/towns.js laubAmOrt). */
export function* platzseite(core, { key, x, u, halb }, winter, laub) {
  const b = new Bau({ fade: 2, low: 0.86 });
  b.ortslaub = laub;
  const garten = key === 'Hannover';
  if (garten) yield* herrenhausen(b, halb, winter);
  else yield* ufer(b, key, halb, winter);
  yield;
  const g = b.done({});
  yield;
  const gruppe = yield* composeRaten(core, [{ g, x: 0, y: 0, z: 0, ry: 0 }]);
  gruppe.name = 'Platzseite ' + key;
  gruppe.position.set(x, 0, -u);
  gruppe.rotation.y = Math.PI / 2;
  if (!garten) gruppe.add(wasser(core, halb, key));
  return gruppe;
}
