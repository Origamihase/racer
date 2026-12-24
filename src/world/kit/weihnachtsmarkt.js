// Bausteine des Weihnachtsmarkts: vier Hütten (Glühwein, Lebkuchen, Sterne, gebrannte Mandeln), der große Baum, der
// Stehtisch, das leuchtende Schild, die Lichterketten über der Straße und das Parkschild vor der Bucht. Wo sie stehen, plant
// weihnachtsmarkt-plan.js, in welchen Orten und wann, steht in data-weihnachtsmarkt.js. street.js meldet sie mit weihnachtsmarkt(prop) in seinem
// Baukasten an.
//
// Nachts leuchtet, was auch tagsüber Licht wäre: die Rückwand in der Hütte wie ein Fenster (licht: true, citycore.js),
// Lichterketten, Sterne und Leuchtschrift im Eimer L. Was davon auf Pflaster, Hütten und Gäste fällt, rechnet die
// Lichtkarte aus denselben Flächen (world/xxl/lichtkarte.js). Eigene Lampen braucht er nicht.
import { PAL, CITY, mix } from './citycore.js';
import { aufKrone } from './parts.js';
import { fichteKrone } from './baeume.js';
import { frei } from './stil.js';

const TAU = Math.PI * 2;
// Lichter behalten ihre Farbe (Stilfilter, stil.js)
const LICHT = frei({ warm: 0xffe7a0, rot: 0xff5a46, stern: 0xffd257 });
const SCHNEE = PAL.frame;
const TANNE = PAL.fir;
const EISEN = 0x2f4a3c; // grün gestrichen wie die Laternen (street.js)
const WARM = 0xd9a05e; // Holz in der Hütte, im Schein der Lampe
const LEBKUCHEN = 0xa8622f;
const ROST = 0x8f3b22; // Kupferkessel
const GLUEHWEIN = 0x7d2230;
/** So viele Ecken hat etwas Rundes in der Hütte: von Weitem fern, sonst nah (dort steht die Kamera beim Einkauf). */
const rund = (b, fern, nah) => (b.lod ? fern : nah);
const KUGELN = [PAL.red, CITY.gold, 0x3f8fd0, PAL.red, 0xf4a6c0, CITY.gold];

// --- Formen ----------------------------------------------------------------------------------------------------------
/** Herz in der xy-Ebene um (0, 0), w breit. */
function herz(w, n = 18) {
  const k = w / 32;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    pts.push([k * 16 * Math.sin(t) ** 3, k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5)]);
  }
  return pts;
}
/** Stern mit n Zacken in der xy-Ebene um (0, 0), Spitze oben; r2 kann jede zweite Zacke kürzen. */
function stern(r, innen, n = 5, r2 = r) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const q = i % 2 ? innen : i % 4 === 0 ? r : r2;
    pts.push([Math.sin(a) * q, Math.cos(a) * q]);
  }
  return pts;
}
/** Lämpchen einer Lichterkette: ein kleiner Oktaeder, aus der Nähe wie von weitem ein Punkt Licht. */
const lampe = (b, x, y, z, r = 0.05, col = LICHT.warm) => b.L.ball(x, y, z, r, col, { ws: 4, hs: 2, flat: true });

/**
 * Welliger Saum (Schnee an der Dachkante, wie Zuckerguss): hängt von der Kante p → q nach unten und schaut nach n.
 * bogen: Zahl der Wellen (0: gerade, so tief wie ihre flachste Stelle), tief: [flachste, tiefste Stelle], beide: auch von
 * hinten zu sehen.
 */
function saum(b, p, q, n, bogen, tief, beide = false) {
  const m = Math.max(1, bogen * 4);
  for (const seite of beide ? [1, -1] : [1]) {
    const P = [];
    const N = [];
    const I = [];
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      const w = Math.sqrt(Math.abs(Math.sin(t * bogen * Math.PI)));
      const [x, y, z] = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t);
      P.push(x, y, z, x, y - tief[0] - (tief[1] - tief[0]) * w, z);
      for (let k = 0; k < 2; k++) N.push(...n.map((v) => v * seite));
      if (i < m) I.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    }
    b.F.mesh(P, N, I, SCHNEE, { flat: true });
  }
}

/**
 * Tannengirlande in Bögen von x0 bis x1 auf der Höhe y vor der Ebene z, mit Lämpchen und roten Schleifen an den
 * Aufhängungen; durch: wie weit sie durchhängt, dick: ihr Radius.
 */
function girlande(b, x0, x1, y, z, bogen, durch = 0.16, dick = 0.055) {
  const je = 4;
  const at = (i) => {
    const t = i / (bogen * je);
    const u = (t * bogen) % 1;
    return [x0 + (x1 - x0) * t, y - durch * (i % je === 0 ? 0 : 4 * u * (1 - u)), z];
  };
  // (jedes zweite Stück ein paar Millimeter weiter hinten: Am Knick lägen ihre Rückseiten sonst in derselben Ebene)
  const tief = ([px, py, pz], i) => [px, py, pz - (i % 2) * 0.004];
  for (let i = 0; i < bogen * je; i++) b.F.rod(tief(at(i), i), tief(at(i + 1), i), dick, i % 2 ? TANNE : PAL.conifer[1], { seg: 5 });
  for (let i = 0; i < bogen * je; i++) {
    const [px, py] = at(i + 0.5);
    lampe(b, px, py - 0.05, z + dick + 0.005);
  }
  for (let i = 0; i <= bogen; i++) b.F.ball(x0 + ((x1 - x0) * i) / bogen, y, z + dick - 0.005, dick * 1.2 + 0.02, PAL.red, { ws: 6, hs: 3 });
}

