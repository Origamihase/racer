// Ed Debbie’s, das Lokal an der Parklücke von Chicago (Wunsch des Eigentümers, 28.12.2026: „In Chicago muss der Parkplatz für
// Ed Debevic’s sein. … Es wird kein Mitleidskauf, sonder ein Besuch der besonderen Art.“). Am 17.07.2024 war Adam dort
// (youtu.be/MZrSvK8ITH8). Den Namen hier haben wir uns ausgedacht (siehe data-eddebevics.js), das Personal ist mit Absicht unfreundlich. Was dort passiert, spielt game/eddebevics.js.
//
// Vorbild ist das Lokal, in dem er saß: 159 E Ohio Street, das Erdgeschoss eines höheren Hauses (offen seit 2021), nicht der
// alte Bau in der Wells Street. Im Ort steht es vor dem Bürohaus, neben der Parklücke. Was woher kommt, steht in
// plan/ORTE.md. Von den Fotos und aus dem Video:
// - außen: Fensterfront in Alurahmen über einem dunklen Sockel, darüber ein Band aus Milchglas, das lila leuchtet; die rote
//   Fahne mit weißen Buchstaben quer zum Gehweg; das rote Warnschild, das gelbe mit der Legende neben der Glastür; Neon oben
//   in den Fenstern („MALTS“, ein gelber Pfeil mit Glühbirnen)
// - innen: Boden im Schachbrett, blau-weiß gestreifte Bänke an weißen Tischen, rote Stühle, die Theke mit roten Hockern,
//   rosa Decke mit rotem Feld und Discokugel, weiße Kugellampen; an den Wänden „Eat & Get Out“ in Neon auf Türkis, der
//   Schriftzug mit der Fliege vor Rautenblech, „EAT AT ED’S“ auf Gelb und das Wandbild „EAT DRINK LEAVE“
// Die Hülle ist ein Baustein des Orts (platzladen-plan.js stellt ihn auf). Innenraum, Schrift und Personal kommen aus
// world/xxl/eddebevics.js: Sie leuchten, tanzen und spielen beim Besuch mit.
import { PAL, mix } from './citycore.js';
import { leuchtschrift, zeilenbreite } from './leuchtschrift.js';
import { frei } from './stil.js';

const TAU = Math.PI * 2;

/**
 * Maße (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen, die linke
 * Seite zur Straße und zur Parklücke. bruest … fenster: die Scheibe, band: Oberkante des Milchglases, decke: innen, dach.
 */
export const ED = {
  w: 14.4, d: 6.6, wand: 0.16, boden: 0.09, bruest: 0.56, fenster: 2.75, band: 3.35, decke: 3.86, dach: 4.36,
  // Sitzecken an der Front: Mitte der Tische; in der ersten, gleich am Eckfenster zur Parklücke, sitzt Adam
  tische: [-5.65, -3.15, -0.65], tisch: { w: 0.72, z0: 1.74, z1: 3.1, h: 0.76 }, bank: { sitz: 0.47, tief: 0.56, lehne: 1.16 },
  tuer: { x: 1.95, w: 1.5 },
  theke: { x0: -0.7, x1: 5.9, z: -1.62, d: 0.66, h: 1.06 },
  kugel: [-1.55, 3.22, -0.1],
  // die Fahne: quer zur Straße, über dem Gehweg
  fahne: { x: -8.02, z: 2.55, w: 1.3, y0: 3.05, y1: 8.55, dick: 0.36 },
};

export const ED_FARBEN = frei({
  alu: 0xb9bec4, sockel: 0x4d5158, blende: 0x5d6169, lila: 0xb48cf0, rot: 0xd8262c, gelb: 0xffd12e, tuerkis: 0x35b6b0, rosa: 0xf29cb8,
  blau: 0x2f6fc4, weiss: 0xfbf8f0, schwarz: 0x26282d, neonRot: 0xff4a3c, neonGelb: 0xffe25a, neonTuerkis: 0x52f0e2, neonWeiss: 0xfff6e4,
  neonOrange: 0xff9a3a, chrom: 0xc9d1d8, ketchup: 0xc8231e, warm: 0xffe9b8,
});
const C = ED_FARBEN;
const H = ED.w / 2;
const T = ED.d / 2;

// --- Hülle -----------------------------------------------------------------------------------------------------------
/** Pfosten der Front und der Straßenseite (Mitten); dazwischen Scheiben ohne Glas: Man sieht hinein und hinaus. */
const FRONT = [-H + 0.08, -4.4, -1.9, 0.62, 1.12, 2.78, 4.42, H - 0.08];
const SEITE = [T - 0.08, 0.62, -1.5];

