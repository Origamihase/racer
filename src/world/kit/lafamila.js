// Stadt-Baukasten, Teil Wahrzeichen: „Die Großfamilie“, der Supermarkt am Brunnenplatz von Gifhorn (Wunsch des Eigentümers,
// 22.12.2026). Er ist die Rückwand des Hauptplatzes und damit das, was das Navi-Ziel im Stream wirklich war: ein
// überdachter Parkplatz. Eine Parodie, kein Nachbau, ohne Logo und ohne die Farben einer echten Kette (Name und Farben:
// models/lafamila.js).
//
// Alles daran stammt aus SkylineTV LIVE, aus Gifhorn am 28.09.2017 (youtu.be/XsAC2aZgJEk):
// - der Parkplatz: „Krass, oder? Überdachter Parkplatz.“ (47:50), am 06.02.2022 war er wieder das Navi-Ziel (Wiki)
// - der Spruch auf der Tafel: „Also alles, was man braucht, um irgendwas zu kaufen.“ (48:01)
// - die Kiste mit Kohlköpfen: „Hier werden schon die letzten Weißkohle ins Geschäft gefahren.“ (47:42)
// - geöffnet „bis 21 Uhr“ (32:36)
// - das Kinderauto für 1 Euro im Eingang, und was aus dem übrigen Euro wurde: „Dann sollen nicht nur die Kinder
//   bevorteilt werden …, sondern auch die Erwachsenen.“ (58:51)
// - der Einkaufswagen, der wie ein Auto in einer Parkbucht steht: Der Chat verlangt „Stell den Wagen neben das Auto“,
//   Adam: „Hab ich ja gerade gemacht.“ (58:40)
// - die vollen Buchten: „Hier ist alles voller Autos, aber keine Leute.“ (59:03); einer davon ist der Wagen des
//   Hausmeisters (data-aufschriften.js), der vorn an der Straße steht
// - der Lautsprecher am Vordach: Adam ließ im Markt „lustige Namen so Bart-Simpson-mäßig ausrufen“ (Podcast Henke’s
//   Corner 72, youtu.be/ptA5QyqOMfQ, 2:07:28); die Namen dazu kommen als Durchsagen (data.js)
// Der Pylon an der Straße und der Hausmeister davor stehen in world/xxl/lafamila.js.
import { PAL, CITY, mix, textPanel } from './citycore.js';
import { MARKTDACH } from './marktdach.js';
import { STREET } from './layout.js';
import { einkaufswagen, kohlkiste, rund } from './marktware.js';
import { landmark } from './wahrzeichen-liste.js';
import { FARBEN, nameszug, parkplatzZeile } from '../../models/lafamila.js';
import { TRANSPORTER } from '../../data-aufschriften.js';
import { css } from '../../models/piktogramme.js';
import { SCHRIFTEN, setze } from '../../schriftsatz.js';
import { sunUniforms } from '../../curve.js';

/** Der Ort, in dem die Großfamilie steht (Schlüssel der Karte). */
export const LAFAMILA_ORT = 'Gifhorn';

/** Maße (m): der Parkplatz vorn, dahinter der Markt; z = 0 ist die Rückkante des Brunnenplatzes. */
const M = {
  w: MARKTDACH.w,
  d: 25,
  // Vordach über dem Parkplatz: vordere und hintere Kante, Unterkante, Dicke, Blende
  dach: MARKTDACH,
  markt: { z: MARKTDACH.z1, h: 7.7 },
  // Mitte der Tür, des Gangs dorthin und der Tafel darüber: neben der Mitte, dort steht der Baum des Platzes davor
  tuer: 5.44,
  // Parkbuchten: erste Mitte neben dem Gang, Breite, Länge; so viele links und rechts vom Gang
  bucht: { x0: 4.3, w: 2.72, z: -8.8, l: 5.0, links: 7, rechts: 3 },
  tafel: { w: 13.6, h: 3.1, z: -2.1 },
};