/** Becher: Radius r, Höhe h, mit einem hellen Streifen. */
const becher = (b, x, y, z, col, r = 0.075, h = 0.15) => {
  const seg = rund(b, 6, 10);
  b.F.lathe(x, y, z, [[r * 0.8, 0], [r * 0.92, h * 0.3], [r * 0.98, h * 0.62], [r, h]], [col, SCHNEE, col], { seg, crease: -1 });
  if (!b.lod) b.F.disc(x, y + h + 0.004, z, r * 0.84, GLUEHWEIN, { up: true, seg });
};

// --- Hütte -----------------------------------------------------------------------------------------------------------
// Maße: Breite der Front, Tiefe, Wandhöhe, Oberkante des Tresens, Unterkante des Sturzes, Firsthöhe über der Wand
const HUETTE = { w: 3.2, t: 2.2, h: 2.55, tresen: 1.06, sturz: 2.2, first: 0.95, trauf: 0.46, ort: 0.24 };

/**
 * Verkaufshütte: Ursprung vorn in der Mitte am Boden, die Front schaut nach +z. quer: First längs der Front (sonst zeigt
 * der Giebel nach vorn). Wände in der Instanzfarbe (Holz natur, dunkel, rot, tannengrün), innen hell, auf dem Dach Schnee
 * (schnee: false für Orte ohne Winter). waren(b): was auf Tresen und Regal liegt; zeichen(b): das große Zeichen am Dach.
 */
function huette(b, { quer, schnee }, waren, zeichen) {
  const { T, F, G } = b;
  const near = b.lod === 0;
  const { w, t, h, tresen, sturz, first, trauf, ort } = HUETTE;
  const x = w / 2;
  if (near) {
    F.box(0, 0, -t / 2, w + 0.1, 0.13, t + 0.1, CITY.woodDark, { skip: 'b' });
    // Rückwand, Seiten, Brüstung und Sturz: dahinter ist die Hütte hohl
    T.box(0, 0.13, 0.05 - t, w, h - 0.13, 0.1, 0xffffff, { skip: 'tb' });
    for (const s of [-1, 1]) T.box(s * (x - 0.05), 0.13, -t / 2, 0.1, h - 0.13, t - 0.2, 0xffffff, { skip: 'tb', k: 0.95 });
    T.box(0, 0.13, -0.05, w, tresen - 0.2, 0.1, 0xffffff, { skip: 'tb' });
    T.box(0, sturz, -0.05, w, h - sturz, 0.1, 0xffffff, { skip: 't' });
    // innen: Holz im Schein der Lampe, darüber die Decke, zwei Regale an der Rückwand
    G.rect(0, 0.9, 0.12 - t, w - 0.2, h - 0.9, WARM, { licht: true });
    for (const s of [-1, 1]) b.at(s * (x - 0.11), 0, -t / 2, (-s * Math.PI) / 2, () => G.rect(0, 0.9, 0, t - 0.2, h - 0.9, WARM, { licht: true, k: 0.92 }));
    F.quad([-x, h - 0.01, -t], [x, h - 0.01, -t], [x, h - 0.01, 0], [-x, h - 0.01, 0], CITY.woodDark, { k: 0.9 });
    for (const y of [1.3, 1.72]) F.box(0, y, 0.25 - t, w - 0.5, 0.04, 0.26, CITY.wood, { skip: 'k' });
    lampe(b, 0, 2.28, -t / 2, 0.09);
    F.rect(0, 2.34, -t / 2, 0.024, h - 2.34, CITY.ink); // ihr Kabel, zu sehen nur von vorn
    // Bretterfugen und ein Andreaskreuz auf der Brüstung, dunkle Pfosten, Tresen
    for (const s of [-1, 1]) {
      F.box(s * (x - 0.07), 0.13, 0.03, 0.15, h - 0.13, 0.12, CITY.woodDark, { skip: 'tb' });
      for (const q of [-1, 1]) b.xf([s * x * 0.47, 0.52, 0.012], [0, 0, q * 0.47], 1, () => F.box(0, -0.045, 0, 1.36, 0.09, 0.025, CITY.wood, { skip: 'k', k: q > 0 ? 1 : 0.94 }));
    }
    F.box(0, 0.13, 0.03, 0.12, tresen - 0.2, 0.05, CITY.woodDark, { skip: 'tb' });
    F.rbox(0, tresen - 0.08, 0.12, w + 0.02, 0.08, 0.62, 0.05, CITY.wood, { seg: 2, bottom: true });
  } else {
    // fern: ein Kasten mit warm leuchtender Luke
    T.box(0, 0, -t / 2, w, h, t, 0xffffff, { skip: 'tb' });
    G.rect(0, tresen, 0.03, w - 0.3, sturz - tresen, WARM, { licht: true });
  }
  // Dach: im Rahmen des Firsts gebaut (First längs z, Traufen bei ±x)
  const span = (quer ? t : w) / 2;
  const len = (quer ? w : t) / 2;
  const f = quer ? first : first * 1.2;
  const oe = quer ? trauf : 0.3;
  const og = quer ? ort : 0.5;
  const vorn = quer ? Math.PI / 2 : 0;
  // Giebel in der Wandfarbe
  b.at(0, 0, -t / 2, vorn, () => T.extrude([[-span, h], [span, h], [0, h + f]], -len, len, 0xffffff, { sides: false, k: 0.96 }));
  b.gable(0, h, -t / 2, w, t, f, schnee ? CITY.woodDark : PAL.roof[4], { axis: quer ? 'x' : 'z', oe, og, t: 0.12, soffit: CITY.woodDark, ridge: !schnee && near ? undefined : false });
  if (schnee) {
    b.at(0, 0, -t / 2, vorn, () => {
      const e = span + oe;
      const yr = h + f + 0.07;
      const ye = h - oe * (f / span) + 0.07;
      const m = (yr - ye) / e;
      const d = 0.15;
      const l = len + og + 0.03;
      for (const s of [-1, 1]) {
        // Fläche bis kurz vor die Traufe, dort rundet sie sich zur Kante
        const x1 = e * 0.87;
        const y1 = yr + d - m * x1;
        const y2 = ye + d * 0.35;
        const quad = (p, q, r, u, k) => (s > 0 ? F.quad(p, q, r, u, SCHNEE, { k }) : F.quad(q, p, u, r, SCHNEE, { k }));
        quad([0, yr + d, l], [s * x1, y1, l], [s * x1, y1, -l], [0, yr + d, -l], 1.02);
        quad([s * x1, y1, l], [s * (e + 0.03), y2, l], [s * (e + 0.03), y2, -l], [s * x1, y1, -l], 0.98);
        const wellen = near ? Math.round(l * 2.1) : 0;
        saum(b, [s * (e + 0.03), y2, -l], [s * (e + 0.03), y2, l], [s, 0.2, 0], wellen, wellen ? [0.09, 0.26] : [0.16, 0], near);
        // Ortgang vorn und hinten: mit demselben Knick wie die Fläche und so tief, dass man nicht unter den Schnee sieht
        for (const g of [-1, 1]) {
          const gewellt = near && !quer && g > 0;
          saum(b, [0, yr + d, g * l], [s * x1, y1, g * l], [0, 0.2, g], gewellt ? 4 : 0, [d + 0.05, d + 0.15]);
          saum(b, [s * x1, y1, g * l], [s * (e + 0.03), y2, g * l], [0, 0.2, g], gewellt ? 1 : 0, [d + 0.05, d + 0.15]);
        }
      }
    });
  }
  if (near) {
    // Girlande mit Lämpchen unter der Traufe, am Giebel dazu Lämpchen den Ortgang hinauf
    if (quer) girlande(b, -x - 0.05, x + 0.05, sturz + 0.02, trauf - 0.03, 4);
    else {
      girlande(b, -x + 0.05, x - 0.05, sturz + 0.16, 0.1, 4, 0.14);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) lampe(b, s * (0.15 + i * 0.31), h + f - (0.15 + i * 0.31) * (f / span) - 0.12, og + 0.02);
    }
    waren(b);
  }
  zeichen(b, h + f);
  return { w: w + 0.7, d: t + 1.26, h: h + f + 1.5, fleck: [w + 0.5, t + 0.7] };
}

