// Stadt-Baukasten, Teil Vorstadt: die großen Wohnhäuser vor den Städten ab 300.000 Einwohnern (vorstadt-plan.js stellt sie an
// die Zufahrten): Scheiben mit acht bis siebzehn Geschossen, Punkthochhäuser, Zeilen mit drei bis fünf. Welche in welcher
// Stadt stehen und was auf ihren Fotos zu sehen ist, sagt vorstadt-bild.js; die kleinen Häuser stehen in siedlung-haus.js.
//
// Dieselben Regeln wie in town.js: Mitte der Vorderkante im Ursprung, schaut nach +z, reicht nach −z. Wände in T (Farbe der
// Stadt). R trägt bei schrägen Dächern die Dachfarbe, bei den flachen Häusern die bunte Farbe der Balkone und Streifen
// (info.glatt: ohne Ziegelmuster). Man sieht diese Häuser aus 20 bis 300 m und im Vorbeifahren, deshalb trägt der Umriss:
// Loggien, Balkonbänder, Treppenhäuser, Aufbauten. Fenster sind Scheibe und Rahmen in zwei Flächen.
import { PAL, FENSTER, GLAS_FERN, mix } from './citycore.js';
import { DOORS, WHITE } from './haus-bau.js';
import { FASSADE } from './palette.js';
import { prisma } from './stadthaus.js';

const RAHMEN = FASSADE.weiss;
const BETON = FASSADE.kiesel;
const FUGE = FASSADE.muschel;
// Was in einem Fenster zu sehen ist, nach seiner Nummer (citycore.js fensterWahl; 0 bis 2 leuchten nachts)
const SCHEIBE = [FENSTER.glas, mix(FENSTER.gardine, FENSTER.glas, 0.4), FENSTER.glas, mix(FENSTER.raum, FENSTER.glas, 0.25), FENSTER.glas, mix(FENSTER.rollo, FENSTER.glas, 0.3), FENSTER.glas];

// --- Bauteile -------------------------------------------------------------------------------------------------------

/** Fenster mit der Unterkante y, Mitte x: nah auf einem hellen Rahmen, fern nur die Scheibe. sprossen: Teilungen (nah). */
export function fenster(b, x, y, w, h, { rahmen = RAHMEN, sprossen = 0, z = 0, licht = b.brennt(x, y) } = {}) {
  const { G } = b;
  const wahl = b.fensterWahl(x, y);
  if (!b.lod) G.rect(x, y - 0.09, z + 0.02, w + 0.18, h + 0.18, rahmen);
  G.rect(x, y, z + 0.052, w, h, SCHEIBE[wahl], { g: [1.18, 0.76], licht, glas: wahl });
  if (!b.lod) for (let i = 1; i <= sprossen; i++) G.rect(x + (i / (sprossen + 1) - 0.5) * w, y, z + 0.066, 0.09, h, rahmen);
}

/** Baukörper: Wände, Sockel und die Abdeckung der Attika; oben: das Dach steht darauf (ohne Abdeckung). */
function koerper(b, x, z, w, d, H, { sockel = 0.5, rand = BETON, dach = true, ueber = 0.14 } = {}) {
  b.T.box(x, 0, z - d / 2, w, H, d, WHITE, { skip: 'bt', g: [0.93, 1.03] });
  if (sockel) b.F.box(x, 0, z - d / 2, w + 0.12, sockel, d + 0.12, FASSADE.beton, { skip: 'b' });
  if (dach) b.F.box(x, H, z - d / 2, w + 2 * ueber, 0.42, d + 2 * ueber, rand, { g: [0.82, 1.05] });
}

/** Aufbau auf dem Dach (Aufzug, Lüftung): Kasten in der Farbe der Wand mit Deckel. */
function aufbau(b, x, z, y, w, h, d) {
  b.T.box(x, y, z, w, h, d, WHITE, { skip: 'bt', k: 0.94 });
  b.F.box(x, y + h, z, w + 0.24, 0.22, d + 0.24, BETON, { g: [0.8, 1.05] });
}

/**
 * Loggien übereinander: Mitte x, Breite w, n Geschosse ab y0, Tiefe t vor der Wand. Die Nische liegt im Schatten, darin
 * die Balkontür; vorn die Brüstung im Eimer P. wangen: Wände links und rechts über die ganze Höhe.
 */
function loggien(b, x, w, y0, n, fh, { t = 1.1, P = b.R, col = WHITE, wangen = BETON, zu = 0 } = {}) {
  const { T, F, G } = b;
  T.rect(x, y0, 0.03, w, n * fh, WHITE, { k: 0.66 });
  for (let f = 0; f < n; f++) {
    const y = y0 + f * fh;
    const wahl = b.fensterWahl(x, y);
    G.rect(x, y + 0.2, 0.04, w - 0.55, fh - 0.62, SCHEIBE[wahl], { g: [1.15, 0.74], licht: b.brennt(x, y), glas: wahl });
    if (!b.lod) {
      G.rect(x + (f % 2 ? 0.3 : -0.3), y + 0.2, 0.055, 0.09, fh - 0.62, RAHMEN);
      // mancher hat seinen Balkon verglast
      if (zu && (wahl + f) % zu === 0) G.rect(x, y + 1.05, t - 0.05, w - 0.1, fh - 1.25, mix(FENSTER.glas, FASSADE.frost, 0.3), { g: [1.1, 0.85], glas: wahl });
    }
    P.box(x, y - 0.12, t / 2, w, 1.17, t, col, { skip: `k${wangen === null ? '' : 'lr'}${b.lod ? 'bt' : ''}`, g: [0.84, 1.04] });
  }
  if (wangen !== null) for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.09), y0 - 0.12, t / 2 + 0.03, 0.18, n * fh + 0.12, t + 0.06, wangen, { skip: 'kb', g: [0.9, 1.03] });
}

/** Merkt sich eine Haustür bei x, wenn sie vorn ist: Dorthin führt ein Weg vom Gehsteig (vorstadt-plan.js). */
export function merkeTuer(b, x) {
  const e = b.m.elements;
  if (e[10] > 0.7) (b.tueren ??= []).push([e[0] * x + e[12], e[2] * x + e[14]].map((v) => Math.round(v * 100) / 100));
}
/** Ebenso eine Garage oder einen Stellplatz: Dorthin führt eine Einfahrt. z: Dort kann ein Wagen stehen (seine Mitte). */
export const merkeTor = (b, x, z = null) => {
  const e = b.m.elements;
  (b.tore ??= []).push([e[0] * x + e[12], z === null ? null : e[10] * z + e[14]].map((v) => (v === null ? null : Math.round(v * 100) / 100)));
};
/** Der Bau make, dazu in den Angaben des Hauses seine Türen (tueren: [x, z] im Rahmen des Hauses) und Garagen (tore: [x, z], z null: davor ist kein Platz für einen Wagen). */
export const mitTueren = (make) => (b) => {
  const info = make(b);
  return { ...info, tueren: b.tueren ?? [], tore: b.tore ?? [] };
};

