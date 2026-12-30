// Königstein im Taunus, das Ende der Hauptstraße: das Alte Rathaus auf dem unteren Burgtor, rechts daneben das gelbe Giebelhaus.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S vergrößert am Ende alles. x = 0 ist die linke Kante des Rathauses, z = 0 seine Vorderwand.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { fachwerk } from './ortsbild-fachwerk.js';

const { PI, cos, sin } = Math;
const S = 1.35;
const FARBE = {
  weiss: mix(PUTZ.hell[0], FASSADE.weiss, 0.4), rot: mix(HOLZ.falun, HOLZ.ochsenblut, 0.3), schiefer: mix(DECKE.schiefer, DECKE.anthrazit, 0.5), gewoelbe: mix(STEIN.bruch, HOLZ.schwarz, 0.45), stein: mix(STEIN.bruch, STEIN.sandstein, 0.3), gelb: mix(PUTZ.bunt[0], PUTZ.land[3], 0.4), rosa: mix(HOLZ.falun, LACK.lachs, 0.35),
  ziegel: mix(DECKE.braun, DECKE.anthrazit, 0.25), dunkel: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), laden: mix(FASSADE.kiesel, FASSADE.anthrazit, 0.3), tuer: HOLZ.dunkel, gold: mix(P.gold, LACK.sonne, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4),
};
const beide = fn => { fn(-1); fn(1); };
const F2 = fachwerk(FARBE.rot, FARBE.weiss);

// ==== Einzelteile ==========================================================================================================================
/** Bei Tag sind die Scheiben auf den Fotos dunkel. Nur wo abends Licht brennt, sitzt Glas. */
const scheibe = (b, x, y, fn) => (b.brennt(x, y) ? fn(b.G, FARBE.glas, { licht: true }) : fn(b.F, FARBE.dunkel));
/** Weißes Sprossenfenster: x Mitte, y Unterkante. Das Oberlicht sitzt hinter dem breiten Querholz. */
function fenster(b, x, y, w, h, z) {
  const { F, lod } = b;
  F.box(x, y, z + 0.03, w, h, 0.1, FARBE.weiss, { skip: 'k', bottom: true });
  scheibe(b, x, y, (G, farbe, o) => { for (const s of [-1, 1]) for (const [v, t] of lod ? [[0.08, 0.86]] : [[0.08, 0.54], [0.7, 0.24]]) G.rect(x + s * w * 0.21, y + h * v, z + 0.09, w * 0.3, h * t, farbe, o); });
  if (!lod) F.rect(x, y + h * 0.35, z + 0.1, w * 0.72, 0.045, FARBE.weiss);
}
/** Zelt- oder Haubenring: Sechseck um (x, z), eine Kante zeigt nach vorn. */
const sechs = (x, z, r) => ngon(6, r, PI / 2).map(([p, q]) => [p + x, q + z]);

