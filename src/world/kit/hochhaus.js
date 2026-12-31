// Stadt-Baukasten, Teil Großstadt: Hochhäuser, die in der Häuserzeile stehen (Eigentümer, Testfahrt vom 24.12.2026:
// „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“). Die drei Glastürme von vorher standen
// 39 m neben der Straße hinter den Häusern und waren vom Auto aus nie zu sehen. Hier reicht der Sockel mit Lobby oder
// Läden bis an den Gehweg, der Turm steht höchstens acht Meter dahinter.
//
// Alle sind frei erfunden, keiner stellt ein echtes Gebäude dar (die echten Türme sind Wahrzeichen, zum Beispiel ffmSkyline).
// Wie viele in einer Stadt stehen und welche, sagt hochhaus-liste.js.
//
// Aus der Ferne trägt ein Turm Umriss und Fassade, nicht das einzelne Fenster: fern fasst jede Fassade zwei Geschosse
// zusammen. Nachts brennt in drei von sieben Feldern Licht, dazu in der Lobby, in der Krone und rot an der Spitze. Nah und
// fern leuchten dieselben Stellen (stockwerke, schlitze): Der Grundriss der Glashaut ist darum in beiden Formen derselbe.
import { PAL, CITY, GLAS_FERN, mix } from './citycore.js';
import { WHITE, schildBreite, shopFront } from './haus-bau.js';
import { FASSADE } from './palette.js';
import { LADEN, MARKISE, busch } from './stadthaus.js';
import { chamfer, circle, fensterband, grow, loft, mast, outward, prism, rrect, spire } from './wahrzeichen-formen.js';

const GLAS = mix(PAL.glass, PAL.glassDark, 0.45);
const HELLGLAS = mix(PAL.glass, 0xffffff, 0.18);
const GRUENGLAS = mix(PAL.glass, 0x4f9a86, 0.42);
const DUNKEL = mix(PAL.glassDark, 0x33404f, 0.4);
const BRONZE = mix(PAL.glassDark, FASSADE.nussbaum, 0.42);
const STEIN = FASSADE.sand;
const BETON = FASSADE.kalk;
const ALU = FASSADE.kiesel;
const KUPFER = 0x86ac9e;
const STAHL = FASSADE.stahl;
const LICHT = FASSADE.licht;

// --- Bauteile ------------------------------------------------------------------------------------------------------

/**
 * Sockel an der Häuserlinie: hohe Glasfelder zwischen Pfeilern, in der Mitte der Eingang mit Vordach, auf dem Dach eine
 * Hecke. o.laeden: zwei Läden statt der Glasfelder links und rechts; o.col: Stein (sonst die Farbe des Turms). Gibt zurück,
 * wo die Ladenschilder hängen (wie m.schilder in stadthaus.js).
 */