const VORDACH = 2.86; // Oberkante des Vordachs über der Haustür
/** Hauseingang: Vordach, Tür mit Glas daneben, darüber das Treppenhaus bis y1 als Streifen aus Glas. */
function eingang(b, x, y1, { fh = 2.8, breit = 1.5, tuer = DOORS[2], dach = BETON, P = b.F, treppe = true, y0 = 3.1 } = {}) {
  const { F, G } = b;
  merkeTuer(b, x);
  G.rect(x, 0.12, 0.035, 2.3, 2.35, FENSTER.raum, { g: [0.9, 1.3], licht: true });
  G.rect(x - 0.45, 0.12, 0.068, 1.05, 2.2, tuer, { g: [0.9, 1.05] });
  P.box(x, VORDACH - 0.24, 0.8, 3, 0.24, 1.6, dach, { skip: 'k', g: [0.7, 1.05] });
  if (!b.lod) for (const s of [-1, 1]) F.box(x + s * 1.35, 0, 1.45, 0.12, 2.62, 0.12, PAL.darkMetal, { skip: 'bt' });
  if (!treppe) return;
  G.rect(x, y0, 0.04, breit, y1 - y0, FENSTER.glas, { g: [1.1, 0.74], licht: true, glas: 1 });
  if (b.lod) return;
  for (const s of [-1, 1]) G.rect(x + s * (breit / 2 + 0.05), y0, 0.05, 0.12, y1 - y0, RAHMEN);
  for (let y = y0 + fh; y < y1 - 0.6; y += fh) G.rect(x, y - 0.55, 0.055, breit, 0.55, RAHMEN, { k: 0.94 });
}

/** Eingangshalle vor einer Front voller Balkone, von z an tief Meter weit zurück bis zur Wand: Flachdach, vorn Glas und die Tür. */
function halle(b, x, z, tief, tuer, { P = b.T, wand = WHITE } = {}) {
  const { F, G } = b;
  P.box(x, 0, z - tief / 2, 4.4, 3.06, tief, wand, { skip: 'kbt', g: [0.92, 1.02] });
  F.box(x, 3.06, z - tief / 2 + 0.25, 5, 0.2, tief + 0.5, BETON, { skip: 'k', g: [0.74, 1.05] });
  b.at(x, 0, z, 0, () => {
    merkeTuer(b, 0);
    G.rect(0, 0.12, 0.03, 3.6, 2.6, FENSTER.raum, { g: [0.9, 1.3], licht: true });
    G.rect(-0.62, 0.12, 0.063, 1.15, 2.3, tuer, { g: [0.9, 1.05] });
    if (!b.lod) for (const q of [-1.76, 0.02, 0.9, 1.76]) G.rect(q, 0.12, 0.055, 0.09, 2.6, RAHMEN);
  });
}

/** Fugen der Platten: waagerecht je Geschoss, senkrecht an den Stellen xs (nur nah). */
function fugen(b, w, y0, n, fh, xs) {
  if (b.lod) return;
  for (let f = 0; f <= n; f++) b.G.rect(0, y0 + f * fh - 0.04, 0.012, w, 0.07, FUGE, { k: 0.9 });
  for (const x of xs) b.G.rect(x, y0, 0.012, 0.07, n * fh, FUGE, { k: 0.9 });
}

/**
 * Rückseite: je Geschoss ein Band aus Glas zwischen hellen Rahmen, davor Streifen der Wand über die ganze Höhe. So stehen dort
 * einzelne Fenster für eine Handvoll Dreiecke. Ohne die Streifen sah das Haus von hinten aus wie durchgebrochen (Stockholm).
 */
function hinten(b, w, d, y0, n, fh, h = 1.3) {
  const felder = Math.max(3, Math.round(w / 9));
  // (Vielfaches: Das Licht wechselt am Band alle drei Fenster, immer hinter einem Streifen. Fern breitere Fenster bei gleich viel Glas)
  const achsen = felder * (b.lod ? 2 : 3);
  const a = (w - 1.6) / achsen;
  b.at(0, 0, -d, Math.PI, () => {
    for (let f = 0; f < n; f++) {
      const y = y0 + f * fh + 0.85;
      if (!b.lod) b.G.rect(0, y - 0.1, 0.02, w - 1.6 - a / 2, h + 0.2, RAHMEN);
      b.glasband(0, y, 0.04, w - 1.6, h, FENSTER.glas, felder, { g: [1.15, 0.78], zeile: y0 + f * fh });
    }
    const [unten, oben] = [y0 + 0.7, y0 + (n - 1) * fh + 1 + h];
    // (an langen Häusern reichten die äußersten um die Ecke: Sie enden davor und sind zur Seite hin geschlossen)
    const rand = Math.min(w / 2 - 0.06, w / 2 - 0.8 + a * 0.28);
    for (let i = b.lod ? 1 : 0; i <= achsen - (b.lod ? 1 : 0); i++) {
      const [x0, x1] = [-1, 1].map((q) => Math.min(rand, Math.max(-rand, -w / 2 + 0.8 + i * a + q * a * 0.28)));
      b.T.rect((x0 + x1) / 2, unten, b.lod ? 0.04 + GLAS_FERN : 0.075, x1 - x0, oben - unten, WHITE, { k: 0.98 });
    }
    if (!b.lod) for (const q of [-1, 1]) b.at(q * rand, 0, 0.0375, (q * Math.PI) / 2, () => b.T.rect(0, unten, 0, 0.075, oben - unten, WHITE, { k: 0.9 }));
  });
}

/** Seitenwände mit einer Reihe Fenster (xs: ihre Mitten, von der Seitenwand aus gesehen), art 'streif': dazu ein bunter Streifen. */
function seiten(b, w, d, y0, n, fh, xs, { ww = 1.1, wh = 1.3, streif = 0, seite = 'rl' } = {}) {
  b.sides(w, d, () => {
    if (streif) b.R.box(xs[0], y0 - 0.1, 0.03, ww + streif, n * fh + 0.1, 0.1, WHITE, { skip: 'kb', g: [0.92, 1.04] });
    for (let f = 0; f < n; f++) for (const x of xs) fenster(b, x, y0 + f * fh + 0.95, ww, wh, { z: streif ? 0.08 : 0 });
  }, seite);
}

const reihe = (n, von, schritt) => Array.from({ length: n }, (_, i) => von + i * schritt);

// --- Scheiben -------------------------------------------------------------------------------------------------------

/**
 * Wohnscheibe: auf Aufgänge zu je sek Metern nebeneinander, floors Geschosse, je Aufgang der Eingang mit dem Treppenhaus in der
 * Mitte, daneben Fenster und an den Rändern Loggien (loggia) oder nur Fenster (raster, mit Fugen und bunten Brüstungsfeldern).
 */
