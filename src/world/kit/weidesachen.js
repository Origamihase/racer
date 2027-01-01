// Was zu den Weiden und Heuwiesen der Gegenden gehört (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in
// das Spiel, damit es nicht langweilig wird.“): Zäune aus halbrunden Latten, Draht, weißer Litze, Brettern, schräg
// gesteckten und im Zickzack gestapelten Stangen, Trockenmauern, das Gatter mit der Tränke, Heustadel, Heumandln, Heuwände
// und die Heuschober des Spreewalds. Was in welcher Gegend steht, sagt xxl/weide.js; die Tiere dazu stehen in weidetiere.js.
//
// Ein Stück Zaun liegt längs z um 0 herum und ist ZAUN[name] Meter lang; +x zeigt nach außen, weg von den Tieren. Sein
// erster Pfosten steht am Anfang (−z), am Ende schließt das nächste Stück mit seinem an: Reihum um die Weide gestellt
// bleibt keine Lücke. Was hell und ohne eigene Farbe gebaut ist (HELL), färbt die Instanz: graues oder braunes Holz,
// weiße Bretter, Kalkstein, Granit, schwarze Lava.
import * as THREE from 'three';
import { PAL } from './palette.js';
import { rod, bar, box, face, prism, fuse, formen, tone, blend, paint } from './shapes.js';
import { mulberry32, ohneWurf } from '../../util.js';

const TAU = Math.PI * 2;
/** Länge eines Stücks Zaun oder Mauer, Meter. */
export const ZAUN = { latten: 6, draht: 8, litze: 8, bretter: 5, stangen: 4, zickzack: 5, mauer: 4, gatter: 4.4 };
/** Holztöne der Instanzen: verwittert, geölt, dunkel, frisch geschnitten, weiß gestrichen. */
export const HOLZ = { grau: [0xb3a994, 0xa59b88, 0xbdb39e], braun: [0xb98f64, 0xa9815a, 0xc49a6d], dunkel: [0x77604c, 0x6b5746, 0x826a54], hell: [0xdcb884, 0xd0ab78, 0xe4c292], weiss: [0xffffff, 0xf6f3ec, 0xfbfaf6] };

// Holz ohne eigene Farbe, am Fuß feucht und dunkel
const BAST = [0xb9b1a4, 0xffffff];
const LATTE = { col: [0xd8d1c4, 0xf4f0e8], ao: 0, under: 0.28 };
const pfahl = (z, h, r, seg, o = {}) => rod(r * 1.06, r * 0.94, h + 0.12, { seg, top: seg > 3, at: [0, -0.12, z], col: BAST, ao: 0.34, y0: 0, y1: 0.55, ...o });

// --- Zäune ----------------------------------------------------------------------------------------------------------------
/** Koppelzaun: Pfosten alle drei Meter, außen drei halbrunde Latten, keine ganz gerade. */
const LATTEN = [0.42, 0.78, 1.13];
function lattenAus(seg, latte, dick, reihen = LATTEN) {
  const teile = [];
  [-3, 0].forEach((z, i) => {
    teile.push(pfahl(z, i ? 1.3 : 1.36, 0.078 * dick, seg, { rot: [i ? 0.02 : -0.015, 0, i ? -0.02 : 0.025] }));
    reihen.forEach((y, j) => {
      const w = ((i * 3 + j * 5) % 4) * 0.018 - 0.027;
      teile.push(bar([0.075, y + w, z], [0.075, y - w * 0.7, z + 3], 0.05 * dick, { seg: latte, ...LATTE }));
    });
  });
  return fuse(teile);
}
const latten = {
  nah: () => lattenAus(5, 4, 1.04), mitte: () => lattenAus(3, 3, 1.3), fern: () => fuse([0.6, 1.08].map((y) => bar([0.07, y, -3], [0.07, y, 3], 0.085, { seg: 3, ...LATTE }))), fein: () => lattenAus(8, 7, 1),
};

/** Weidezaun: Robinienpfähle alle vier Meter, vier Drähte, die man nur von nahem sieht. */
function drahtAus(seg, draehte, r, dick = 1) {
  const teile = [pfahl(-4, 1.34, 0.066 * dick, seg, { rot: [0.03, 0.4, -0.03] }), pfahl(0, 1.24, 0.058 * dick, seg, { rot: [-0.025, 1.1, 0.045] })];
  for (const y of draehte) teile.push(bar([0.06, y, -4], [0.06, y, 4], r, { seg: 3, col: 0xa9aeb0, ao: 0 }));
  return fuse(teile);
}
// (ab 40 m sind Drähte schmaler als ein Bildpunkt und flimmerten: Dort stehen nur noch die Pfähle)
const draht = { nah: () => drahtAus(4, [], 0), mitte: () => drahtAus(3, [], 0, 1.35), fern: null, fein: () => drahtAus(7, [0.34, 0.6, 0.86, 1.12], 0.009) };

