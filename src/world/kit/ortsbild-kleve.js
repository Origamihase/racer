// Kleve, die Schwanenburg von der Auffahrt aus: das gelbe Torhaus, dahinter der Schwanenturm mit Wehrgängen, Uhr und goldenem Schwan,
// links der Backsteinflügel mit seinen Arkaden und über ihm der Spiegelturm.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S verkleinert am Ende alles. x = 0 ist die linke Kante des Torhauses, z = 0 seine Vorderwand.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { RINDE } from '../../curve.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei, klinker, quader, sockelMitTor } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { zufall } from './ortsbild-fels.js';

const { PI, cos, sin } = Math;
const S = 0.74;
const FARBE = {
  gelb: mix(PUTZ.land[1], PUTZ.bunt[0], 0.4), stein: mix(STEIN.sandstein, STEIN.bruch, 0.3), bank: mix(STEIN.bruch, FASSADE.schiefer, 0.4), schiefer: mix(DECKE.schiefer, DECKE.anthrazit, 0.5),
  tuff: mix(mix(STEIN.grauwacke, STEIN.kalk, 0.35), STEIN.bruch, 0.2), putz: mix(STEIN.kalk, STEIN.grauwacke, 0.35), quader: mix(STEIN.kalk, FASSADE.kiesel, 0.4), braun: mix(BACKSTEINE.backstein[3], STEIN.bruch, 0.4),
  ziegel: mix(BACKSTEINE.backstein[2], mix(STEIN.bruch, STEIN.sandstein, 0.35), 0.55), dunkelziegel: mix(BACKSTEINE.gracht[0], BACKSTEINE.backstein[3], 0.3), spiegel: mix(BACKSTEINE.backstein[1], STEIN.sandstein, 0.5),
  weiss: FASSADE.weiss, dunkel: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), rot: LACK.geranie, gold: mix(P.gold, LACK.sonne, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4), wiese: P.grass[1],
};
const beide = fn => { fn(-1); fn(1); };

