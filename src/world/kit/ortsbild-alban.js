// St. Alban’s Church in Kopenhagen, die Kirche direkt neben dem Gefionbrunnen: Wände aus grauem Feuerstein mit hellen Ecksteinen,
// spitze Fenster, ein rotbraunes Dach und links der schlanke Turm mit seinem Helm aus Stein.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, loft } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';

const ALBAN = {
  feuer: mix(STEIN.bruch, FASSADE.anthrazit, 0.6), hell: mix(mix(FASSADE.kiesel, STEIN.kalk, 0.3), STEIN.granit, 0.12), helm: mix(STEIN.grauwacke, STEIN.kalk, 0.2),
  dach: mix(mix(DECKE.dunkelrot, DECKE.braun, 0.7), HOLZ.dunkel, 0.3), glas: mix(P.glassDark, P.ink, 0.45), tuer: HOLZ.honig, eisen: P.ink, stufe: STEIN.granit,
};

export const albanKopenhagen = bruchstein(quader(bauwerk(34, 17, 36.4, b => {
  const { F, G, lod } = b;
  const { feuer, hell, helm, dach, glas, tuer, eisen, stufe } = ALBAN;
  const n = lod ? 4 : 8;

  /** Spitzbogen als Rahmen, unten offen: w und h sind das Licht, dick die Breite des Rahmens. */
  const rahmen = (x, y, w, h, dick, tief, farbe = hell) => {
    const [aussen, licht] = [arch(x, w + 2 * dick, y, h + dick * 1.6, n, true), arch(x, w, y, h, n, true)];
    F.extrude([...aussen.slice(1), aussen[0], ...[...licht.slice(1), licht[0]].reverse()], 0, tief, farbe, { caps: 'f', sides: !lod });
  };
  const bank = (x, y, w) => { if (!lod) F.box(x, y - 0.18, 0.08, w, 0.18, 0.22, hell, { skip: 'k', bottom: true }); };
  /** Schmales Fenster mit spitzem Bogen. */
  const lanzette = (x, y, w, h, dick = 0.16) => {
    rahmen(x, y, w, h, dick, 0.08);
    G.extrude(arch(x, w, y, h, n, true), 0.01, 0.035, glas, { caps: 'f', sides: false, licht: b.brennt(x, y) });
    bank(x, y, w + 2 * dick + 0.12);
  };
  /** Zwei Lanzetten unter einem gemeinsamen Bogen, darüber ein Dreipass. */
  const zweier = (x, y, w, h) => {
    rahmen(x, y, w, h, 0.17, 0.11);
    G.extrude(arch(x, w, y, h, n, true), 0, 0.03, glas, { caps: 'f', sides: false, licht: b.brennt(x, y) });
    const [lw, lh] = [w / 2 - 0.13, h - w * 0.66];
    const o = arch(x, w, y, h, n, true);
    const platte = [...o.slice(1), o[0]];
    for (const m of [x - w / 4, x + w / 4]) platte.push([m - lw / 2, y], ...arch(m, lw, y, lh, 4, true).slice(2).reverse(), [m + lw / 2, y]);
    F.extrude(platte, 0.03, 0.065, hell, { caps: 'f', sides: false });
    if (!lod) for (const [dx, dy] of [[0, 0.13], [-0.11, -0.05], [0.11, -0.05]]) b.at(0, 0, 0.075, 0, () => F.disc(x + dx * w, y + lh + (0.12 + dy) * w, 0, 0.1 * w, eisen, { seg: 7 }));
    bank(x, y, w + 0.46);
  };
  /** Ecksteine, abwechselnd lang und kurz: (x, z) ist die Ecke, sx und sz zeigen nach außen. */
  const ecksteine = (x, z, sx, sz, y0, y1) => {
    const m = lod ? 1 : Math.max(1, Math.round((y1 - y0) / 0.6));
    const h = (y1 - y0) / m;
    for (let i = 0; i < m; i++) {
      const [p, q] = lod ? [0.26, 0.26] : i % 2 ? [0.38, 0.2] : [0.2, 0.38];
      F.box(x - sx * (p / 2 - 0.02), y0 + i * h, z - sz * (q / 2 - 0.02), p, h, q, hell, { skip: `tb${sx > 0 ? 'l' : 'r'}${sz > 0 ? 'k' : 'f'}` });
    }
  };
  /** Schräge Abdeckung eines Pfeilers: vorn bei d0, oben bei d1. */
  const schraege = (x, y, w, d0, d1, h, farbe = hell) => {
    const [l, r] = [x - w / 2, x + w / 2];
    F.quad([l, y, d0], [r, y, d0], [r, y + h, d1], [l, y + h, d1], farbe);
    F.tri([l, y, d1], [l, y, d0], [l, y + h, d1], farbe);
    F.tri([r, y, d0], [r, y, d1], [r, y + h, d1], farbe);
  };
  /** Strebepfeiler vor der Wand: stufen = [Höhe, Tiefe] von unten nach oben. */
  const strebe = (x, w, stufen) => {
    let y = 0;
    for (const [i, [y1, d]] of stufen.entries()) {
      const next = stufen[i + 1]?.[1] ?? 0;
      F.box(x, y, d / 2, w, y1 - y, d, feuer, { skip: 'kb' });
      for (const s of [-1, 1]) ecksteine(x + (s * w) / 2, d, s, 1, y, y1);
      schraege(x, y1, w + 0.06, d + 0.05, next, 0.35 + (d - next) * 0.9);
      y = y1;
    }
  };
  /** Giebelwand in der Ebene z = 0, die den First überragt, mit heller Abdeckung und einem Kreuz. */
  const giebel = (w, yt, yf, kreuz = true) => {
    const r = w / 2;
    F.extrude([[-r, yt], [r, yt], [0, yf]], -0.5, 0, feuer);
    F.extrude([[r + 0.42, yt - 0.34], [0, yf + 0.5], [-r - 0.42, yt - 0.34], [-r, yt - 0.34], [0, yf - 0.02], [r, yt - 0.34]], -0.6, 0.14, hell, { down: hell });
    if (!kreuz) return;
    F.box(0, yf + 0.4, -0.23, 0.16, 1.15, 0.16, hell, { skip: 'b' });
    F.box(0, yf + 0.98, -0.23, 0.62, 0.16, 0.15, hell, { bottom: true });
  };
  const satteldach = (x, z, w, d, yt, rh, axis) => b.gable(x, yt, z, w, d, rh, dach, { axis, og: -0.12, oe: 0.22, soffit: hell });

  // ---------------------------------------------------------------- Das Langhaus
  const [xl, zl] = [-1, -8.1]; // Mitte
  F.box(xl, 0, zl, 13.8, 7.4, 8.4, feuer, { skip: 'tb' });
  satteldach(xl, zl, 13.8, 8.4, 7.4, 5.8, 'x');
  b.at(xl, 0, zl + 4.2, 0, () => {
    F.box(0, 0, 0.09, 13.8, 0.8, 0.18, hell, { skip: 'kb' });
    F.box(0, 2.5, 0.05, 13.8, 0.16, 0.12, hell, { skip: 'k', bottom: true });
    F.box(0, 6.84, 0.08, 13.7, 0.32, 0.16, hell, { skip: 'k', bottom: true });
    for (const x of [-4.55, -1.08, 2.14, 5.28]) zweier(x, 2.9, 1.3, 3.75);
    for (const x of [-2.82, 0.53, 3.72]) strebe(x, 0.66, [[2.6, 0.95], [5.6, 0.7]]);
  });
  // der Giebel nach Westen neben dem Turm und der nach Osten über dem niedrigeren Chor
  b.at(xl - 6.9, 0, zl, -Math.PI / 2, () => {
    giebel(8.4, 7.4, 13.2);
    for (const x of [1.4, 2.5]) lanzette(x, 5.2, 0.55, 2.7, 0.14);
  });
  b.at(xl + 6.9, 0, zl, Math.PI / 2, () => giebel(8.4, 7.4, 13.2));

  // ---------------------------------------------------------------- Der Chor
  const [xc, wc, dc] = [9.65, 7.5, 6.8];
  F.box(xc, 0, zl, wc, 6.6, dc, feuer, { skip: 'tb' });
  satteldach(xc, zl, wc, dc, 6.6, 4.8, 'x');
  F.box(xc, 6.08, zl + dc / 2 + 0.07, wc - 0.1, 0.3, 0.14, hell, { skip: 'k', bottom: true });
  b.at(xc + wc / 2, 0, zl, Math.PI / 2, () => {
    giebel(dc, 6.6, 11.4);
    F.box(0, 0, 0.08, dc - 0.2, 0.8, 0.16, hell, { skip: 'kb' });
    lanzette(0, 3, 0.95, 4.6, 0.22);
    for (const s of [-1, 1]) {
      lanzette(s * 1.75, 3, 0.8, 3.5, 0.2);
      strebe(s * 3.01, 0.7, [[2.8, 1.1], [5.7, 0.75]]);
      F.box(s * 0.24, 9.02, 0.045, 0.26, 0.86, 0.03, eisen, { skip: 'k' });
    }
    // das kleine Zwillingsfenster im Giebel über dem hellen Band
    F.box(0, 8.86, 0.02, 1, 1.18, 0.04, hell, { skip: 'k', bottom: true });
    F.box(0, 8.4, 0.05, 4.1, 0.2, 0.12, hell, { skip: 'k', bottom: true });
  });

  // ---------------------------------------------------------------- Der Anbau mit dem runden Fenster
  const [xa, wa] = [9.7, 5];
  F.box(xa, 0, -4.4, wa, 4.9, 4.4, feuer, { skip: 'tbk' });
  satteldach(xa, -4.5, wa, 4.6, 4.9, 4.4, 'z');
  b.at(xa, 0, -2.2, 0, () => {
    giebel(wa, 4.9, 9.3);
    F.box(0, 0, 0.09, wa, 0.8, 0.18, hell, { skip: 'kb' });
    for (const x of [-0.85, 0, 0.85]) lanzette(x, 2.7, 0.42, 1.35, 0.15);
    F.disc(0, 6.1, 0.06, 1.02, hell, { seg: lod ? 8 : 18 });
    if (lod) F.disc(0, 6.1, 0.075, 0.68, eisen, { seg: 6 });
    else {
      for (let i = 0; i < 6; i++) F.disc(Math.sin((i * Math.PI) / 3) * 0.48, 6.1 + Math.cos((i * Math.PI) / 3) * 0.48, 0.075, 0.24, eisen, { seg: 8 });
      F.disc(0, 6.1, 0.08, 0.2, eisen, { seg: 8 });
    }
    for (const s of [-1, 1]) strebe(s * (wa / 2 - 0.32), 0.62, [[2.3, 0.85], [4.2, 0.55]]);
  });

  // ---------------------------------------------------------------- Die Vorhalle mit dem Portal
  const [xv, wv] = [-7.1, 4.4];
  F.box(xv, 0, -2.6, wv, 4.5, 3.4, feuer, { skip: 'tb' });
  F.box(-8.9, 0, -5.7, 1.9, 4.2, 3.2, feuer, { skip: 'tb' });
  F.box(-8.9, 4.2, -5.8, 2.1, 0.3, 3.2, hell, { skip: 'k', bottom: true });
  F.box(xv, 4.5, -2.6, wv + 0.2, 0.42, 3.6, hell, { bottom: true });
  b.at(xv, 0, -0.9, 0, () => {
    // Giebel über dem Portal, darin der gestufte Bogen und die Tür aus Holz
    F.extrude([[-1.75, 0], [1.75, 0], [1.75, 4.3], [0, 6.1], [-1.75, 4.3]], -0.4, 0.3, feuer);
    F.extrude([[1.95, 4.02], [0, 6.05 + 0.34], [-1.95, 4.02], [-1.75, 4.02], [0, 6.06], [1.75, 4.02]], -0.5, 0.42, hell, { down: hell });
    F.box(0, 6.3, -0.04, 0.15, 0.95, 0.15, hell, { skip: 'b' });
    F.box(0, 6.78, -0.04, 0.54, 0.15, 0.14, hell, { bottom: true });
    b.at(0, 0, 0.3, 0, () => {
      rahmen(0, 0.5, 1.8, 3, 0.55, 0.1);
      rahmen(0, 0.5, 1.8, 3, 0.26, 0.2);
      F.extrude(arch(0, 1.8, 0.5, 3, n, true), 0.01, 0.05, tuer, { caps: 'f', sides: false });
      if (!lod) {
        F.box(0, 0.5, 0.07, 0.07, 2.9, 0.05, eisen, { skip: 'kb' });
        for (const s of [-1, 1]) for (const y of [1.1, 2.1]) F.box(s * 0.48, y, 0.065, 0.66, 0.09, 0.04, eisen, { skip: 'k', bottom: true });
      }
      b.at(0, 0, 0.06, 0, () => nischenwand(b, 1.3, 4.35, 4.95, [-0.4, 0, 0.4], 0.24, 0.48, 0.05, hell, true));
    });
    for (let i = 0; i < 3; i++) F.box(0, 0, 0.66 - i * 0.1, 3 - i * 0.24, 0.16 * (i + 1), 0.72 - i * 0.2, stufe, { skip: 'kb' });
    for (const s of [-1, 1]) strebe(s * 1.98, 0.5, [[2.6, 0.55], [4.4, 0.35]]);
  });
  b.at(xv - wv / 2, 0, -2.6, -Math.PI / 2, () => {
    lanzette(-0.3, 1.9, 0.5, 1.6);
    lanzette(0.5, 1.9, 0.5, 1.6);
  });
  b.at(-9.85, 0, -5.7, -Math.PI / 2, () => { for (const x of [-0.95, 0.05]) lanzette(x, 1.7, 0.42, 1.5, 0.14); });

  // ---------------------------------------------------------------- Der Turm
  const [xt, zt, r] = [-11.3, -10.2, 2.7];
  F.box(xt, 0, zt, 2 * r, 18.8, 2 * r, feuer, { skip: 'tb' });
  for (let k = 0; k < 4; k++) b.at(xt, 0, zt, (k * Math.PI) / 2, () => b.at(0, 0, r, 0, () => {
    if (k === 2) return; // hinten sieht ihn niemand
    F.box(0, 0, 0.09, 2 * r, 0.9, 0.18, hell, { skip: 'kb' });
    for (const y of [6.5, 11.15, 12.9]) F.box(0, y, 0.07, 2 * r - 0.1, 0.18, 0.14, hell, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) strebe(s * (r - 0.36), 0.7, [[5.4, 1.05], [10.6, 0.78], [16.4, 0.46]]);
    if (k !== 1) lanzette(0, 3.6, 0.56, 2.1);
    if (k !== 1) for (const x of [-0.6, 0.6]) lanzette(x, 7.7, 0.42, 2);
    // die kleinen Bögen unter der Glockenstube
    b.at(0, 0, 0.14, 0, () => nischenwand(b, 3.4, 11.36, 12.84, [-1.32, -0.66, 0, 0.66, 1.32], 0.44, 1.12, 0.12, hell, true));
    // die Glockenstube: in der Mitte das große Fenster mit seinen Läden, links und rechts ein blinder Bogen
    zweier(0, 13.5, 1.35, 4.2);
    for (const s of [-1, 1]) rahmen(s * 1.32, 13.6, 0.42, 3.4, 0.14, 0.1);
    if (!lod) for (let i = 0; i < 9; i++) F.box((i / 8 - 0.5) * 4.6, 18.34, 0.09, 0.2, 0.22, 0.18, hell, { skip: 'kt', bottom: true });
  }));
  for (const s of [-1, 1]) for (const q of [-1, 1]) if (s > 0 || q > 0) ecksteine(xt + s * r, zt + q * r, s, q, 16.7, 18.55);
  F.box(xt, 18.55, zt, 2 * r + 0.34, 0.34, 2 * r + 0.34, hell, { bottom: true });
  // der Helm: unten viereckig, dann achteckig, mit Luken in drei Reihen
  const acht = (h, c = 0.586 * h) => chamfer(2 * h, 2 * h, c, xt, zt);
  const breit = y => 1.74 - (y - 22.6) * 0.1302;
  loft(F, [[acht(3.08, 0.03), 18.86], [acht(2.42, 0.42), 20.2], [acht(1.74), 22.6], [acht(0.1), 35.2]], helm, { bottom: true });
  const luke = (rot, y, w, h) => b.at(xt, 0, zt, rot, () => {
    const vorn = breit(y) + 0.12;
    F.extrude([[-w / 2, y], [w / 2, y], [w / 2, y + h * 0.62], [0, y + h], [-w / 2, y + h * 0.62]], breit(y + h) - 0.25, vorn, helm);
    b.at(0, 0, vorn, 0, () => F.extrude(arch(0, w * 0.5, y + 0.12, h * 0.66, lod ? 2 : 4, true), 0, 0.02, eisen, { caps: 'f', sides: false }));
  });
  for (let k = 0; k < 4; k++) {
    luke((k * Math.PI) / 2, 21.3, 1, 2.9);
    luke((k * Math.PI) / 2 + Math.PI / 4, 26, 0.62, 1.7);
    luke((k * Math.PI) / 2, 30.2, 0.36, 1.1);
  }
  F.ball(xt, 35.25, zt, 0.17, helm, { ws: 7, hs: 5 });
  F.box(xt, 35.3, zt, 0.09, 1.1, 0.09, eisen, { skip: 'b' });
  F.box(xt, 35.86, zt, 0.52, 0.09, 0.08, eisen, { bottom: true });
}), ALBAN.hell, ALBAN.helm), ALBAN.feuer);