function scheibe(b, { auf = 3, sek = 16, floors = 11, fh = 2.8, d = 12, art = 'loggia', versatz = 0 }) {
  const w = auf * sek;
  const y0 = 0.9; // Fußboden des Hochparterres
  const H = y0 + floors * fh + 0.3;
  const { G, R } = b;
  koerper(b, 0, 0, w, d, H);
  const mitten = reihe(auf, -w / 2 + sek / 2, sek);
  for (const [i, m] of mitten.entries()) {
    eingang(b, m, H - 0.5, { fh, tuer: DOORS[(i + auf) % DOORS.length] });
    const paare = art === 'loggia' ? [2.75] : [2.3, 4.55, 6.8];
    for (let f = 0; f < floors; f++) for (const x of paare) for (const s of [-1, 1]) {
      const y = y0 + f * fh + 0.85;
      // (schräg versetzte Balkone: siehe unten, dort ist kein Fenster)
      if (versatz && (x === 4.55 || x === 6.8) && (f + (s > 0 ? 1 : 0)) % 2 === (x === 6.8 ? 1 : 0)) continue;
      fenster(b, m + s * x, y, x === 6.8 ? 1.25 : 1.5, 1.4, { sprossen: x === 6.8 ? 0 : 1 });
      if (art === 'raster' && !b.lod && x === 4.55 && !versatz) R.rect(m + s * x, y - 0.8, 0.02, 1.68, 0.7, WHITE, { g: [0.95, 1.03] });
    }
    if (art === 'loggia') for (const s of [-1, 1]) loggien(b, m + s * 5.75, 3.4, y0, floors, fh, { zu: 5 });
    else if (versatz) {
      // Wuppertal: Balkone, die von Geschoss zu Geschoss um eine Achse springen
      for (let f = 1; f < floors; f++) for (const s of [-1, 1]) {
        const x = m + s * ((f + (s > 0 ? 1 : 0)) % 2 ? 6.8 : 4.55);
        const y = y0 + f * fh;
        const wahl = b.fensterWahl(x, y);
        G.rect(x, y + 0.15, 0.045, 1.9, fh - 0.55, SCHEIBE[wahl], { g: [1.15, 0.74], licht: b.brennt(x, y), glas: wahl });
        R.box(x, y - 0.12, 0.62, 2.5, 1.15, 1.24, WHITE, { skip: 'k', g: [0.82, 1.04] });
      }
    }
    aufbau(b, m, -d * 0.5, H + 0.42, 4.6, 2.5, 5);
  }
  if (art === 'raster') {
    fugen(b, w, y0, floors, fh, reihe(auf * 2 - 1, -w / 2 + sek / 2, sek / 2).filter((x) => mitten.every((m) => Math.abs(m - x) > 1)));
    // bunter Streifen am Treppenhaus
    for (const m of mitten) for (const s of [-1, 1]) R.box(m + s * 1.13, 3.1, 0.03, 0.62, H - 3.1, 0.1, WHITE, { skip: 'kb', g: [0.92, 1.04] });
  }
  if (art === 'loggia') seiten(b, w, d, y0, floors, fh, [0], { streif: 1.6 });
  hinten(b, w, d, y0, floors, fh);
  return { w, d, h: H + 3.2, eaves: H, over: 1.6, glatt: true };
}

/**
 * Scheibe mit durchgehenden Balkonen: über die ganze Länge je Geschoss ein Band (Brüstung im Eimer R), dahinter Fenster, dazwischen
 * Trennwände. offen: Laubengang mit Geländer statt Brüstung und bunten Haustüren. zug: der Linienzug der Front von oben ([x, z] …),
 * gerade ohne Angabe.
 */
function bandscheibe(b, { w = 50, floors = 9, fh = 2.8, d = 12, t = 1.5, offen = false, zug, feld = 5.6, tuerme = [], hallen = [] }) {
  const { T, F, G, R } = b;
  const y0 = 0.9;
  const H = y0 + floors * fh + 0.3;
  const pts = zug ?? [[-w / 2, 0], [w / 2, 0]];
  const vorn = Math.max(...pts.map((p) => p[1]));
  const front = pts.map(([x, z]) => [x, z - vorn - t]); // die Balkone enden bei z = 0
  // Wände: vorn der Linienzug, hinten derselbe um d zurück, an den Enden Giebel
  const zurueck = front.map(([x, z]) => [x, z - d]).reverse();
  const um = [...front, ...zurueck];
  prisma(T, um, 0, H, WHITE, { rund: true, g: [0.93, 1.03] });
  prisma(F, um, H, H + 0.42, BETON, { rund: true, oben: true, g: [0.85, 1.05] });
  // je Abschnitt der Front: Bänder, Fenster, Trennwände
  for (let i = 0; i + 1 < front.length; i++) {
    const [[x0, z0], [x1, z1]] = [front[i], front[i + 1]];
    const lang = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(lang / feld));
    const s = lang / n;
    b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), () => {
      T.rect(0, y0, 0.03, lang, floors * fh, WHITE, { k: offen ? 0.8 : 0.7 });
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * fh;
        for (let k = 0; k < n; k++) {
          const x = -lang / 2 + (k + 0.5) * s;
          const wahl = b.fensterWahl(x, y);
          const an = { g: [1.15, 0.76], licht: b.brennt(x, y), glas: wahl };
          if (offen) {
            // Laubengang: eine bunte Haustür, daneben ein breites Fenster
            G.rect(x + s * 0.12, y + 0.85, 0.04, s * 0.5, 1.4, SCHEIBE[wahl], an);
            R.rect(x - s * 0.32, y + 0.05, 0.065, 1, 2.2, WHITE, { g: [0.92, 1.03] });
          } else G.rect(x, y + 0.15, 0.04, s - 0.7, fh - 0.55, SCHEIBE[wahl], an);
          if (!b.lod && !offen) G.rect(x + (k % 2 ? 0.5 : -0.5), y + 0.15, 0.06, 0.1, fh - 0.55, RAHMEN);
        }
        if (offen) {
          F.box(0, y - 0.2, t / 2, lang, 0.2, t, BETON, { skip: 'k', g: [0.66, 1.04] });
          F.box(0, y + 1, t - 0.05, lang, 0.09, 0.09, RAHMEN, { skip: 'k' });
          if (!b.lod) for (let k = 0; k <= n * 3; k++) G.rect(-lang / 2 + 0.05 + ((lang - 0.1) * k) / (n * 3), y, t - 0.04, 0.06, 1, RAHMEN);
          else G.rect(0, y + 0.35, t - 0.06, lang, 0.28, RAHMEN, { k: 0.96 });
        } else R.box(0, y - 0.16, t / 2, lang, 1.16, t, WHITE, { skip: b.lod ? 'klrbt' : 'k', g: [0.8, 1.05] });
      }
      if (!offen) for (let k = 0; k <= n; k++) {
        const rand = k === 0 ? 0.09 : k === n ? -0.09 : 0;
        T.box(-lang / 2 + k * s + rand, y0, t / 2 - 0.04, 0.18, floors * fh, t - 0.08, WHITE, { skip: 'kb', k: 0.96 });
      }
    });
  }
  // Treppentürme vor der Front (mit Rückseite: Sie ragen über das Dach, sonst schiene dort die Sonne hindurch)
  const wandBei = (x) => front.reduce((a, p) => (Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a))[1];
  for (const x of tuerme) {
    const z = wandBei(x);
    T.box(x, 0, z + (t + 0.5) / 2, 3.4, H + 2.4, t + 0.5, WHITE, { skip: 'b', k: 0.97 });
    b.at(x, 0, z + t + 0.5, 0, () => {
      merkeTuer(b, 0);
      G.rect(0, 3.2, 0.03, 1.1, H - 2.4, FENSTER.glas, { g: [1.1, 0.75], licht: true, glas: 1 });
      G.rect(0, 0.12, 0.03, 1.5, 2.3, FENSTER.raum, { g: [0.9, 1.3], licht: true });
      R.rect(-0.15, 0.12, 0.063, 1, 2.15, WHITE, { g: [0.92, 1.03] });
      F.box(0, 2.62, 0.55, 2.6, 0.2, 1.1, BETON, { skip: 'k', g: [0.74, 1.05] });
    });
  }
  for (const x of hallen) halle(b, x, 0.6, t + 0.6, DOORS[floors % DOORS.length]);
  const eck = zug ? 0 : 1;
  if (eck) b.at(0, 0, -t, 0, () => {
    seiten(b, w, d, y0, floors, fh, [0], {});
    if (!tuerme.length) for (const x of [-w / 4, w / 4]) aufbau(b, x, -d / 2, H + 0.42, 4.4, 2.6, 5);
  });
  for (const x of tuerme) aufbau(b, x, (zug ? wandBei(x) : -t) - d * 0.55, H + 0.42, 4.4, 2.2, 4.4);
  // Rückseite des geraden Hauses
  if (!zug) b.at(0, 0, -t, 0, () => hinten(b, w, d, y0, floors, fh));
  const tief = -Math.min(...um.map((p) => p[1]));
  return { w: Math.max(...pts.map((p) => p[0])) * 2, d: tief, h: H + 3.2, eaves: H, over: tuerme.length ? 1.6 : hallen.length ? 1.1 : 0, glatt: true };
}