function fensterfront(b, x0, x1, unten = ED.bruest) {
  const { F } = b;
  const m = (x0 + x1) / 2;
  const w = x1 - x0;
  F.box(m, ED.fenster - 0.05, 0, w, 0.1, 0.14, C.alu);
  if (unten > 0.2) {
    F.box(m, 0, 0, w, unten - 0.05, ED.wand, C.sockel, { skip: 'b' });
    F.box(m, unten - 0.05, 0.03, w, 0.05, ED.wand + 0.1, C.alu);
  }
  if (b.lod) b.G.rect(m, unten, 0.02, w, ED.fenster - unten - 0.05, 0xf0d9b0, { licht: true, k: 0.9 });
}

/** Milchglas: Reihen aus quadratischen Glasbausteinen, von hinten lila beleuchtet. */
function milchglas(b, x0, x1) {
  const { L, F } = b;
  const w = x1 - x0;
  if (b.lod) return void L.rect((x0 + x1) / 2, ED.fenster + 0.05, 0.06, w, 0.55, C.lila, { flat: true, k: 0.8 });
  const n = Math.round(w / 0.29);
  const s = w / n;
  F.box((x0 + x1) / 2, ED.fenster + 0.05, 0, w, 0.55, 0.1, mix(C.lila, C.schwarz, 0.45), { skip: 'tb' });
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < 2; r++) {
      // (jeder Stein etwas anders hell, unten heller: Die Röhre liegt am Fuß des Bands)
      L.rect(x0 + (i + 0.5) * s, ED.fenster + 0.065 + r * 0.268, 0.058, s - 0.03, 0.25, C.lila, { flat: true, k: (r ? 0.68 : 0.86) + 0.05 * ((i * 7 + r * 3) % 4) });
    }
  }
}