/** Mitte der Bucht i neben dem Gang (m quer), s −1 links, 1 rechts. */
const buchtMitte = (i, s) => M.tuer + s * (M.bucht.x0 + i * M.bucht.w);
// Alles voller Autos, aber keine Leute: Bucht, Seite, Typ und Lack. Dieselben Wagen wie im Verkehr, gezeichnet mit allen
// anderen des Orts (standwagen.js); wer in einer ungeraden Bucht steht, zeigt sein Heck
const PARKT = [
  [1, -1, 'kompakt', 0x4aa3d8], [3, -1, 'transporter', TRANSPORTER.find((t) => t.n === 'Der Hausmeister')], [4, -1, 'suv', 0xf2c230],
  [5, -1, 'kompakt', 0xf2f3f0], [6, -1, 'klein', 0xf6b7c9], [1, 1, 'klein', 0xa8d672], [2, 1, 'kompakt', 0xc9372c],
];
const stehend = ([i, s, typ, lack]) => ({
  typ, x: buchtMitte(i, s), y: STREET.top, z: M.bucht.z + 0.1, ry: i % 2 ? 0 : Math.PI,
  ...(typ === 'transporter' ? { tafel: lack } : { farbe: lack }),
});

// hier stehen die Kiste und das Kinderauto an der Kante des Brunnenplatzes (m quer zur Mitte)
const KISTE = -12.6;
export const KINDERAUTO = { x: -5.6, z: -0.95 };
/** Das Lenkrad des Kinderautos in seinem Rahmen: Mitte, Neigung (rad) und Halbmesser. */
export const KINDERLENKRAD = { x: 0.05, y: 0.97, kipp: 0.9, r: 0.11 };

/** Das Kinderauto für 1 Euro: der Sockel, das Gestell für die Tafel und der Münzkasten. Darauf sitzt kinderwagen. */
function kinderauto(b) {
  const { F } = b;
  F.rbox(0, 0, 0, 1.5, 0.3, 0.95, 0.12, PAL.darkMetal, { seg: 2 });
  if (b.lod > 0) return;
  F.box(-0.98, 0, 0.1, 0.24, 1.05, 0.24, PAL.signYellow);
  for (const x of [-0.55, 0.55]) F.rod([x, 0.2, -0.52], [x, 2.25, -0.52], 0.035, PAL.steel, { seg: 6, caps: true });
  F.box(-0.98, 0.78, 0.225, 0.1, 0.14, 0.02, PAL.ink);
}

/**
 * … und der runde rote Wagen selbst, er fährt nach +x. Er ist nicht im Wahrzeichen verbaut: Er schaukelt, wenn jemand einen Euro
 * einwirft (world/xxl/kinderauto.js). Ursprung: Mitte des Sockels am Boden.
 */
export function kinderwagen(b) {
  const { F } = b;
  F.cyl(0, 0.27, 0, 0.16, 0.16, 0.22, PAL.steel, { seg: 12 });
  // Haube, Sitz, Heck; vier Räder, Scheinwerfer, Lenkrad
  F.rbox(0, 0.46, 0, 1.36, 0.34, 0.72, 0.2, PAL.red, { seg: 5, bottom: true, prof: [[0, 0], [0, 0.24], [0.06, 0.34]] });
  F.rbox(-0.42, 0.78, 0, 0.36, 0.2, 0.62, 0.12, PAL.red, { seg: 5, prof: [[0, 0], [0, 0.12], [0.06, 0.2]] });
  F.box(-0.12, 0.8, 0, 0.3, 0.02, 0.44, CITY.woodDark);
  // (nur der Rahmen der Scheibe: Hinter einer Fläche sähe man weder das Lenkrad noch seine Hände)
  for (const z of [-0.24, 0.24]) F.rod([0.2, 0.78, z], [0.09, 1.04, z], 0.016, PAL.steel, { seg: 8, caps: true });
  F.rod([0.09, 1.04, -0.25], [0.09, 1.04, 0.25], 0.016, PAL.steel, { seg: 8, caps: true });
  b.xf([KINDERLENKRAD.x, KINDERLENKRAD.y, 0], [0, 0, KINDERLENKRAD.kipp], 1, () => F.torus(0, 0, 0, KINDERLENKRAD.r, 0.02, PAL.ink, { seg: 18, tube: 6 }));
  for (const z of [-0.36, 0.36]) {
    for (const x of [-0.42, 0.42]) {
      F.extrude(rund(0.17, 20, x, 0.5), z - 0.05, z + 0.05, PAL.ink);
      F.extrude(rund(0.075, 14, x, 0.5), z - 0.06, z + 0.06, PAL.steel);
    }
    F.ball(0.68, 0.64, z * 0.62, 0.075, PAL.signYellow, { ws: 10, hs: 7 });
  }
}