// ==== Das Alte Rathaus =====================================================================================================================
const [B, T, STOCK, TRAUFE, FIRST] = [12.5, 8.3, 7.5, 10.65, 5.1];
const [TOR, TW, TH] = [8.1, 3.5, 5.3];
function unterbau(b) {
  const { F, lod } = b;
  const { weiss, stein, dunkel, rot, eisen, laden, gewoelbe } = FARBE;
  const n = lod ? 6 : 14;
  // Das alte Burgtor: eine Durchfahrt mit Spitzbogen durch den weißen Block
  F.extrude([[0, 0], [B, 0], [B, STOCK], [0, STOCK]], -0.5, 0, weiss, { caps: 'f', holes: [arch(TOR, TW, 0, TH, n, true)] });
  const [l, r] = [TOR - TW / 2 - 0.4, TOR + TW / 2 + 0.4];
  F.box(l / 2, 0, (-T - 0.5) / 2, l, STOCK, T - 0.5, weiss, { skip: 'bf' });
  F.box((r + B) / 2, 0, (-T - 0.5) / 2, B - r, STOCK, T - 0.5, weiss, { skip: 'bf' });
  F.extrude([[l, 0], [r, 0], [r, STOCK], [l, STOCK]], -T, -0.5, gewoelbe, { caps: 'b', holes: [arch(TOR, TW, 0, TH, n, true)] });
  F.extrude(arch(TOR, TW + 0.8, 0, TH + 0.5, n, true), 0, 0.09, stein, { caps: 'f', holes: [arch(TOR, TW, 0, TH, n, true)] });
  // Zwei rote Stützen tragen hinten im Tor das Gebälk
  for (const [x, z] of [[TOR - 0.75, -4.6], [TOR - 0.1, -6.4]]) { F.box(x, 0, z, 0.55, 0.6, 0.55, stein, { skip: 'b' }); F.box(x, 0.6, z, 0.34, 4.5, 0.34, rot, { skip: 'b' }); }
  // Links ein Gitterfenster, rechts die Schießscharte
  F.box(2.5, 1.5, 0.03, 1.15, 1.45, 0.1, stein, { skip: 'k', bottom: true });
  F.rect(2.5, 1.65, 0.09, 0.85, 1.15, dunkel);
  F.box(11.35, 1.9, 0.02, 0.5, 1.2, 0.08, stein, { skip: 'k', bottom: true });
  F.rect(11.35, 2.2, 0.07, 0.12, 0.7, dunkel);
  if (lod) return;
  for (let i = 0; i < 5; i++) F.rect(2.18 + i * 0.16, 1.65, 0.1, 0.04, 1.15, laden);
  F.extrude(ngon(4, 0.24, 0).map(([p, q]) => [p + TOR, q + TH + 0.3]), 0.1, 0.12, rot, { caps: 'f' });
  // Laterne am Tor
  F.rod([5.7, 3.7, 0], [5.7, 3.9, 0.55], 0.04, eisen, { seg: 4 });
  F.frust(5.7, 3.05, 0.55, 0.22, 0.22, 0.4, 0.4, 0.6, weiss, { bottom: true });
  F.frust(5.7, 3.65, 0.55, 0.48, 0.48, 0.06, 0.06, 0.25, eisen, { bottom: true });
}
/** Fenster der Schauseite: linke Kante und Breite. */
const REIHE = [[1.3, 0.95], [2.36, 0.95], [4.95, 0.98], [7.55, 0.86], [8.49, 0.86], [9.43, 0.86], [10.37, 0.86]];
function fachwerkgeschoss(b) {
  const { F, lod } = b;
  const { weiss, rot } = FARBE;
  const [y, h, vor] = [STOCK + 0.02, TRAUFE - STOCK, 0.22];
  F.box(B / 2, y, (vor - T) / 2 - 0.03, B + 0.24, h - 0.05, T + vor + 0.1, weiss, { bottom: true });
  b.at(0, 0, vor + 0.02, 0, () => {
    // Schwelle mit den Balkenköpfen, Brustriegel und Rähm
    F.box(B / 2, y - 0.12, 0.02, B + 0.36, 0.16, 0.2, rot, { bottom: true });
    F.box(B / 2, y + 0.26, 0.03, B + 0.36, 0.26, 0.2, rot, { bottom: true });
    if (!lod) for (let i = 0; i < 17; i++) F.box(0.1 + i * 0.77, y + 0.04, 0.02, 0.34, 0.22, 0.12, rot, { skip: 'kbt' });
    F.box(B / 2, y + 1.32, 0.02, B + 0.26, 0.17, 0.12, rot, { bottom: true });
    F.box(B / 2, y + h - 0.3, 0.02, B + 0.3, 0.3, 0.14, rot, { bottom: true });
    const pfosten = (x, w = 0.2) => F.box(x, y + 0.5, 0.015, w, h - 0.78, 0.11, rot, { skip: 'kbt' });
    pfosten(0.02, 0.3); pfosten(B - 0.02, 0.3);
    for (const x of [1.16, 3.42, 4.83, 6.05, 7.42, 11.37]) pfosten(x, 0.18);
    for (const [x, w] of REIHE) fenster(b, x + w / 2, y + 1.5, w - 0.04, h - 1.84, 0.01);
    // Die beiden „Männer“: Ständer mit langen Fußstreben und kurzen Kopfbügeln
    for (const x of [4.12, 6.74]) {
      pfosten(x, 0.26);
      if (!lod) beide(s => { F2.strebe(b, [x + s * 0.62, y + 0.5], [x + s * 0.06, y + 2.05], 0.16); F2.strebe(b, [x + s * 0.06, y + 2.0], [x + s * 0.5, y + h - 0.3], 0.2); });
    }
    if (lod) return;
    F2.strebe(b, [0.2, y + 2.55], [1.06, y + 2.2], 0.16); F2.strebe(b, [0.22, y + 1.5], [0.6, y + 0.5], 0.16);
    F2.strebe(b, [B - 0.2, y + 2.55], [11.48, y + 2.2], 0.16); F2.strebe(b, [B - 0.22, y + 1.4], [11.6, y + 0.5], 0.16);
    // Zierfelder unter den Fenstern: Gitter, Stern und Raute
    const mitte = y + 0.92;
    const gitter = x => { for (const d of [-0.42, 0, 0.42]) for (const s of [-1, 1]) { const [a, e] = [Math.max(-0.42, d - 0.4), Math.min(0.42, d + 0.4)]; F2.strebe(b, [x + a, mitte + s * (a - d)], [x + e, mitte + s * (e - d)], 0.09); } };
    const stern = x => { for (let i = 0; i < 8; i++) { const [a, r] = [i * PI / 4, i % 2 ? 0.5 : 0.3]; F.tri([x + cos(a - 0.5) * 0.13, mitte + sin(a - 0.5) * 0.13, 0.062], [x + cos(a + 0.5) * 0.13, mitte + sin(a + 0.5) * 0.13, 0.062], [x + cos(a) * r, mitte + sin(a) * r, 0.062], rot, { beide: true }); } };
    const raute = x => { F.rect(x, y + 0.52, 0.06, 0.9, 0.8, rot); F.poly([[x, mitte - 0.3, 0.075], [x + 0.26, mitte, 0.075], [x, mitte + 0.3, 0.075], [x - 0.26, mitte, 0.075]], weiss); };
    gitter(1.78); stern(2.84); raute(7.98); stern(8.92); raute(9.86); gitter(10.8);
  });
}
function rathausdach(b) {
  const { F, lod } = b;
  const { weiss, rot, schiefer, eisen } = FARBE;
  const y = TRAUFE + 0.02;
  b.dach(() => b.gable(B / 2, y, -T / 2 + 0.1, B + 0.2, T + 0.5, FIRST, schiefer, { axis: 'x', giebel: weiss, oe: 0.32, og: 0.3 }));
  // Die beiden Giebel in Fachwerk
  for (const [x, a, zm] of [[-0.12, -PI / 2, -T / 2 + 0.1], [B + 0.12, PI / 2, -T / 2 + 0.1]]) b.at(x, 0, zm, a, () => {
    F2.wand(b, T + 0.2, STOCK + 0.02, TRAUFE - STOCK, [3, 0, 0, 4]);
    F2.giebel(b, T + 0.4, y, FIRST - 0.15, 1);
  });
  for (const x of [-0.1, B + 0.1]) F.lathe(x, 0, -T / 2 + 0.1, [[0.28, y + FIRST - 0.2], [0.1, y + FIRST + 0.25], [0.18, y + FIRST + 0.5], [0.05, y + FIRST + 0.7], [0.02, y + FIRST + 1.2]], eisen, { seg: lod ? 5 : 8 });
  // Zwei winzige Gauben
  for (const x of [3.9, 9.7]) {
    F.box(x, y + 1.05, -0.75, 0.62, 0.62, 1, rot, { skip: 'b' });
    if (!lod) F.rect(x, y + 1.15, -0.235, 0.36, 0.42, weiss);
    b.dach(() => b.gable(x, y + 1.67, -0.8, 0.7, 1.2, 0.42, schiefer, { axis: 'z', giebel: rot, oe: 0.05, og: 0.08 }));
  }
}
/** Der Dachreiter: verschieferter Schaft mit Uhr, rote Laterne mit Schalläden, Haube mit Knopf und Wetterfahne. */
function dachreiter(b) {
  const { F, lod } = b;
  const { rot, schiefer, laden, gold, dunkel, weiss, eisen } = FARBE;
  const [x, z] = [5.3, -T / 2 + 0.1];
  const ring = r => sechs(x, z, r);
  b.dach(() => loft(F, [[ring(1.85), 13.4], [ring(1.5), 15], [ring(1.42), 16.7]], schiefer, {}));
  loft(F, [[ring(1.55), 16.6], [ring(1.55), 16.85], [ring(1.36), 16.9], [ring(1.36), 18.75], [ring(1.62), 18.95], [ring(1.82), 19.2]], rot, { bottom: true });
  const wand = 1.36 * cos(PI / 6);
  for (let i = 0; i < 6; i++) b.at(x, 0, z, PI / 6 + i * PI / 3, () => {
    if (lod && i > 1 && i < 4) return;
    F.extrude(arch(0, 1.02, 17.05, 1.55, lod ? 5 : 10), wand, wand + 0.04, laden, { caps: 'f' });
    F.extrude(arch(0, 0.78, 17.17, 1.32, lod ? 5 : 10), wand + 0.055, wand + 0.06, dunkel, { caps: 'f', sides: false });
    if (!lod) for (let k = 0; k < 5; k++) F.box(0, 17.28 + k * 0.21, wand + 0.07, 0.72, 0.09, 0.05, laden, { skip: 'k', bottom: true });
  });
  // Die Uhr sitzt auf der Seite, die nach rechts vorn schaut
  b.at(x, 0, z, PI / 6, () => {
    const r = 1.46 * cos(PI / 6);
    F.extrude(ngon(lod ? 10 : 20, 0.62, 0).map(([p, q]) => [p, q + 15.9]), r - 0.1, r + 0.03, gold, { caps: 'f' });
    F.extrude(ngon(lod ? 10 : 20, 0.5, 0).map(([p, q]) => [p, q + 15.9]), r + 0.03, r + 0.045, mix(dunkel, HOLZ.gruen, 0.3), { caps: 'f', sides: false });
    if (lod) return;
    F.extrude(ngon(16, 0.24, 0).map(([p, q]) => [p, q + 15.9]), r + 0.05, r + 0.055, weiss, { caps: 'f', sides: false });
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; F.tri([sin(a - 0.09) * 0.3, 15.9 + cos(a - 0.09) * 0.3, r + 0.06], [sin(a + 0.09) * 0.3, 15.9 + cos(a + 0.09) * 0.3, r + 0.06], [sin(a) * 0.46, 15.9 + cos(a) * 0.46, r + 0.06], gold, { beide: true }); }
    F.tri([-0.05, 15.88, r + 0.07], [0.05, 15.88, r + 0.07], [0.3, 16.1, r + 0.07], gold, { beide: true });
    F.tri([-0.05, 15.92, r + 0.075], [0.05, 15.88, r + 0.075], [-0.34, 15.66, r + 0.075], gold, { beide: true });
  });
  b.dach(() => loft(F, [[ring(1.86), 19.2], [ring(1.5), 19.42], [ring(1.44), 19.9], [ring(1.3), 20.4], [ring(0.95), 20.85], [ring(0.5), 21.15], [ring(0.24), 21.7]], schiefer, { bottom: true }));
  F.rod([x, 21.6, z], [x, 22.5, z], 0.13, eisen, { seg: 6 });
  F.ball(x, 22.55, z, 0.25, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.rod([x, 22.7, z], [x, 23.8, z], 0.04, eisen, { seg: 4 });
  if (!lod) beide(s => F.tri([x, 23, z], [x + s * 0.42, 23.35, z], [x, 23.45, z], eisen, { beide: true }));
}