/** Elektrozaun für Pferde: dünne Pfähle, daran zwei weiße Bänder. */
function litzeAus(seg, baender, b, dick = 1) {
  const teile = [-4, 0].map((z, i) => rod(0.045 * dick, 0.042 * dick, 1.52, { seg, top: true, at: [0, -0.12, z], rot: [i ? 0.015 : -0.01, 0, 0], col: [tone(PAL.wood, 0.72), PAL.wood], ao: 0.3, y0: 0, y1: 0.5 }));
  // (das Band hängt zwischen den Pfählen ein wenig durch)
  for (const y of baender) {
    for (const z of [-4, 0]) {
      const E = [[z, y], [z + 2, y - 0.035], [z + 4, y]];
      for (let i = 0; i < 2; i++) {
        const [[z0, y0], [z1, y1]] = [E[i], E[i + 1]];
        teile.push(face([[0.055, y0 - b, z0], [0.055, y1 - b, z1], [0.055, y1 + b, z1], [0.055, y0 + b, z0]], [1, 0, 0], { both: true, col: 0xffffff, ao: 0 }));
      }
    }
  }
  return fuse(teile);
}
const litze = { nah: () => litzeAus(4, [0.72, 1.28], 0.028), mitte: () => litzeAus(3, [1.0], 0.05, 1.3), fern: null, fein: () => litzeAus(6, [0.72, 1.28], 0.024) };

/** Bretterzaun: kantige Pfosten, drei breite Bretter; in Kentucky und Virginia weiß, sonst braun. */
function bretterAus(bretter, dick) {
  const teile = [];
  for (const z of [-2.5, 0]) teile.push(box(0.12 * dick, 1.5, 0.12 * dick, { at: [0, -0.1, z], col: BAST, ao: 0.3, y0: 0, y1: 0.5 }));
  bretter.forEach(([y, h], i) => teile.push(box(0.035, h, 5, { at: [0.075, y - h / 2, 0], col: [0xe9e4da, 0xffffff], ao: 0.06, under: 0.2, y0: y - h, y1: y + h + i * 0 })));
  return fuse(teile);
}
const BRETTER = [[0.42, 0.16], [0.83, 0.16], [1.24, 0.16]];
const bretter = { nah: () => bretterAus(BRETTER, 1), mitte: () => bretterAus([[0.45, 0.18], [1.18, 0.24]], 1.2), fern: () => fuse([0.5, 1.15].map((y) => bar([0.07, y, -2.5], [0.07, y, 2.5], 0.12, { seg: 3, col: 0xf4f0e8, ao: 0 }))) };

/**
 * Schwedischer Stangenzaun (gärdesgård): Paare von Pfählen, dazwischen liegen gespaltene Stangen schräg übereinander. Jede
 * steigt über mehrere Pfahlpaare an; hier ist sie an den Enden des Stücks geschnitten, im nächsten läuft sie weiter.
 */
function stangenAus(seg, pseg, r, takt) {
  const L = ZAUN.stangen;
  const [unten, oben, steigung] = [0.1, 1.3, 0.36];
  const teile = [];
  for (const z of [-2, -0.7, 0.7]) {
    for (const x of [-0.085, 0.085]) teile.push(rod(0.032 * r, 0.026 * r, x > 0 ? 1.72 : 1.6, { seg: pseg, at: [x, -0.1, z], rot: [0.02 * Math.sign(z + 1), 0, -x * 0.35], col: BAST, ao: 0.3, y0: 0, y1: 0.5 }));
  }
  for (let k = -Math.ceil(4 / takt); k * takt < L / 2; k++) {
    // z, wo die Stange unten beginnt und oben endet, auf das Stück geschnitten
    const von = Math.max(-L / 2, k * takt);
    const bis = Math.min(L / 2, k * takt + (oben - unten) / steigung);
    if (bis - von < 0.25) continue;
    const y = (z) => unten + (z - k * takt) * steigung;
    const x = (((k % 3) + 3) % 3) * 0.03 - 0.03;
    teile.push(bar([x, y(von), von], [x, y(bis), bis], 0.043 * r, { seg, col: k % 2 ? [0xd3cabb, 0xf0eadf] : [0xc7beaf, 0xe2dbce], ao: 0, under: 0.24 }));
  }
  return fuse(teile);
}
// (von weitem ein lichtes Gitter: zwei schräge Streifen und die Pfähle dazwischen)
const stangenFern = () => [[-2, 0.3], [-2, 0.95]].map(([z, y]) => face([[0, y - 0.16, z], [0, y - 0.16, 2], [0, y + 0.16, 2], [0, y + 0.16, z]], [1, 0, 0], { both: true, col: [0xa79f92, 0xc6beb0], ao: 0 }));
const stangen = {
  nah: () => stangenAus(3, 3, 1.1, 4 / 7), mitte: () => stangenAus(3, 3, 1.7, 4 / 3), fern: () => fuse(stangenFern()), fein: () => stangenAus(5, 5, 1, 4 / 7),
};