function sockel(b, w, d, h, o = {}) {
  const { T, F, G } = b;
  const near = b.lod === 0;
  const P = o.col === undefined ? T : F;
  const col = o.col ?? WHITE;
  const rand = o.rand ?? mix(o.col ?? STEIN, FASSADE.schiefer, 0.25);
  F.box(0, 0, -d / 2, w + 0.04, 0.15, d + 0.04, PAL.stone, { skip: 'b' });
  P.box(0, 0.15, -d / 2, w, h - 0.15, d, col, { skip: 'bt', g: [0.82, 1.02] });
  // (Gesims: vorn steht es je nach Breite des Turms 25 bis 29 cm vor. Gleich weit flackerten zwei gleich hohe Sockel an der Ecke,
  // und bei 22 oder 30 cm liegen Gesimse der Nachbarhäuser)
  F.box(0, h, -d / 2, w + (o.sims ?? 0.5), 0.5, d + 0.5 + (w % 9) * 0.012, rand, { g: [0.8, 1.05] });
  const hoch = Math.min(h - 1.5, 7.2);
  const ein = 5.4; // Breite des Eingangs
  const lad = o.laeden ? (w - ein) / 2 : 0;
  const schilder = [];
  if (lad) {
    o.laeden.forEach((key, i) => {
      const x = (i ? 1 : -1) * ((ein + lad) / 2);
      const s = (schildBreite((lad - 0.3) / LADEN, key) * LADEN) / 2;
      b.xf([x, 0.15, 0], [0, 0, 0], LADEN, () => shopFront(b, (lad - 0.3) / LADEN, key, 0, { doorLeft: i === 1, frame: FASSADE.weiss, fall: MARKISE, zeichen: { z: 0, y: 4, L: 0.95, rand: 0.35 } }));
      schilder.push([x - s, x + s, 0.15 + 2.62 * LADEN]);
    });
    // Büros über den Läden: Pfeiler teilen das Band in Fenster, nah stehen darin Sprossen und ein Rahmen. Zwanzig Meter Glas
    // am Stück sahen aus wie eine leere Plakatwand
    if (h > 8) {
      const [n, y, hb] = [Math.round(w / 5), 5.6, h - 7];
      const feld = (w - 1.2) / n;
      // (fern stehen dieselben Fenster einzeln in der Wand, ohne Pfeiler davor: gleich viele Dreiecke wie das Band)
      if (!near) for (let i = 0; i < n; i++) G.rect(-w / 2 + 0.6 + feld * (i + 0.5), y, 0.03, feld - 0.62, hb, GLAS, { licht: b.brennt(i, y) });
      else {
        b.glasband(0, y, 0.03, w - 1.2, hb, GLAS, n);
        for (let i = 0; i <= n; i++) P.box(-w / 2 + 0.6 + feld * i, y - 0.12, 0.09, i % n ? 0.62 : 0.4, hb + 0.24, 0.18, col, { skip: 'k', g: [0.9, 1.02] });
        for (let i = 0; i < n; i++) for (const q of [-1, 1]) G.rect(-w / 2 + 0.6 + feld * (i + 0.5) + (q * (feld - 0.62)) / 6, y, 0.05, 0.1, hb, STAHL);
        if (hb > 1.8) F.box(0, y + hb * 0.68, 0.05, w - 1.2, 0.1, 0.06, STAHL, { skip: 'k' });
        for (const q of [-0.1, hb]) F.box(0, y + q, 0.06, w - 1.2, 0.1, 0.12, STAHL, { skip: 'k' });
      }
    }
  } else for (const s of [-1, 1]) halle(b, (s * (w + ein)) / 4, (w - ein) / 2 - 0.9, 0.5, hoch - 0.35, 0);
  // Seitenwände (an einer Querstraße oder einem Platz zu sehen): Pfeiler teilen das Glas. Links beginnen sie 5 cm weiter hinten
  // als rechts: Zwischen zwei Türmen bleibt ein Spalt von 10 cm, darin lagen die Stirnen beider Pfeiler in einer Ebene
  const felder = Math.max(3, Math.round((d - 1.6) / 5));
  for (const s of [-1, 1]) b.at((s * w) / 2, 0, -d / 2, (s * Math.PI) / 2, () => {
    halle(b, 0, d - 2, 0.9, hoch - 0.75, felder);
    const l = d - (s > 0 ? 2 : 2.1);
    for (let i = 0; i <= felder; i++) P.box(-l / 2 + (l * i) / felder, 0.15, 0.12, 0.7, h - 0.15, 0.24, col, { skip: o.sims === undefined || !near ? 'kbt' : 'kb', g: [0.82, 1.02] });
  });
  // Eingang: Drehtür zwischen zwei Glastüren, das Vordach hängt an zwei Stangen (Stützen verdeckten die Ladenschilder). Das Glas
  // endet unter dem Vordach: Es lief dahinter weiter, und oben blieb ein schmaler Streifen stehen
  G.rect(0, 0.15, 0.03, ein - 0.6, 3.98, HELLGLAS, { g: [1.05, 0.9], licht: true });
  F.rbox(0, 4.1, 1.2, ein + 1.5, 0.28, 2.9, 0.14, rand, { seg: 1, bottom: true });
  // Drehtür: zwei gläserne Wangen, dazwischen offen, vier Flügel über Kreuz, ein Deckel. Ein geschlossener Zylinder sah aus wie
  // eine leere Litfaßsäule. Der Deckel liegt über 2,5 m: Darunter klappt, wer vorbeigeht, den Schirm zu (grossstadt-test)
  // Ihre Achse liegt im Glas, die hintere Hälfte denkt man sich drinnen: Sie stand einen Viertelmeter vor der Fassade
  const vorn = 0.05;
  for (const s of [-1, 1]) {
    const [a, e] = s < 0 ? [-Math.PI / 2, -0.62] : [0.62, Math.PI / 2];
    G.lathe(0, 0.15, vorn, [[1.06, 0], [1.06, 2.39]], HELLGLAS, { seg: near ? 4 : 2, a0: a, a1: e, top: false, licht: true });
    if (near) F.box(s * Math.sin(0.62) * 1.06, 0.15, vorn + Math.cos(0.62) * 1.06, 0.1, 2.39, 0.1, STAHL, { skip: 'tb' });
  }
  if (near) F.lathe(0, 2.53, vorn, [[0, 0], [1.12, 0], [1.12, 0.3], [0, 0.3]], STAHL, { seg: 8, a0: -Math.PI / 2, a1: Math.PI / 2, top: false });
  if (near) F.lathe(0, 0, vorn, [[1.16, 0], [1.16, 0.15], [0, 0.15]], PAL.stone, { seg: 8, a0: -Math.PI / 2, a1: Math.PI / 2, top: false }); // ihr Boden
  if (near) {
    for (const s of [-1, 1]) b.at(0, 0, vorn, (s * Math.PI) / 4, () => {
      // (ein Flügel ist die vordere Hälfte seiner Ebene, die andere steckt im Haus)
      G.rect((-s * 0.98) / 2, 0.2, 0, 0.98, 2.3, GLAS, { g: [1.1, 0.9], beide: true });
      for (const x of [0.04, 0.95]) F.box(-s * x, 0.15, 0, 0.07, 2.39, 0.07, STAHL, { skip: 'tb' });
      for (const y of [0.17, 1.1, 2.43]) F.box((-s * 0.98) / 2, y, 0, 0.9, y === 1.1 ? 0.06 : 0.1, 0.06, STAHL, { skip: y === 0.17 ? 'lrb' : 'lr' });
    });
    // Glastüren daneben mit Griffen, darüber ein Kämpfer
    for (const s of [-1, 1]) {
      for (const x of [1.22, 2.28]) G.rect(s * x, 0.15, 0.05, 0.12, 3.98, STAHL);
      F.box(s * 1.42, 0.95, 0.1, 0.05, 0.8, 0.08, PAL.steel);
    }
    F.box(0, 2.66, 0.05, ein - 0.6, 0.14, 0.08, STAHL, { skip: 'k' });
    // (die Stangen halten an der Wand, auch wo der Sockel niedriger ist: Dort ragte ihr Ende in die Luft)
    // (und am Pfeiler neben dem Eingang, wo einer steht: Die Platten steckten in ihm)
    const halt = Math.min(lad ? 5.4 : 5.9, h - 0.1);
    const an = lad ? 0 : 0.34;
    for (const s of [-1, 1]) {
      F.rod([s * (ein / 2 + 0.2), halt, an + 0.02], [s * (ein / 2 + 0.2), 4.3, 2.35], 0.05, STAHL, { seg: 5 });
      F.box(s * (ein / 2 + 0.2), halt - 0.14, an + 0.03, 0.26, 0.26, 0.06, STAHL, { skip: 'k' });
    }
    const n = Math.max(2, Math.round((w - ein) / 2 / 3.4));
    if (!lad) for (const s of [-1, 1]) for (let i = 0; i <= n; i++) P.box(s * (ein / 2 + 0.05 + ((w - ein) / 2 - 0.6) * (i / n)) + s * 0.25, 0.15, 0.17, 0.6, h - 0.15, 0.34, col, { skip: 'kbt', g: [0.82, 1.02] });
    // Hecke auf dem Dach des Sockels
    if (o.hecke !== false) b.organisch(() => {
      for (const s of [-1, 1]) F.box((s * w) / 3.4, h + 0.5, -1.1, w / 3.2, 0.8, 1, s > 0 ? CITY.leaf : CITY.leafDark, { skip: 'b', g: [0.8, 1.1] });
    }, true);
  }
  return schilder;
}