function huelle(b) {
  const { F } = b;
  const near = !b.lod;
  const { w, d, wand } = ED;
  // Boden und Stufe; das Schachbrett liegt darauf (drinnen). Ein Stück hinter den Wänden, sonst flimmert ihr Fuß
  F.box(0, 0, 0, w - 0.06, ED.boden - 0.012, d - 0.06, PAL.concrete, { skip: 'b' });
  // Front: Fenster, zwischen dem dritten und vierten ein geschlossenes Feld (die Legende), die Tür, eins mit dem Warnschild
  b.at(0, 0, T - wand / 2, 0, () => {
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [6, 7]]) fensterfront(b, FRONT[i], FRONT[j]);
    for (const [i, j] of [[3, 4], [5, 6]]) F.box((FRONT[i] + FRONT[j]) / 2, 0, 0, FRONT[j] - FRONT[i], ED.fenster + 0.05, wand, C.sockel, { skip: 'b' });
    for (const x of FRONT) F.box(x, 0, 0, 0.12, ED.fenster + 0.05, wand + 0.06, C.alu, { skip: 'b' });
    milchglas(b, -H + 0.02, H - 0.02);
    // Glastür mit Alurahmen, Griffstange; ein Flügel steht offen
    F.box(ED.tuer.x, 2.24, 0, ED.tuer.w + 0.16, 0.12, 0.16, C.alu);
    if (near) {
      for (const [x, ry, s] of [[FRONT[4] + 0.06, -0.02, 1], [FRONT[5] - 0.06, 1.12, -1]]) {
        b.at(x, 0, 0, ry, () => {
          const m = s * 0.38;
          for (const q of [0.03, 0.73]) F.box(s * q, ED.boden, 0, 0.06, 2.13, 0.05, C.alu);
          for (const y of [ED.boden, 2.12]) F.box(m, y, 0, 0.7, 0.1, 0.05, C.alu);
          F.rod([s * 0.64, 0.85, 0.07], [s * 0.64, 1.45, 0.07], 0.018, C.chrom, { seg: 6, caps: true });
        });
      }
    }
  });
  // Straßenseite: das Eckfenster an Adams Tisch, eins daneben, hinten geschlossen
  // (gedreht zeigt +x hier nach vorn: Die Mitten sind die z des Lokals)
  b.at(-H + wand / 2, 0, 0, -Math.PI / 2, () => {
    fensterfront(b, SEITE[1], SEITE[0]);
    fensterfront(b, SEITE[2], SEITE[1]);
    F.box((SEITE[2] - T) / 2, 0, 0, T + SEITE[2], ED.fenster + 0.05, wand, C.sockel, { skip: 'b' });
    for (const z of SEITE) F.box(z, 0, 0, 0.12, ED.fenster + 0.05, wand + 0.06, C.alu, { skip: 'b' });
    milchglas(b, -T + 0.02, T - 0.02);
  });
  // rechts und hinten geschlossen
  F.box(H - wand / 2, 0, -wand / 2, wand, ED.band, d - wand, C.blende, { skip: 'b' });
  F.box(0, 0, -T + wand / 2, w - 0.01, ED.band, wand, C.blende, { skip: 'b' });
  // Blende, Attika, Dach
  // (über der Decke massiv, darunter nur ein Rand: Drinnen reicht der Blick bis zur Decke)
  const zu = ED.decke + 0.03;
  // (mit Unterseite: Solange der Innenraum noch fehlt, sähe man sonst durch die Fenster hinauf in den Himmel)
  F.box(0, zu, 0, w, ED.dach - zu, d, C.blende, { skip: 't' });
  for (const s of [-1, 1]) {
    F.box(0, ED.band, s * (T - wand / 2), w, zu - ED.band, wand, C.blende, { skip: 't' });
    F.box(s * (H - wand / 2), ED.band, 0, wand, zu - ED.band, d - 2 * wand, C.blende, { skip: 'tfk' });
  }
  F.box(0, ED.dach, T - 0.09, w + 0.12, 0.1, 0.3, C.alu);
  F.box(0, ED.dach, -T + 0.09, w + 0.12, 0.1, 0.3, C.alu);
  for (const s of [-1, 1]) F.box(s * (H - 0.09), ED.dach, 0, 0.3, 0.1, d - 0.12, C.alu, { skip: 'fk' });
  F.box(0, ED.dach - 0.12, 0, w - 0.4, 0.08, d - 0.4, mix(PAL.concrete, PAL.darkMetal, 0.35), { skip: 'b' });
  if (near) {
    // Lüftung auf dem Dach
    F.rbox(3.6, ED.dach - 0.05, -1.3, 1.7, 0.85, 1.2, 0.08, PAL.steel, { seg: 2 });
    F.cyl(3.6, ED.dach + 0.8, -1.3, 0.42, 0.42, 0.1, PAL.darkMetal, { seg: 14 });
    F.box(-3.4, ED.dach - 0.05, -1.9, 1.1, 0.5, 0.9, PAL.steel, { skip: 'b' });
  }
  fahne(b);
  if (near) {
    // Neon oben in den Fenstern: Es hängt an dünnen Stangen am Rahmen
    b.at(0, 0, T - wand - 0.05, 0, () => {
      const haengt = (x, y) => F.rod([x, y, -0.02], [x, ED.fenster, 0.08], 0.011, PAL.darkMetal, { seg: 5 });
      const [x, y, h] = [-0.65, 2.26, 0.32];
      const halb = zeilenbreite('MALTS', h) / 2;
      leuchtschrift(b, 'MALTS', x, y, 0, h, C.neonWeiss, { dick: 0.06 });
      F.rod([x - halb - 0.03, y + h + 0.02, -0.02], [x + halb + 0.03, y + h + 0.02, -0.02], 0.013, PAL.darkMetal, { seg: 5, caps: true });
      for (const s of [-1, 1]) haengt(x + s * halb * 0.8, y + h + 0.01);
      pfeil(b, 5.85, 2.2);
      for (const q of [-0.3, 0.72]) haengt(5.85 + q, 2.32);
    });
  }
  return { w, d, h: ED.fahne.y1 + 0.2, zeichenX: ED.fahne.x, zeichenZ: ED.fahne.z + ED.fahne.dick / 2, steht: { breit: w, tief: d, rand: 0.6 }, regendach: { halb: H, hinten: -T, vorn: T, h: ED.dach }, fleck: [w + 0.4, d + 0.4] };
}