/** Zickzackzaun (worm fence, split-rail fence): gespaltene Stangen kreuzweise gestapelt, ohne einen Pfosten. */
function zickzackAus(seg, lagen, r) {
  const teile = [];
  for (let j = 0; j < lagen; j++) {
    const h = (1.18 / lagen) * (j + 0.5);
    [[-2.5, -0.5, 0.5], [0, 0.5, -0.5]].forEach(([z, x0, x1], i) => {
      const y = h + i * (0.59 / lagen);
      const dz = 0.22;
      const dx = (x1 - x0) * (dz / 2.5);
      teile.push(bar([x0 - dx, y - 0.01 * (j % 2), z - dz], [x1 + dx, y + 0.012 * (j % 3), z + 2.5 + dz], r * (0.92 + 0.16 * ((j * 2 + i) % 3 === 0)), { seg, caps: seg > 4, col: (i + j) % 2 ? [0xcfc7ba, 0xf0ebe1] : [0xbdb5a8, 0xded7ca], ao: 0, under: 0.3 }));
    });
  }
  return fuse(teile);
}
const zickzack = { nah: () => zickzackAus(4, 6, 0.066), mitte: () => zickzackAus(3, 3, 0.11), fern: () => zickzackAus(3, 1, 0.2), fein: () => zickzackAus(6, 6, 0.064) };

// --- Trockenmauer --------------------------------------------------------------------------------------------------------
/**
 * Trockenmauer: unten breiter als oben, Steine ohne Mörtel in unebenen Lagen, darauf hochkant die Decksteine. Zwischen den
 * Steinen sieht man den dunklen Kern. fase: Jeder Stein steht mit schrägen Kanten vor (ganz nah), sonst als Fläche.
 */