/**
 * Glasfeld der Lobby: Mitte x, Breite w, Unterkante y, Höhe h. Unten brennt nachts Licht, über dem Riegel spiegelt das Glas
 * den Himmel; nah teilen es schlanke Sprossen, n: zwischen so vielen Pfeilern (0: keine).
 */
function halle(b, x, w, y, h, n) {
  const { F, G } = b;
  const unten = Math.min(3.1, h * 0.55);
  G.rect(x, y, 0.03, w, unten, GLAS, { g: [1.1, 0.9], licht: true });
  G.rect(x, y + unten, 0.03, w, h - unten, GLAS, { g: [1.1, 0.85] });
  F.box(x, y + unten - 0.14, 0.07, w, 0.28, 0.14, STAHL, { skip: 'k' });
  if (b.lod) return;
  const m = Math.max(3, Math.round(w / 1.7));
  for (let i = 1; i < m; i++) if (!n || (i * n) % m) G.rect(x - w / 2 + (w * i) / m, y, 0.05, 0.12, h, STAHL);
}

/** Je Seite des Grundrisses pts, die länger als 4 m ist: fn(Länge, Seitenwand?) im Bild der Wand (z = 0, schaut nach außen). */
function seiten(b, pts, fn) {
  const p = outward(pts);
  p.forEach((a, i) => {
    const q = p[(i + 1) % p.length];
    const [dx, dz] = [q[0] - a[0], q[1] - a[1]];
    const L = Math.hypot(dx, dz);
    if (L >= 4) b.at((a[0] + q[0]) / 2, 0, (a[1] + q[1]) / 2, Math.atan2(dz, -dx), () => fn(L, Math.abs(dx) < 0.01));
  });
}

/**
 * Pfeiler vor der Fassade, vom Sockel bis zum Dach: Breite pb, Tiefe t, je achse Meter einer, auch an den Ecken. skip: Wo sie
 * über den Sockel hinausstehen, brauchen sie Unterseite und Kopf ('k'). ecke: So weit bleiben sie an den Seitenwänden von den
 * Ecken weg. Wo der Turm so breit ist wie sein Platz, stecken sie im Nachbarhaus. Bis an die Ecke lag ihre Stirn dort in der
 * Ebene seiner Fassade, und ein halber Meter Wand flackerte in beiden Farben
 */
function pfeiler(b, pts, y0, y1, achse, pb, t, P, col, skip = 'kbt', ecke = 0) {
  const f = b.lod ? 2 : 1;
  if (b.lod) t = Math.max(t, 0.08 + GLAS_FERN); // (0,08: So weit steht das Glas vor der Wand)
  seiten(b, pts, (L, seitlich) => {
    const n = Math.max(1, Math.round(L / (achse * f)));
    const l = L - (seitlich ? 2 * ecke : 0);
    for (let i = 0; i <= n; i++) P.box(-l / 2 + (l * i) / n + (i ? (i === n ? -0.5 : 0) : 0.5) * pb * (b.lod ? 1.5 : 1), y0, t / 2, pb * (b.lod ? 1.5 : 1), y1 - y0, t, col, { skip, g: [0.92, 1.05] });
  });
}

/**
 * Fensterbänder rund um pts von y0 bis y1: nah eines je Geschoss (Höhe fh, davon h Glas), fern eines je zwei Geschosse über
 * dieselbe Fläche. Beide tragen dieselben Lichter; bleibt oben ein Geschoss übrig, ist es auch fern ein eigenes Band.
 */
function stockwerke(b, pts, y0, y1, fh, h, glas, o = {}) {
  const ring = grow(pts, o.e ?? 0.08);
  const n = Math.floor((y1 - y0 - h) / fh + 1e-6) + 1;
  for (let k = 0; k < n; k += b.lod ? 2 : 1) {
    const y = y0 + k * fh;
    fensterband(b, ring, y, y + (b.lod && k + 1 < n ? fh + h : h), k >> 1, glas, o);
  }
}

/**
 * Senkrechte Fensterschlitze auf jeder Wand von pts, von y0 bis y1: nah einer je achse Meter, fern einer für zwei, an
 * derselben Stelle und mit denselben Lichtern. An jedem Ende der Wand bleiben mindestens rand Meter frei.
 */
function schlitze(b, pts, y0, y1, achse, rand, glas) {
  const felder = Math.max(1, Math.round((y1 - y0) / 8)); // (so hoch ist ein helles Feld auch bei den Bändern)
  let wand = 0;
  seiten(b, pts, (L) => {
    const paare = Math.floor(((L - 2 * rand) / achse + 1) / 2);
    const nr = 50 * wand++;
    for (let k = 0; k < paare; k++) {
      const x = (k - (paare - 1) / 2) * 2 * achse;
      const an = (f) => b.brennt(nr + k, f);
      for (let f = 0; f < felder;) {
        const von = f;
        do f++;
        while (f < felder && an(f) === an(von));
        const [ya, yb] = [von, f].map((v) => y0 + ((y1 - y0) * v) / felder);
        const o = { licht: an(von), g: [0.95, 1.1], gy: [y0, y1] };
        if (b.lod) b.G.rect(x, ya, 0.08, 1.2 * achse, yb - ya, glas, o);
        else for (const s of [-0.5, 0.5]) b.G.rect(x + s * achse, ya, 0.08, 0.57 * achse, yb - ya, glas, o);
      }
    }
  });
}

/** Fensterraster: ein Band je Geschoss, davor Pfeiler, dazwischen bleiben einzelne Fenster stehen. */
function raster(b, pts, y0, y1, o = {}) {
  const fh = o.fh ?? 3.6;
  stockwerke(b, pts, y0 + fh * 0.22, y1, fh, fh * (o.hoch ?? 0.58), o.glas ?? DUNKEL, { smooth: 2 });
  pfeiler(b, pts, y0, y1, o.achse ?? 3, o.breit ?? 1, o.t ?? 0.3, o.P ?? b.T, o.col ?? WHITE);
}