/** Der gelbe Pfeil mit Glühbirnen im Fenster rechts: Er zeigt zur Tür. */
function pfeil(b, x, y) {
  const { L } = b;
  const P = [[-0.95, 0], [-0.45, 0.32], [-0.45, 0.15], [0.9, 0.15], [0.9, -0.15], [-0.45, -0.15], [-0.45, -0.32]];
  L.extrude(P.map(([px, py]) => [x + px, y + py]).reverse(), -0.06, 0, C.gelb, { flat: true, k: 0.82 });
  for (let i = 0; i < P.length; i++) {
    const [p, q] = [P[i], P[(i + 1) % P.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.round(l / 0.17));
    for (let k = 0; k < n; k++) L.ball(x + (p[0] + ((q[0] - p[0]) * k) / n) * 0.9, y + (p[1] + ((q[1] - p[1]) * k) / n) * 0.82, 0.02, 0.026, C.neonWeiss, { ws: 6, hs: 4 });
  }
}

/** Die rote Fahne quer zum Gehweg: weißer Rand, Glühbirnen an den Kanten, gehalten von einem Mast am Eck. Schrift: xxl/eddebevics.js. */
function fahne(b) {
  const { F, L } = b;
  const A = ED.fahne;
  const h = A.y1 - A.y0;
  F.rbox(A.x, A.y0, A.z, A.w, h, A.dick, 0.1, C.rot, { seg: b.lod ? 1 : 3, bottom: true });
  const mx = -H + 0.12;
  F.cyl(mx, ED.dach, A.z, 0.09, 0.08, A.y1 - ED.dach - 0.35, PAL.darkMetal, { seg: b.lod ? 5 : 9 });
  for (const y of [3.7, 5.6, 7.7]) F.box((mx + A.x + A.w / 2) / 2, y, A.z, mx - A.x - A.w / 2 + 0.1, 0.1, 0.1, PAL.darkMetal);
  if (b.lod) return;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++) L.ball(A.x + s * (A.w / 2 + 0.015), A.y0 + 0.22 + (i * (h - 0.44)) / 16, A.z, 0.045, C.warm, { ws: 7, hs: 5 });
  }
}

// --- Drinnen -----------------------------------------------------------------------------------------------------------
/** Eine Bank mit Lehne: s 1, die Lehne links (−x), man sitzt nach +x; −1 andersherum. x: Vorderkante des Sitzes. */
function bank(b, x, s, doppelt = false) {
  const { F } = b;
  const { z0, z1 } = ED.tisch;
  const B = ED.bank;
  const y = ED.boden;
  const zm = (z0 + z1) / 2;
  const l = z1 - z0;
  F.box(x - (s * B.tief) / 2, y, zm, B.tief - 0.06, 0.3, l - 0.02, C.schwarz, { skip: 'b' });
  F.rbox(x - (s * B.tief) / 2, y + 0.3, zm, B.tief, B.sitz - 0.3, l, 0.06, C.blau, { seg: 2 });
  // (Rücken: Mitte 9 cm dick, zwei Bänke teilen ihn sich)
  const rx = x - s * (B.tief + (doppelt ? 0.1 : 0.06));
  F.rbox(rx, y, zm, doppelt ? 0.2 : 0.16, B.lehne, l + 0.03, 0.05, C.schwarz, { seg: 2 });
  // Polster in Streifen: blau, weiß, blau
  const seiten = doppelt ? [s, -s] : [s];
  for (const r of seiten) {
    b.at(rx + r * (doppelt ? 0.1 : 0.08), y, zm, (r * Math.PI) / 2, () => {
      for (const q of [-1, 1]) F.rbox(q * l * 0.335, B.sitz - 0.02, 0.03, l * 0.3, B.lehne - B.sitz - 0.06, 0.09, 0.03, C.blau, { seg: 2, bottom: true });
      F.rbox(0, B.sitz - 0.02, 0.032, l * 0.36, B.lehne - B.sitz - 0.06, 0.1, 0.03, C.weiss, { seg: 2, bottom: true });
    });
  }
  // auf dem Sitz ein weißer Streifen
  F.rbox(x - (s * B.tief) / 2, y + B.sitz - 0.03, zm, B.tief - 0.02, 0.045, l * 0.34, 0.04, C.weiss, { seg: 2 });
}

/** Tisch einer Sitzecke: weiße Platte mit Chromkante, Säule, darauf Serviettenspender, Ketchup, Salz. leer: Platz für Adams Essen. */
function tisch(b, x, leer) {
  const { F } = b;
  const { w, z0, z1, h } = ED.tisch;
  const zm = (z0 + z1) / 2;
  const y = ED.boden;
  F.cyl(x, y, zm, 0.24, 0.22, 0.04, C.chrom, { seg: 14 });
  F.cyl(x, y, zm, 0.045, 0.045, h - 0.05, C.chrom, { seg: 10, top: false });
  F.rbox(x, y + h - 0.05, zm, w + 0.02, 0.05, z1 - z0 + 0.01, 0.09, C.chrom, { seg: 3, bottom: true });
  F.rbox(x, y + h - 0.004, zm, w - 0.02, 0.01, z1 - z0 - 0.03, 0.08, C.weiss, { seg: 3 });
  b.at(x, y + h, z1 - 0.17, 0, () => {
    F.rbox(-0.12, 0, 0, 0.13, 0.15, 0.1, 0.02, C.chrom, { seg: 2 });
    F.box(-0.12, 0.03, -0.052, 0.09, 0.09, 0.004, C.weiss);
    ketchup(b, 0.06, 0, 0);
    F.lathe(0.17, 0, 0.02, [[0.028, 0], [0.022, 0.07], [0.024, 0.09], [0, 0.1]], [C.weiss, C.chrom, C.chrom], { seg: 9 });
  });
  if (!leer) {
    F.lathe(x - 0.16, y + h, zm - 0.2, [[0.034, 0], [0.045, 0.13], [0.04, 0.13], [0.03, 0.02], [0, 0.02]], mix(C.weiss, C.tuerkis, 0.35), { seg: 10 });
    F.cyl(x + 0.14, y + h, zm - 0.12, 0.13, 0.14, 0.02, C.weiss, { seg: 14 });
  }
}
/** Rote Ketchupflasche mit spitzer Tülle. */
export function ketchup(b, x, y, z) {
  b.F.lathe(x, y, z, [[0.034, 0], [0.036, 0.02], [0.036, 0.12], [0.02, 0.15], [0.02, 0.165], [0.014, 0.168], [0.004, 0.22], [0, 0.222]], C.ketchup, { seg: 12 });
}