/** Gestaffeltes Hochhaus: Teile mit verschiedener Höhe nebeneinander, mal vor, mal zurück, dazwischen bunte Treppenhäuser. */
function stufenscheibe(b, { teile, fh = 2.8, d = 12, breit = 13 }) {
  const { T, R } = b;
  const y0 = 0.9;
  const schacht = 3.2;
  const w = teile.length * breit + (teile.length - 1) * schacht;
  let x = -w / 2;
  let top = 0;
  teile.forEach(([floors, z], i) => {
    const H = y0 + floors * fh + 0.3;
    top = Math.max(top, H);
    const m = x + breit / 2;
    b.at(m, 0, z, 0, () => {
      koerper(b, 0, 0, breit, d, H);
      for (const s of [-1, 1]) loggien(b, s * 4.35, 3.3, y0, floors, fh, { zu: 6 });
      for (let f = 0; f < floors; f++) for (const s of [-1, 1]) fenster(b, s * 1.35, y0 + f * fh + 0.85, 1.4, 1.4, { sprossen: 1 });
      b.at(0, 0, 0, 0, () => seiten(b, breit, d, y0, floors, fh, [0], { ww: 1.3 }));
      hinten(b, breit, d, y0, floors, fh);
      aufbau(b, i % 2 ? 2.6 : -2.6, -d * 0.55, H + 0.42, 3.6, 2.2, 4);
    });
    x += breit;
    if (i === teile.length - 1) return;
    // Treppenhaus zwischen zwei Teilen: vorn ein bunter Schacht, etwas höher als der höhere Teil, dahinter die Wand des niedrigeren
    const H2 = y0 + Math.max(floors, teile[i + 1][0]) * fh + 1.7;
    const zv = Math.max(z, teile[i + 1][1]) + 0.55;
    const zh = Math.min(z, teile[i + 1][1]) - d + 1;
    const tief = 5.2;
    R.box(x + schacht / 2, 0, zv - tief / 2, schacht + 0.02, H2, tief, WHITE, { skip: 'b', g: [0.92, 1.04] });
    T.box(x + schacht / 2, 0, (zv - tief + zh) / 2, schacht + 0.02, y0 + Math.min(floors, teile[i + 1][0]) * fh + 0.2, zv - tief - zh, WHITE, { skip: 'fb', k: 0.96 });
    top = Math.max(top, H2);
    b.at(x + schacht / 2, 0, zv, 0, () => {
      eingang(b, 0, H2 - 1.2, { fh, breit: 1.2, treppe: true, tuer: DOORS[(i + 1) % DOORS.length] });
    });
    x += schacht;
  });
  const vor = Math.max(...teile.map(([, z]) => z));
  const zur = Math.min(...teile.map(([, z]) => z));
  return { w, d: d - zur, h: top + 2.6, eaves: top, over: vor + 1.6, glatt: true };
}

/** Terrassenhaus: Die unteren Geschosse springen zurück, vor jedem ein Beet, darüber geht es senkrecht weiter. */
function terrassenscheibe(b, { w = 46, floors = 13, stufen = 7, fh = 2.8, d = 11 }) {
  const { T, F, G, R } = b;
  const y0 = 0.9;
  const H = y0 + floors * fh + 0.3;
  // so weit steht das Geschoss f vor der senkrechten Wand
  const vor = (f) => (f >= stufen ? 0 : 1.5 * (stufen - f) + 0.16 * (stufen - f) ** 2 * 0.5);
  const tief = vor(0);
  const feld = 5.75;
  const n = Math.round(w / feld);
  const s = w / n;
  b.at(0, 0, -tief, 0, () => {
    T.box(0, 0, -d / 2, w, H, d, WHITE, { skip: 'bt', g: [0.93, 1.03] });
    F.box(0, H, -d / 2, w + 0.3, 0.42, d + 0.3, BETON, { g: [0.82, 1.05] });
    for (let f = 0; f < floors; f++) {
      const y = f ? y0 + f * fh : 0;
      const z = vor(f);
      const h = f ? fh : fh + y0;
      if (z > 0) T.box(0, y, z / 2, w, h, z, WHITE, { skip: 'kb', g: [0.92, 1.02] });
      b.at(0, 0, z, 0, () => {
        T.rect(0, y0 + f * fh, 0.03, w, fh, WHITE, { k: 0.72 });
        for (let k = 0; k < n; k++) {
          const x = -w / 2 + (k + 0.5) * s;
          const wahl = b.fensterWahl(x, y0 + f * fh);
          G.rect(x, y0 + f * fh + 0.12, 0.04, s - 1, fh - 0.5, SCHEIBE[wahl], { g: [1.15, 0.76], licht: b.brennt(x, y0 + f * fh), glas: wahl });
        }
        // Brüstung mit Beet: der Trog in der bunten Farbe, darin Grün, das überhängt
        const t = f >= stufen ? 1.2 : 0.9;
        R.box(0, y0 + f * fh - 0.16, t / 2, w - 0.06, 1.05, t, WHITE, { skip: b.lod ? 'kb' : 'k', g: [0.8, 1.04] }); // (schmaler als das Geschoss darunter, sonst lägen ihre Enden in seiner Seitenwand)
        const gruen = PAL.crown[(f + 1) % 3];
        if (f < stufen || !b.lod) b.organisch(() => F.box(0, y0 + f * fh + 0.62, t - 0.12, w - 0.5, 0.52, 0.62, gruen, { skip: 'k', g: [0.78, 1.08] }), true);
      });
      if (f && !b.lod) for (let k = 0; k <= n; k += 2) T.box(-w / 2 + k * s + (k === 0 ? 0.1 : k === n ? -0.1 : 0), y0 + f * fh, z + 0.4, 0.2, fh - 0.2, 0.8, WHITE, { skip: 'kb', k: 0.95 });
    }
    seiten(b, w, d, y0, floors, fh, [-1.5, 2], {});
    hinten(b, w, d, y0, floors, fh);
    for (const x of [-w / 3, 0, w / 3]) aufbau(b, x, -d / 2, H + 0.42, 4.6, 2.6, 5);
  });
  for (const x of [-w / 4, w / 4]) halle(b, x, 1.4, 1.4, DOORS[floors % DOORS.length]);
  return { w, d: tief + d, h: H + 3.3, eaves: H, over: 1.9, glatt: true };
}

// --- Punkthochhäuser ------------------------------------------------------------------------------------------------

/**
 * Punkthochhaus w × d mit floors Geschossen: loggia (Balkone an den Ecken jeder Seite), band (Balkonband rundum vor dunkler Wand),
 * streif (bunte senkrechte Streifen zwischen Fensterstreifen), klinker (schlichte Fenster, dunkle Fugen, Eckfenster).
 */
