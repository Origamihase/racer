// Stadt-Baukasten, Teil Wahrzeichen: „La Famila“, der Supermarkt am Brunnenplatz von Gifhorn (Wunsch des Eigentümers,
// 22.12.2026). Er ist die Rückwand des Hauptplatzes und damit das, was das Navi-Ziel im Stream wirklich war: ein
// überdachter Parkplatz. Eine Parodie, kein Nachbau: der Name wie ein italienisches Familienlokal, grün, creme und
// terrakotta, kein Logo und keine Farben einer echten Kette.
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
// - die vollen Buchten: „Hier ist alles voller Autos, aber keine Leute.“ (59:03)
// - der Lautsprecher am Vordach: Adam ließ im Markt „lustige Namen so Bart-Simpson-mäßig ausrufen“ (Podcast Henke’s
//   Corner 72, youtu.be/ptA5QyqOMfQ, 2:07:28); die Namen dazu kommen als Durchsagen (data.js)
// Der Pylon an der Straße und der Hausmeister davor stehen in world/xxl/lafamila.js.
import { PAL, CITY, mix, lin, textPanel } from './citycore.js';
import { STREET } from './layout.js';
import { LAMP_OFF } from './street.js';
import { landmark } from './wahrzeichen-liste.js';
import { CAR_TYPES } from '../../models/vehicles.js';
import { parkNetze } from '../../models/autobau.js';
import { SCHRIFTEN, setze } from '../../schriftsatz.js';
import { ohneWurf } from '../../util.js';
import { sunUniforms } from '../../curve.js';

/** Der Ort, in dem La Famila steht (Schlüssel der Karte). */
export const LAFAMILA_ORT = 'Gifhorn';

/** Farben der Tafeln (auch die des Pylons). */
export const FARBEN = { creme: PAL.chalk, gruen: PAL.fir, ton: PAL.roof[1], blau: PAL.signBlue };
const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
/** Der Schriftzug, schräg und mit Serifen wie über einem Familienlokal. */
const kursiv = (px) => `italic bold ${px}px Georgia, "Times New Roman", serif`;

/** Maße (m): der Parkplatz vorn, dahinter der Markt; z = 0 ist die Rückkante des Brunnenplatzes. */
const M = {
  w: 36,
  d: 25,
  // Vordach über dem Parkplatz: vordere und hintere Kante, Unterkante, Dicke, Blende
  dach: { z0: -1.5, z1: -12.4, y: 4.0, t: 0.45, blende: 1.05 },
  markt: { z: -12.4, h: 7.7 },
  // Mitte der Tür, des Gangs dorthin und der Tafel darüber: neben der Mitte, dort steht der Baum des Platzes davor
  tuer: 5.44,
  // Parkbuchten: erste Mitte neben dem Gang, Breite, Länge; so viele links und rechts vom Gang
  bucht: { x0: 4.3, w: 2.72, z: -8.8, l: 5.0, links: 7, rechts: 3 },
  tafel: { w: 13.6, h: 3.1, z: -2.1 },
};

// hier stehen die Kiste und das Kinderauto an der Kante des Brunnenplatzes (m quer zur Mitte)
const KISTE = -12.6;
const KINDERAUTO = -5.6;

const autos = new Map();
/**
 * Ein geparktes Auto wie an der Straße (street.js parkAuto), hier fest in der Farbe farbe; Front nach +z. Immer in der
 * groben Form: Näher als 20 m kommt an den Parkplatz niemand heran.
 */
function auto(b, typ, L, B, farbe) {
  const p = CAR_TYPES[typ];
  const key = typ + '|' + farbe;
  if (!autos.has(key)) {
    const netz = ohneWurf(() => parkNetze(p, LAMP_OFF, true));
    const lack = netz.lack.clone();
    const c = lack.attributes.color;
    const f = lin(farbe);
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * f[0], c.getY(i) * f[1], c.getZ(i) * f[2]);
    autos.set(key, { ...netz, lack });
  }
  const netz = autos.get(key);
  b.xf([0, 0, 0], [0, Math.PI, 0], [B / (2 * p.half + 0.06), 1, L / p.L], () => {
    b.F.geometrie(netz.lack, false);
    b.G.geometrie(netz.glas, false);
    b.F.geometrie(netz.rest, false);
  });
}