// ==== Einzelteile ==========================================================================================================================
/** Bei Tag sind die Scheiben auf den Fotos dunkel. Nur wo abends Licht brennt, sitzt Glas. */
const scheibe = (b, x, y, fn) => (b.brennt(x, y) ? fn(b.G, FARBE.glas, { licht: true }) : fn(b.F, FARBE.dunkel));
/** Weißes Fenster mit Sprossen: x Mitte, y Unterkante. bank: dunkle Fensterbank. */
function fenster(b, x, y, w, h, z, { bank = true, rahmen = FARBE.weiss } = {}) {
  const { F, lod } = b;
  F.box(x, y - 0.06, z + 0.02, w + 0.24, h + 0.16, 0.09, rahmen, { skip: 'k', bottom: true });
  if (bank && !lod) F.box(x, y - 0.24, z + 0.07, w + 0.5, 0.18, 0.22, FARBE.bank, { skip: 'k', bottom: true });
  scheibe(b, x, y, (G, farbe, o) => G.rect(x, y + 0.02, z + 0.08, w, h, farbe, o));
  if (lod) return;
  F.rect(x, y + 0.02, z + 0.094, 0.11, h, rahmen);
  for (const k of [0.33, 0.66]) F.rect(x, y + h * k, z + 0.096, w, 0.08, rahmen);
}
/** Kleine Schleppgaube mit Giebelchen auf der vorderen Dachfläche. */
function gaube(b, x, y, z, w = 1.5) {
  const { F, lod } = b;
  F.box(x, y, z - 1.1, w, 1.05, 2.2, FARBE.schiefer, { skip: 'b' });
  scheibe(b, x, y, (G, farbe, o) => G.rect(x, y + 0.2, z + 0.03, w - 0.44, 0.74, farbe, o));
  F.box(x, y + 0.12, z, w - 0.3, 0.9, 0.04, FARBE.weiss, { skip: 'k', bottom: true });
  if (!lod) F.rect(x, y + 0.2, z + 0.042, 0.08, 0.74, FARBE.weiss);
  b.dach(() => b.gable(x, y + 1.05, z - 0.95, w + 0.2, 2.5, 0.62, FARBE.schiefer, { axis: 'z', giebel: FARBE.schiefer, oe: 0.08, og: 0.12 }));
}
/** Walmdach über [x0, x1, z0, z1] mit First längs x. walm: Länge der Walme links und rechts. */
function walmdach(b, [x0, x1, z0, z1], y, h, [l, r], farbe, e = 0.5) {
  const zm = (z0 + z1) / 2;
  b.dach(() => loft(b.F, [[[[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]], y], [[[x0 + l, zm - 0.06], [x1 - r, zm - 0.06], [x1 - r, zm + 0.06], [x0 + l, zm + 0.06]], y + h]], farbe, { bottom: true }));
}
/** Vier Seiten eines quadratischen Turms: fn(Seite) zeichnet auf der Wand, x um die Mitte, z = 0 auf der Wandfläche. */
function seiten(b, x, z, w, fn, welche = [0, 1, 2, 3]) {
  for (const i of welche) { const a = i * PI / 2; b.at(x + sin(a) * w / 2, 0, z + cos(a) * w / 2, a, () => fn(i)); }
}
/** Fries aus kleinen Spitzbögen unter einem Wehrgang, w breit. */
function bogenfries(b, w, y, n, farbe, tief = 0.36) {
  const { F, lod } = b;
  const s = w / n;
  if (lod) return void F.box(0, y + 0.55, tief / 2, w, 0.5, tief, farbe, { skip: 'k', bottom: true });
  for (let i = 0; i <= n; i++) F.box(-w / 2 + i * s, y, tief / 2 - 0.02, s * 0.36, 0.75, tief - 0.04, farbe, { skip: i % n ? 'kt' : 't', bottom: true }); // (die an den Ecken stehen halb über)
  for (let i = 0; i < n; i++) F.rect(-w / 2 + (i + 0.5) * s, y + 0.1, 0.014, s * 0.62, 0.66, FARBE.dunkel);
}
/** Brüstung mit Zinnen auf einer Seite, zwischen je zwei Zinnen ein roter Laden. */
function brustwehr(b, w, y, n, farbe, laden) {
  const { F, lod } = b;
  const s = w / (2 * n - 1);
  for (let i = 0; i < n; i++) F.box(-w / 2 + s * (2 * i + 0.5), y, -0.3, s, 0.95, 0.6, farbe, { skip: 'b' });
  if (laden && !lod) for (let i = 0; i + 1 < n; i++) F.box(-w / 2 + s * (2 * i + 1.5), y + 0.05, -0.4, s, 0.62, 0.08, FARBE.rot, { skip: 'b' });
}