function turm(b, { w = 21, d = 20, floors = 14, fh = 2.8, art = 'loggia' }) {
  const { F, G, R } = b;
  const y0 = 1.2;
  const H = y0 + floors * fh + 0.3;
  const t = art === 'band' ? 1.3 : 0;
  // Die Haustür steht anstelle eines Fensters im Erdgeschoss: Zwischen zwei Achsen verdeckten sie und ihr Vordach beide zur Hälfte
  const xTuer = w <= 20.5 || art === 'streif' ? 0 : art === 'loggia' ? 1.4 : art === 'klinker' ? w / 12 : 0;
  b.at(0, 0, -t, 0, () => {
    koerper(b, 0, 0, w, d, H, { rand: art === 'band' ? RAHMEN : BETON });
    b.sides(w, d, (l, name) => {
      const amEingang = (x, f) => name === 'f' && f === 0 && Math.abs(x - xTuer) < 0.1;
      if (art === 'loggia') {
        for (const s of [-1, 1]) loggien(b, s * (l / 2 - 2.35), 3.5, y0, floors, fh, { zu: 6, t: 1.2 });
        const xs = l > 20.5 ? [-4.1, -1.4, 1.4, 4.1] : [-3.6, 0, 3.6];
        for (let f = 0; f < floors; f++) for (const x of xs) if (!amEingang(x, f)) fenster(b, x, y0 + f * fh + 0.85, 1.4, 1.4);
      } else if (art === 'band') {
        for (let f = 0; f < floors; f++) {
          const y = y0 + f * fh;
          const feld = (l - 1.2) / 6;
          const band = (x, n) => {
            b.glasband(x, y + 0.1, 0.04, n * feld, fh - 0.5, FENSTER.glas, n, { g: [1.12, 0.74], zeile: y });
            if (!b.lod) for (let k = 1; k < n; k++) G.rect(x + (k - n / 2) * feld, y + 0.1, 0.06, 0.5, fh - 0.5, mix(FASSADE.schiefer, FENSTER.glas, 0.2));
          };
          // (um den Eingang ist Wand: Das Glas lief quer über die Tür)
          if (amEingang(0, f)) for (const s of [-1, 1]) band(s * 2 * feld, 2); else band(0, 6);
        }
      } else if (art === 'streif') {
        const n = l > 20.5 ? 5 : 4;
        const s = l / n;
        for (let k = 0; k <= n; k++) {
          const rand = k === 0 || k === n;
          R.box(-l / 2 + k * s + (k === 0 ? 0.55 : k === n ? -0.55 : 0), y0, 0.12, rand ? 1.1 : 1.5, H - y0, 0.24, WHITE, { skip: 'kb', g: [0.92, 1.04] });
        }
        for (let k = 0; k < n; k++) for (let f = 0; f < floors; f++) if (!amEingang(-l / 2 + (k + 0.5) * s, f)) fenster(b, -l / 2 + (k + 0.5) * s, y0 + f * fh + 0.8, s - 2.05, 1.5, { sprossen: 1 });
      } else {
        const n = l > 20.5 ? 6 : 5;
        const s = l / n;
        for (let k = 0; k < n; k++) for (let f = 0; f < floors; f++) if (!amEingang(-l / 2 + (k + 0.5) * s, f)) fenster(b, -l / 2 + (k + 0.5) * s, y0 + f * fh + 0.75, k === 0 || k === n - 1 ? 2.3 : 1.5, 1.55, { sprossen: k === 0 || k === n - 1 ? 1 : 0, rahmen: FASSADE.anthrazit });
        if (!b.lod) for (let f = 1; f < floors; f += 1) G.rect(0, y0 + f * fh - 0.05, 0.012, l, 0.1, FASSADE.schiefer);
      }
      if (name === 'f') eingang(b, xTuer, 0, { treppe: false, tuer: DOORS[floors % DOORS.length] });
    });
    aufbau(b, 0, -d / 2, H + 0.42, w * 0.42, 3.2, d * 0.4);
    if (!b.lod) for (const s of [-1, 1]) F.rod([s * 2, H + 3.8, -d / 2], [s * 2, H + 7.4, -d / 2], 0.05, PAL.steel, { seg: 4 });
  });
  if (art === 'band') {
    // Balkonbänder rundum, an den Ecken abgerundet (nah), je Geschoss ein Ring
    const c = 1.6;
    const [a, e] = [w / 2 + t, d + t];
    const um = [[-a, -c], [-a + c, 0], [a - c, 0], [a, -c], [a, -e + c - t], [a - c, -e - t], [-a + c, -e - t], [-a, -e + c - t]];
    for (let f = 1; f < floors; f++) {
      const y = y0 + f * fh - 0.2;
      prisma(R, um, y, y + 1.15, WHITE, { rund: true, oben: !b.lod && f < 2, unten: true, g: [0.82, 1.05] });
    }
  }
  return { w: w + 2 * t, d: d + 2 * t, h: H + 7.4, eaves: H, over: art === 'band' ? 0.4 : 1.6, glatt: true };
}

// Farbflecken der runden Türme (Tours Aillaud): Himmel, Wolken, Laub und Erde aus kleinen Mosaiksteinen
const MOSAIK = [0x8fb6cf, 0xaac6d4, 0xc9d3cf, 0x9aa79a, 0x7d9a78, 0xb9b48f, 0xcfa96f, 0xe3dfd2, 0x7f94a8];