/** Reihe von n Dingen auf Tresen oder Regal: teil(x, i). */
const reihe = (n, breit, teil) => {
  for (let i = 0; i < n; i++) teil(-breit / 2 + (breit * (i + 0.5)) / n, i);
};
/** Rechteck w × h um den Ursprung. */
const rahmen = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const TRESEN = HUETTE.tresen;
const REGAL = [1.34, 1.76];
const REGAL_Z = 0.25 - HUETTE.t;

// (Kessel und Tüten haben innen am Rand eine Wand: Beim Einkauf, scenes/marktkauf.js, sieht man von oben hinein)
// Glühwein: Kupferkessel und Becher, im Regal Flaschen, auf dem First ein Becher so groß wie ein Fass
const gluehwein = (b) => {
  const { F } = b;
  const seg = rund(b, 8, 16);
  F.lathe(-0.95, TRESEN, 0.06, [[0.2, 0], [0.26, 0.05], [0.28, 0.3], [0.3, 0.33], [0.27, 0.29]], ROST, { seg, ks: [0.8, 1, 1.1, 1.2, 0.8], top: false });
  F.disc(-0.95, TRESEN + 0.3, 0.06, 0.28, GLUEHWEIN, { up: true, seg });
  F.rod([-0.8, TRESEN + 0.28, 0.1], [-0.58, TRESEN + 0.62, 0.16], 0.018, PAL.darkMetal, { seg: 4 });
  reihe(5, 1.8, (x, i) => becher(b, x + 0.5, TRESEN, 0.14 + (i % 2) * 0.16, [PAL.red, 0x3f7d55, 0x3f6fa8][i % 3]));
  for (const y of REGAL) reihe(7, 2.5, (x, i) => F.lathe(x, y, REGAL_Z, [[0.06, 0], [0.06, 0.17], [0.022, 0.24], [0.022, 0.3]], [GLUEHWEIN, 0x3f7d55][(i + (y > 1.5 ? 1 : 0)) % 2], { seg: rund(b, 4, 9), crease: -1 }));
};
function riesenbecher(b, y) {
  const { F } = b;
  const near = b.lod === 0;
  const seg = near ? 14 : 7;
  b.at(0, y - 0.1, -HUETTE.t / 2, 0.35, () => {
    F.lathe(0, 0, 0, [[0.4, 0], [0.46, 0.08], [0.47, 0.34], [0.47, 0.6], [0.48, 0.92]], [PAL.red, PAL.red, SCHNEE, PAL.red], { seg, top: false, crease: -1 });
    F.lathe(0, 0.92, 0, [[0.48, 0], [0.42, 0.02], [0.41, -0.09]], PAL.red, { seg, top: false, ks: [1, 0.95, 0.7] });
    F.disc(0, 0.84, 0, 0.42, GLUEHWEIN, { up: true, seg });
    b.xf([0.52, 0.48, 0], [Math.PI / 2, 0, 0], [1, 1, 1.25], () => F.torus(0, 0, 0, 0.2, 0.065, PAL.red, { seg: near ? 12 : 6, tube: near ? 6 : 3 }));
    if (!near) return;
    // Zimtstange und Orangenscheibe
    F.rod([-0.05, 0.6, 0.05], [-0.34, 1.32, 0.16], 0.05, LEBKUCHEN, { seg: 6, caps: 'end' });
    b.xf([0.2, 0.98, 0.32], [0.25, 0.4, 0], 1, () => {
      F.extrude(stern(0.24, 0.23, 8), -0.025, 0.025, PAL.orange);
      F.extrude(stern(0.19, 0.18, 8), 0.025, 0.03, 0xffc46b, { caps: 'f', sides: false });
    });
    // drei Herzen aus Zuckerguss auf dem weißen Streifen
    for (const a of [-0.7, 0, 0.7]) b.at(Math.sin(a) * 0.475, 0.46, Math.cos(a) * 0.475, a, () => F.extrude(herz(0.2, 12), 0, 0.012, PAL.red, { caps: 'f', sides: false }));
  });
}