/** Ein Einkaufswagen, Griff hinten (−z), 1 m lang; enden: nur die sichtbaren Teile eines eingeschobenen. */
function einkaufswagen(b, eingeschoben = false) {
  const { F } = b;
  const draht = PAL.steel;
  const [hl, hr, vl, vr] = [[-0.29, -0.42], [0.29, -0.42], [-0.22, 0.48], [0.22, 0.48]];
  const oben = 1.0;
  const vorn = 0.84;
  if (b.lod > 0) {
    F.box(0, 0.42, 0.02, 0.52, 0.5, 0.86, draht);
    return;
  }
  // Griff in der Farbe des Marktes, dahinter der Rahmen
  F.rod([-0.3, oben + 0.04, -0.52], [0.3, oben + 0.04, -0.52], 0.024, PAL.fir, { caps: true });
  for (const [x, z] of [hl, hr]) F.rod([x, 0.16, z + 0.1], [x, oben + 0.04, z - 0.1], 0.016, draht, { seg: 4 });
  // Korb: oberer und unterer Rand, dazwischen Drähte
  const rand = (y, k) => {
    const P = [[hl[0] * k, y, hl[1] + 0.05], [vl[0] * k, y - (oben - vorn) * (y / oben), vl[1]], [vr[0] * k, y - (oben - vorn) * (y / oben), vr[1]], [hr[0] * k, y, hr[1] + 0.05]];
    for (let i = 0; i < 4; i++) F.rod(P[i], P[(i + 1) % 4], 0.012, draht, { seg: 4 });
    return P;
  };
  const o = rand(oben, 1);
  const u = rand(0.5, 0.8);
  const n = eingeschoben ? 2 : 5;
  for (let s = 0; s < 4; s++) {
    if (eingeschoben && s !== 1) continue;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const p = (Q) => Q[s].map((v, a) => v + (Q[(s + 1) % 4][a] - v) * k);
      F.rod(p(u), p(o), 0.008, draht, { seg: 3 });
    }
  }
  if (!eingeschoben) F.box(0, 0.485, 0.02, 0.44, 0.015, 0.8, mix(draht, PAL.darkMetal, 0.35), {});
  for (const [x, z] of [[-0.24, -0.34], [0.24, -0.34], [-0.19, 0.42], [0.19, 0.42]]) {
    F.rod([x, 0.12, z], [x * 0.95, 0.46, z * 0.95], 0.013, draht, { seg: 4 });
    b.at(x, 0.065, z, Math.PI / 2, () => F.extrude(rund(0.065, 8), -0.018, 0.018, PAL.ink));
  }
}

const rund = (r, n, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);