const MAUER = { h: 0.96, unten: 0.36, oben: 0.24 };
const halb = (y) => MAUER.unten + ((MAUER.oben - MAUER.unten) * y) / MAUER.h;
function mauerAus(lagen, breit, decke, fase) {
  const L = ZAUN.mauer;
  const teile = [];
  const kern = [0x6d6861, 0x7c766e];
  for (const x of [-1, 1]) teile.push(face([[x * halb(-0.1), -0.1, -L / 2], [x * halb(-0.1), -0.1, L / 2], [x * halb(MAUER.h), MAUER.h, L / 2], [x * halb(MAUER.h), MAUER.h, -L / 2]], [x, 0, 0], { col: kern, ao: 0 }));
  teile.push(face([[-MAUER.oben, MAUER.h, -L / 2], [-MAUER.oben, MAUER.h, L / 2], [MAUER.oben, MAUER.h, L / 2], [MAUER.oben, MAUER.h, -L / 2]], [0, 1, 0], { col: kern[1], ao: 0 }));
  for (const x of [-1, 1]) {
    const rnd = mulberry32(x > 0 ? 71 : 73);
    let y0 = 0;
    for (let j = 0; j < lagen; j++) {
      const y1 = j === lagen - 1 ? MAUER.h : y0 + (MAUER.h / lagen) * (0.84 + rnd() * 0.32);
      for (let z0 = -L / 2; z0 < L / 2 - 0.01; ) {
        let z1 = z0 + breit * (0.6 + rnd() * 0.85) * (1.15 - (0.3 * j) / lagen);
        if (L / 2 - z1 < breit * 0.45) z1 = L / 2;
        const f = 0.016;
        const w = () => (rnd() - 0.5) * 0.045;
        const [a, b, c, d] = [[z0 + f, y0 + f * 0.6 + w() * 0.5], [z1 - f, y0 + f * 0.6 + w() * 0.5], [z1 - f + w(), y1 - f + w() * 0.6], [z0 + f + w(), y1 - f + w() * 0.6]];
        const vor = 0.03 + rnd() * 0.035;
        const hell = 0.78 + rnd() * 0.22;
        const col = [tone(0xeeeae2, hell * 0.93), tone(0xeeeae2, hell)];
        const P = ([z, y], v) => [x * (halb(y) + v), y, z];
        // (gefast sind nur die Steine außen: Die Innenseite der Mauer sieht man von der Straße aus nie aus der Nähe)
        if (!fase || x < 0) teile.push(face([a, b, c, d].map((p) => P(p, vor)), [x, 0.2, 0], { col, ao: 0.1, y0: 0, y1: 0.4 }));
        else {
          const m = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
          const innen = [a, b, c, d].map(([z, y]) => [z + (m[0] - z) * 0.2, y + (m[1] - y) * 0.26]);
          teile.push(face(innen.map((p) => P(p, vor + 0.012)), [x, 0.2, 0], { col, ao: 0.1, y0: 0, y1: 0.4 }));
          [a, b, c, d].forEach((p, i) => {
            const q = [a, b, c, d][(i + 1) % 4];
            const [ip, iq] = [innen[i], innen[(i + 1) % 4]];
            teile.push(face([P(p, -0.005), P(q, -0.005), P(iq, vor + 0.012), P(ip, vor + 0.012)], [x * 0.6, i === 2 ? 1 : i === 0 ? -1 : 0, i === 1 ? 1 : i === 3 ? -1 : 0], { col, ao: 0.16, y0: 0, y1: 0.4 }));
          });
        }
        z0 = z1;
      }
      y0 = y1;
    }
  }
  // Decksteine: hochkant nebeneinander, jeder anders hoch und schief
  const rnd = mulberry32(79);
  for (let i = 0; i < decke; i++) {
    const z = ((i + 0.5) / decke - 0.5) * L;
    const h = 0.2 + rnd() * 0.12;
    teile.push(box(MAUER.oben * 2 + 0.08 + rnd() * 0.08, h, (L / decke) * (0.82 + rnd() * 0.1), { at: [(rnd() - 0.5) * 0.05, MAUER.h - 0.02, z], rot: [(rnd() - 0.5) * 0.22, (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.08], col: [tone(0xeeeae2, 0.74 + rnd() * 0.12), tone(0xeeeae2, 0.86 + rnd() * 0.14)], ao: 0 }));
  }
  return fuse(teile);
}
/** Die Mauer in der Ferne: ihr Umriss in n Stücken, jedes ein wenig anders hell, oben gezackt. */
function mauerGrob(n) {
  const L = ZAUN.mauer;
  const rnd = mulberry32(83);
  const teile = [];
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [(i / n - 0.5) * L, ((i + 1) / n - 0.5) * L];
    const h = MAUER.h + 0.2 + (n > 1 ? rnd() * 0.08 : 0.03);
    const col = [tone(0xeeeae2, 0.62 + rnd() * 0.1), tone(0xeeeae2, 0.8 + rnd() * 0.1)];
    const [u, o] = [MAUER.unten + 0.04, MAUER.oben + 0.05];
    for (const x of [-1, 1]) teile.push(face([[x * u, -0.05, z0], [x * u, -0.05, z1], [x * o, h, z1], [x * o, h, z0]], [x, 0, 0], { col, ao: 0.14 }));
    teile.push(face([[-o, h, z0], [-o, h, z1], [o, h, z1], [o, h, z0]], [0, 1, 0], { col: col[1], ao: 0 }));
  }
  return fuse(teile);
}
const mauer = { nah: () => mauerAus(4, 0.56, 7, false), mitte: () => mauerGrob(4), fern: () => mauerGrob(1), fein: () => mauerAus(5, 0.44, 12, true) };

// --- Gatter und Tränke ---------------------------------------------------------------------------------------------------
/** Weidetor aus verzinktem Rohr zwischen zwei dicken Pfosten, dahinter die Tränke, eine Zinkwanne mit Wasser. */
function gatterAus(seg, rohre, r, wanne) {
  const L = ZAUN.gatter;
  const stahl = { seg, col: [tone(PAL.steel, 0.92), tone(PAL.steel, 1.16)], ao: 0 };
  const teile = [-L / 2, L / 2].map((z) => rod(0.125, 0.115, 1.6, { seg: seg + 2, top: true, at: [0, -0.12, z], col: [tone(PAL.wood, 0.62), tone(PAL.wood, 0.95)], ao: 0.3, y0: 0, y1: 0.5 }));
  const [z0, z1] = [-L / 2 + 0.2, L / 2 - 0.2];
  const [y0, y1] = [0.24, 1.22];
  for (let i = 0; i < rohre; i++) {
    const y = y0 + ((y1 - y0) * i) / (rohre - 1);
    // (oben und unten hängt es am linken Pfosten, oben rastet es am rechten ein)
    const [unten, oben] = [i === 0, i === rohre - 1];
    teile.push(bar([0, y, unten || oben ? -L / 2 : z0], [0, y, oben ? L / 2 : z1], oben ? r * 1.25 : r, stahl));
  }
  for (const z of [z0, (z0 + z1) / 2, z1]) teile.push(bar([0, y0, z], [0, y1, z], r * 1.15, stahl));
  if (seg > 3) teile.push(bar([0, y0, z0], [0, y1, (z0 + z1) / 2], r * 0.8, stahl));
  // Wanne: halbrund, längs hinter dem Tor; das Wasser steht eine Handbreit unter dem Rand
  const [x, b, h, l] = [-2.4, 0.36, 0.6, 0.95];
  const bogen = Array.from({ length: wanne + 1 }, (_, i) => [x - Math.cos((i / wanne) * Math.PI) * b, h - Math.sin((i / wanne) * Math.PI) * (h - 0.06)]);
  teile.push(prism(bogen, l * 2, { skip: [wanne], col: [tone(PAL.steel, 0.78), tone(PAL.steel, 1.12)], ao: 0.24, y0: 0, y1: h }));
  teile.push(face([[x - b * 0.9, h - 0.03, -l * 0.97], [x - b * 0.9, h - 0.03, l * 0.97], [x + b * 0.9, h - 0.03, l * 0.97], [x + b * 0.9, h - 0.03, -l * 0.97]], [0, 1, 0], { col: PAL.water, ao: 0 }));
  for (const s of [-1, 1]) teile.push(bar([x + s * b, h, -l - 0.02], [x + s * b, h, l + 0.02], 0.03, stahl));
  for (const s of [-1, 1]) teile.push(bar([x - b, h, s * l], [x + b, h, s * l], 0.03, stahl));
  return fuse(teile);
}
const gatter = { nah: () => gatterAus(4, 5, 0.024, 5), mitte: () => gatterAus(3, 3, 0.045, 3), fern: null, fein: () => gatterAus(7, 6, 0.021, 9) };

