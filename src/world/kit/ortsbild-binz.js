// Zwei Bädervillen aus Binz, jede nach einem Foto von vorn: ein weißes Haus, dessen ganze Schauseite aus Veranden mit Laubsägearbeit
// besteht, und die Villa Marianne mit ihren zwei Ecktürmen. Vorbilder und was fehlt: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { DECKE, FASSADE, PAL as P } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { chamfer, grow, prism, spire } from './wahrzeichen-formen.js';

const { floor, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const [holz, putz, schatten] = [P.tuenche[0], P.tuenche[1], P.tuenche[3]];
const fuge = mix(P.tuenche[3], FASSADE.zink, 0.7);
const durchbruch = mix(FASSADE.zink, FASSADE.anthrazit, 0.45);
const rinne = mix(DECKE.zinn, FASSADE.anthrazit, 0.4);
const ziegel = mix(DECKE.dunkelrot, P.roof[0], 0.15);

/** Brett voller Laubsägearbeit: Rauten und dazwischen kleine Zwickel, durch die der Schatten dahinter scheint. */
function laubsaege(b, u, y, w, h) {
  const { F } = b;
  F.box(u, y, 0.03, w, h, 0.06, holz, { skip: 'k', bottom: true });
  if (b.lod) { F.rect(u, y + h * 0.3, 0.075, w - 0.2, h * 0.4, mix(holz, durchbruch, 0.4)); return; }
  const n = floor((w - 0.1) / 0.3);
  const [s, m] = [(w - 0.1) / n, y + h / 2];
  for (let i = 0; i < n; i++) {
    const x = u - w / 2 + 0.05 + (i + 0.5) * s;
    F.quad([x - s * 0.34, m, 0.075], [x, m - h * 0.34, 0.075], [x + s * 0.34, m, 0.075], [x, m + h * 0.34, 0.075], durchbruch);
    if (i) for (const p of [-1, 1]) F.tri([x - s * 0.66, m + p * h * 0.36, 0.075], [x - s * 0.34, m + p * h * 0.36, 0.075], [x - s / 2, m + p * h * 0.14, 0.075], durchbruch, { beide: true });
  }
}
/** Brüstung aus Brettern, unten zu Spitzen gesägt. */
function bretter(b, u, y, w, h) {
  const { F } = b;
  F.box(u, y, 0.02, w, h, 0.04, holz, { skip: 'k', bottom: true });
  F.box(u, y + h - 0.06, 0.06, w, 0.1, 0.12, holz, { skip: 'k', bottom: true });
  if (b.lod) return;
  const n = floor(w / 0.2);
  for (let i = 1; i < n; i++) F.rect(u - w / 2 + i * w / n, y + 0.02, 0.048, 0.03, h - 0.1, fuge);
  for (let i = 0; i < n; i++) { const x = u - w / 2 + i * w / n; F.tri([x + 0.02, y, 0.03], [x + w / n / 2, y - 0.14, 0.03], [x + w / n - 0.02, y, 0.03], holz, { beide: true }); }
}
/** Drei Fenster in einem Rahmen: in der Mitte das breite mit Sprossen, links und rechts je ein schmales. */
function fenstergruppe(b, u, y, h, breit = 0.95) {
  b.win(u, y, breit, h, { frame: FASSADE.weiss, cross: 2, sill: false });
  if (!b.lod) beide(s => b.win(u + s * (breit / 2 + 0.32), y, 0.24, h, { frame: FASSADE.weiss, cross: 0, sill: false, fw: 0.07 }));
}

export const villaVeranden = bauwerk(14, 11, 10, b => {
  const { F, lod } = b;
  const [vorn, mitte, wand, tief] = [-1.35, -0.95, -2.75, -10.2];
  const traufe = 7.45;
  F.box(0, 0, (wand + tief) / 2, 13.5, traufe, wand - tief, putz, { skip: 'tb' });
  // Links und rechts je zwei Fenstergruppen in zwei Geschossen
  beide(s => {
    const [m, w] = [s * 4.52, 4.64];
    F.box(m, 0, (vorn + wand) / 2, w, traufe, vorn - wand, holz, { skip: 'tbk' });
    b.at(m, 0, vorn, 0, () => {
      for (const y of [0.12, 4.1]) {
        bretter(b, 0, y, w, 0.93);
        beide(p => fenstergruppe(b, p * 1.14, y + 1.08, y > 1 ? 1.5 : 1.95));
        beide(p => laubsaege(b, p * 1.14, y > 1 ? 6.82 : 3.24, 2.12, 0.4));
        for (const p of [-2.27, 0, 2.27]) F.box(p, y, 0.06, 0.14, y > 1 ? 3.3 : 3.6, 0.16, holz, { skip: 'kb' });
      }
      F.box(0, 3.72, 0.1, w, 0.13, 0.26, rinne, { skip: 'k', bottom: true });
      if (!lod) for (let i = 0; i < 5; i++) F.box(-2 + i, 3.5, 0.12, 0.12, 0.2, 0.24, holz, { skip: 'kt', bottom: true });
    });
  });
  b.hip(0, traufe - 0.05, (vorn + tief) / 2, 13.7, vorn - tief, 1.15, rinne, { oe: 0.36, soffit: holz });
  // In der Mitte der Windfang, offen bis zur Haustür, darüber das Erkerzimmer unter seinem flachen Giebel
  F.box(0, 3.7, (mitte + wand) / 2, 4.4, 4.75, mitte - wand, holz, { skip: 'tk', bottom: true });
  F.box(0, 7, wand - 1.6, 4.4, 1.45, 3.2, holz, { skip: 'tbf' });
  for (const x of [-2.12, -1.06, 1.06, 2.12]) F.box(x, 0, mitte - 0.09, 0.16, 3.7, 0.16, holz, { skip: 'tb' });
  F.box(0, 0, (mitte + wand) / 2, 4.4, 0.14, mitte - wand, FASSADE.kiesel, { skip: 'bk' });
  b.at(0, 0, mitte - 0.12, 0, () => {
    beide(s => { bretter(b, s * 1.59, 0.14, 0.9, 0.9); laubsaege(b, s * 1.59, 3.24, 0.9, 0.4); });
    laubsaege(b, 0, 3.24, 1.96, 0.4);
  });
  b.at(0, 0, wand, 0, () => {
    F.box(0, 0.14, 0.05, 1.5, 2.1, 0.1, FASSADE.weiss, { skip: 'bk' });
    beide(s => { b.G.rect(s * 0.36, 1.15, 0.11, 0.46, 0.85, durchbruch); F.rect(s * 0.36, 0.3, 0.105, 0.5, 0.6, schatten); });
    b.win(0, 2.36, 1.3, 0.65, { arch: true, frame: FASSADE.weiss });
  });
  b.at(0, 0, mitte, 0, () => {
    bretter(b, 0, 4.1, 4.4, 0.93);
    fenstergruppe(b, 0, 5.18, 1.5, 0.9);
    beide(s => b.win(s * 1.62, 5.18, 0.62, 1.5, { frame: FASSADE.weiss, cross: 2, sill: false }));
    beide(s => laubsaege(b, s * 1.64, 6.82, 0.98, 0.4));
    laubsaege(b, 0, 6.82, 2.04, 0.4);
    for (const x of [-2.13, -1.1, 1.1, 2.13]) F.box(x, 4.1, 0.06, 0.14, 3.3, 0.16, holz, { skip: 'kb' });
    F.box(0, 3.72, 0.1, 4.5, 0.13, 0.26, rinne, { skip: 'k', bottom: true });
    bretter(b, 0, 7.4, 4.4, 1);
  });
  b.gable(0, 8.42, mitte - 2.3, 4.4, 4.6, 0.95, rinne, { axis: 'z', oe: 0.72, og: 0.62, giebel: holz, soffit: holz });
  // Im Giebel die Laubsägearbeit zwischen Mittelpfosten und Bogen
  b.at(0, 0, mitte + 0.02, 0, () => {
    F.box(0, 8.42, 0.05, 0.12, 0.8, 0.1, holz, { skip: 'kt', bottom: true });
    for (const [x, y, r] of lod ? [] : [[0.35, 8.72, 0.17], [0.76, 8.66, 0.15], [1.14, 8.6, 0.12], [1.46, 8.55, 0.08]]) beide(s => F.quad([s * x - r, y, 0.03], [s * x, y - r, 0.03], [s * x + r, y, 0.03], [s * x, y + r, 0.03], durchbruch));
  });
});

export const villaMarianne = bauwerk(15, 11, 10.8, b => {
  const { F, lod } = b;
  const [tx, tz] = [5.16, -2.75];
  const [front, unten, oben] = [-1.8, 3.8, 6.45];
  // Das Haus zwischen und hinter den Türmen, vorn im ersten Stock die offene Loggia
  F.box(0, 0, -7.1, 13.6, oben, 6, putz, { skip: 'tb' });
  F.box(0, 0, (front - 4.1) / 2, 6.4, unten, front + 4.1, putz, { skip: 'bk' });
  F.box(0, unten - 0.02, -3.75, 6.4, oben - unten, 0.8, putz, { skip: 'tbk' });
  b.hip(0, oben, -5.75, 13.5, 8, 2.3, ziegel, { oe: 0.34, soffit: holz });
  // Zwei Türme mit abgeschrägten Ecken, um jeden laufen drei Gesimse
  beide(s => {
    const x = s * tx;
    const form = chamfer(4.44, 4.44, 0.92, x, tz);
    prism(F, form, 0, 7.72, putz, { top: false });
    prism(F, grow(form, 0.07), 0, 0.5, schatten);
    for (const [y, h] of [[1, 0.13], [3.86, 0.22], [4.84, 0.14], [7.5, 0.24]]) prism(F, grow(form, 0.08), y, y + h, FASSADE.weiss, { bottom: true });
    spire(F, grow(form, 0.46), 7.72, 9.85, ziegel, { ax: x, az: tz, bottom: true });
    prism(F, grow(form, 0.48), 7.6, 7.73, rinne, { bottom: true });
    b.organisch(() => { F.ball(x, 10.02, tz, 0.13, rinne, { ws: 7, hs: 5 }); });
    F.rod([x, 9.7, tz], [x, 10.6, tz], 0.03, rinne, { seg: 4 });
    b.at(x, 0, tz + 2.22, 0, () => { for (const [y, h] of [[1.28, 1.95], [5.06, 1.68]]) b.win(0, y, 1.16, h, { frame: FASSADE.weiss, cross: 2 }); });
    beide(p => b.at(x + p * 1.76, 0, tz + 1.76, p * PI / 4, () => { for (const [y, h] of [[1.28, 1.95], [5.06, 1.68]]) b.win(0, y, 0.52, h, { frame: FASSADE.weiss, cross: lod ? 0 : 1 }); }));
  });
  b.at(0, 0, front, 0, () => {
    for (const u of [0.42, 2.02]) b.win(u, 1.28, 0.86, 1.8, { frame: FASSADE.weiss, cross: 2 });
    // Haustür mit Glas, darüber das kleine rote Satteldach auf zwei Streben, davor zwei Stufen
    F.box(-1.65, 0.36, 0.05, 1.5, 2.6, 0.1, FASSADE.weiss, { skip: 'k' });
    beide(s => b.G.rect(-1.65 + s * 0.34, 0.9, 0.11, 0.52, 1.25, durchbruch));
    b.G.rect(-1.65, 2.32, 0.11, 1.22, 0.46, durchbruch);
    for (const [y, d] of [[0, 0.8], [0.18, 0.42]]) F.box(-1.65, y, d / 2, 1.9, 0.18, d, FASSADE.kiesel, { skip: 'bk' });
    b.gable(-1.65, 3.12, 0.42, 2.3, 0.84, 0.55, ziegel, { axis: 'z', oe: 0.22, og: 0.1, giebel: FASSADE.weiss, soffit: FASSADE.weiss });
    if (!lod) beide(s => F.rod([-1.65 + s * 1.02, 2.5, 0.04], [-1.65 + s * 1.02, 3.1, 0.7], 0.05, FASSADE.weiss, { seg: 4 }));
    // Loggia: geschlossene Brüstung, drei Pfosten mit geschweiften Streben, oben der Balken mit seinen Köpfen
    F.box(0, unten - 0.1, 0.06, 6.1, 0.95, 0.14, holz, { bottom: true });
    F.box(0, unten + 0.85, 0.06, 6.1, 0.1, 0.24, FASSADE.weiss, { bottom: true });
    F.box(0, unten - 0.16, 0.12, 6.1, 0.1, 0.3, rinne, { skip: 'k', bottom: true });
    for (const u of [-2.92, 0, 2.92]) {
      F.box(u, unten + 0.9, 0.06, 0.15, 1.6, 0.15, FASSADE.weiss, { skip: 'tb' });
      for (const s of u ? [-Math.sign(u)] : [-1, 1]) F.extrude([[u + s * 0.07, 5.55], [u + s * 0.17, 5.55], [u + s * 0.32, 5.95], [u + s * 0.72, 6.2], [u + s * 0.72, 6.3], [u + s * 0.07, 6.3]], 0.02, 0.1, FASSADE.weiss, { caps: lod ? 'f' : 'fb', sides: !lod });
    }
    // (unter dem Dachrand: Zwanzig Zentimeter höher steckten Balken und Köpfe im Dach)
    F.box(0, 6.02, 0.06, 6.1, 0.24, 0.18, FASSADE.weiss, { bottom: true });
    if (!lod) for (let i = 0; i < 7; i++) F.box(-2.7 + i * 0.9, 6.05, 0.2, 0.11, 0.13, 0.14, FASSADE.weiss, { skip: 'k', bottom: true });
  });
  // Tür und Fenster hinten in der Loggia
  b.at(0, 0, -3.35, 0, () => { b.win(-1.9, unten + 0.1, 0.9, 1.95, { frame: FASSADE.weiss, cross: 1, sill: false }); b.win(1.3, unten + 0.8, 1.9, 1.2, { frame: FASSADE.weiss, cross: 2 }); });
});