/** Das Kinderauto für 1 Euro: ein runder roter Wagen auf seinem Sockel, daneben der Münzkasten. */
function kinderauto(b) {
  const { F } = b;
  F.rbox(0, 0, 0, 1.5, 0.3, 0.95, 0.12, PAL.darkMetal, { seg: 2 });
  if (b.lod > 0) {
    F.box(0, 0.42, 0, 1.3, 0.5, 0.7, PAL.red);
    return;
  }
  F.cyl(0, 0.3, 0, 0.16, 0.16, 0.16, PAL.steel, { seg: 8 });
  // Wagen in Fahrtrichtung +x: Haube, Sitz, Heck; vier Räder, Scheinwerfer, Lenkrad
  F.rbox(0, 0.46, 0, 1.36, 0.34, 0.72, 0.2, PAL.red, { seg: 3, prof: [[0, 0], [0, 0.24], [0.06, 0.34]] });
  F.rbox(-0.42, 0.78, 0, 0.36, 0.2, 0.62, 0.12, PAL.red, { seg: 3, prof: [[0, 0], [0, 0.12], [0.06, 0.2]] });
  F.box(-0.12, 0.8, 0, 0.3, 0.02, 0.44, CITY.woodDark);
  b.xf([0.2, 0.8, 0], [0, 0, 0.5], 1, () => F.box(0, 0, 0, 0.03, 0.26, 0.52, PAL.glass));
  b.xf([0.08, 0.98, 0], [0, 0, 0.9], 1, () => F.torus(0, 0, 0, 0.11, 0.02, PAL.ink, { seg: 10, tube: 4 }));
  for (const z of [-0.36, 0.36]) {
    for (const x of [-0.42, 0.42]) F.extrude(rund(0.17, 12, x, 0.5), z - 0.05, z + 0.05, PAL.ink);
    F.ball(0.68, 0.64, z * 0.62, 0.075, PAL.signYellow, { ws: 6, hs: 4 });
  }
  F.box(-0.98, 0, 0.1, 0.24, 1.05, 0.24, PAL.signYellow);
  for (const x of [-0.55, 0.55]) F.rod([x, 0.2, -0.52], [x, 2.25, -0.52], 0.035, PAL.steel, { seg: 6, caps: true });
  F.box(-0.98, 0.78, 0.225, 0.1, 0.14, 0.02, PAL.ink);
}