/** Runder Turm aus drei ineinandergeschobenen Zylindern mit Farbwolken; Fenster als runde Punkte. */
function rundturm(b, { r = 7.2, floors = 13, fh = 2.8 }) {
  const { F, G } = b;
  const H = floors * fh + 1.4;
  // Nah 22 Felder, jedes zweite mit Fenster. Fern 11 doppelt breite, jedes mit seiner Mitte dort, wo nah das Fenster
  // sitzt, und in derselben Ebene (ap): So brennt aus der Ferne in denselben Fenstern Licht
  const n = b.lod ? 11 : 22;
  const ecke = (i) => ((b.lod ? 2 * i - 0.5 : i) / 22) * Math.PI * 2;
  const ap = r * Math.cos(Math.PI / 22);
  const re = ap / Math.cos(Math.PI / n);
  const zonen = b.lod ? 6 : 11;
  const mitten = [[-r * 0.72, -r * 1.05], [r * 0.72, -r * 1.05], [0, -r * 2.05]];
  const innen = (x, z, m) => mitten.some((q) => q !== m && Math.hypot(x - q[0], z - q[1]) < r * 0.985);
  mitten.forEach((m, k) => {
    const h = H - k * fh * 0.75;
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [ecke(i), ecke(i + 1)];
      const am = (a0 + a1) / 2;
      const p = (a, q = re) => [m[0] + Math.sin(a) * q, m[1] + Math.cos(a) * q];
      const [q0, q1] = [p(a0), p(a1)];
      // (weg bleibt nur, was ganz im Nachbarn steckt: Sonst klafft an der Fuge ein Spalt, durch den die Sonne scheint.
      // Ist der Nachbar niedriger, steht das oberste Stück über seinem Dach)
      const drin = innen(...q0, m) && innen(...q1, m);
      if (drin && (b.lod || k > 1)) continue;
      for (let z = drin ? zonen - 2 : 0; z < zonen; z++) {
        // Wolken: weiche Wellen über Winkel und Höhe wählen den Farbton, nah und fern an derselben Stelle denselben
        const v = (z + 0.5) / zonen;
        const wolke = Math.sin(am * 2 + k * 1.9 + v * 5.2) + Math.sin(am * 3.1 - v * 7.4 + k) * 0.7;
        const col = MOSAIK[Math.max(0, Math.min(MOSAIK.length - 1, Math.floor(((wolke + 1.7) / 3.4) * MOSAIK.length)))];
        F.quad([q0[0], (h * z) / zonen, q0[1]], [q1[0], (h * z) / zonen, q1[1]], [q1[0], (h * (z + 1)) / zonen, q1[1]], [q0[0], (h * (z + 1)) / zonen, q0[1]], col);
      }
      const spalte = b.lod ? i : i / 2;
      if (drin || spalte % 1 || innen(...p(am, r), m)) continue;
      // Fenster: abgerundete Vierecke, die Reihen gegeneinander versetzt
      const [mx, mz] = p(am, ap);
      b.at(mx, 0, mz, am, () => {
        for (let f = 0; f < Math.floor(h / fh); f++) {
          const y = 1 + f * fh + (spalte % 2 ? 0.25 : 0);
          if (y > h - 1.9 || (y < 3 && Math.abs(mx) < 3.1 && mz > -r)) continue; // (dort steht die Eingangshalle)
          const wahl = b.fensterWahl(0, y);
          const an = { licht: b.brennt(0, y), glas: wahl };
          if (b.lod) {
            G.rect(0, y + 0.08, 0.055, 1.28, 1.28, SCHEIBE[wahl], an);
            continue;
          }
          G.disc(0, y + 0.72, 0.03, 0.92, RAHMEN, { seg: 8 });
          G.disc(0, y + 0.72, 0.055, 0.76, SCHEIBE[wahl], { seg: 8, ...an });
        }
      });
    }
    F.poly(Array.from({ length: n }, (_, i) => [m[0] + Math.sin(ecke(i)) * re, h, m[1] + Math.cos(ecke(i)) * re]), BETON);
    aufbau(b, m[0], m[1], h, 3.4, 2, 3.4);
  });
  // Der Eingang liegt in der Kehle zwischen den vorderen Zylindern, die bei 0,36 r zusammenlaufen. Eine Tür ganz hinten in der Kehle steckte bis auf
  // einen Streifen von zehn Zentimetern in der Wand, darum steht dort eine kleine Halle
  halle(b, 0, -r * 0.1, r * 0.26, DOORS[2], { P: F, wand: BETON });
  return { w: r * 3.44, d: r * 3.06, h: H + 2.4, eaves: H, over: 0.8, glatt: true };
}

/** Backsteinturm im Park (New York): kreuzförmiger Grundriss, weiße Fenster zu zweit, helle Streifen, Wasserspeicher auf dem Dach. */
function kreuzturm(b, { floors = 22, fh = 2.75, a = 13, l = 9 }) {
  const { T, F, R } = b;
  const y0 = 1;
  const H = y0 + floors * fh + 0.3;
  const S = a + 2 * l; // Spannweite des Kreuzes
  const cz = -S / 2;
  // Umriss des Kreuzes, von oben gegen den Uhrzeigersinn aus Sicht der Straße
  const [i, o] = [a / 2, S / 2];
  const um = [[-i, o], [i, o], [i, i], [o, i], [o, -i], [i, -i], [i, -o], [-i, -o], [-i, -i], [-o, -i], [-o, i], [-i, i]].map(([x, z]) => [x, cz + z]);
  prisma(T, um, 0, H, WHITE, { rund: true, g: [0.93, 1.03] });
  prisma(F, um.map(([x, z]) => [x * 1.012, cz + (z - cz) * 1.012]), H, H + 0.5, FASSADE.sand, { rund: true, oben: true, unten: true, g: [0.82, 1.05] });
  for (let k = 0; k < 4; k++) {
    // Stirnseite und die beiden Flanken jedes Flügels
    b.at(0, 0, cz, (k * Math.PI) / 2, () => {
      b.at(0, 0, o, 0, () => {
        for (let f = 0; f < floors; f++) for (const x of [-4.3, -2.5, 2.5, 4.3]) fenster(b, x, y0 + f * fh + 0.85, 1.15, 1.35, { sprossen: 0 });
        const fuss = k === 0 ? VORDACH : y0; // (vorn beginnt der helle Streifen über dem Vordach, er hing vor der Haustür)
        R.box(0, fuss, 0.05, 1.5, H - fuss, 0.14, WHITE, { skip: 'kb', g: [0.94, 1.04] });
        if (k === 0) eingang(b, 0, 0, { treppe: false, tuer: PAL.darkMetal });
      });
      // (die Flanken des hinteren Flügels sieht man nur nah und schräg: Fern fehlen ihre Fenster, deshalb bleiben sie dunkel)
      const rueck = k === 2;
      if (rueck && b.lod) return;
      for (const s of [-1, 1]) b.at(s * i, 0, (i + o) / 2, (s * Math.PI) / 2, () => {
        for (let f = 0; f < floors; f++) for (const x of [-2.2, 1.9]) fenster(b, x, y0 + f * fh + 0.85, 1.15, 1.35, rueck ? { licht: false } : {});
      });
    });
  }
  aufbau(b, 0, cz, H + 0.5, 7, 3.4, 7);
  // Wasserspeicher aus Holz
  for (const [x, z] of [[3.6, 0], [5.4, 0], [4.5, 1.1], [4.5, -1.1]]) F.box(x + 0.6, H + 0.5, cz + z, 0.16, 2, 0.16, PAL.darkMetal, { skip: 'bt' });
  F.lathe(5.1, H + 2.5, cz, [[1.4, 0], [1.35, 2.7]], 0x8a6a4e, { seg: b.lod ? 6 : 10, top: false, bottom: true, g: [0.86, 1.05] });
  F.lathe(5.1, H + 5.2, cz, [[1.55, 0], [0, 1.2]], 0x6f5a48, { seg: b.lod ? 6 : 10, bottom: true });
  return { w: S, d: S, h: H + 6.5, eaves: H, over: 1.6, glatt: true };
}

// --- Zeilen ---------------------------------------------------------------------------------------------------------

/**
 * Zeile mit drei bis fünf Geschossen: auf Aufgänge zu je sek Metern. dach: sattel, walm (Eimer R trägt die Dachfarbe) oder flach (R:
 * Balkone, Haustüren); balkone: weiss, wand (Farbe der Wand), eisen (dunkles Geländer), bunt (R); bogen: ein Tor zum Hof in der Mitte.
 */