/** Roter Stuhl mit Chrombeinen, er schaut nach +z. */
function stuhl(b, x, z, ry) {
  const { F } = b;
  b.at(x, ED.boden, z, ry, () => {
    F.rbox(0, 0.44, 0, 0.42, 0.06, 0.42, 0.08, C.rot, { seg: 3, bottom: true });
    b.xf([0, 0.86, -0.2], [-0.12, 0, 0], 1, () => F.rbox(0, -0.15, 0, 0.42, 0.32, 0.05, 0.02, C.rot, { seg: 2, bottom: true }));
    for (const s of [-1, 1]) {
      F.rod([s * 0.17, 0, 0.18], [s * 0.17, 0.44, 0.16], 0.014, C.chrom, { seg: 6 });
      F.rod([s * 0.19, 0, -0.22], [s * 0.18, 0.98, -0.21], 0.014, C.chrom, { seg: 6, caps: 'end' });
    }
  });
}

/** Theke: weiße Platte mit Chromkante, vorn weiße Kacheln mit einer Reihe in Rot und Türkis, davor die roten Hocker. */
function theke(b) {
  const { F } = b;
  const { x0, x1, z, d, h } = ED.theke;
  const m = (x0 + x1) / 2;
  const w = x1 - x0;
  const y = ED.boden;
  F.box(m, y, z, w, h - 0.06, d - 0.16, C.weiss, { skip: 'b' });
  F.box(m, y, z + d / 2 - 0.07, w + 0.002, 0.12, 0.02, C.schwarz, { skip: 'b' });
  F.rbox(m, y + h - 0.06, z, w + 0.16, 0.05, d + 0.1, 0.06, C.chrom, { seg: 2, bottom: true });
  F.rbox(m, y + h - 0.012, z, w + 0.13, 0.014, d + 0.07, 0.05, C.weiss, { seg: 2 });
  // Kacheln
  const n = Math.round(w / 0.2);
  const s = w / n;
  for (let i = 0; i < n; i++) for (let r = 0; r < 4; r++) {
    const farbe = r === 2 ? [C.rot, C.weiss, C.tuerkis, C.weiss][i % 4] : C.weiss;
    F.rect(x0 + (i + 0.5) * s, y + 0.15 + r * 0.205, z + d / 2 - 0.066, s - 0.012, 0.193, farbe, { k: 0.95 + 0.03 * ((i * 3 + r * 5) % 3) });
  }
  // Hocker
  for (let i = 0; i < 8; i++) {
    const x = x0 + 0.55 + i * 0.79;
    F.cyl(x, y, z + 0.86, 0.19, 0.16, 0.03, C.chrom, { seg: 14 });
    F.cyl(x, y, z + 0.86, 0.035, 0.035, 0.66, C.chrom, { seg: 8, top: false });
    F.torus(x, y + 0.24, z + 0.86, 0.15, 0.012, C.chrom, { seg: 14, tube: 5 });
    F.lathe(x, y + 0.66, z + 0.86, [[0.17, 0], [0.18, 0.03], [0.18, 0.06], [0.165, 0.1], [0, 0.115]], [C.chrom, C.chrom, C.rot, C.rot], { seg: 16, bottom: true });
  }
  // auf der Theke: Kuchenglocke, Strohhalme, Shake-Becher
  b.at(x1 - 0.7, y + h, z - 0.05, 0, () => {
    F.lathe(0, 0, 0, [[0.09, 0], [0.03, 0.03], [0.03, 0.1], [0.19, 0.12], [0.19, 0.14], [0, 0.14]], C.chrom, { seg: 16 });
    F.lathe(0, 0.14, 0, [[0.13, 0], [0.13, 0.09], [0, 0.1]], [0x7a4a2c, C.weiss], { seg: 16 });
  });
  for (let i = 0; i < 3; i++) F.lathe(x0 + 0.5 + i * 0.16, y + h, z - 0.14 + (i % 2) * 0.05, [[0.035, 0], [0.05, 0.17], [0.05, 0.19], [0.044, 0.19], [0.03, 0.03], [0, 0.03]], C.chrom, { seg: 10 });
  // dahinter das Regal: Bord, Gläser, zwei Mixer, der Zapfhahn
  const zk = -T + ED.wand + 0.2;
  F.box(m, y, zk, w, 0.9, 0.4, PAL.steel, { skip: 'bk' });
  F.box(m, y + 0.9, zk, w + 0.04, 0.04, 0.44, C.chrom, { skip: 'k' });
  for (let i = 0; i < 4; i++) {
    const x = x0 + 0.5 + i * 0.36;
    F.rbox(x, y + 0.94, zk, 0.17, 0.05, 0.2, 0.03, C.tuerkis, { seg: 2 });
    F.box(x, y + 0.98, zk - 0.05, 0.07, 0.34, 0.08, C.tuerkis);
    F.rbox(x, y + 1.27, zk, 0.13, 0.12, 0.22, 0.04, C.tuerkis, { seg: 2, bottom: true });
    F.cyl(x, y + 1.0, zk + 0.05, 0.05, 0.055, 0.17, C.chrom, { seg: 10 });
  }
  for (let i = 0; i < 9; i++) F.lathe(x0 + 2.4 + i * 0.15, y + 0.94, zk + 0.02 + (i % 2) * 0.09, [[0.03, 0], [0.045, 0.15], [0.04, 0.15], [0.03, 0.02], [0, 0.02]], mix(C.weiss, C.neonTuerkis, 0.25), { seg: 8 });
  F.rbox(x1 - 1.1, y + 0.94, zk, 0.9, 0.46, 0.34, 0.05, C.chrom, { seg: 2 });
  F.rbox(x1 - 1.1, y + 1.4, zk, 0.8, 0.2, 0.3, 0.05, C.rot, { seg: 2 });
}