// Lebkuchen: Herzen am Band unter dem Sturz, eines so groß wie die Tür am Giebel
const lebkuchen = (b) => {
  const { F } = b;
  reihe(6, 2.5, (x, i) => {
    const y = 1.78 + (i % 2) * 0.12;
    F.box(x, y + 0.12, -0.02, 0.02, HUETTE.sturz - y - 0.1, 0.01, PAL.red, { skip: 'tb' });
    b.at(x, y, -0.02, (i % 3) * 0.16 - 0.16, () => {
      // (mit Rückseite: Beim Einkauf blickt man auch aus der Hütte hinaus, scenes/marktkauf.js gegen)
      F.extrude(herz(0.36, 14), -0.02, 0.02, LEBKUCHEN, { crease: 0.3 });
      F.extrude(herz(0.2, 10), 0.02, 0.026, [PAL.red, SCHNEE, 0xf4a6c0][i % 3], { caps: 'f', sides: false });
    });
  });
  reihe(5, 2.6, (x, i) => {
    const n = 2 + (i % 2);
    for (let k = 0; k < n; k++) F.box(x, TRESEN + k * 0.07, 0.14, 0.36 - k * 0.03, 0.065, 0.3 - k * 0.03, k % 2 ? 0xbf7a42 : LEBKUCHEN, { skip: 'b' });
    if (b.lod) return;
    // obenauf Zuckerguss: ein Rand und ein Herz (aus der Szene am Tresen blickt man darauf, scenes/marktkauf.js)
    const [w, d] = [0.32 - (n - 1) * 0.03, 0.26 - (n - 1) * 0.03];
    b.xf([x, TRESEN + n * 0.07 - 0.005, 0.14], [-Math.PI / 2, 0, 0], 1, () => {
      F.extrude(rahmen(w, d), 0, 0.006, SCHNEE, { caps: 'f', holes: [rahmen(w - 0.036, d - 0.036)], sides: false });
      b.at(0, -0.055, 0, 0, () => F.extrude(herz(0.12, 14), 0, 0.007, [PAL.red, SCHNEE, 0xf4a6c0][i % 3], { caps: 'f', sides: false }));
    });
  });
  for (const y of REGAL) reihe(6, 2.5, (x, i) => F.box(x, y, REGAL_Z, 0.3, 0.16 + (i % 3) * 0.05, 0.18, [PAL.red, 0xf6e3b8, 0x3f7d55, 0xf4a6c0][(i + (y > 1.5 ? 2 : 0)) % 4], { skip: 'b' }));
};
function riesenherz(b, y) {
  const { F } = b;
  const near = b.lod === 0;
  b.at(0, y + 0.18, HUETTE.ort + 0.34, 0, () => {
    F.extrude(herz(1.5, near ? 26 : 12), -0.07, 0.07, LEBKUCHEN, { crease: 0.4 });
    if (near) F.extrude(herz(1.34, 26), 0.07, 0.085, SCHNEE, { caps: 'f', holes: [herz(1.16, 26)], sides: false });
    F.extrude(herz(0.66, near ? 18 : 8), 0.07, 0.09, PAL.red, { caps: 'f', sides: false });
  });
}