function zeile(b, { auf = 3, sek = 13, floors = 3, fh = 2.85, d = 10.5, dach = 'sattel', balkone = 'weiss', bogen = false, rahmen = RAHMEN, sprossen = 1, gauben = 0, gesims }) {
  const { T, F, G, R } = b;
  const w = auf * sek;
  const y0 = 0.9;
  const H = y0 + floors * fh + 0.25;
  const flach = dach === 'flach';
  koerper(b, 0, 0, w, d, H, { dach: flach, rand: gesims ?? BETON });
  const mitten = reihe(auf, -w / 2 + sek / 2, sek);
  const P = balkone === 'bunt' ? R : balkone === 'wand' ? T : F;
  const col = balkone === 'weiss' ? RAHMEN : balkone === 'rot' ? 0xb9483c : balkone === 'eisen' ? PAL.darkMetal : WHITE;
  mitten.forEach((m, i) => {
    const tor = bogen && i === (auf - 1) / 2;
    if (tor) {
      // Torbogen zum Hof: dunkle Durchfahrt mit hellem Rand
      const r = 2.2;
      const zug = (q, o) => [[m - q, 0.02], [m + q, 0.02], ...reihe(7, 0, 1).map((k) => [m + Math.cos((k / 6) * Math.PI) * q, o + Math.sin((k / 6) * Math.PI) * q])];
      F.extrude(zug(r + 0.45, 2.7), 0, 0.09, FASSADE.sand, { caps: 'f', crease: 0.6 });
      G.extrude(zug(r, 2.7), 0, 0.12, FENSTER.raum, { caps: 'f', sides: false, g: [0.8, 1.5] });
    } else {
      // Haustür mit kleinem Vordach, darüber die Fenster des Treppenhauses auf halber Höhe
      merkeTuer(b, m);
      // (Tür und Rahmen reichen vor den Sockel bis zum Boden: Dahinter begann die Tür einen halben Meter hoch, ohne Stufe)
      G.rect(m, 0.04, 0.09, 1.25, 2.36, DOORS[(i + floors) % DOORS.length], { g: [0.9, 1.04] });
      if (!b.lod) G.box(m, 0, 0.04, 1.55, 2.55, 0.08, rahmen, { skip: 'kb' });
      (flach ? R : F).box(m, 2.55, 0.5, 2.1, 0.16, 1, flach ? WHITE : BETON, { skip: 'k', g: [0.72, 1.05] });
    }
    for (let f = tor ? 2 : 1; f < floors; f++) fenster(b, m, y0 + (f - 0.5) * fh + 0.9, 1.2, 1.2, { rahmen });
    for (const s of [-1, 1]) for (let f = 0; f < floors; f++) {
      const y = y0 + f * fh;
      // (neben dem Torbogen ist unten kein Platz für ein Fenster, darüber rücken sie auseinander)
      if (!tor || f) fenster(b, m + s * (tor ? 2.8 : 2.45), y + 0.85, 1.25, 1.4, { rahmen, sprossen });
      if (balkone === 'keine') {
        fenster(b, m + s * 5, y + 0.85, 1.25, 1.4, { rahmen, sprossen });
        continue;
      }
      const x = m + s * 4.95;
      const wahl = b.fensterWahl(x, y);
      if (!b.lod) G.rect(x, y + 0.05, 0.02, 2.15, fh - 0.45, rahmen);
      G.rect(x, y + 0.12, 0.045, 1.95, fh - 0.6, SCHEIBE[wahl], { g: [1.15, 0.76], licht: b.brennt(x, y), glas: wahl });
      if (!f) continue;
      if (balkone === 'eisen') {
        F.box(x, y - 0.14, 0.6, 2.7, 0.16, 1.2, BETON, { skip: 'k', g: [0.62, 1.04] });
        if (b.lod) F.box(x, y + 0.1, 1.17, 2.7, 0.85, 0.05, col, { skip: 'kb' });
        else {
          // (Handlauf auch an den Seiten, und deren Stäbe von innen wie außen: Schräg gesehen standen sie einzeln in der Luft)
          F.box(x, y + 0.95, 1.16, 2.7, 0.07, 0.07, col, { skip: 'lrk' });
          for (const q of [-1, 1]) F.box(x + q * 1.315, y + 0.95, 0.56, 0.07, 0.07, 1.12, col, { skip: 'kftb' });
          for (let k = 0; k <= 6; k++) G.rect(x - 1.32 + k * 0.44, y, 1.17, 0.05, 0.96, col);
          for (const q of [-1, 1]) b.at(x + q * 1.33, 0, 0.6, (q * Math.PI) / 2, () => { for (const k of [-0.36, 0.08]) G.rect(k, y, 0, 0.05, 0.96, col, { beide: true }); });
        }
      } else P.box(x, y - 0.14, 0.62, 2.7, 1.12, 1.24, col, { skip: b.lod ? 'kb' : 'k', g: [0.82, 1.04] });
    }
  });
  hinten(b, w, d, y0, floors, fh);
  let h = H + 0.42;
  if (flach) {
    seiten(b, w, d, y0, floors, fh, [-1.8, 2.2], {});
    for (const m of mitten) aufbau(b, m, -d * 0.5, H + 0.42, 2.6, 1.5, 3);
    h += 1.8;
  } else {
    const rh = dach === 'walm' ? 3.5 : 4;
    // (am Satteldach steckt seine Oberkante in der Dachplatte: Auf Höhe der Traufe stieß das Gesims 13 cm vor der Wand durch die Ziegel und lief als
    // weißer Strich übers ganze Dach)
    F.box(0, H - (dach === 'walm' ? 0.3 : 0.52), 0.135, w, 0.3, 0.27, gesims ?? RAHMEN, { skip: 'k', g: [0.72, 1.05] });
    if (dach === 'walm') b.hip(0, H, -d / 2, w, d, rh, WHITE, { part: R, oe: 0.5, ridge: 1 });
    else {
      b.gable(0, H, -d / 2, w, d, rh, WHITE, { axis: 'x', part: R, oe: 0.45, og: 0.25, ridge: false });
      for (const s of [-1, 1]) T.tri([(s * w) / 2, H, s > 0 ? 0 : -d], [(s * w) / 2, H, s > 0 ? -d : 0], [(s * w) / 2, H + rh, -d / 2], WHITE, { k: 0.97 });
    }
    b.sides(w, d, () => {
      for (let f = 0; f < floors + (dach === 'walm' ? 0 : 1); f++) for (const x of f === floors ? [0] : [-2, 2]) fenster(b, x, y0 + f * fh + 0.85, 1.1, 1.3, { rahmen });
    }, 'rl');
    // Gauben und Schornsteine
    const sl = rh / (d / 2);
    const xs = gauben ? reihe(auf * gauben, -w / 2 + sek / gauben / 2, sek / gauben) : [];
    for (const x of xs) {
      const z = -1.5;
      T.box(x, H + 0.6, z - 1.1, 1.7, 1.35, 2.2, WHITE, { skip: 'kb', k: 0.98 });
      R.box(x, H + 1.95, z - 1.05, 2.05, 0.16, 2.5, WHITE, { skip: 'k', g: [0.8, 1.05] });
      b.at(x, 0, z, 0, () => fenster(b, 0, H + 0.85, 1.1, 0.95, { rahmen }));
    }
    const first = dach === 'walm' ? (w - d) / 2 : w / 2;
    for (const m of mitten) F.box(Math.min(first, m + sek * 0.3), H + rh - 1.1 * sl * 0.6 - 0.3, -d / 2 - 1.1, 0.75, 1.9, 0.75, PAL.brick, { skip: 'b', g: [0.86, 1.05] });
    h = H + rh + 1.4;
  }
  return { w, d, h, eaves: H, over: 1.3, ...(flach ? { glatt: true } : { rh: h - H }) };
}

// Ziffern der Danchi-Häuser aus Strichen: oben, oben rechts, unten rechts, unten, unten links, oben links, Mitte. Japan fährt
// links, dort zeichnet das Spiel die ganze Welt gespiegelt (world/spiegel.js): Die Ziffern sind deshalb seitenverkehrt gebaut
const ZIFFER = { 1: '0110000', 2: '1101101', 3: '1111001', 4: '0110011', 5: '1011011', 7: '1110000', 8: '1111111' };