/** Glashaut: Glas über die ganze Höhe, je Geschoss (fern: je zwei) nur eine schmale Fuge in der Farbe des Turms. */
function glashaut(b, pts, y0, y1, glas, o = {}) {
  const fh = o.fh ?? 3.7;
  stockwerke(b, pts, y0 + 0.3, y1, fh, fh - 0.55, glas, { smooth: o.smooth ?? 2, e: 0.07 });
}

/** Rundum laufende Balkone: je Geschoss eine Platte mit Brüstung, t vor der Wand (fern jedes zweite Geschoss). */
function balkone(b, pts, y0, y1, fh, t, bruestung, o = {}) {
  const f = b.lod ? 2 : 1;
  const ring = grow(pts, t);
  for (let y = y0, k = 0; y + fh * f <= y1 + 0.1; y += fh * f, k++) {
    const col = Array.isArray(bruestung) ? bruestung[k % bruestung.length] : bruestung;
    prism(b.F, ring, y - 0.12, y + (b.lod ? 1.7 : 1), col, { smooth: o.smooth ?? 0.7, bottom: !b.lod, top: false, g: [0.86, 1.05] });
    if (!b.lod) prism(b.F, grow(pts, t - 0.08), y + 0.06, y + 0.08, 0xb9b4ab, { smooth: 2 });
  }
}

/** Technik auf dem Dach: Kästen [x, z, w, h, d] auf der Höhe y, dazu eine Attika um pts. */
function dach(b, pts, y, kaesten, col = BETON) {
  prism(b.F, grow(pts, 0.12), y - 0.1, y + 0.9, col, { smooth: 0.7, bottom: !b.lod });
  for (const [x, z, w, h, d] of kaesten) b.F.box(x, y + 0.9, z, w, h, d, mix(col, STAHL, 0.18), { skip: 'b', g: [0.86, 1.04] });
}

/** Rotes Licht für die Flieger, wie an jedem Hochhaus ab hundert Metern. */
function flugfeuer(b, liste) {
  for (const [x, y, z] of liste) b.G.box(x, y, z, 0.7, 0.7, 0.7, 0xff4a36, { licht: true });
}

/** Leuchtende Krone: ein Ring aus Licht rund um pts von y0 bis y1. */
const lichtring = (b, pts, y0, y1, col = LICHT, o = {}) => fensterband(b, grow(pts, 0.09), y0, y1, 0, col, { licht: true, smooth: 0.7, ...o });

// --- Die Türme -----------------------------------------------------------------------------------------------------
// Jeder baut mit der Mitte der Vorderkante im Ursprung und schaut nach +z; w × d ist sein Grundstück, h seine Höhe.