// ==== Das gelbe Giebelhaus =================================================================================================================
const [HX, HB, HT, HTRAUFE, HFIRST] = [15.3, 9, 8.4, 5.7, 4.5];
function giebelhaus(b) {
  const { F, lod } = b;
  const { gelb, rosa, stein, ziegel, tuer, eisen, rot, weiss } = FARBE;
  const xm = HX + HB / 2;
  F.box(xm, 0, -HT / 2, HB, HTRAUFE, HT, gelb, { skip: 'bt' });
  F.box(xm, 0, -HT / 2, HB + 0.16, 0.5, HT + 0.16, stein, { skip: 'b' });
  b.dach(() => b.gable(xm, HTRAUFE, -HT / 2, HB, HT, HFIRST, ziegel, { axis: 'z', giebel: gelb, oe: 0.6, og: 0.55 }));
  // Ortgang und Pfettenköpfe aus rotem Holz
  b.at(xm, 0, 0.5, 0, () => beide(s => {
    const [p, q] = [[s * (HB / 2 + 0.5), HTRAUFE - 0.62], [0, HTRAUFE + HFIRST - 0.12]];
    F.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1] - 0.34, 0], [p[0], p[1] - 0.26, 0], rot, { beide: true });
    if (!lod) for (const [u, v] of [[HB / 2 - 0.1, HTRAUFE - 0.5], [HB / 4, HTRAUFE + HFIRST / 2 - 0.5]]) F.box(s * u, v, -0.24, 0.26, 0.26, 0.5, rot, { bottom: true });
  }));
  /** Fenster mit rotem Gewände, oben leicht gerundet. */
  const gross = (x, y, w, h) => {
    const n = lod ? 4 : 8;
    const stich = (br, u, hoch) => { const r = br / 2; return [[x - r, u], [x + r, u], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 - 1; return [x - a * r, u + hoch + 0.16 * (1 - a * a)]; })]; };
    F.extrude(stich(w + 0.44, y - 0.24, h + 0.44), 0, 0.07, rosa, { caps: 'f' });
    F.extrude(stich(w, y, h), 0.07, 0.085, weiss, { caps: 'f', sides: false });
    scheibe(b, x, y, (G, farbe, o) => { for (const s of [-1, 1]) for (const [v, t] of lod ? [[0.06, 0.9]] : [[0.06, 0.27], [0.36, 0.27], [0.7, 0.27]]) G.rect(x + s * w * 0.225, y + h * v, 0.1, w * 0.35, h * t, farbe, o); });
  };
  b.at(0, 0, 0, 0, () => {
    for (const u of [1.35, 3.45, 5.55, 7.65]) gross(HX + u, 3.55, 0.92, 1.35);
    for (const u of [1.6, 5.7, 7.75]) gross(HX + u, 0.95, 0.96, 1.3);
    for (const u of [3.75, 5.25]) { F.box(HX + u, 6.75, 0.02, 0.95, 1.2, 0.08, rosa, { skip: 'k', bottom: true }); fenster(b, HX + u, 6.87, 0.7, 0.96, 0.04); }
    // Die Haustür im Steinbogen, daneben zwei Lampen
    F.extrude(arch(HX + 3.65, 1.7, 0, 2.75, lod ? 5 : 10), 0.08, 0.14, stein, { caps: 'f' });
    F.extrude(arch(HX + 3.65, 1.2, 0, 2.45, lod ? 5 : 10), 0.15, 0.155, tuer, { caps: 'f', sides: false });
    if (!lod) { F.rect(HX + 3.65, 1.25, 0.17, 0.62, 0.7, FARBE.glas); beide(s => F.box(HX + 3.65 + s * 1.12, 2.1, 0.14, 0.2, 0.42, 0.3, eisen, { bottom: true })); }
  });
  // Die rechte Seite, an der man vorbeifährt: dieselben Fenster
  b.at(HX + HB, 0, 0, PI / 2, () => { for (const u of [1.7, 4.2, 6.7]) { gross(u, 3.55, 0.92, 1.35); gross(u, 0.95, 0.96, 1.3); } });
}

export const altesRathausKoenigstein = davorFrei(bauwerk(35, 13, 32.2, b => {
  platzpflaster(b.F, -16.6, 3.6, 0, -T * S);
  b.xf([-12.15 * S, 0, 0], [0, 0, 0], S, () => {
    unterbau(b);
    fachwerkgeschoss(b);
    rathausdach(b);
    dachreiter(b);
    giebelhaus(b);
  });
}));