const LAMPE = 2.06; // Mitte der Kugellampen über den Tischen
/** Innenraum, soweit er Licht braucht (Eimer F) und selbst leuchtet (L). Ursprung wie die Hülle. */
export function drinnen(b) {
  const { F, L } = b;
  const y = ED.boden;
  const [x0, x1, z0, z1] = [-H + ED.wand, H - ED.wand, -T + ED.wand, T - ED.wand];
  // Schachbrett
  const [nx, nz] = [32, 14];
  const [sx, sz] = [(x1 - x0) / nx, (z1 - z0) / nz];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const p = (a, c) => [x0 + a * sx, y, z0 + c * sz];
    F.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), (i + j) % 2 ? C.schwarz : C.weiss, { flat: true, k: 0.94 });
  }
  // Wände: hinten Türkis, Rautenblech, Gelb; rechts das Wandbild (Schrift davor: xxl/eddebevics.js), Kacheln als Sockel
  const wand = (xa, xb, farbe) => F.rect((xa + xb) / 2, y, z0 + 0.012, xb - xa, ED.decke - y, farbe);
  wand(x0, -3.5, C.tuerkis);
  wand(-3.5, -0.4, mix(C.chrom, PAL.darkMetal, 0.12));
  wand(-0.4, x1, C.gelb);
  for (const x of [-3.5, -0.4]) F.box(x, y, z0 + 0.04, 0.1, ED.decke - y, 0.08, C.chrom, { skip: 'k' });
  // (Rauten des Blechs: zwei Scharen dünner Stege)
  b.at(-1.95, 0, z0 + 0.018, 0, () => {
    const [w, h] = [2.9, ED.decke - y - 1.0];
    for (let i = -9; i <= 9; i++) for (const s of [-1, 1]) {
      const c = i * 0.3;
      // Gerade x = c + s·(v − h/2), auf die Fläche beschnitten
      const v0 = Math.max(0, s > 0 ? -w / 2 - c + h / 2 : c - w / 2 + h / 2);
      const v1 = Math.min(h, s > 0 ? w / 2 - c + h / 2 : c + w / 2 + h / 2);
      if (v1 - v0 < 0.1) continue;
      const q = (v) => [c + s * (v - h / 2), y + 1.0 + v];
      const [a, e] = [q(v0), q(v1)];
      F.quad([a[0] - 0.012, a[1], 0], [a[0] + 0.012, a[1], 0], [e[0] + 0.012, e[1], 0], [e[0] - 0.012, e[1], 0], C.weiss, { flat: true, k: 0.9 });
    }
  });
  b.at(x1 - 0.012, 0, 0, -Math.PI / 2, () => F.rect(0, y, 0, z1 - z0, ED.decke - y, C.neonOrange));
  // Kachelsockel an der Rückwand links und rechts
  const sockel = (xa, xb, ort) => ort(() => {
    F.box((xa + xb) / 2, y, 0.02, xb - xa, 0.94, 0.03, C.weiss, { skip: 'kb' });
    F.box((xa + xb) / 2, y + 0.94, 0.03, xb - xa, 0.06, 0.06, C.rot, { skip: 'k' });
  });
  sockel(x0, -0.75, (fn) => b.at(0, 0, z0 + 0.02, 0, fn));
  sockel(z0, z1, (fn) => b.at(x1 - 0.02, 0, 0, -Math.PI / 2, fn));
  // die Rückseite der geschlossenen Felder in der Front und das Stück Straßenseite hinten
  b.at(0, 0, z1 - 0.012, Math.PI, () => {
    F.rect(-(FRONT[3] + FRONT[4]) / 2, y, 0, FRONT[4] - FRONT[3], ED.fenster - y, C.tuerkis);
    F.rect(-(FRONT[5] + FRONT[6]) / 2, y, 0, FRONT[6] - FRONT[5], ED.fenster - y, C.tuerkis);
    F.rect(0, ED.fenster, 0, x1 - x0, ED.decke - ED.fenster, C.rosa, { k: 0.93 });
  });
  b.at(x0 + 0.012, 0, 0, Math.PI / 2, () => {
    F.rect(-(SEITE[2] + z0) / 2, y, 0, SEITE[2] - z0, ED.fenster - y, C.tuerkis);
    F.rect(0, ED.fenster, 0, z1 - z0, ED.decke - ED.fenster, C.rosa, { k: 0.93 });
  });
  // rosa Decke, in der Mitte ein tieferes rotes Feld mit Lichtleiste und spiegelnden Streifen
  F.quad([x0, ED.decke, z0], [x1, ED.decke, z0], [x1, ED.decke, z1], [x0, ED.decke, z1], C.rosa, { flat: true, k: 0.95 });
  const [fw, fd] = [9.2, 2.3];
  F.box(ED.kugel[0] + 0.6, ED.decke - 0.16, ED.kugel[2], fw, 0.158, fd, C.rosa, { skip: 't', k: 1.03 });
  F.quad([ED.kugel[0] + 0.6 - fw / 2 + 0.16, ED.decke - 0.166, ED.kugel[2] - fd / 2 + 0.16], [ED.kugel[0] + 0.6 + fw / 2 - 0.16, ED.decke - 0.166, ED.kugel[2] - fd / 2 + 0.16], [ED.kugel[0] + 0.6 + fw / 2 - 0.16, ED.decke - 0.166, ED.kugel[2] + fd / 2 - 0.16], [ED.kugel[0] + 0.6 - fw / 2 + 0.16, ED.decke - 0.166, ED.kugel[2] + fd / 2 - 0.16], C.rot, { flat: true, k: 0.95 });
  for (const s of [-1, 1]) L.box(ED.kugel[0] + 0.6, ED.decke - 0.12, ED.kugel[2] + s * (fd / 2 + 0.03), fw, 0.035, 0.03, C.neonRot, { flat: true });
  // Sitzecken
  const B = ED.tisch.w / 2 + 0.24;
  bank(b, ED.tische[0] - B, 1);
  for (let i = 0; i < 3; i++) {
    tisch(b, ED.tische[i], i === 0);
    const x = ED.tische[i] + B;
    if (i < 2) {
      bank(b, x, -1, true);
      const s = ED.tische[i + 1] - B;
      F.rbox(s - ED.bank.tief / 2, y + 0.3, (ED.tisch.z0 + ED.tisch.z1) / 2, ED.bank.tief, ED.bank.sitz - 0.3, ED.tisch.z1 - ED.tisch.z0, 0.06, C.blau, { seg: 2 });
      F.box(s - ED.bank.tief / 2, y, (ED.tisch.z0 + ED.tisch.z1) / 2, ED.bank.tief - 0.06, 0.3, ED.tisch.z1 - ED.tisch.z0 - 0.02, C.schwarz, { skip: 'b' });
      F.rbox(s - ED.bank.tief / 2, y + ED.bank.sitz - 0.03, (ED.tisch.z0 + ED.tisch.z1) / 2, ED.bank.tief - 0.02, 0.045, (ED.tisch.z1 - ED.tisch.z0) * 0.34, 0.04, C.weiss, { seg: 2 });
    } else bank(b, x, -1);
    // Kugellampe an ihrem Kabel
    L.ball(ED.tische[i], LAMPE, 2.42, 0.15, C.warm, { ws: 14, hs: 9, sy: 0.86 });
    F.lathe(ED.tische[i], LAMPE + 0.11, 2.42, [[0.07, 0], [0.07, 0.05], [0.012, 0.09], [0.012, ED.decke - LAMPE - 0.11]], C.chrom, { seg: 8, top: false });
  }
  theke(b);
  // rechts zwei runde Tische mit roten Stühlen
  for (const [x, z] of [[4.1, 1.75], [5.95, 1.55]]) {
    F.cyl(x, y, z, 0.22, 0.2, 0.03, C.chrom, { seg: 14 });
    F.cyl(x, y, z, 0.04, 0.04, 0.71, C.chrom, { seg: 8, top: false });
    F.cyl(x, y + 0.71, z, 0.4, 0.4, 0.035, C.chrom, { seg: 22, bottom: true });
    F.cyl(x, y + 0.742, z, 0.385, 0.385, 0.01, C.weiss, { seg: 22 });
    ketchup(b, x + 0.08, y + 0.75, z + 0.05);
    stuhl(b, x - 0.62, z + 0.08, Math.PI / 2 + 0.15);
    stuhl(b, x + 0.6, z - 0.1, -Math.PI / 2 + 0.2);
    L.ball(x, LAMPE, z, 0.15, C.warm, { ws: 14, hs: 9, sy: 0.86 });
    F.lathe(x, LAMPE + 0.11, z, [[0.07, 0], [0.07, 0.05], [0.012, 0.09], [0.012, ED.decke - LAMPE - 0.11]], C.chrom, { seg: 8, top: false });
  }
}