// ==== Der Schwanenturm =====================================================================================================================
const [TX, TZ] = [8.8, -17.7];
function schwanenturm(b) {
  const { F, lod } = b;
  const { tuff, quader: ecke, putz, braun, ziegel, schiefer, gold, eisen } = FARBE;
  const kasten = (y0, y1, w, farbe, o = { skip: 'b' }) => F.box(TX, y0, TZ, w, y1 - y0, w, farbe, o);
  kasten(0, 25.9, 13.4, tuff);
  // Eckquader aus Trachyt, abwechselnd lang und kurz
  if (!lod) for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1]]) for (let i = 0; i < 17; i++) { const [p, q] = i % 2 ? [1.2, 0.7] : [0.7, 1.2]; F.box(TX + sx * (6.73 - p / 2), 8.2 + i * 1.02, TZ + sz * (6.73 - q / 2), p, 0.72, q, ecke, { skip: 'b' }); }
  // Helle Putzflächen auf der Wand, dazwischen das nackte Mauerwerk
  if (!lod) seiten(b, TX, TZ, 13.4, i => { for (let k = 0; k < 9; k++) { const [u, y] = [-3.6 + (k % 3) * 3.1 + zufall(k, i) * 1.4, 13 + Math.floor(k / 3) * 3.4 + zufall(k + 3, i) * 1.2]; F.extrude(ngon(7, 1.7 + zufall(k, i + 5) * 0.8, k).map(([p, q]) => [p * 1.25 + u, q * 0.85 + y]), 0, 0.012 + (k % 3) * 0.006, putz, { caps: 'f', sides: false }); } }, [0, 1]);
  seiten(b, TX, TZ, 13.4, () => { for (const [y, w, h] of [[21.7, 1, 1.9], [17.6, 1.05, 2.1], [12.2, 1.7, 2.7]]) fenster(b, 0.6, y, w, h, 0.02, { rahmen: ecke, bank: false }); }, [0, 1, 3]);
  // Erster Wehrgang: leicht vorkragend auf dem Spitzbogenfries
  seiten(b, TX, TZ, 13.4, () => bogenfries(b, 14.1, 25.05, 13, braun));
  kasten(25.8, 28.6, 14.12, braun, { bottom: true });
  seiten(b, TX, TZ, 14.12, () => brustwehr(b, 14.12, 28.6, 8, braun, true));
  // Die beiden oberen Geschosse, schmaler, mit der Uhr auf jeder Seite
  kasten(28.5, 37.2, 11.4, ziegel);
  if (!lod) seiten(b, TX, TZ, 11.4, () => F.box(0, 28.6, 0.05, 11.3, 0.5, 0.12, ecke, { skip: 'kb' }));
  seiten(b, TX, TZ, 11.4, i => {
    for (const [u, y] of [[-3.8, 30], [0, 30], [3.8, 30], [-3.9, 34.4], [3.9, 34.4]]) fenster(b, u, y, 0.7, 1.1, 0, { rahmen: ecke, bank: false });
    uhr(b, 0, 33.6, i);
    bogenfries(b, 12, 36.3, 11, ziegel);
  });
  kasten(37.1, 39.3, 12.02, ziegel, { bottom: true });
  seiten(b, TX, TZ, 12.02, () => brustwehr(b, 9, 39.3, 5, ziegel, true));
  // Eckwarten auf ihren Kragsteinen, eine mit spitzem Schieferhut
  for (const [i, [sx, sz]] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].entries()) {
    const acht = r => ngon(8, r, PI / 8).map(([p, q]) => [p + TX + sx * 5.55, q + TZ + sz * 5.55]);
    loft(F, [[acht(0.55), 35.4], [acht(0.8), 36], [acht(1.15), 36.6], [acht(1.3), 37]], ziegel, { bottom: true, top: false });
    loft(F, [[acht(1.28), 37], [acht(1.28), 40.9]], ziegel, {});
    if (i === 3) b.dach(() => loft(F, [[acht(1.5), 40.92], [acht(0.05), 43.4]], schiefer, { bottom: true }));
    else if (!lod) for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; F.box(TX + sx * 5.55 + sin(a) * 0.85, 40.9, TZ + sz * 5.55 + cos(a) * 0.85, 0.62, 0.6, 0.62, ziegel, { skip: 'b' }); }
  }
  // Das spitze Dach, geschweift, mit Laterne und dem vergoldeten Schwan
  const eck = r => [[TX - r, TZ - r], [TX + r, TZ - r], [TX + r, TZ + r], [TX - r, TZ + r]];
  b.dach(() => loft(F, [[eck(4.6), 39.2], [eck(3.1), 41.3], [eck(2), 43.6], [eck(1.42), 45.6]], schiefer, { smooth: 0.5 }));
  const l = r => ngon(8, r, PI / 8).map(([p, q]) => [p + TX, q + TZ]);
  loft(F, [[l(1.5), 45.5], [l(1.5), 45.9], [l(1.1), 46], [l(1.1), 48]], schiefer, { bottom: true });
  if (!lod) for (let i = 0; i < 8; i++) b.at(TX, 0, TZ, i * PI / 4, () => F.rect(0, 46.35, 1.1 * cos(PI / 8) + 0.012, 0.5, 1.35, FARBE.dunkel));
  b.dach(() => loft(F, [[l(1.45), 47.95], [l(0.95), 48.6], [l(0.45), 50.2], [l(0.06), 52.4]], schiefer, { bottom: true }));
  F.rod([TX, 52, TZ], [TX, 53, TZ], 0.07, eisen, { seg: 4 });
  schwan(b, TX, 53, TZ, gold);
}
/** Uhr ohne Zifferblatt: zwölf helle Strahlen auf der Mauer und zwei Zeiger. */
function uhr(b, x, y, wo) {
  const { F, lod } = b;
  const { weiss, gold } = FARBE;
  const strich = (a, r0, r1, dicke, farbe, z) => { const [s, c] = [sin(a), cos(a)]; F.quad([x + s * r0 - c * dicke, y + c * r0 + s * dicke, z], [x + s * r0 + c * dicke, y + c * r0 - s * dicke, z], [x + s * r1 + c * dicke, y + c * r1 - s * dicke, z], [x + s * r1 - c * dicke, y + c * r1 + s * dicke, z], farbe, { beide: true }); };
  if (lod && wo > 1) return;
  for (let i = 0; i < 12; i++) strich(i * PI / 6, 1.1, 2.05, 0.15, i % 3 ? weiss : gold, 0.03);
  strich(2.75, -0.2, 1.4, 0.07, gold, 0.05);
  strich(5.4, -0.2, 0.95, 0.1, gold, 0.06);
}
/** Der goldene Schwan auf der Spitze, im Profil. */
function schwan(b, x, y, z, gold) {
  const { F, lod } = b;
  F.ball(x, y + 0.42, z, 0.5, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7, sy: 0.72 });
  F.rod([x + 0.3, y + 0.5, z], [x + 0.52, y + 1.05, z], 0.11, gold, { seg: 5 });
  F.rod([x + 0.52, y + 1.03, z], [x + 0.3, y + 1.45, z], 0.09, gold, { seg: 5 });
  F.ball(x + 0.36, y + 1.5, z, 0.16, gold, { ws: 6, hs: 5 });
  F.rod([x + 0.44, y + 1.5, z], [x + 0.72, y + 1.42, z], 0.05, FARBE.rot, { seg: 4 });
  beide(s => F.tri([x - 0.2, y + 0.45, z + s * 0.3], [x - 0.95, y + 0.95, z + s * 0.24], [x + 0.2, y + 0.8, z + s * 0.36], gold, { beide: true }));
}