// Sterne: Leuchtsterne in der Luke, Christbaumkugeln auf Tresen und Regal, ein großer Stern über dem Giebel
const sterne = (b) => {
  const { F, L } = b;
  reihe(4, 2.5, (x, i) => {
    const y = 1.86 + (i % 2) * 0.1;
    F.box(x, y, -0.03, 0.012, HUETTE.sturz - y + 0.02, 0.012, PAL.darkMetal, { skip: 'tb' });
    b.at(x, y, -0.03, 0, () => L.extrude(stern(0.2, 0.085), -0.03, 0.03, [LICHT.stern, LICHT.rot, LICHT.warm][i % 3], { flat: true }));
  });
  reihe(4, 2.6, (x, i) => {
    F.box(x, TRESEN, 0.14, 0.52, 0.06, 0.36, CITY.woodDark, { skip: 'b' });
    for (let k = 0; k < 3; k++) {
      const z = 0.08 + (k % 2) * 0.14;
      F.ball(x - 0.15 + k * 0.15, TRESEN + 0.12, z, 0.09, KUGELN[(i + k) % 6], { ws: rund(b, 6, 14), hs: rund(b, 3, 7) });
      if (!b.lod) F.cyl(x - 0.15 + k * 0.15, TRESEN + 0.2, z, 0.022, 0.02, 0.03, CITY.gold, { seg: 5 });
    }
  });
  for (const y of REGAL) reihe(7, 2.5, (x, i) => {
    F.ball(x, y + 0.1, REGAL_Z, 0.1, KUGELN[(i * 2 + (y > 1.5 ? 1 : 0)) % 6], { ws: rund(b, 5, 8), hs: rund(b, 3, 4) });
    if (!b.lod) F.cyl(x, y + 0.19, REGAL_Z, 0.024, 0.022, 0.032, CITY.gold, { seg: 4 });
  });
};
function riesenstern(b, y) {
  const { F, L } = b;
  b.at(0, y + 0.72, HUETTE.ort + 0.3, 0, () => {
    F.cyl(0, -0.75, -0.02, 0.03, 0.03, 0.5, PAL.darkMetal, { seg: 5, top: false });
    L.extrude(stern(0.72, 0.2, 8, 0.46), -0.06, 0.06, LICHT.stern, { flat: true });
  });
}

// Gebrannte Mandeln: Kessel, spitze Tüten, eine davon riesig auf dem First
const tuete = (b, x, y, z, r, h, seg = 7) => {
  const { F } = b;
  const innen = b.lod ? [] : [[r * 0.93, h - r * 0.15]];
  F.lathe(x, y, z, [[0.01, 0], [r * 0.34, h * 0.33], [r * 0.67, h * 0.66], [r, h], ...innen], [PAL.red, SCHNEE, PAL.red, SCHNEE], { seg, top: false, crease: -1 });
  F.disc(x, y + h - r * 0.1, z, r * 0.96, LEBKUCHEN, { up: true, seg });
};
const mandeln = (b) => {
  const { F } = b;
  F.lathe(0.95, TRESEN, 0.06, [[0.16, 0], [0.32, 0.12], [0.36, 0.26], [0.34, 0.26], [0.3, 0.14]], ROST, { seg: rund(b, 10, 18), ks: [0.8, 1, 1.2, 1.2, 0.7], top: false });
  F.ball(0.95, TRESEN + 0.16, 0.06, 0.32, LEBKUCHEN, { ws: rund(b, 9, 16), hs: rund(b, 4, 5), sy: 0.5, lat: [0.1, Math.PI / 2] });
  F.box(-0.4, TRESEN, 0.14, 1.7, 0.16, 0.34, CITY.woodDark, { skip: 'b' });
  reihe(5, 1.5, (x, i) => {
    tuete(b, x - 0.4, TRESEN + 0.08, 0.14 + (i % 2 ? 0.07 : -0.05), 0.1, 0.34, rund(b, 6, 11));
    F.ball(x - 0.4, TRESEN + 0.42, 0.14 + (i % 2 ? 0.07 : -0.05), 0.085, LEBKUCHEN, { ws: rund(b, 5, 11), hs: rund(b, 2, 3), sy: 0.7, lat: [0, Math.PI / 2] });
  });
  for (const y of REGAL) reihe(6, 2.5, (x, i) => F.lathe(x, y, REGAL_Z, [[0.1, 0], [0.1, 0.17], [0.07, 0.2]], [0xf6e3b8, PAL.red, 0xf2c98a][(i + (y > 1.5 ? 1 : 0)) % 3], { seg: rund(b, 5, 11) }));
};
function riesentuete(b, y) {
  const near = b.lod === 0;
  b.xf([0, y - 0.08, -HUETTE.t / 2], [0, 0, -0.12], 1, () => {
    tuete(b, 0, 0, 0, 0.44, 1.05, near ? 12 : 6);
    if (!near) return;
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * TAU;
      const r = i === 6 ? 0 : 0.25;
      b.F.ball(Math.sin(a) * r, 1.08 + (i === 6 ? 0.14 : 0), Math.cos(a) * r, 0.17, i % 2 ? LEBKUCHEN : 0xbf7a42, { ws: 7, hs: 4, sy: 0.8 });
    }
  });
}