/** Danchi (Japan): fünf Geschosse, durchgehende Balkone, offene Treppenhäuser, auf dem Giebel die große Hausnummer. */
function danchi(b, { nr = 5, auf = 3, sek = 13.5, floors = 5, fh = 2.7, d = 10 }) {
  const w = auf * sek;
  const { F, G } = b;
  const H = 0.6 + floors * fh + 0.3;
  const info = bandscheibe(b, { w, floors, fh, d, t: 1.4, feld: sek / 3 });
  // Hausnummer hochkant auf beiden Giebeln
  b.at(0, 0, -1.4, 0, () => b.sides(w, d, () => {
    const [bw, bh, s, y] = [1.5, 1.5, 0.34, H - 4.4];
    const z = ZIFFER[nr];
    const strich = (x, yy, ww, hh) => G.rect(-x - 2.9, yy, 0.06, ww, hh, FASSADE.anthrazit);
    if (z[0] === '1') strich(0, y + 2 * bh, bw, s);
    if (z[1] === '1') strich(bw / 2 - s / 2, y + bh, s, bh + s);
    if (z[2] === '1') strich(bw / 2 - s / 2, y, s, bh + s);
    if (z[3] === '1') strich(0, y, bw, s);
    if (z[4] === '1') strich(-bw / 2 + s / 2, y, s, bh + s);
    if (z[5] === '1') strich(-bw / 2 + s / 2, y + bh, s, bh + s);
    if (z[6] === '1') strich(0, y + bh, bw, s);
  }, 'rl'));
  // Wassertank auf dem Dach
  F.box(w * 0.3, info.eaves + 0.42, -1.4 - d / 2, 2.6, 0.5, 2.2, BETON, { skip: 'b' });
  F.box(w * 0.3, info.eaves + 0.92, -1.4 - d / 2, 2.3, 1.5, 1.9, FASSADE.frost, { skip: 'b', g: [0.86, 1.05] });
  return { ...info, h: info.eaves + 2.8 };
}

// --- Liste ----------------------------------------------------------------------------------------------------------

// Linienzüge: Welle (Danzig) und Honigwabe (Amsterdam), von oben gesehen
const WELLE = reihe(9, -32, 8).map((x) => [x, Math.sin((x / 32) * Math.PI * 1.5) * 2.6]);
const WABE = [[-30, -9.5], [-15.5, 0], [4, 0], [18.5, -9.5], [30, -9.5]];

/** Alle großen Wohnhäuser der Vorstadt: Name → Bau. */
const HAEUSER = {
  scheibeLoggia8: (b) => scheibe(b, { floors: 8 }),
  scheibeLoggia11: (b) => scheibe(b, { floors: 11 }),
  scheibeLoggia14: (b) => scheibe(b, { floors: 14, auf: 2 }),
  scheibeRaster5: (b) => scheibe(b, { floors: 5, auf: 4, art: 'raster', d: 11 }),
  scheibeRaster10: (b) => scheibe(b, { floors: 10, art: 'raster', d: 11.5 }),
  scheibeRaster13: (b) => scheibe(b, { floors: 13, art: 'raster', d: 11.5 }),
  scheibeVersetzt9: (b) => scheibe(b, { floors: 9, art: 'raster', versatz: 1 }),
  scheibeBand8: (b) => bandscheibe(b, { floors: 8, w: 50.4, hallen: [-11.2, 11.2] }),
  scheibeBand12: (b) => bandscheibe(b, { floors: 12, w: 44.8, hallen: [0] }),
  scheibeBand17: (b) => bandscheibe(b, { floors: 17, w: 50.4, d: 13, hallen: [-11.2, 11.2] }),
  scheibeGalerie9: (b) => bandscheibe(b, { floors: 9, w: 50.4, offen: true, tuerme: [-25.2 + 5, 25.2 - 5] }),
  scheibeWelle11: (b) => bandscheibe(b, { floors: 11, zug: WELLE, offen: true, d: 11, feld: 4, tuerme: [-16, 16] }),
  scheibeWabe10: (b) => bandscheibe(b, { floors: 10, zug: WABE, offen: true, d: 11, feld: 5, tuerme: [-15.5, 18.5] }),
  scheibeStufe1: (b) => stufenscheibe(b, { teile: [[8, -1.5], [13, 0], [10, -2.4]] }),
  scheibeStufe2: (b) => stufenscheibe(b, { teile: [[14, 0], [11, -2.2], [7, -0.6]] }),
  scheibeTerrasse13: (b) => terrassenscheibe(b, {}),
  scheibeTerrasse9: (b) => terrassenscheibe(b, { floors: 9, stufen: 6, w: 40.25 }),
  turmLoggia12: (b) => turm(b, { floors: 12 }),
  turmLoggia15: (b) => turm(b, { floors: 15 }),
  turmLoggia22: (b) => turm(b, { floors: 22 }),
  turmStreif14: (b) => turm(b, { floors: 14, art: 'streif' }),
  turmStreif18: (b) => turm(b, { floors: 18, art: 'streif' }),
  turmBand15: (b) => turm(b, { floors: 15, art: 'band', w: 19, d: 19 }),
  turmBand21: (b) => turm(b, { floors: 21, art: 'band', w: 19, d: 19 }),
  turmKlinker13: (b) => turm(b, { floors: 13, art: 'klinker', w: 19, d: 19 }),
  turmKlinker19: (b) => turm(b, { floors: 19, art: 'klinker', w: 22, d: 19 }),
  turmRund13: (b) => rundturm(b, {}),
  turmRund17: (b) => rundturm(b, { floors: 17, r: 7.8 }),
  turmKreuz18: (b) => kreuzturm(b, { floors: 18 }),
  turmKreuz24: (b) => kreuzturm(b, { floors: 24 }),
  zeileSattel3: (b) => zeile(b, { floors: 3 }),
  zeileSattel4: (b) => zeile(b, { floors: 4, balkone: 'eisen', gauben: 1 }),
  zeileWalm4: (b) => zeile(b, { floors: 4, dach: 'walm', balkone: 'weiss' }),
  zeileWalm5: (b) => zeile(b, { floors: 5, dach: 'walm', balkone: 'wand', auf: 2, sek: 13.6 }),
  zeileFlach4: (b) => zeile(b, { floors: 4, dach: 'flach', balkone: 'bunt', gesims: FASSADE.weiss }),
  zeileFlach5: (b) => zeile(b, { floors: 5, dach: 'flach', balkone: 'bunt', auf: 2, sek: 13.6 }),
  zeileHof5: (b) => zeile(b, { floors: 5, dach: 'walm', balkone: 'rot', bogen: true, gesims: FASSADE.sand, d: 11.5, sek: 13.6 }),
  zeileHof4: (b) => zeile(b, { floors: 4, dach: 'walm', balkone: 'rot', bogen: true, gesims: FASSADE.sand, d: 11.5 }),
  zeileDanchi3: (b) => danchi(b, { nr: 3 }),
  zeileDanchi7: (b) => danchi(b, { nr: 7, floors: 5, auf: 4 }),
  zeileDanchi8: (b) => danchi(b, { nr: 8, floors: 8, auf: 3 }),
};

export const SIEDLUNG = {};
for (const [name, make] of Object.entries(HAEUSER)) SIEDLUNG[name] = { kind: 'city', far: true, fade: 3, tints: [FASSADE.weiss, FASSADE.kiesel, FASSADE.creme], make: mitTueren(make) };