// ==== Das gelbe Torhaus ====================================================================================================================
const [B, T, TRAUFE] = [30, 10.4, 11.7];
const ACHSEN = [3.1, 8.2, 14, 20.1, 25.8];
function torhaus(b) {
  const { F, lod } = b;
  const { gelb, stein, bank, schiefer, dunkel, eisen, weiss } = FARBE;
  F.box(B / 2, 0, -T / 2, B, TRAUFE, T, gelb, { skip: 'bt' });
  b.at(B / 2, 0, -T / 2, 0, () => sockelMitTor(F, B, T, 0.55, 0.12, bank, [[0, 14 - B / 2, 1.45]]));
  F.box(B / 2, TRAUFE - 0.42, -T / 2, B + 0.5, 0.42, T + 0.5, stein, { bottom: true });
  for (const [i, x] of ACHSEN.entries()) {
    fenster(b, x, 7.15, 1.4, 2.75, 0);
    // Verdachung auf zwei Konsolen
    F.box(x, 10.55, 0.16, 2.5, 0.26, 0.5, stein, { skip: 'k', bottom: true });
    F.box(x, 10.2, 0.05, 2.1, 0.35, 0.16, stein, { skip: 'k', bottom: true });
    if (!lod) beide(s => F.box(x + s * 0.92, 9.9, 0.12, 0.26, 0.64, 0.3, stein, { skip: 'kt', bottom: true }));
    if (i !== 2) fenster(b, x, 1.9, 1.45, 2.95, 0);
  }
  // Das Portal: breiter Steinrahmen mit Muschelgiebel, im Durchgang das Licht des Hofs, darüber das Wappen
  const n = lod ? 6 : 12;
  F.extrude([[12, 0], [16, 0], [16, 5.5], [12, 5.5]], 0, 0.3, stein, { caps: 'f', holes: [arch(14, 2.9, 0.01, 4.4, n)] });
  F.extrude(arch(14, 2.9, 0, 4.4, n), 0.02, 0.03, dunkel, { caps: 'f', sides: false });
  F.extrude(arch(14.1, 1.7, 0, 3.3, n), 0.03, 0.045, mix(gelb, bank, 0.35), { caps: 'f', sides: false });
  if (!lod) { F.rect(13.8, 1.2, 0.06, 0.62, 1.6, weiss); for (let i = 1; i < 6; i++) F.rod([14, 3.05, 0.08], [14 + cos(i * PI / 6) * 1.4, 3.05 + sin(i * PI / 6) * 1.4, 0.08], 0.04, eisen, { seg: 4 }); F.box(14, 3, 0.09, 2.9, 0.1, 0.08, eisen, { skip: 'k', bottom: true }); }
  F.box(14, 5.5, 0.26, 4.5, 0.3, 0.62, stein, { skip: 'k', bottom: true });
  if (!lod) { beide(s => F.box(14 + s * 1.75, 0, 0.3, 0.62, 5.2, 0.22, stein, { skip: 'kb' })); for (const [u, r] of [[-0.9, 0.24], [-0.3, 0.32], [0.3, 0.32], [0.9, 0.24]]) F.ball(14 + u, 5, 0.3, r, stein, { ws: 6, hs: 4 }); }
  F.box(14, 5.98, 0.08, 2, 1, 0.22, bank, { skip: 'k', bottom: true });
  if (!lod) for (const u of [-0.55, 0, 0.55]) F.ball(14 + u, 6.48, 0.19, 0.24, stein, { ws: 6, hs: 4 });
  // Zwei Wandlaternen
  if (!lod) beide(s => { F.rod([14 + s * 2.7, 3.7, 0], [14 + s * 2.7, 3.85, 0.42], 0.04, eisen, { seg: 4 }); F.box(14 + s * 2.7, 3.2, 0.42, 0.34, 0.5, 0.34, eisen, { bottom: true }); });
  walmdach(b, [0, B, -T, 0], TRAUFE + 0.01, 5.2, [6.6, 6.6], schiefer);
  for (const x of [8.2, 14, 20.1]) gaube(b, x, TRAUFE + 1.25, -1);
  if (!lod) F.box(24.6, TRAUFE + 1.8, -6.6, 0.9, 4.4, 1.2, FARBE.ziegel, { skip: 'b' });
  // Die rechte Seite
  b.at(B, 0, -T / 2, PI / 2, () => { for (const u of [-3, 0, 3]) { fenster(b, u, 7.15, 1.4, 2.75, 0); fenster(b, u, 1.9, 1.45, 2.95, 0); } });
}