// --- Heu -----------------------------------------------------------------------------------------------------------------
const HEU = [blend(PAL.hay, PAL.grass[2], 0.62), blend(PAL.hay, PAL.schilf[1], 0.6)];
/**
 * Zottelige Hülle aus Heu: ein Netz aus Spalten i = 0 … n und Zeilen j = 0 … m, punkt(i, j) nennt Lage und Helligkeit jeder
 * Ecke [x, y, z, hell], hoch ist die Höhe des Ganzen. rund: Die letzte Spalte ist wieder die erste. Weiche Normalen, die
 * Farbe läuft von unten nach oben ins Helle.
 */
function zottel(n, m, punkt, hoch, rund) {
  const pos = [];
  const col = [];
  const idx = [];
  const farbe = new THREE.Color();
  for (let j = 0; j <= m; j++) {
    for (let i = 0; i <= n; i++) {
      if (rund && i === n) {
        const v = j * (n + 1) * 3;
        pos.push(pos[v], pos[v + 1], pos[v + 2]);
        col.push(col[v], col[v + 1], col[v + 2]);
        continue;
      }
      const [x, y, z, hell] = punkt(i, j);
      pos.push(x, y, z);
      farbe.setHex(blend(HEU[0], HEU[1], Math.max(0, Math.min(1, y / hoch))), THREE.SRGBColorSpace).multiplyScalar(hell);
      col.push(farbe.r, farbe.g, farbe.b);
      if (i < n && j < m) {
        const [a, b] = [j * (n + 1) + i, (j + 1) * (n + 1) + i];
        idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  if (rund) for (let j = 0; j < m; j++) idx.push(...((a, b) => [a, a + 1, b + 1, a, b + 1, b])(j * (n + 1) + n - 1, (j + 1) * (n + 1) + n - 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // (an der Naht zählen beide Seiten)
  const N = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let j = 0; rund && j <= m; j++) {
    const [a, b] = [j * (n + 1), j * (n + 1) + n];
    v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    for (const k of [a, b]) N.setXYZ(k, v.x, v.y, v.z);
  }
  const flach = g.toNonIndexed();
  const fertig = paint(flach, 0xffffff, { ao: 0, weich: true });
  const C = fertig.attributes.color;
  idx.forEach((k, i) => C.setXYZ(i, col[k * 3], col[k * 3 + 1], col[k * 3 + 2]));
  return fertig;
}
const pfosten = (seg, h, z = 0) => rod(0.045, 0.035, h, { seg, at: [0, -0.1, z], col: [tone(PAL.wood, 0.6), tone(PAL.wood, 0.9)], ao: 0.2, y0: 0, y1: 0.5 });
/**
 * Heumandl (Heureuter, Hiefler): Heu, mannshoch um einen Pfahl mit Sprossen gehängt, in drei Lagen übereinander; aus einer
 * gewissen Entfernung stehen sie wie zottelige Leute auf der Wiese. profil = [[Halbmesser, Höhe, Helligkeit], …] von unten.
 */
const MANDL = [
  [0.4, 0.2, 0.6], [0.47, 0.5, 0.95], [0.4, 0.78, 0.68], [0.5, 0.74, 0.8], [0.48, 1.05, 1], [0.38, 1.32, 0.7], [0.45, 1.28, 0.84], [0.4, 1.56, 1.05], [0.24, 1.82, 1.1], [0.03, 1.94, 1.12],
];
const MANDL_NAH = MANDL.filter((_, i) => i !== 1 && i !== 4);
const MANDL_GROB = [[0.42, 0.16, 0.66], [0.5, 0.8, 0.88], [0.42, 1.5, 1], [0.05, 1.95, 1.1]];
function mandlAus(seg, profil, k = 1) {
  const rnd = mulberry32(89);
  const huelle = zottel(seg, profil.length - 1, (i, j) => {
    const a = (i / seg) * TAU;
    const [r, y, hell] = profil[j];
    const q = r * k * (0.93 + rnd() * 0.14);
    // unten hängen die Halme verschieden tief
    return [Math.sin(a) * q, y + (j ? 0 : (i % 2) * 0.1 - 0.04) + (rnd() - 0.5) * 0.03, Math.cos(a) * q, hell * (0.92 + rnd() * 0.16)];
  }, 1.9, true);
  return fuse(pfosten(Math.min(5, seg), 2.16), huelle);
}
const heumandl = { nah: () => mandlAus(7, MANDL_NAH, 1.03), mitte: () => mandlAus(5, MANDL_GROB, 1.1), fern: () => mandlAus(4, [[0.55, 0.14, 0.74], [0.05, 1.98, 1.05]]), fein: () => mandlAus(12, MANDL) };

/**
 * Heuschober des Spreewalds: fünf Meter hoch um eine Stange gestapelt, unten eingezogen wie eine Birne, damit der Regen
 * abläuft. Er steht auf einem Rost aus Stämmen: Im Frühjahr läuft das Wasser über die Wiese.
 */
const SCHOBER = [
  [0.96, 0.34, 0.6], [1.3, 0.7, 0.76], [1.58, 1.2, 0.86], [1.66, 1.75, 0.93], [1.52, 2.35, 0.97], [1.22, 2.95, 1], [0.86, 3.5, 1.03], [0.46, 4.02, 1.06], [0.06, 4.45, 1.08],
];
function schoberAus(seg, profil, k = 1, rost = 4) {
  const rnd = mulberry32(131);
  const huelle = zottel(seg, profil.length - 1, (i, j) => {
    const a = (i / seg) * TAU;
    const [r, y, hell] = profil[j];
    const q = r * k * (0.95 + rnd() * 0.1);
    return [Math.sin(a) * q, y + (j ? 0 : (i % 2) * 0.14 - 0.06) + (rnd() - 0.5) * 0.06, Math.cos(a) * q, hell * (0.9 + rnd() * 0.18)];
  }, 4.4, true);
  const holz = [tone(PAL.wood, 0.55), tone(PAL.wood, 0.85)];
  const teile = [rod(0.06, 0.045, 1.1, { seg: Math.min(5, seg), top: seg > 5, at: [0, 4.1, 0], col: holz, ao: 0 })];
  // der Rost: Stämme auf kurzen Pflöcken, sie schauen ringsum ein wenig heraus
  for (let i = 0; i < rost; i++) {
    const x = ((i + 0.5) / rost - 0.5) * 1.9;
    const l = Math.sqrt(1.3 - x * x * 0.7);
    teile.push(bar([x, 0.3, -l], [x, 0.3, l], 0.07, { seg: seg > 8 ? 6 : 4, caps: true, col: holz, ao: 0 }));
    for (const s of [-0.7, 0.7]) teile.push(rod(0.075, 0.075, 0.42, { seg: 4, at: [x, -0.1, s * l], col: tone(PAL.wood, 0.55), ao: 0.3, y0: 0, y1: 0.4 }));
  }
  return fuse(teile, huelle);
}
const schober = {
  nah: () => schoberAus(9, SCHOBER.filter((_, i) => i !== 1 && i !== 5), 1.02, 3), mitte: () => schoberAus(6, [SCHOBER[0], SCHOBER[3], SCHOBER[6], SCHOBER[8]], 1.06, 0),
  fern: () => schoberAus(5, [[1.3, 0.2, 0.74], [1.62, 1.7, 0.94], [0.06, 4.5, 1.06]], 1.04, 0), fein: () => schoberAus(16, SCHOBER, 1, 4),
};

/**
 * Heuwand (in Norwegen hesje, in den Alpen Schwedenreuter), 4 m: Heu, das über mehrere gespannte Drähte hängt, dicht wie ein
 * Strohdach. Die Pfähle schauen oben heraus.
 */
const WAND = [
  [0.26, 0.14, 0.6], [0.31, 0.42, 0.94], [0.22, 0.68, 0.68], [0.32, 0.63, 0.8], [0.29, 0.92, 1], [0.2, 1.16, 0.7], [0.29, 1.11, 0.84], [0.24, 1.42, 1.04], [0.1, 1.62, 1.12],
];
function heuwandAus(n, profil, k = 1, pfaehle = 5) {
  const rnd = mulberry32(97);
  // der Querschnitt läuft vorn hinauf, über den First und hinten wieder hinunter
  const quer = [...profil, ...[...profil].reverse().map(([x, y, h]) => [-x, y, h])];
  const m = quer.length - 1;
  const rand = quer.map(() => [rnd(), rnd(), rnd()]);
  const ecke = (i, j) => {
    const [x, y, hell] = quer[j];
    // (an beiden Enden dieselben Zotteln: Das nächste Stück geht ohne Sprung weiter)
    const [a, b, c] = i % n ? [rnd(), rnd(), rnd()] : rand[j];
    const saum = i % n && !(j % m) ? (i % 2) * 0.1 - 0.05 : 0;
    return [x * k * (0.9 + a * 0.2), y + saum + (b - 0.5) * 0.06, (0.5 - i / n) * 4, hell * (0.92 + c * 0.16)];
  };
  const enden = [];
  for (const i of [0, n]) {
    // an den Enden der Schnitt durch das Heu, von Lage zu Lage
    const E = quer.map((_, j) => ecke(i, j).slice(0, 3));
    for (let j = 0; j < profil.length - 1; j++) {
      const F = [E[j], E[j + 1], E[m - j - 1], E[m - j]];
      enden.push(face([F[0], F[1], F[2]], [0, 0, F[0][2]], { col: tone(HEU[0], 0.7 + 0.06 * j), ao: 0, weich: true }), face([F[0], F[2], F[3]], [0, 0, F[0][2]], { col: tone(HEU[0], 0.7 + 0.06 * j), ao: 0, weich: true }));
    }
  }
  return fuse(zottel(n, m, ecke, 1.6, false), enden, [-1.9, 0].map((z) => pfosten(pfaehle, 2.0, z)));
}
const heuwand = {
  nah: () => heuwandAus(6, WAND.filter((_, i) => i !== 1 && i !== 4), 1.02, 4), mitte: () => heuwandAus(2, [WAND[0], WAND[4], WAND[8]], 1.04, 3), fern: () => heuwandAus(1, [[0.3, 0.14, 0.72], [0.12, 1.62, 1.1]], 1, 3), fein: () => heuwandAus(12, WAND),
};

/**
 * Heustadel: kleine Hütte aus Rundhölzern auf der gemähten Wiese, flaches Satteldach mit weitem Überstand, vorn die offene
 * Luke, aus der das Heu schaut. 4,4 m breit, 5 m lang; der Giebel zeigt zur Straße (+x).
 */
function stadelAus(balken, schindeln, luke) {
  const [B, T, H, F] = [2.2, 2.5, 2.3, 3.35]; // halbe Breite (z), halbe Tiefe (x), Traufe, First
  const wand = [blend(PAL.timber, PAL.rindeTot[0], 0.45), blend(PAL.trunk, PAL.rindeTot[1], 0.55)];
  const teile = [];
  // Wände aus liegenden Balken: jeder ein Dach aus zwei Flächen, die obere heller; die Giebel schließen darüber
  const giebel = (y) => (y <= H ? B : (B * (F - y)) / (F - H));
  for (const [achse, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
    // (unter dem Giebel geht es mit denselben Balken weiter)
    const stufen = Array.from({ length: balken + 1 }, (_, i) => (H * i) / balken);
    if (achse === 'x') for (let i = 1, m = Math.max(1, Math.round((balken * (F - H)) / H)); i <= m; i++) stufen.push(H + ((F - H) * i) / m);
    for (let i = 0; i < stufen.length - 1; i++) {
      const [y0, y2] = [stufen[i] - (i ? 0 : 0.08), stufen[i + 1]];
      const y1 = (y0 + y2) / 2;
      const k = 0.94 + 0.12 * ((i * 7 + (s > 0 ? 3 : 0)) % 3) * 0.5;
      const streifen = (ya, va, yb, vb, hell) => {
        const E = achse === 'x' ? [[s * (T + va), ya, -giebel(ya)], [s * (T + va), ya, giebel(ya)], [s * (T + vb), yb, giebel(yb)], [s * (T + vb), yb, -giebel(yb)]] : [[-T, ya, s * (B + va)], [T, ya, s * (B + va)], [T, yb, s * (B + vb)], [-T, yb, s * (B + vb)]];
        teile.push(face(E, achse === 'x' ? [s, 0, 0] : [0, 0, s], { col: [tone(wand[0], hell * k), tone(wand[1], hell * k)], ao: 0.2, y0: 0, y1: H }));
      };
      if (balken > 4) {
        streifen(y0, 0, y1, 0.06, 0.8);
        streifen(y1, 0.06, y2, 0, 1.06);
      } else streifen(y0, 0, y2, 0, 0.96);
    }
  }
  // Eckpfosten: Dort stoßen die Balken zweier Wände zusammen
  if (balken > 1) for (const x of [-T, T]) for (const z of [-B, B]) teile.push(box(0.2, H + 0.06, 0.2, { at: [x, -0.08, z], col: [tone(wand[0], 0.94), tone(wand[1], 1.04)], ao: 0.2, y0: 0, y1: H }));
  // Luke vorn: dunkel, unten liegt das Heu bis an den Rand
  if (luke) {
    const x = T + 0.075;
    teile.push(face([[x, 0.75, -0.8], [x, 0.75, 0.8], [x, 2.15, 0.8], [x, 2.15, -0.8]], [1, 0, 0], { col: tone(PAL.walnut, 0.72), ao: 0 }));
    teile.push(face([[x + 0.03, 0.75, -0.78], [x + 0.03, 0.75, 0.78], [x + 0.03, 1.5, 0.62], [x + 0.03, 1.62, 0], [x + 0.03, 1.42, -0.66]], [1, 0, 0], { col: [HEU[0], HEU[1]], ao: 0 }));
    for (const z of [-0.87, 0.87]) teile.push(box(0.1, 1.55, 0.14, { at: [x, 0.68, z], col: tone(wand[1], 1.1), ao: 0 }));
    teile.push(box(0.1, 0.14, 1.9, { at: [x, 2.15, 0], col: tone(wand[1], 1.1), ao: 0 }));
  }
  // Dach: zwei Platten mit Schindelreihen, am Giebel und an der Traufe weit über
  const [ub, ut, d] = [0.6, 0.65, 0.12];
  const fall = (F - H) / B;
  const dach = [blend(PAL.timber, PAL.rindeTot[1], 0.62), blend(PAL.timber, PAL.rindeTot[1], 0.8)];
  for (const s of [-1, 1]) {
    for (let i = 0; i < schindeln; i++) {
      const [z0, z1] = [((B + ub) * i) / schindeln, ((B + ub) * (i + 1)) / schindeln];
      const y = (z) => F - z * fall;
      const hell = 0.92 + 0.08 * (i % 2);
      const stufe = schindeln > 2 ? 0.05 : 0;
      teile.push(face([[-T - ut, y(z0) + d, s * z0], [T + ut, y(z0) + d, s * z0], [T + ut, y(z1) + d + stufe, s * z1], [-T - ut, y(z1) + d + stufe, s * z1]], [0, 1, 0], { col: tone(dach[i % 2], hell), ao: 0 }));
      if (stufe) teile.push(face([[-T - ut, y(z1) + d + stufe, s * z1], [T + ut, y(z1) + d + stufe, s * z1], [T + ut, y(z1) + d - 0.01, s * z1], [-T - ut, y(z1) + d - 0.01, s * z1]], [0, 0, s], { col: tone(dach[0], 0.7), ao: 0 }));
    }
    const [zt, yt] = [B + ub, F - (B + ub) * fall];
    teile.push(face([[-T - ut, yt + d, s * zt], [T + ut, yt + d, s * zt], [T + ut, yt, s * zt], [-T - ut, yt, s * zt]], [0, 0, s], { col: tone(dach[0], 0.8), ao: 0 }));
    teile.push(face([[-T - ut, F, 0], [T + ut, F, 0], [T + ut, yt, s * zt], [-T - ut, yt, s * zt]], [0, -1, 0], { col: tone(wand[0], 0.8), ao: 0 }));
    for (const x of [-1, 1]) teile.push(face([[x * (T + ut), F, 0], [x * (T + ut), F + d, 0], [x * (T + ut), yt + d + (schindeln > 2 ? 0.05 : 0), s * zt], [x * (T + ut), yt, s * zt]], [x, 0, 0], { col: tone(wand[1], 1.02), ao: 0 }));
  }
  return fuse(teile);
}
const heustadel = { nah: () => stadelAus(8, 4, true), mitte: () => stadelAus(2, 1, true), fern: () => stadelAus(1, 1, false), fein: () => stadelAus(9, 7, true) };

const BAU = { latten, draht, litze, bretter, stangen, zickzack, mauer, gatter, heumandl, heuwand, schober, heustadel };
/** Alles aus diesem Modul, in fester Reihenfolge; HELL: ohne eigene Farbe gebaut, die gibt die Instanz. */
export const WEIDESACHEN = Object.keys(BAU);
export const HELL = new Set(['latten', 'draht', 'bretter', 'stangen', 'zickzack', 'mauer']);

const CACHE = new Map();
/** Die Sache name als eine Geometrie mit drei Bereichen (userData.formen) und der feinsten (userData.fein). */
export function weidesache(name) {
  if (!CACHE.has(name)) {
    const b = BAU[name];
    CACHE.set(name, ohneWurf(() => formen(b.nah(), b.mitte(), b.fern ? b.fern() : null, b.fein ? b.fein() : undefined)));
  }
  return CACHE.get(name);
}