export const HOCHHAEUSER = {
  /** Bankturm aus hellem Stein: schmale Fensterschlitze von unten bis oben, gestufte Krone mit Lichtband, Mast. */
  hochBank: {
    tints: [FASSADE.sand, FASSADE.rosenstein, FASSADE.nebel, FASSADE.kalk],
    bau(b) {
      const H = 138;
      sockel(b, 32, 30, 11, { col: FASSADE.muschel });
      const cz = -17;
      const schaft = rrect(24, 22, 1.7, 2, 0, cz);
      prism(b.T, schaft, 11, H, WHITE, { smooth: 0.7, g: [0.9, 1.05] });
      schlitze(b, chamfer(24, 22, 0, 0, cz), 14, H - 5, 3.3, 2.6, DUNKEL);
      const k1 = rrect(19, 17, 2, 2, 0, cz);
      prism(b.T, k1, H, H + 7, WHITE, { smooth: 0.7 });
      lichtring(b, k1, H + 1.2, H + 5.8);
      prism(b.T, rrect(13, 11, 1.5, 2, 0, cz), H + 7, H + 12, WHITE, { smooth: 0.7 });
      mast(b, 0, H + 12, cz, 17, 0.55, 0.16);
      flugfeuer(b, [[0, H + 29, cz], [-11, H, cz + 10], [11, H, cz + 10]]);
      return { w: 32, d: 30, h: H + 30 };
    },
  },

  /** Runder Glasturm: ein Zylinder mit hellen Fugen je Geschoss, oben ein schwebender Ring über der Dachterrasse. */
  hochRund: {
    tints: [FASSADE.weiss, FASSADE.frost, FASSADE.creme],
    bau(b) {
      const H = 112;
      const cz = -15;
      const n = b.lod ? 14 : 24;
      sockel(b, 28, 27, 9);
      const rund = circle(11, 16, 0, cz);
      prism(b.T, rund, 9, H, WHITE, { smooth: 0.7, g: [0.92, 1.05] });
      glashaut(b, rund, 9.4, H - 2, GLAS, { smooth: 0.7, fh: 3.7 });
      const innen = circle(8, 16, 0, cz);
      prism(b.F, innen, H, H + 5.5, ALU, { smooth: 0.7 });
      lichtring(b, innen, H + 0.8, H + 4.6);
      prism(b.F, circle(11.8, n, 0, cz), H + 5.5, H + 6.6, ALU, { smooth: 0.7, bottom: true });
      mast(b, 0, H + 6.6, cz, 14, 0.5, 0.15);
      flugfeuer(b, [[0, H + 21, cz]]);
      return { w: 28, d: 27, h: H + 22 };
    },
  },

  /** Steinerner Turm der Achtziger: einzelne Fenster, nach oben zweimal schmaler, darauf eine Pyramide aus Glas. */
  hochStein: {
    tints: [0xc98f78, FASSADE.sandstein, 0xcdb0a0, FASSADE.kiesel],
    bau(b) {
      const cz = -16;
      sockel(b, 30, 29, 10);
      const a = chamfer(24, 23, 2.2, 0, cz);
      const c = chamfer(19.5, 18.5, 2, 0, cz);
      prism(b.T, a, 10, 74, WHITE, { g: [0.9, 1.02] });
      raster(b, a, 11, 73, { achse: 3.4, breit: 1.3 });
      prism(b.T, c, 74, 103, WHITE, { g: [1, 1.05] });
      raster(b, c, 75, 102, { achse: 3.4, breit: 1.3 });
      prism(b.F, grow(a, 0.35), 73, 74.6, STEIN, { bottom: true });
      prism(b.F, grow(c, 0.35), 102, 103.8, STEIN, { bottom: true });
      const p = chamfer(17, 16, 0, 0, cz);
      loft(b.G, [[p, 103.8], [p.map(() => [0, cz]), 121]], GRUENGLAS, { top: false, g: [0.85, 1.2] });
      lichtring(b, chamfer(17.4, 16.4, 0, 0, cz), 103.8, 104.8);
      flugfeuer(b, [[0, 121, cz]]);
      return { w: 30, d: 29, h: 122 };
    },
  },

  /** Wohnturm: runde Ecken, rundum Balkone mit weißen Brüstungen, oben ein bepflanztes Penthouse. */
  hochWohn: {
    tints: [FASSADE.travertin, FASSADE.alu, FASSADE.duene],
    bau(b) {
      const { F } = b;
      const cz = -16;
      const fh = 3.15;
      const oben = 9.5 + 36 * fh;
      sockel(b, 30, 28, 9, { col: FASSADE.travertin });
      const kern = rrect(20, 18, 3.6, 1, 0, cz);
      prism(b.T, kern, 9, oben, WHITE);
      stockwerke(b, kern, 9.5 + 0.3, oben, fh, 2.45, GLAS);
      balkone(b, rrect(20, 18, 3.6, b.lod ? 1 : 2, 0, cz), 9.5 + fh, oben, fh, 1.5, FASSADE.weiss);
      const p = rrect(15, 13, 2.6, 2, 0, cz);
      dach(b, rrect(23, 21, 4.6, b.lod ? 1 : 2, 0, cz), oben, []);
      prism(b.T, p, oben, oben + 6, WHITE, { smooth: 0.7 });
      lichtring(b, p, oben + 1, oben + 4.8);
      prism(F, grow(p, 1.2), oben + 6, oben + 6.6, FASSADE.weiss, { smooth: 0.7, bottom: true });
      for (const [x, z] of [[-8.6, 8], [8.6, 8], [0, 9]]) busch(b, x, oben + 1.7, cz + z, 1.25, x ? CITY.leaf : CITY.leafDark);
      flugfeuer(b, [[0, oben + 6.6, cz]]);
      return { w: 30, d: 28, h: oben + 8 };
    },
  },

  /** Bürohochhaus der Sechziger: breite, flache Scheibe mit durchgehenden Fensterbändern auf einem Sockel mit Läden. */
  hochScheibe: {
    tints: [FASSADE.nebel, FASSADE.creme, FASSADE.alu, FASSADE.travertin],
    laeden: ['travel', 'electro'],
    bau(b, p) {
      const cz = -12;
      const H = 80;
      const schilder = sockel(b, 36, 24, 8.5, { laeden: p.laeden, col: FASSADE.kiesel });
      const s = chamfer(32, 13, 0, 0, cz);
      prism(b.T, s, 8.5, H, WHITE, { g: [0.92, 1.05] });
      stockwerke(b, s, 10.2, H - 1, 3.5, 1.9, DUNKEL, { smooth: 2 });
      // Aluminiumleisten zwischen den Achsen und Treppenhäuser an beiden Enden
      if (!b.lod) seiten(b, s, (L) => { if (L > 20) for (let i = 1; i < 12; i++) b.F.box(-L / 2 + (L * i) / 12, 9, 0.11, 0.16, H - 9, 0.22, ALU, { skip: 'kbt' }); });
      for (const q of [-1, 1]) {
        b.T.box(q * 16.9, 8.5, cz, 2.2, H - 6, 6, WHITE, { skip: 'b', g: [0.84, 0.98] });
        b.at(q * 18, 0, cz, q * Math.PI / 2, () => {
          // Drei durchgehende Fensterbänder. Nah gliedern schmale Riegel das Glas auf jeder Etage.
          // Auch von weitem brennen die Lichter in genau denselben Feldern.
          for (const [von, bis] of [[0, 6], [6, 14], [14, 20]]) {
            const licht = b.brennt(111 + q, von);
            b.G.rect(0, 10.2 + von * 3.5, 0.07, 1.6, (bis - von) * 3.5 - 1.6, DUNKEL, { licht });
          }
          if (b.lod) b.F.rect(0, H + 1.85, 0.26, 6, 0.55, ALU);
          else {
            for (let i = 0; i < 20; i++) b.F.rect(0, 9.03 + i * 3.5, 0.09, i % 2 ? 1.6 : 6, 0.14, ALU);
            for (const x of [-1.32, 1.32]) b.F.rect(x, 8.6, 0.03, 0.1, H - 6.2, ALU);
            b.F.box(0, H + 1.85, 0.13, 6, 0.55, 0.26, ALU, { skip: 'k' });
          }
        });
      }
      dach(b, s, H, [[-6, cz, 12, 3.6, 8], [9, cz, 5, 2.4, 6]]);
      mast(b, 8, H + 3.3, cz, 9, 0.3, 0.1);
      return { w: 36, d: 24, h: H + 14, schilder };
    },
  },

  /** Gestapelte Glaskästen, jeder ein Stück zur Seite gerückt; auf den Vorsprüngen wachsen Bäume. */
  hochKisten: {
    tints: [FASSADE.weiss, FASSADE.nebel, FASSADE.frost],
    bau(b) {
      const { F } = b;
      sockel(b, 32, 28, 8);
      const cz = -15;
      const teile = [[0, 20, 8, 38, GLAS], [3.4, 20, 39.4, 66, HELLGLAS], [-2.8, 19, 67.4, 92, GLAS], [1.4, 17, 93.4, 112, GRUENGLAS]];
      teile.forEach(([x, w, y0, y1, glas], i) => {
        const g = chamfer(w + 2, w, 0, x, cz);
        prism(b.T, g, y0, y1, WHITE, { bottom: i > 0, g: [0.9, 1.05] });
        glashaut(b, g, y0 + 0.9, y1 - 0.9, glas, { fh: 3.65 });
        pfeiler(b, g, y0, y1, 5.4, 0.35, 0.22, b.T, WHITE);
        if (i) prism(F, chamfer(w - 2, w - 3, 0, (x + teile[i - 1][0]) / 2, cz), y0 - 1.5, y0, STAHL, { top: false });
        const v = teile[i + 1];
        if (v) busch(b, x + Math.sign(x - v[0]) * (w / 2 - 0.9), y1 + 1, cz + 7, 1.5, i % 2 ? CITY.leafDark : CITY.leaf);
      });
      dach(b, chamfer(19, 17, 0, 1.4, cz), 112, [[3, cz - 2, 8, 3.4, 8]]);
      flugfeuer(b, [[3, 116.28, cz - 2]]);
      return { w: 32, d: 28, h: 117 };
    },
  },

  /** Schlanker Glasturm mit schräg angeschnittenem Dach, an der hohen Kante läuft ein Lichtstreifen bis nach unten. */
  hochSchraeg: {
    tints: [FASSADE.frost, FASSADE.nebel, FASSADE.weiss],
    bau(b) {
      const cz = -15.5;
      sockel(b, 30, 28, 8.5, { col: FASSADE.zink });
      const g = chamfer(22, 21, 2.6, 0, cz);
      const H = 104;
      prism(b.T, g, 8.5, H, WHITE, { g: [0.9, 1.05] });
      glashaut(b, g, 9.2, H, HELLGLAS);
      const schraeg = (x) => H + 11 + x * 0.95;
      loft(b.G, [[g, H], [g, schraeg]], mix(GLAS, PAL.glass, 0.4), { capCol: ALU, g: [0.95, 1.1] });
      if (!b.lod) pfeiler(b, chamfer(22, 21, 2.6, 0, cz), 8.5, H, 4.2, 0.18, 0.16, b.F, ALU);
      b.G.box(11.05, 9, cz, 0.24, H + 11, 0.9, LICHT, { licht: true, skip: 'bk' });
      flugfeuer(b, [[10.4, H + 21, cz]]);
      return { w: 30, d: 28, h: H + 23 };
    },
  },

  /** Dunkle Scheibe aus Bronze und Glas auf Stützen, streng und gerade. */
  hochStahl: {
    tints: [0x5a5550, FASSADE.stahl, 0x655a4c],
    bau(b) {
      const cz = -15;
      const H = 142;
      sockel(b, 34, 28, 8, { col: FASSADE.beton, hecke: false });
      const g = chamfer(28, 20, 0, 0, cz);
      prism(b.T, g, 8, H, WHITE, { g: [0.9, 1.08] });
      glashaut(b, g, 9, H - 8, BRONZE, { fh: 3.8 });
      pfeiler(b, g, 8, H, 3.5, 0.32, 0.36, b.T, FASSADE.kalk);
      dach(b, g, H, [[0, cz, 14, 3, 10]], 0x4e4a46);
      lichtring(b, g, H - 6.6, H - 1.6, FASSADE.licht);
      mast(b, -6, H + 3.9, cz, 20, 0.5, 0.15);
      mast(b, 6, H + 3.9, cz, 15, 0.5, 0.15);
      flugfeuer(b, [[-6, H + 24, cz], [6, H + 19, cz]]);
      return { w: 34, d: 28, h: H + 25 };
    },
  },

  /** Zwei schlanke Türme mit einer Brücke dazwischen. */
  hochZwilling: {
    tints: [FASSADE.frost, FASSADE.creme, FASSADE.nebel],
    bau(b) {
      sockel(b, 40, 27, 8.5, { col: FASSADE.kalk });
      for (const [x, cz, H, glas] of [[-10.5, -12.5, 118, GLAS], [10.5, -15.5, 106, HELLGLAS]]) {
        const g = rrect(14, 16, 2.2, 1, x, cz);
        prism(b.T, g, 8.5, H, WHITE, { smooth: 0.7, g: [0.9, 1.05] });
        glashaut(b, g, 9.2, H - 4, glas, { smooth: 0.7 });
        lichtring(b, g, H - 3.4, H - 1);
        dach(b, g, H, [[x, cz, 7, 2.6, 8]], ALU);
        flugfeuer(b, [[x, H + 3.5, cz]]);
      }
      for (const y of [58, 84]) {
        b.F.box(0, y, -14, 8, 0.5, 4, ALU);
        b.G.box(0, y + 0.5, -14, 8, 2.6, 3.6, GLAS, { skip: 'tb', licht: true });
        b.F.box(0, y + 3.1, -14, 8, 0.5, 4, ALU);
      }
      return { w: 40, d: 27, h: 122 };
    },
  },

  /** Klinkerturm mit Staffeln und Zinnen, wie sie in den Zwanzigern und wieder ab den Neunzigern gebaut wurden. */
  hochKlinker: {
    tints: [FASSADE.dunkelrot, 0x8a4532, FASSADE.ziegelrot], backstein: true,
    bau(b) {
      const { T, F } = b;
      const cz = -14;
      sockel(b, 28, 26, 11, { col: 0x7f7a72 });
      const stufen = [[24, 20, 11, 62], [18, 16, 62, 80], [12, 11, 80, 92]];
      stufen.forEach(([w, d, y0, y1], i) => {
        const g = chamfer(w, d, 0, 0, cz);
        prism(T, g, y0, y1, WHITE, { g: [0.94, 1.03] });
        raster(b, g, y0 + (i ? 0.6 : 0), y1 - 1, { achse: 2.7, breit: 1.35, t: 0.42, hoch: 0.6 });
        prism(F, grow(g, 0.5), y1 - 0.9, y1 + 0.5, STEIN, { bottom: true });
        for (const s of [-1, 1]) F.box(s * (w / 2 - 0.4), y1 + 0.5, cz + d / 2 - 0.4, 1, 2.2, 1, STEIN, { skip: 'b' });
      });
      const vor = b.lod ? 0.24 : 0; // (das Licht liegt um die Pfeiler, und die stehen fern 12 cm weiter vor)
      lichtring(b, chamfer(12.7 + vor, 11.7 + vor, 0, 0, cz), 80.7, 81.3, 0xffd48a);
      F.box(0, 92.5, cz, 6, 4, 5, KUPFER, { skip: 'b' });
      mast(b, 0, 96.5, cz, 11, 0.35, 0.12);
      return { w: 28, d: 26, h: 108 };
    },
  },

  /** Wohnscheibe mit bunten Balkonen: Hochhaus einer Siedlung aus den Siebzigern. */
  hochBunt: {
    tints: [FASSADE.weiss, FASSADE.sand, FASSADE.creme],
    laeden: ['bakery', 'pharmacy'],
    bau(b, p) {
      const { F } = b;
      const cz = -11;
      const fh = 2.9;
      const H = 7 + 20 * fh;
      const schilder = sockel(b, 34, 20, 6.4, { laeden: p.laeden, col: FASSADE.kiesel, hecke: false });
      const s = chamfer(31, 13, 0, 0, cz);
      prism(b.T, s, 6.4, H, WHITE, { g: [0.92, 1.05] });
      stockwerke(b, s, 7.6, H - 1, fh, 1.45, DUNKEL, { smooth: 2 });
      // Balkone: je Geschoss vier, die Farbe wechselt von Reihe zu Reihe
      const f = b.lod ? 2 : 1;
      const bunt = [0xe5683f, 0xf2b63c, 0x3f8f8a, FASSADE.creme];
      for (let k = 1; k < 20; k += f) for (let i = 0; i < 4; i++) {
        const x = -11.6 + i * 7.75;
        const y = 7 + k * fh;
        F.box(x, y, cz + 6.5 + 0.75, 4.9, 1.05 * f, 1.5, bunt[(i + (k >> 1)) % 4], { skip: b.lod ? 'kbt' : 'k', g: [0.86, 1.05] });
      }
      for (const x of [-15.6, 15.6, 0]) b.T.box(x, 6.4, cz + 6.9, 0.7, H - 5.6, 2.2, WHITE, { skip: x ? 'b' : 'kb', g: [0.86, 1.02] });
      dach(b, s, H, [[-7, cz, 6, 3.4, 6], [7, cz, 6, 3.4, 6]]);
      return { w: 34, d: 20, h: H + 4.5, schilder };
    },
  },

  /** Hotelturm am Meer: geschwungene weiße Balkonplatten, viel Glas, oben eine Bar unter einem runden Dach. */
  hochHotel: {
    tints: [FASSADE.weiss, 0xeef3f3, FASSADE.creme],
    bau(b) {
      const { F, G } = b;
      const cz = -14;
      const fh = 3.1;
      const H = 9 + 25 * fh;
      sockel(b, 34, 26, 8, { col: FASSADE.weiss });
      const welle = (t) => {
        const n = 8;
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const x = -14 + (28 * i) / n;
          pts.push([x, cz + 6.5 + t + Math.cos((x / 14) * Math.PI) * 1.8]);
        }
        return [...pts, [14, cz - 7], [-14, cz - 7]];
      };
      prism(b.T, welle(0), 8, H, WHITE, { smooth: 0.7 });
      stockwerke(b, welle(0), 9.3, H, fh, 2.3, GLAS, { smooth: 0.7 });
      balkone(b, welle(0), 9 + fh, H, fh, 1.35, 0xfbf8f0);
      dach(b, welle(0.4), H, []);
      F.cyl(0, H + 0.9, cz, 6, 6, 3.4, FASSADE.weiss, { seg: 12, top: false });
      G.lathe(0, H + 1.4, cz, [[6.08, 0], [6.08, 2.2]], LICHT, { seg: 12, top: false, licht: true });
      F.cyl(0, H + 4.3, cz, 7.6, 7.2, 0.5, 0xfbf8f0, { seg: b.lod ? 10 : 16, bottom: true });
      flugfeuer(b, [[0, H + 4.8, cz]]);
      return { w: 34, d: 26, h: H + 6 };
    },
  },

  /** Wolkenkratzer im Art déco: gewaltiger Fuß bis an die Straße, zwei Absätze, senkrechte Streifen, Spitze aus Stahl. */
  hochDeco: {
    tints: [FASSADE.travertin, FASSADE.rosenstein, FASSADE.duene],
    laeden: ['bank', 'cafe'],
    bau(b, p) {
      const { T, F } = b;
      const cz = -17;
      // (sims: Vor der Ecke steht ein Pfeiler. Das Ende des Gesimses sah daneben aus wie ein Klotz am Nachbarhaus. Aus der Ferne
      // endet es in der Wand: Einen Zentimeter davor flimmerten beide)
      const schilder = sockel(b, 38, 34, 9, { laeden: p.laeden, col: FASSADE.rosenstein, hecke: false, sims: b.lod ? -0.1 : 0.02 });
      const teile = [[38, 34, 9, 38], [29, 26, 38, 118], [22, 19, 118, 146], [14, 12, 146, 160]];
      for (const [w, d, y0, y1] of teile) {
        // (die Pfeiler des Fußes stehen über den Sockel hinaus, die oberen fußen im Absatz darunter)
        const g = chamfer(w, d, 0, 0, cz);
        prism(T, g, y0, y1, WHITE, { g: [0.92, 1.04] });
        schlitze(b, g, y0 + 1.2, y1 - 2.4, 2.8, 1.9, DUNKEL);
        pfeiler(b, g, y0 - 0.6, y1 + 1, w > 30 ? 9.5 : w / 3, 1.5, 0.5, T, WHITE, w > 30 ? 'k' : 'kb', w > 30 ? 0.4 : 0);
        prism(F, grow(g, 0.34), y1 - 1, y1 + 0.3, STEIN, { bottom: true }); // (nicht 0,3: So weit steht das Dach des Nachbarn vor)
      }
      // Krone: Lichtband, darüber die Spitze in drei Stufen
      lichtring(b, chamfer(14.7, 12.7, 0, 0, cz), 160.3, 161.5);
      for (const [r, y0, y1] of [[5, 160.3, 168], [3.4, 168, 174], [2, 174, 180]]) F.cyl(0, y0, cz, r, r * 0.82, y1 - y0, ALU, { seg: b.lod ? 4 : 8, top: !b.lod });
      mast(b, 0, 180, cz, 24, 0.7, 0.15);
      flugfeuer(b, [[0, 204, cz]]);
      return { w: 38, d: 34, h: 206, schilder };
    },
  },

  /** Backsteinriese mit grüner Kupferpyramide und vier Ecktürmchen. */
  hochKupfer: {
    tints: [FASSADE.ziegel, 0xc9a878, FASSADE.ziegelrot], backstein: true,
    laeden: ['ice', 'pharmacy'],
    bau(b, p) {
      const { T, F } = b;
      const cz = -15;
      const schilder = sockel(b, 32, 30, 10, { laeden: p.laeden, col: STEIN, hecke: false });
      const g = chamfer(28, 26, 0, 0, cz);
      const c = chamfer(21, 19, 0, 0, cz);
      prism(T, g, 10, 72, WHITE, { g: [0.94, 1.03] });
      raster(b, g, 11, 71, { achse: 3.1, breit: 1.5, hoch: 0.56 });
      prism(F, grow(g, 0.6), 70.6, 72.4, STEIN, { bottom: true });
      prism(T, c, 72, 108, WHITE, { g: [0.98, 1.04] });
      raster(b, c, 73, 106, { achse: 3, breit: 1.5, hoch: 0.56 });
      prism(F, grow(c, 0.7), 106.4, 108.4, STEIN, { bottom: true });
      lichtring(b, chamfer(20.6, 18.6, 0, 0, cz), 108.4, 109.4, 0xffd48a);
      spire(F, chamfer(19.5, 17.5, 0, 0, cz), 109.2, 132, KUPFER, { az: cz, g: [0.86, 1.1] });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        F.box(sx * 9.4, 108.4, cz + sz * 8.4, 2, 4, 2, STEIN, { skip: 'b' });
        spire(F, chamfer(2.4, 2.4, 0, sx * 9.4, cz + sz * 8.4), 112.4, 117, KUPFER, { ax: sx * 9.4, az: cz + sz * 8.4, bottom: !b.lod });
      }
      mast(b, 0, 131, cz, 10, 0.4, 0.12);
      flugfeuer(b, [[0, 141, cz]]);
      return { w: 32, d: 30, h: 143, schilder };
    },
  },

  /** Die Nadel: 230 m hoch, 13 m breit, ein Gitter aus weißem Beton mit großen quadratischen Fenstern. */
  hochNadel: {
    tints: [FASSADE.weiss, FASSADE.nebel],
    bau(b) {
      const cz = -12;
      const H = 228;
      sockel(b, 24, 24, 9, { col: FASSADE.kiesel });
      const g = chamfer(13.5, 13.5, 0, 0, cz);
      prism(b.T, g, 9, H, WHITE, { g: [0.9, 1.04] });
      raster(b, g, 10, H - 1, { fh: 4.6, hoch: 0.68, achse: 2.25, breit: 0.75, t: 0.35, glas: GLAS });
      dach(b, g, H, [[0, cz, 6, 2.4, 6]], FASSADE.nebel);
      flugfeuer(b, [[-5.5, H + 0.9, cz + 5.5], [5.5, H + 0.9, cz + 5.5]]);
      return { w: 24, d: 24, h: H + 4 };
    },
  },

  /** Büroturm in Tokio: runde Ecken, zwei Leuchtbänder von oben bis unten, auf dem Dach ein rot-weißer Funkmast. */
  hochTokio: {
    tints: [FASSADE.frost, FASSADE.kiesel, FASSADE.alu],
    laeden: ['doner', 'electro'],
    bau(b, p) {
      const { F, G } = b;
      const cz = -13;
      const H = 96;
      const schilder = sockel(b, 27, 24, 9, { laeden: p.laeden, col: FASSADE.alu, hecke: false });
      const g = rrect(22, 19, 4.5, 3, 0, cz);
      prism(b.T, g, 9, H, WHITE, { smooth: 0.7, g: [0.92, 1.05] });
      stockwerke(b, g, 10, H - 3, 3.6, 2.1, GLAS, { smooth: 0.7 });
      // Leuchtband: Kästen in wechselnden Farben, links und rechts am Ende der geraden Vorderwand
      const bunt = [0xff5a4a, 0xffc23c, 0x3fb0e0, FASSADE.weiss, 0x6ccf7a, 0xe57fc0];
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) G.box(s * 5.5, 14 + i * 7.6, cz + 9.95, 1.9, 6.6, 0.9, bunt[(i * 5 + (s > 0 ? 2 : 0)) % 6], { skip: 'k', licht: true, glas: i % 8, g: [0.92, 1.08] });
      dach(b, g, H, [[0, cz - 2, 10, 3.4, 8]], ALU);
      // Funkmast, abwechselnd rot und weiß
      for (let i = 0; i < 6; i++) F.cyl(0, H + 4.3 + i * 4, cz - 2, 1.5 - i * 0.22, 1.28 - i * 0.22, 4, i % 2 ? FASSADE.weiss : 0xe2492f, { seg: 4, top: false });
      flugfeuer(b, [[0, H + 28.3, cz - 2], [-9, H + 0.9, cz + 7], [9, H + 0.9, cz + 7]]);
      return { w: 27, d: 24, h: H + 30, schilder };
    },
  },
};

/** Alle Hochhäuser als Bausteine, für town.js. */
export const HOCHHAUS_DEFS = {};
for (const [name, p] of Object.entries(HOCHHAEUSER)) {
  // Das Kit übernimmt den Baustoff in Nah- und Fernform aus dem Ergebnis von make.
  HOCHHAUS_DEFS[name] = {
    kind: 'city', tints: p.tints, far: true, fade: 3,
    make: (b) => ({ ...p.bau(b, p), material: true, backstein: p.backstein ?? false }),
  };
}