// --- Baum ------------------------------------------------------------------------------------------------------------
const BAUM = { r: 2.45, h: 8.4, y: 0.7 };
/** Der große Weihnachtsbaum: Fichte im Holzkübel, Lichterkette in Windungen, Kugeln, Stern, unten Pakete. */
function baum(b) {
  const { F, L } = b;
  const near = b.lod === 0;
  const { r, h, y } = BAUM;
  F.rbox(0, 0, 0, 1.5, 0.55, 1.5, 0.12, CITY.woodDark, { seg: 2, prof: [[0.08, 0], [0, 0.55]] });
  // (der Stamm reicht bis in die Spitze, erst dort trägt er die Krone)
  F.cyl(0, 0.5, 0, 0.17, 0.05, y + h - 0.85, PAL.trunk, { seg: 6, top: false });
  const krone = fichteKrone(r, h, { grob: !near });
  b.at(0, y, 0, 0, () => F.geometrie(krone));
  b.at(0, y + h + 0.2, 0, 0, () => {
    L.extrude(stern(0.62, 0.27), -0.09, 0.09, LICHT.stern, { flat: true });
    // (quer dazu noch einer: von jeder Seite ein Stern)
    b.at(0, 0, 0, Math.PI / 2, () => L.extrude(stern(0.62, 0.27), -0.09, 0.09, LICHT.stern, { flat: true, k: 0.94 }));
  });
  const n = near ? 60 : 16;
  for (let i = 0; i < n; i++) {
    const t = 0.03 + (0.9 * i) / n;
    const a = i * (near ? 0.62 : 2.4);
    const at = aufKrone(krone, a, h * t, -0.02);
    if (at) lampe(b, at[0], y + h * t, at[1], near ? 0.07 : 0.13);
  }
  if (near) {
    for (let i = 0; i < 20; i++) {
      const t = 0.07 + (0.76 * i) / 20;
      const at = aufKrone(krone, i * 2.4 + 0.3, h * t, 0.02);
      if (at) F.ball(at[0], y + h * t - 0.1, at[1], 0.17 - t * 0.05, KUGELN[i % 6], { ws: 7, hs: 4 });
    }
    // Pakete unter den Zweigen
    [[1.15, 0.75, 0.5, PAL.red, SCHNEE], [-1.05, 0.95, 0.42, 0x3f8fd0, CITY.gold], [0.35, 1.3, 0.36, 0x3f7d55, PAL.red]].forEach(([px, pz, s, col, band], i) => {
      b.at(px, 0, pz, i * 0.7 + 0.2, () => {
        F.box(0, 0, 0, s, s * 0.8, s, col, { skip: 'b' });
        F.box(0, 0, 0, s * 0.18, s * 0.8 + 0.012, s + 0.024, band, { skip: 'b' });
        F.box(0, 0, 0, s + 0.024, s * 0.8 + 0.008, s * 0.18, band, { skip: 'b' });
      });
    });
  }
  return { w: r * 2.1, d: r * 2.1, h: y + h + 0.85, r: r * 1.05, fleck: [3.4, 3.4] };
}

// --- Lichterkette über der Straße ------------------------------------------------------------------------------------
/** So weit stehen ihre Masten auseinander (layout.js: beide Bordsteine), so hoch hängt das Seil, so groß ist der Stern. */
const BOGEN = { w: 8, y: 6.1, stern: 0.8 };
/** Mast einer Lichterkette: grünes Eisen wie die Laternen, obenauf eine goldene Kugel. */
function lichtmast(b) {
  const near = b.lod === 0;
  b.F.lathe(0, 0, 0, [[0.16, 0], [0.16, 0.06], [0.1, 0.14], [0.075, 0.5], [0.055, BOGEN.y + 0.1]], EISEN, { seg: near ? 9 : 4, ks: [0.75, 0.82, 0.9, 0.95, 1] });
  b.F.ball(0, BOGEN.y + 0.17, 0, 0.1, CITY.gold, { ws: near ? 8 : 4, hs: near ? 6 : 2 });
  return { w: 0.32, d: 0.32, h: BOGEN.y + 0.27, r: 0.16 };
}
/**
 * Lichterkette: Tannengirlande quer über die Straße, darunter Lichterfäden, in der Mitte ein großer Stern. Sie hängt an
 * zwei Masten neben den Bordsteinen (lichtmast) und lässt 4,8 m Höhe frei. Längs x, Ursprung unter der Mitte am Boden.
 */
function lichterbogen(b) {
  const { F, L } = b;
  const near = b.lod === 0;
  const { w, y, stern: r } = BOGEN;
  const innen = r + 0.1;
  const feld = (w / 2 - innen) / 2;
  F.rod([-w / 2, y, 0], [w / 2, y, 0], 0.014, PAL.darkMetal, { seg: 3 });
  for (const s of [-1, 1]) {
    if (near) girlande(b, s * innen, (s * w) / 2, y, 0, 2, 0.34, 0.085);
    for (let i = 0; i < 2; i++) {
      const an = (t) => [s * (innen + (i + t) * feld), y - 0.34 * 4 * t * (1 - t), 0];
      if (!near) for (const t of [0, 0.5]) F.rod(an(t), an(t + 0.5), 0.09, TANNE, { seg: 3 });
      // Lichterfäden, in der Mitte des Bogens am längsten
      for (const [t, n] of near ? [[0.14, 1], [0.32, 2], [0.5, 3], [0.68, 2], [0.86, 1]] : [[0.25, 2], [0.5, 3], [0.75, 2]]) {
        const [x, oben] = an(t);
        if (near) F.rod([x, oben, 0], [x, oben - 0.12 - n * 0.25, 0], 0.008, CITY.ink, { seg: 3 });
        for (let k = near ? 1 : n; k <= n; k++) lampe(b, x, oben - 0.12 - k * 0.25, 0, near ? 0.06 : 0.12);
      }
    }
  }
  b.at(0, y - 0.5, 0, 0, () => L.extrude(stern(r, r * 0.42), -0.07, 0.07, LICHT.stern, { flat: true }));
  return { w: w + 0.3, d: 0.42, h: y + 0.4 };
}

/** Stehtisch mit rotem Tuch, zwei Bechern und einem Licht. */
function stehtisch(b) {
  const near = b.lod === 0;
  b.F.lathe(0, 0, 0, [[0.3, 0], [0.13, 0.55], [0.34, 1.04], [0.38, 1.06], [0.38, 1.1]], PAL.red, { seg: near ? 12 : 6, ks: [0.8, 0.85, 1.05, 1, 1.1] });
  if (near) {
    becher(b, -0.16, 1.1, 0.12, 0x3f7d55);
    becher(b, 0.17, 1.1, -0.08, 0x3f6fa8);
    b.F.cyl(0.04, 1.1, 0.16, 0.04, 0.04, 0.08, SCHNEE, { seg: 6 });
    lampe(b, 0.04, 1.23, 0.16, 0.035);
  }
  return { w: 0.8, d: 0.8, h: 1.28, r: 0.4, fleck: [1, 1] };
}