/** Die Discokugel, für sich: Sie dreht sich. Ursprung in ihrer Mitte. */
export function discokugel(b) {
  const { F, L } = b;
  const r = 0.27;
  F.ball(0, 0, 0, r, mix(C.chrom, PAL.darkMetal, 0.45), { ws: 18, hs: 12 });
  // Spiegelchen in Reihen, einige blitzen
  for (let i = 1; i < 11; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 11;
    const n = Math.max(4, Math.round((TAU * r * Math.cos(a)) / 0.078));
    for (let k = 0; k < n; k++) {
      const w = ((k + (i % 2) / 2) / n) * TAU;
      const hell = (i * 5 + k * 7) % 6 === 0;
      b.xf([0, 0, 0], [0, w, 0], 1, () => b.xf([0, 0, 0], [-a, 0, 0], 1, () => (hell ? L : F).rect(0, -0.031, r + 0.006, 0.062, 0.062, hell ? C.neonWeiss : C.chrom, { flat: true, k: hell ? 1 : 0.85 + 0.12 * ((i + k) % 3) })));
    }
  }
  F.cyl(0, r - 0.01, 0, 0.012, 0.012, ED.decke - 0.16 - ED.kugel[1] - r + 0.02, C.chrom, { seg: 6, top: false });
}