function markt(b) {
  const { F, G, L } = b;
  const near = b.lod === 0;
  const top = STREET.top;
  const r = M.w / 2;
  const D = M.dach;
  const C = { putz: PAL.wall[0], rand: PAL.chalk, sockel: PAL.brick, gruen: PAL.fir, ton: PAL.roof[1] };

  // --- Boden: Asphalt des Parkplatzes, weiße Buchten -----------------------------------------------------------------
  F.box(0, 0, M.markt.z / 2, M.w, top, -M.markt.z, PAL.asphaltTown, { skip: 'b' });
  // Wie an der Hundebucht auf der Schicht mit Tiefenversatz, auch bei flachem Blick vom Platz.
  const farbe = top + 0.032;
  const linie = (x, z, w, d) => b.xf([x, farbe, z], [-Math.PI / 2, 0, 0], 1, () => G.rect(0, -d / 2, 0, w, d, PAL.marking));
  const B = M.bucht;
  const mitte = buchtMitte;
  if (near) {
    for (const [s, n] of [[-1, B.links], [1, B.rechts]]) for (let i = 0; i <= n; i++) linie(mitte(i - 0.5, s), B.z, 0.12, B.l);
    // Zebrastreifen auf dem Gang zur Tür
    for (let i = 0; i < 6; i++) linie(M.tuer, -6.9 - i * 0.95, 3.2, 0.5);
    // Die einzige freie Bucht: Hierhin schickte das Navi den Tesla. Auf dem Boden steckt seine Nadel
    b.xf([mitte(0, -1), farbe, B.z + 0.3], [-Math.PI / 2, 0, 0], 1, () => {
      // Ein roter Ring mit Spitze und eine weiße Mitte. Die Farben teilen die Kante,
      // damit keine zwei Flächen um denselben Tiefenwert konkurrieren.
      const kreis = (i, radius) => [Math.cos(i * Math.PI / 12) * radius, 0.32 + Math.sin(i * Math.PI / 12) * radius, 0];
      const rand = (i) => {
        if (i <= 14 || i >= 22) return kreis(i, 0.72);
        // Von 210° und 330° aus geradlinig zur Spitze.
        const t = (i - 18) / 4;
        return [t * 0.72 * Math.cos(Math.PI / 6), -1.15 + Math.abs(t) * 1.11, 0];
      };
      for (let i = 0; i < 24; i++) G.quad(kreis(i, 0.3), rand(i), rand(i + 1), kreis(i + 1, 0.3), PAL.red);
      G.disc(0, 0.32, 0, 0.3, PAL.marking, { seg: 24 });
    });
  }
  // Neben den Autos (PARKT) parkt in einer Bucht ein Einkaufswagen
  b.at(mitte(2, -1), top, B.z + 1.2, 0.12, () => b.xf([0, 0, 0], [0, 0, 0], 1.12, () => einkaufswagen(b)));
  // Sammelbox der Einkaufswagen neben dem Gang (rechte erste Bucht): sechs ineinander, darüber ein Bügel
  b.at(mitte(0, 1), top, B.z, 0, () => {
    if (near) for (let i = 0; i < 6; i++) b.at(0, 0, 1.4 - i * 0.42, Math.PI, () => einkaufswagen(b, i > 0));
    else F.box(0, 0.42, 0.3, 0.55, 0.55, 2.9, PAL.steel);
    for (const x of [-0.62, 0.62]) {
      F.rod([x, 0.9, -1.7], [x, 0.9, 2.0], 0.035, PAL.fir, { seg: 5, caps: true });
      if (near) for (const z of [-1.7, 0.15, 2.0]) F.rod([x, 0, z], [x, 0.9, z], 0.035, PAL.fir, { seg: 5 });
    }
  });

  // --- Vordach: Säulen mit gestreiftem Fuß, Blende, Markise, Leuchten darunter ---------------------------------------
  const zm = (D.z0 + D.z1) / 2;
  const lang = D.z0 - D.z1;
  F.box(0, D.y, zm, M.w, D.t, lang, C.rand, { g: [0.8, 1.02] });
  F.box(0, D.y + D.t, zm, M.w - 0.3, 0.12, lang - 0.3, mix(PAL.concrete, PAL.darkMetal, 0.2), { skip: 'b' });
  F.box(0, D.y - 0.2, D.z0 + 0.05, M.w + 0.2, D.blende, 0.14, C.gruen);
  for (const s of [-1, 1]) F.box(s * (r + 0.03), D.y - 0.2, zm, 0.14, D.blende, lang, C.gruen);
  F.box(0, D.y - 0.2 + D.blende, D.z0 + 0.06, M.w + 0.3, 0.1, 0.24, C.rand);
  b.at(0, 0, D.z0 + 0.13, 0, () => {
    const teile = near ? 4 : 1;
    for (let i = 0; i < teile; i++) b.awning(-r + ((i + 0.5) * M.w) / teile, D.y - 0.12, M.w / teile, 1.0, 0.42, C.gruen, C.rand);
  });
  for (const x of [-17.2, -8.4, 8.4, 17.2]) for (const z of [D.z0 - 0.5, D.z1 + 0.6]) {
    F.cyl(x, top, z, 0.24, 0.22, D.y - top, C.rand, { seg: near ? 12 : 6, top: false });
    if (near) for (let i = 0; i < 4; i++) F.cyl(x, top + i * 0.28, z, 0.275, 0.275, 0.28, i % 2 ? PAL.ink : PAL.signYellow, { seg: 12, top: i === 3 });
  }
  if (near) for (const x of [-13, -4.4, 4.4, 13]) for (const z of [-4, -8.6]) L.box(x, D.y - 0.07, z, 2.6, 0.07, 0.3, PAL.haze, { skip: 't' });

  // --- Tafel mit dem Namen auf dem Vordach über der Tür (Schrift: extras) ------------------------------------------------
  const T = M.tafel;
  const ty = D.y + D.t + 0.35;
  const bogen = [[-T.w / 2, ty], [T.w / 2, ty], [T.w / 2, ty + T.h - 0.55]];
  const nb = near ? 12 : 4;
  for (let i = 0; i <= nb; i++) {
    const x = T.w / 2 - (i / nb) * T.w;
    bogen.push([x, ty + T.h - 0.55 + 0.85 * Math.sqrt(Math.max(0, 1 - (x / (T.w / 2)) ** 2))]);
  }
  const innen = bogen.map(([x, y]) => [x * 0.978, ty + (y - ty) * 0.93 + 0.12]);
  b.at(M.tuer, 0, 0, 0, () => {
    F.extrude(bogen, T.z - 0.12, T.z, C.gruen);
    F.extrude(innen, T.z, T.z + 0.05, C.rand, { caps: 'f' });
    if (near) for (const x of [-5.4, 0, 5.4]) F.rod([x, D.y + D.t + 0.1, T.z - 1.4], [x, ty + 1.9, T.z - 0.12], 0.06, PAL.darkMetal, { seg: 5 });
    for (const x of [-5.4, 5.4]) F.box(x, D.y + D.t, T.z - 0.06, 0.2, 0.36, 0.12, PAL.darkMetal);
  });

  // --- Der Markt dahinter ----------------------------------------------------------------------------------------------
  const H = M.markt.h;
  const zk = -M.d;
  const tief = M.markt.z - zk;
  const zc = M.markt.z - tief / 2;
  F.box(0, 0, zc, M.w, H, tief, C.putz, { skip: 'b', g: [0.86, 1.03] });
  F.box(0, 0, zc, M.w + 0.16, 0.85, tief + 0.16, C.sockel, { skip: 'b' });
  F.box(0, H, zc, M.w + 0.4, 0.42, tief + 0.4, C.gruen, {});
  F.box(0, H + 0.42, zc, M.w + 0.1, 0.1, tief + 0.1, mix(PAL.concrete, PAL.darkMetal, 0.15), { skip: 'b' });
  // Wandstreifen über dem Vordach
  const oben = D.y + D.t;
  if (near) for (const x of [-r + 0.05, -6, 6, r - 0.05]) F.box(x, oben, M.markt.z + 0.06, 0.5, H - oben, 0.16, C.rand, { skip: 'k' });
  // Schaufenster unter dem Vordach, am Ende des Gangs die Schiebetür
  b.at(0, 0, M.markt.z, 0, () => {
    for (const x of [-15.6, -11, -6.4, -1.8, 10.6, 15.2]) b.win(x, 0.95, 3.7, 2.3, { cross: 0, sill: false, shop: true, frame: PAL.frame });
    F.box(M.tuer, top, 0.1, 5.0, 3.35, 0.2, PAL.frame, { skip: 'kb' });
    G.rect(M.tuer, top, 0.215, 4.5, 2.7, PAL.glassDark, { g: [1.2, 0.7], licht: true });
    if (near) for (const x of [-1.12, 0, 1.12]) G.rect(M.tuer + x, top, 0.23, 0.07, 2.7, PAL.frame);
  });
  // Rückwand und Seitenwände: schmale Fenster, wie sie ein Supermarkt hat
  b.at(0, 0, zk, Math.PI, () => {
    for (const x of [-12, -4, 4, 12]) b.win(x, 1.6, 2.4, 1.1, { cross: 0, frame: PAL.frame, sill: false, flat: true });
  });
  for (const s of [-1, 1]) b.at(s * r, 0, zc, (s * Math.PI) / 2, () => {
    for (const x of [-4.2, 4.2]) b.win(x, 1.3, 2.4, 1.2, { cross: 0, frame: PAL.frame, sill: false, flat: true });
  });
  // Dach: Lüftung und Antenne (die Frequenzen!)
  for (const [x, z] of [[-9, -19], [-5.5, -21]]) F.box(x, H + 0.5, z, 2.2, 1.0, 1.6, PAL.steel, { skip: 'b' });
  F.rod([12, H + 0.5, -21], [12, H + 6.2, -21], 0.09, PAL.steel, { seg: 6, r1: 0.05, caps: 'end' });
  if (near) {
    for (const [y, l] of [[3.2, 1.7], [4.1, 1.35], [5.0, 1.0]]) F.rod([12 - l, H + y, -21], [12 + l, H + y, -21], 0.045, PAL.steel, { seg: 5, caps: true });
    for (const [x, z] of [[11, -22.4], [13.4, -20.4]]) F.rod([x, H + 0.5, z], [12, H + 3.4, -21], 0.02, PAL.darkMetal, { seg: 4 });
    // der Lautsprecher am Vordach
    b.at(r - 1.4, D.y + D.t + 0.75, D.z0 - 0.4, 0.35, () => {
      F.rod([0, -0.75, 0], [0, 0, 0], 0.05, PAL.darkMetal, { seg: 5 });
      // (der Trichter geht über den Rand nach innen weiter, sonst sähe man durch ihn hindurch)
      const schlund = mix(PAL.frame, PAL.darkMetal, 0.55);
      const trichter = [[0.12, 0], [0.14, 0.3], [0.26, 0.55], [0.46, 0.8], [0.43, 0.8], [0.22, 0.55], [0.1, 0.4], [0, 0.4]];
      const farben = [PAL.frame, PAL.frame, PAL.frame, PAL.frame, schlund, schlund, PAL.ink];
      b.xf([0, 0, 0], [Math.PI / 2 - 0.12, 0, 0], 1, () => F.lathe(0, -0.35, 0, trichter, farben, { seg: 14, bottom: true, top: false }));
    });
  }
  L.ball(12, H + 6.25, -21, 0.16, PAL.red, { ws: 8, hs: 5 });

  // --- Vor dem Parkplatz, links vom Baum: die letzten Weißkohle und das Kinderauto (rechts stehen die Marktstände) -----------
  b.at(KISTE, top, -0.95, 0, () => kohlkiste(b));
  b.at(KINDERAUTO.x, top, KINDERAUTO.z, 0, () => kinderauto(b));
  return { w: M.w, d: M.d, h: H + 6.4 };
}