/** Eine Kiste mit Kohlköpfen: die letzten. */
function kohlkiste(b) {
  const { F } = b;
  const near = b.lod === 0;
  for (const y of near ? [0.14, 0.4, 0.66] : [0.3]) F.box(0, y, 0, 1.8, near ? 0.2 : 0.6, 1.0, CITY.wood, { skip: near ? '' : 'b' });
  if (near) for (const x of [-0.82, 0.82]) for (const z of [-0.46, 0.46]) F.box(x, 0, z, 0.1, 0.9, 0.1, CITY.woodDark);
  const kohl = [0xcfdfa6, 0xbfd694, 0xd9e5b6];
  // Latten halten die Tafel darüber (Schrift: extras)
  if (near) for (const x of [-0.7, 0.7]) F.box(x, 0, -0.55, 0.09, 1.95, 0.07, CITY.woodDark);
  const lage = [[-0.6, 0.2], [-0.2, 0.26], [0.22, 0.18], [0.6, 0.24], [-0.42, -0.2], [0.02, -0.24], [0.44, -0.18]];
  if (near) lage.forEach(([x, z], i) => F.ball(x, 0.92 + (i % 2) * 0.03, z, 0.21, kohl[i % 3], { ws: 8, hs: 5, sy: 0.88 }));
  else F.box(0, 0.86, 0, 1.5, 0.2, 0.7, kohl[0]);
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
  const linie = (x, z, w, d) => F.box(x, top, z, w, 0.012, d, PAL.marking, { skip: 'b' });
  const B = M.bucht;
  // Mitte der Bucht i neben dem Gang, s −1 links, 1 rechts
  const mitte = (i, s) => M.tuer + s * (B.x0 + i * B.w);
  if (near) {
    for (const [s, n] of [[-1, B.links], [1, B.rechts]]) for (let i = 0; i <= n; i++) linie(mitte(i - 0.5, s), B.z, 0.12, B.l);
    // Zebrastreifen auf dem Gang zur Tür
    for (let i = 0; i < 6; i++) linie(M.tuer, -6.9 - i * 0.95, 3.2, 0.5);
    // Die einzige freie Bucht: Hierhin schickte das Navi den Tesla. Auf dem Boden steckt seine Nadel
    b.xf([mitte(0, -1), top + 0.014, B.z + 0.3], [-Math.PI / 2, 0, 0], 1, () => {
      G.poly([[0, -1.15, 0], [0.62, 0.02, 0], [-0.62, 0.02, 0]], PAL.red);
      G.disc(0, 0.32, 0.002, 0.72, PAL.red, { seg: 20 });
      G.disc(0, 0.32, 0.006, 0.3, PAL.marking, { seg: 14 });
    });
  }
  // Alles voller Autos, aber keine Leute; in einer Bucht parkt ein Einkaufswagen
  const wagen = [
    [1, -1, 'kompakt', 3.9, 1.72, CITY.cloth[1]], [3, -1, 'klein', 3.2, 1.62, CITY.cloth[3]], [4, -1, 'suv', 4.5, 1.85, CITY.cloth[6]],
    [5, -1, 'kompakt', 3.9, 1.72, PAL.frame], [6, -1, 'klein', 3.2, 1.62, CITY.cloth[2]],
    [1, 1, 'klein', 3.2, 1.62, CITY.cloth[7]], [2, 1, 'kompakt', 3.9, 1.72, CITY.cloth[0]],
  ];
  for (const [i, s, typ, l, w, farbe] of wagen) b.at(mitte(i, s), top, B.z + 0.1, i % 2 ? Math.PI : 0, () => auto(b, typ, l, w, farbe));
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
  b.at(KINDERAUTO, top, -0.95, 0, () => kinderauto(b));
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

/** Der Name, darunter ein Strich und der Spruch (auch auf dem Pylon). [x, y, w, h]: das Feld auf der Leinwand. */
export function nameszug(ctx, [x, y, w, h], spruch) {
  const oben = spruch ? 0.7 : 1;
  setze(ctx, 'La Famila', [x, y, w, h * oben], { schrift: kursiv, farbe: css(FARBEN.gruen), max: h * oben });
  if (!spruch) return;
  ctx.fillStyle = css(FARBEN.ton);
  ctx.fillRect(x + w * 0.2, y + h * 0.73, w * 0.6, Math.max(2, h * 0.022));
  setze(ctx, spruch, [x, y + h * 0.78, w, h * 0.2], { schrift: SCHRIFTEN.serif, farbe: css(FARBEN.ton), max: h * 0.2 });
}

/** Weißes P auf Blau unter einem kleinen Dach, daneben Text in Creme auf Grün (die Blende des Vordachs). */
export function parkplatzZeile(ctx, [x, y, w, h], text) {
  const s = h * 0.86;
  const py = y + (h - s) / 2;
  ctx.fillStyle = css(FARBEN.blau);
  ctx.fillRect(x, py, s, s);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = s * 0.07;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.14, py + s * 0.34);
  ctx.lineTo(x + s * 0.5, py + s * 0.12);
  ctx.lineTo(x + s * 0.86, py + s * 0.34);
  ctx.stroke();
  setze(ctx, 'P', [x, py + s * 0.3, s, s * 0.66], { farbe: '#ffffff', max: s * 0.72 });
  setze(ctx, text, [x + s * 1.3, y, w - s * 1.3, h], { schrift: SCHRIFTEN.rund, farbe: css(FARBEN.creme), max: h * 0.8, links: true });
}

landmark('laFamila', {
  places: [LAFAMILA_ORT], slot: 'square', title: 'La Famila',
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
      tafel('kinderauto', 1.7, 0.9, 512, KINDERAUTO, STREET.top + 1.85, -1.42, 0, (ctx, w, h) => {
        rahmen(ctx, w, h, PAL.signYellow, PAL.red, h * 0.05);
        setze(ctx, '1 €', [w * 0.05, h * 0.06, w * 0.9, h * 0.58], { schrift: SCHRIFTEN.fett, farbe: css(PAL.red), max: h * 0.58 });
        setze(ctx, 'Auch für Erwachsene', [w * 0.05, h * 0.64, w * 0.9, h * 0.28], { schrift: SCHRIFTEN.rund, farbe: css(PAL.ink), max: h * 0.26 });
      }),
    ];
  },
}, markt);