// ==== Backsteinflügel mit Arkaden und Spiegelturm ==========================================================================================
function arkadenfluegel(b) {
  const { F, lod } = b;
  const { dunkelziegel: ziegel, stein, dunkel, schiefer, putz, wiese } = FARBE;
  const [x0, x1, v, t] = [-19.4, 0, -5.6, 7.4];
  const m = (x0 + x1) / 2;
  const achsen = [-17.4, -13.9, -10.4, -6.9, -3.4];
  const n = lod ? 5 : 10;
  F.box(m, 0, v - 2.4 - (t - 2.4) / 2, x1 - x0, 9.6, t - 2.4, ziegel, { skip: 'b' });
  F.box(m, 4.6, v - 1.2, x1 - x0, 5, 2.4, ziegel, { skip: 'k', bottom: true });
  F.extrude([[x0, 0], [x1, 0], [x1, 4.6], [x0, 4.6]], v - 0.55, v, ziegel, { caps: 'fb', holes: achsen.map(x => arch(x, 2.7, 0.01, 4.1, n)) });
  F.box(m, 0, v - 2.38, x1 - x0 - 0.1, 4.5, 0.06, putz, { skip: 'kb' });
  F.box(x0 + 0.2, 0, v - 1.4, 0.4, 4.6, 1.9, ziegel, { skip: 'bt' });
  if (!lod) for (const x of achsen) { F.rect(x + 0.3, 0.1, v - 2.34, 1, 2.3, dunkel); F.box(x - 1.75, 2.5, v - 0.2, 0.86, 0.22, 0.62, stein, { bottom: true }); }
  for (const x of achsen) { fenster(b, x, 5.5, 1.05, 1.7, v); fenster(b, x, 8.1, 0.85, 0.9, v, { bank: false }); }
  F.box(m, 9.36, v - t / 2, x1 - x0 + 0.3, 0.3, t + 0.5, stein, { bottom: true });
  walmdach(b, [x0, x1 + 0.4, v - t, v], 9.67, 4.1, [4.4, 0], schiefer, 0.35);
  for (const x of [-14.6, -9.4, -4.2]) gaube(b, x, 10.8, v - 0.9, 1.3);
  b.at(x0, 0, v - t / 2, -PI / 2, () => { for (const u of [-1.6, 1.6]) fenster(b, u, 5.5, 1.05, 1.7, 0); });
  // Rasen im Vorhof hinter der Mauer
  b.organisch(() => F.box(m - 0.1, 0, -2, x1 - x0 - 0.6, 0.3, 6.4, wiese, { skip: 'b' }), RINDE);
}
function spiegelturm(b) {
  const { F, lod } = b;
  const { spiegel, stein, schiefer, eisen, gold } = FARBE;
  const [x, z, w] = [-12.6, -18.6, 10.8];
  F.box(x, 0, z, w, 22.2, w, spiegel, { skip: 'b' });
  seiten(b, x, z, w, () => {
    for (const y of [15, 18.6]) for (const u of [-3, 0, 3]) fenster(b, u, y, 1, 1.9, 0, { rahmen: stein, bank: false });
    bogenfries(b, w + 0.5, 21.2, 10, spiegel, 0.3);
  }, [0, 1, 3]);
  F.box(x, 22, z, w + 0.6, 1.5, w + 0.6, spiegel, { bottom: true });
  seiten(b, x, z, w + 0.6, () => brustwehr(b, w + 0.6, 23.5, 7, spiegel, false));
  const e = w / 2 - 0.5;
  b.dach(() => loft(F, [[[[x - e, z - e], [x + e, z - e], [x + e, z + e], [x - e, z + e]], 23.4], [[[x - 1.3, z - 0.08], [x + 1.3, z - 0.08], [x + 1.3, z + 0.08], [x - 1.3, z + 0.08]], 28.4]], schiefer, {}));
  for (const u of [-1.3, 1.3]) { F.rod([x + u, 28.2, z], [x + u, 30, z], 0.05, eisen, { seg: 4 }); if (!lod) F.tri([x + u, 29.4, z], [x + u + 0.8, 29.6, z], [x + u, 29.85, z], gold, { beide: true }); }
}
/** Die Mauer der Auffahrt mit zwei Pfeilern, darauf Steinkugeln, dazwischen das offene Gittertor. */
function auffahrt(b) {
  const { F, lod } = b;
  const { dunkelziegel: ziegel, bank, eisen } = FARBE;
  const z = 2;
  F.box(-11.7, 0, z, 15.2, 1.7, 0.6, ziegel, { skip: 'b' });
  F.box(-11.7, 1.7, z, 15.4, 0.2, 0.84, bank, { bottom: true });
  for (const [x, h, w] of [[-3.7, 2.9, 1.7], [0.6, 2.3, 1.4]]) {
    F.box(x, 0, z, w, h, w, ziegel, { skip: 'b' });
    F.box(x, h, z, w + 0.24, 0.22, w + 0.24, bank, { bottom: true });
    F.ball(x, h + 0.74, z, 0.56, bank, { ws: lod ? 8 : 14, hs: lod ? 6 : 10 });
  }
  if (lod) return;
  // Torflügel, nach innen aufgeschlagen
  for (const [x, a] of [[-2.8, 1.25], [-0.15, 1.9]]) b.at(x, 0, z, a, () => {
    for (const y of [0.35, 1.9]) F.box(0.75, y, 0, 1.5, 0.07, 0.07, eisen, { bottom: true });
    for (let i = 0; i <= 8; i++) F.box(i * 0.187, 0.35, 0, 0.045, 1.62 + sin(i * PI / 8) * 0.34, 0.045, eisen, { skip: 'b' });
  });
}

export const schwanenburgKleve = davorFrei(quader(klinker(bauwerk(38, 17.4, 40.6, b => b.xf([-5.3 * S, 0, 0], [0, 0, 0], S, () => {
  torhaus(b);
  schwanenturm(b);
  arkadenfluegel(b);
  spiegelturm(b);
  auffahrt(b);
})), FARBE.ziegel, FARBE.dunkelziegel, FARBE.braun, FARBE.spiegel), FARBE.tuff));