// --- Leuchtschrift ---------------------------------------------------------------------------------------------------
// Buchstaben als Striche auf einem Raster, 6 Einheiten hoch: [Breite, Linienzüge]. Kein Bild und kein Platz im
// Schilder-Atlas (der ist voll), nur ein paar Dreiecke im Eimer L.
const GLYPHEN = {
  A: [4, [[0, 0], [2, 6], [4, 0]], [[0.75, 2.1], [3.25, 2.1]]],
  C: [4, [[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]],
  D: [4, [[0, 0], [0, 6], [2.6, 6], [4, 4.6], [4, 1.4], [2.6, 0], [0, 0]]],
  E: [3.6, [[3.6, 6], [0, 6], [0, 0], [3.6, 0]], [[0, 3], [3, 3]]],
  H: [4, [[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [0, [[0, 0], [0, 6]]],
  K: [3.8, [[0, 0], [0, 6]], [[3.7, 6], [0, 2.5]], [[1.3, 3.7], [3.8, 0]]],
  L: [3.4, [[0, 6], [0, 0], [3.4, 0]]],
  M: [4.6, [[0, 0], [0, 6], [2.3, 2.2], [4.6, 6], [4.6, 0]]],
  N: [4, [[0, 0], [0, 6], [4, 0], [4, 6]]],
  R: [3.9, [[0, 0], [0, 6], [2.9, 6], [3.9, 5.1], [3.9, 3.9], [2.9, 3], [0, 3]], [[1.9, 3], [3.9, 0]]],
  S: [4, [[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3.2], [3, 2.8], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]],
  T: [4, [[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  U: [4, [[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]],
  W: [5.4, [[0, 6], [1.35, 0], [2.7, 4.6], [4.05, 0], [5.4, 6]]],
};
const LUECKE = 1.7; // zwischen zwei Buchstaben
/** Breite einer Zeile in Metern bei der Schrifthöhe h. */
const zeilenbreite = (text, h) => ([...text].reduce((a, c) => a + GLYPHEN[c][0] + LUECKE, 0) - LUECKE) * (h / 6);
/** Zeile text aus Leuchtröhren, mittig um x, Unterkante y, vor der Ebene z, h hoch; fern nur ein Balken je Buchstabe. */
function leuchtschrift(b, text, x, y, z, h, col = LICHT.warm) {
  const k = h / 6;
  const d = h * 0.075; // halbe Strichbreite
  let x0 = x - zeilenbreite(text, h) / 2;
  for (const c of text) {
    const [w, ...zuege] = GLYPHEN[c];
    if (b.lod > 0) b.L.rect(x0 + (w * k) / 2, y + h * 0.2, z, Math.max(w * k * 0.7, d * 2), h * 0.6, col, { flat: true, k: 0.75 });
    else {
      for (const zug of zuege) {
        for (let i = 0; i + 1 < zug.length; i++) {
          const [ax, ay, bx, by] = [...zug[i], ...zug[i + 1]].map((v) => v * k);
          const l = Math.hypot(bx - ax, by - ay);
          // ein Stück über die Ecke hinaus, damit am Knick keine Lücke bleibt
          const [ux, uy] = [((bx - ax) / l) * d, ((by - ay) / l) * d];
          const P = [[ax - ux * 0.7, ay - uy * 0.7], [bx + ux * 0.7, by + uy * 0.7]];
          b.L.quad([x0 + P[0][0] + uy, y + P[0][1] - ux, z], [x0 + P[1][0] + uy, y + P[1][1] - ux, z], [x0 + P[1][0] - uy, y + P[1][1] + ux, z], [x0 + P[0][0] - uy, y + P[0][1] + ux, z], col, { flat: true });
        }
      }
    }
    x0 += (w + LUECKE) * k;
  }
}

/**
 * Schild über den Hütten: dunkle Tafel mit Leuchtschrift, obenauf Tannengrün mit Lämpchen und ein Stern. Es hängt an zwei
 * Masten (xmasMast), die der Plan in die Lücken zwischen den Hütten stellt. zeilen: [Text, Schrifthöhe]; y: Unterkante der
 * Tafel. Ursprung in der Mitte am Boden, Schauseite +z.
 */
function schild(b, zeilen, y) {
  const { F, L } = b;
  const near = b.lod === 0;
  const w = Math.max(...zeilen.map(([t, h]) => zeilenbreite(t, h))) + 0.7;
  const h = zeilen.reduce((a, [, hh]) => a + hh, 0) + 0.24 * (zeilen.length + 1);
  F.box(0, y, 0, w, h, 0.12, TANNE);
  F.box(0, y - 0.05, 0.01, w + 0.1, 0.07, 0.16, CITY.woodDark);
  let yy = y + h;
  for (const [text, hh] of zeilen) {
    yy -= hh + 0.24;
    leuchtschrift(b, text, 0, yy, 0.068, hh);
  }
  b.at(0, y + h + 0.42, 0.02, 0, () => L.extrude(stern(0.42, 0.18), -0.04, 0.04, LICHT.stern, { flat: true }));
  if (near) {
    const n = Math.round(w / 0.62);
    for (let i = 0; i < n; i++) {
      const xa = -w / 2 + (w * i) / n;
      const xb = xa + w / n;
      F.rod([xa, y + h + 0.02 + (i % 2) * 0.05, 0.02], [xb, y + h + 0.07 - (i % 2) * 0.05, 0.02], 0.1, i % 2 ? TANNE : PAL.conifer[1], { seg: 6, caps: true });
      lampe(b, (xa + xb) / 2, y + h + 0.1, 0.13, 0.06, i % 3 === 1 ? LICHT.rot : LICHT.warm);
    }
  }
  return { w: w + 0.1, d: 0.5, h: y + h + 0.9 };
}

/**
 * Parkschild vor der Bucht am Bordstein (world/xxl/marktbucht.js): das blaue P, darunter eine kleine Tafel „MARKT“ in
 * Leuchtschrift, obenauf Tannengrün mit Lämpchen und ein Stern. Die Unterkante liegt über den Köpfen. Schauseite +z, zum
 * heranfahrenden Wagen; Ursprung in der Mitte am Boden.
 */
const PARKEN = { y: 2.86, s: 0.84, tafel: 2.42, w: 1.16, mast: 0.055 };
function parkschild(b) {
  const { F, G, L } = b;
  const near = b.lod === 0;
  const { y, s, tafel, w, mast } = PARKEN;
  const hoch = y + s + 0.08;
  F.lathe(0, 0, -0.1, [[mast * 2, 0], [mast * 2, 0.06], [mast * 1.2, 0.16], [mast, 0.3], [mast, hoch - 0.1]], EISEN, { seg: near ? 9 : 4, top: false, ks: [0.75, 0.82, 0.9, 0.95, 1] });
  F.rbox(0, y - 0.05, 0, s + 0.1, s + 0.1, 0.09, 0.03, PAL.frame, { bottom: true, seg: near ? 2 : 1, prof: [[0, 0], [0, s + 0.1]] });
  G.sign(0, y, 0.05, s, 'y:park');
  F.box(0, tafel, 0, w, 0.34, 0.09, TANNE);
  leuchtschrift(b, 'MARKT', 0, tafel + 0.07, 0.052, 0.2);
  b.at(0, hoch + 0.2, 0.01, 0, () => L.extrude(stern(0.23, 0.1), -0.03, 0.03, LICHT.stern, { flat: true }));
  if (near) {
    for (const q of [-1, 1]) {
      F.rod([0, hoch + 0.03, 0], [q * 0.3, hoch + 0.02, 0.01], 0.07, q > 0 ? TANNE : PAL.conifer[1], { seg: 6, caps: true });
      F.rod([q * 0.26, hoch + 0.03, 0.004], [q * 0.56, hoch - 0.06, 0.004], 0.06, q > 0 ? PAL.conifer[1] : TANNE, { seg: 6, caps: true });
      for (const [x, dy] of [[0.16, 0.03], [0.34, 0.02], [0.5, -0.03]]) lampe(b, q * x, hoch + dy, 0.075, 0.035, x === 0.34 ? LICHT.rot : LICHT.warm);
    }
  }
  return { w: w + 0.04, d: 0.42, h: hoch + 0.44 };
}

// Mast des Schilds: Radius und Höhe (er steht hinter der Tafel, bis kurz unter ihre Oberkante)
const MAST = { r: 0.08, h: 6.3 };
// Wandfarben der Hütten: Holz natur, dunkles Holz, Schwedenrot, Tannengrün
export const HUETTENFARBEN = [0xc89a66, 0x9a6b45, CITY.falu, mix(PAL.conifer[1], 0xffffff, 0.12)];
export const HUETTEN = { xmasGluehwein: [true, gluehwein, riesenbecher], xmasLebkuchen: [false, lebkuchen, riesenherz], xmasSterne: [false, sterne, riesenstern], xmasMandeln: [true, mandeln, riesentuete] };
/** Schilder je Schlüssel (data-weihnachtsmarkt.js schild): Zeilen mit Schrifthöhe in Metern, Unterkante der Tafel. */
const SCHILDER = {
  xmasSchild: [[['WEIHNACHTSMARKT', 0.62]], 5.3],
  xmasSchildNuernberg: [[['CHRISTKINDLESMARKT', 0.58]], 5.3],
  xmasSchildGifhorn: [[['KLEINSTER', 0.34], ['WEIHNACHTSMARKT', 0.5], ['DEUTSCHLANDS', 0.34]], 4.9],
};

/** Meldet die Bausteine mit prop(name, kind, make, o) im Baukasten der Straße an (street.js). */
export function weihnachtsmarkt(prop) {
  // Mitte der Grundfläche im Ursprung (wie bei allen Requisiten): vorn ragen Tresen und Dach, hinten das Dach vor
  const shift = (HUETTE.t - 0.2) / 2;
  for (const [name, [quer, waren, zeichen]] of Object.entries(HUETTEN)) {
    for (const schnee of [true, false]) prop(schnee ? name : name + 'Warm', 'market', (b) => huette(b, { quer, schnee }, waren, zeichen), { tints: HUETTENFARBEN, shift });
  }
  prop('xmasTree', 'market', baum);
  prop('xmasTisch', 'market', stehtisch);
  prop('xmasMast', 'market', (b) => {
    b.F.cyl(0, 0, 0, MAST.r, MAST.r - 0.01, MAST.h, CITY.woodDark, { seg: b.lod === 0 ? 7 : 4, top: false });
    return { w: MAST.r * 2, d: MAST.r * 2, h: MAST.h, r: MAST.r };
  });
  for (const [name, [zeilen, y]] of Object.entries(SCHILDER)) prop(name, 'market', (b) => schild(b, zeilen, y));
  prop('xmasBogen', 'market', lichterbogen);
  prop('xmasLichtmast', 'market', lichtmast);
  prop('xmasParken', 'market', parkschild);
}