/** Parkschild vor der Lücke: das blaue P, darunter rot der Name des Lokals. Schauseite +z, zum heranfahrenden Wagen. */
function parkschild(b) {
  const { F, G } = b;
  const near = !b.lod;
  const [y, s, w] = [3.02, 0.84, 1.46];
  F.lathe(0, 0, -0.1, [[0.11, 0], [0.11, 0.06], [0.066, 0.16], [0.055, 0.3], [0.055, y + s + 0.05]], PAL.darkMetal, { seg: near ? 9 : 4, ks: [0.75, 0.82, 0.9, 0.95, 1] });
  F.rbox(0, y - 0.05, 0, s + 0.1, s + 0.1, 0.09, 0.03, PAL.frame, { bottom: true, seg: near ? 2 : 1 });
  G.sign(0, y, 0.05, s, 'y:park');
  F.rbox(0, 2.34, 0, w, 0.6, 0.09, 0.03, C.rot, { bottom: true, seg: near ? 2 : 1 });
  leuchtschrift(b, 'ED', 0, 2.665, 0.052, 0.2, C.weiss, { teil: F, dick: 0.09 });
  leuchtschrift(b, 'DEBBIE’S', 0, 2.405, 0.052, 0.18, C.weiss, { teil: F, dick: 0.09 });
  return { w: w + 0.04, d: 0.42, h: y + s + 0.05 };
}

/** Meldet Hülle und Parkschild mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export function edDebevics(prop) {
  prop('platzEdDebevics', 'market', huelle, { tints: [0xffffff] });
  prop('platzParkenEd', 'market', parkschild);
}