/** Eine beleuchtete Tafel: nachts so hell wie die Verkehrsschilder (world/xxl/signs.js). */
export function leuchtet(m) {
  m.onBeforeRender = () => m.material.color.setScalar(1 + LEUCHTET * sunUniforms.uLampe.value);
  return m;
}
const LEUCHTET = 3.2;

const rahmen = (ctx, w, h, grund, rand, dick) => {
  ctx.fillStyle = css(rand);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = css(grund);
  ctx.fillRect(dick, dick, w - 2 * dick, h - 2 * dick);
};

landmark('laFamila', {
  places: [LAFAMILA_ORT], slot: 'square', title: 'Die Großfamilie', wagen: PARKT.map(stehend),
  extras: (kit) => {
    const tafel = (key, w, h, px, x, y, z, ry, malen) => {
      const m = textPanel(kit.core, 'lafamila:' + key, w, h, px, malen);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      return leuchtet(m);
    };
    const D = M.dach;
    const ty = D.y + D.t + 0.35;
    const feld = (farbe) => (ctx, w, h) => {
      ctx.fillStyle = css(farbe);
      ctx.fillRect(0, 0, w, h);
    };
    const band = D.y - 0.2 + D.blende / 2;
    const wand = M.markt.z - (M.d + M.markt.z) / 2;
    return [
      tafel('name', 12.4, 2.45, 1024, M.tuer, ty + 1.47, M.tafel.z + 0.06, 0, (ctx, w, h) => {
        feld(FARBEN.creme)(ctx, w, h);
        nameszug(ctx, [w * 0.03, h * 0.02, w * 0.94, h * 0.94], 'Alles, was man braucht, um irgendwas zu kaufen');
      }),
      tafel('parkplatz', 9.4, 0.8, 1024, -10.6, band, D.z0 + 0.135, 0, (ctx, w, h) => {
        feld(FARBEN.gruen)(ctx, w, h);
        parkplatzZeile(ctx, [w * 0.02, h * 0.06, w * 0.96, h * 0.88], 'Überdachter Parkplatz');
      }),
      tafel('offen', 9.4, 0.8, 1024, 10.6, band, D.z0 + 0.135, 0, (ctx, w, h) => {
        feld(FARBEN.gruen)(ctx, w, h);
        setze(ctx, 'Bis 21 Uhr geöffnet', [w * 0.04, h * 0.06, w * 0.92, h * 0.88], { schrift: SCHRIFTEN.rund, farbe: css(FARBEN.creme), max: h * 0.8 });
      }),
      ...[-1, 1].map((s) => tafel('wand', 8.6, 2.5, 512, s * (M.w / 2 + 0.03), M.markt.h - 1.9, wand, (s * Math.PI) / 2, (ctx, w, h) => {
        rahmen(ctx, w, h, FARBEN.creme, FARBEN.gruen, h * 0.05);
        nameszug(ctx, [w * 0.05, h * 0.08, w * 0.9, h * 0.84]);
      })),
      tafel('kohl', 1.9, 0.62, 512, KISTE, STREET.top + 1.62, -1.42, 0, (ctx, w, h) => {
        rahmen(ctx, w, h, PAL.ink, CITY.woodDark, h * 0.06);
        setze(ctx, 'Die letzten Weißkohle', [w * 0.05, h * 0.1, w * 0.9, h * 0.8], { schrift: SCHRIFTEN.comic, farbe: css(PAL.marking), max: h * 0.5, zeilen: 2 });
      }),
      tafel('kinderauto', 1.7, 0.9, 512, KINDERAUTO.x, STREET.top + 1.85, -1.42, 0, (ctx, w, h) => {
        rahmen(ctx, w, h, PAL.signYellow, PAL.red, h * 0.05);
        setze(ctx, '1 €', [w * 0.05, h * 0.06, w * 0.9, h * 0.58], { schrift: SCHRIFTEN.fett, farbe: css(PAL.red), max: h * 0.58 });
        setze(ctx, 'Auch für Erwachsene', [w * 0.05, h * 0.64, w * 0.9, h * 0.28], { schrift: SCHRIFTEN.rund, farbe: css(PAL.ink), max: h * 0.26 });
      }),
    ];
  },
}, markt);
