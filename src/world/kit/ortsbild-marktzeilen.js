// Zwei Häuserzeilen am Markt (#680, Runde 6): Borken in Hessen mit dem Rathaus unter dem Dachreiter und Dettelbach mit dem spätgotischen
// Rathaus hinter dem Bach. Bis zum 1.1.2027 standen dort Fachwerkhäuser aus dem Sammelkasten und zwei Wehrtürme. Vorbilder: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, RINDE } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { fachwerk } from './ortsbild-fachwerk.js';
import { busch, fels, zufall } from './ortsbild-fels.js';
import { SURF } from './brunnen-formen.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { abs, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.4);

/** Fenster mit Rahmen, Kreuz und (o.laden) Läden in der Ebene z = 0. */
function fenster(b, x, y, w, h, { rahmen = FASSADE.weiss, gewaende = 0, laden = 0, kreuz = true } = {}) {
  const { F, G, lod } = b;
  if (gewaende) F.box(x, y - 0.16, 0.01, w + 0.34, h + 0.32, 0.1, gewaende, { skip: 'k', bottom: true });
  F.rect(x, y, 0.065, w, h, rahmen); G.rect(x, y + 0.07, 0.075, w - 0.14, h - 0.14, dunkel, { licht: b.brennt(x, y) });
  if (laden) beide(s => F.box(x + s * (w / 2 + w * 0.27 + (gewaende ? 0.17 : 0.03)), y - 0.04, 0.05, w * 0.5, h + 0.08, 0.08, laden, { skip: 'k', bottom: true }));
  if (lod || !kreuz) return;
  F.rect(x, y, 0.085, 0.08, h, rahmen); F.rect(x, y + h * 0.62, 0.09, w, 0.08, rahmen);
}
/** Haus mit dem Giebel nach vorn, seine Vorderwand bei z = 0. */
function giebelhaus(b, { w, d, h, rh, wand, dach, oe = 0.35, og = 0.3, sockel = STEIN.bruch }) {
  const { F } = b;
  F.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + rh], [-w / 2, h]], -d, 0, wand);
  F.box(0, 0, -d / 2, w + 0.12, 0.5, d + 0.12, sockel, { skip: 'b' });
  b.gable(0, h, -d / 2, w, d, rh, dach, { axis: 'z', oe, og });
}
/** Gaube mit Pultdach, das Fenster bei z = 0. */
function gaube(b, x, y, w, h, wand, dach, tief = 1.6) {
  const { F } = b;
  F.box(x, y, -tief / 2, w, h, tief, wand, { skip: 'bk' });
  b.dach(() => F.extrude([[x - w / 2 - 0.25, y + h - 0.06], [x + w / 2 + 0.25, y + h - 0.06], [x, y + h + w * 0.34]], -tief - 0.4, 0.22, dach));
}
const schlot = (b, x, y, z, h, farbe) => { b.F.box(x, y, z, 0.7, h, 0.7, farbe, { skip: 'b' }); b.F.box(x, y + h, z, 0.86, 0.16, 0.86, farbe, { bottom: true }); };

// ==== Borken (Hessen) =====================================================================================================================
const weinbalken = mix(LACK.weinrot, HOLZ.dunkel, 0.45);
const putzweiss = mix(FASSADE.weiss, FASSADE.creme, 0.3);
const schieferwand = mix(DECKE.schiefer, DECKE.anthrazit, 0.5);
const pfanne = mix(DECKE.rot, DECKE.hellrot, 0.35);
const hessisch = fachwerk(weinbalken, FASSADE.weiss);

/** Schmale Fensterpaare im hessischen Fachwerk. */
const paar = (b, x, y, h = 1.3) => beide(s => fenster(b, x + s * 0.42, y, 0.66, h));

export const marktBorken = davorFrei(teil(38, 16.5, 16.5, b => {
  const { F, lod } = b;
  // Links das schmale hohe Haus: unten verputzt, darüber drei Reihen Fachwerk, der obere Teil des Giebels weicht zurück
  b.at(-13.2, 0, -4.2, 0.2, () => {
    const [w, d] = [7.6, 8.6];
    const umriss = [[-w / 2, 0], [w / 2, 0], [w / 2, 7.4], [2.35, 9], [0, 11.6], [-2.35, 9], [-w / 2, 7.4]];
    F.extrude(umriss, -d, 0, putzweiss);
    F.box(0, 0, -d / 2, w + 0.12, 0.45, d + 0.12, STEIN.rotsand, { skip: 'b' });
    b.dach(() => { beide(s => { F.quad(...[[s * 4.35, 7, 0.35], [s * 2.3, 9.1, 0.35], [s * 2.3, 9.1, -d - 0.2], [s * 4.35, 7, -d - 0.2]].slice()[s > 0 ? 'slice' : 'reverse'](), pfanne, { beide: true }); F.extrude([[0, 11.55], [s * 2.55, 8.85], [s * 2.6, 9.1], [0, 11.85]], -d - 0.2, 0.35, pfanne); }); });
    const zeile = [3, 1, 1, 1, 4];
    b.at(0, 0, 0, 0, () => {
      for (const x of [-2.4, 0, 2.4]) fenster(b, x, 0.9, 0.85, 1.3);
      hessisch.wand(b, w, 2.7, 2.3, zeile); hessisch.wand(b, w, 5.05, 2.3, zeile);
      hessisch.wand(b, 4.7, 7.5, 1.75, [4, 1, 3]);
      beide(s => hessisch.strebe(b, [s * 2.3, 9.1], [0, 11.5], 0.24)); F.box(0, 9.25, 0.04, 4.1, 0.18, 0.12, weinbalken, { bottom: true }); fenster(b, 0, 9.55, 0.9, 0.8);
    });
    b.at(w / 2, 0, -d / 2, PI / 2, () => { hessisch.wand(b, d, 2.7, 2.3, [3, 1, 0, 1, 4]); hessisch.wand(b, d, 5.05, 2.2, [3, 1, 0, 1, 4]); });
    schlot(b, -0.9, 10.6, -3, 1.6, BACKSTEINE.backstein[1]);
  });
  // Daneben das Haus in Schiefer, sein Giebel dunkel bis auf die weißen Fenster
  b.at(-6, 0, -6, 0.1, () => {
    const [w, d] = [8, 8];
    giebelhaus(b, { w, d, h: 4.9, rh: 4, wand: schieferwand, dach: DECKE.pech });
    b.at(0, 0, 0, 0, () => {
      F.box(0, 0.5, 0.02, w - 0.02, 1.95, 0.06, PUTZ.land[1], { skip: 'kb' }); F.box(0, 2.42, 0.1, w + 0.2, 0.14, 0.26, schieferwand, { skip: 'k', bottom: true });
      F.box(0, 0.1, 0.06, 1.1, 2.1, 0.08, HOLZ.dunkel, { skip: 'k' });
      b.at(0, 0, 0.055, 0, () => { for (const x of [-2.9, -1.7, 1.7, 2.9]) fenster(b, x, 0.95, 0.75, 1.15); });
      for (const x of [-2.5, -1.4, 1.4, 2.5]) fenster(b, x, 3.1, 0.7, 1.15); beide(s => fenster(b, s * 1.05, 5.5, 0.65, 0.95));
      if (!lod) for (let i = 0; i < 12; i++) { const y = 2.75 + i * 0.5; const halb = y < 4.9 ? w / 2 : w / 2 * (1 - (y - 4.9) / 4); F.rect(0, y, 0.012, 2 * halb - 0.2, 0.05, DECKE.pech); }
    });
    schlot(b, -1.2, 7.6, -2.6, 1.7, BACKSTEINE.backstein[2]); schlot(b, 1, 7.8, -4.6, 1.5, BACKSTEINE.backstein[2]);
  });
  // In der Mitte das Rathaus über Eck: links der Giebel, oben verschiefert, rechts die lange Seite, auf dem First der Dachreiter
  b.at(3, 0, -7.9, -0.78, () => {
    const [w, d, h, rh] = [8.2, 10.4, 7.1, 5.1];
    b.at(0, 0, d / 2, 0, () => {
      giebelhaus(b, { w, d, h, rh, wand: putzweiss, dach: pfanne, oe: 0.55, og: 0.35, sockel: STEIN.rotsand });
      hessisch.wand(b, w, 0.5, 3.2, [4, 2, 3, 2, 3]); hessisch.wand(b, w + 0.1, 3.8, 3.2, [3, 2, 4, 2, 4]);
      for (const y of [1.75, 5.05]) beide(s => paar(b, s * 1.64, y));
      // Im Giebel eine Reihe Fachwerk, darüber Schiefer
      F.box(0, 7.1, 0.05, w - 0.5, 0.2, 0.14, weinbalken, { bottom: true }); F.box(0, 9, 0.05, w * 0.6, 0.2, 0.14, weinbalken, { bottom: true });
      F.extrude([[-2.42, 9.2], [2.42, 9.2], [0, 12]], 0.01, 0.07, schieferwand, { caps: 'f' });
      for (const x of [-1.35, 1.35]) F.box(x, 7.25, 0.04, 0.17, 1.8, 0.1, weinbalken, { skip: 'kbt' }); paar(b, 0, 7.55, 1.2);
      if (!lod) beide(s => { hessisch.strebe(b, [s * 1.45, 7.3], [s * 2.5, 9]); hessisch.strebe(b, [s * 3.4, 7.3], [s * 2.1, 9]); });
      // Dachreiter mit Schalläden und spitzem Helm
      F.box(0, 11, -1, 1.5, 2.6, 1.5, schieferwand, { skip: 'b' });
      for (let i = 0; i < 4; i++) b.at(0, 0, -1, i * PI / 2, () => b.at(0, 0, 0.75, 0, () => { F.box(0, 12.3, 0.03, 0.9, 1.05, 0.06, HOLZ.braun, { skip: 'k', bottom: true }); for (let k = 0; k < (lod ? 0 : 4); k++) F.rect(0, 12.4 + k * 0.24, 0.07, 0.8, 0.07, HOLZ.schwarz); }));
      b.dach(() => loft(F, [[ngon(4, 1.55, PI / 4, 0, 0, 0, -1), 13.5], [ngon(4, 0.62, PI / 4, 0, 0, 0, -1), 14.3], [ngon(4, 0.03, PI / 4, 0, 0, 0, -1), 15.9]], DECKE.schieferhell, { smooth: 2, bottom: true }));
    });
    b.at(w / 2, 0, 0, PI / 2, () => {
      hessisch.wand(b, d, 0.5, 3.2, [4, 2, 3, 2, 3, 2]); hessisch.wand(b, d, 3.8, 3.2, [3, 2, 4, 2, 4, 2]);
      for (const y of [1.75, 5.05]) for (const i of [1, 3, 5]) paar(b, (i - 2.5) * d / 6, y);
      b.at(0, 0, -1.15, 0, () => { for (const x of [-2.2, 2.9]) { gaube(b, x, 8.3, 1.5, 1.15, schieferwand, pfanne, 1.9); F.box(x, 8.5, 0.03, 0.8, 0.8, 0.06, HOLZ.braun, { skip: 'k', bottom: true }); } });
    });
  });
  // Das kleine Haus aus gelbem Klinker, davor die Hecke
  b.at(9.2, 0, -3.3, 0.45, () => {
    b.mauerwerk([STEIN.sandstein], () => giebelhaus(b, { w: 4, d: 4.6, h: 2.9, rh: 1.9, wand: STEIN.sandstein, dach: pfanne, sockel: putzweiss }));
    F.box(-2.02, 0.5, -2.3, 0.1, 2.3, 4.4, HOLZ.hell, { skip: 'b' });
  });
  // Rechts das Haus mit rotem Fachwerk und Ziegeln im Gefach
  b.at(14, 0, -5, 0.5, () => {
    const [w, d, h, rh] = [7.4, 8.2, 4.4, 4.5];
    const gefach = mix(BACKSTEINE.backstein[1], STEIN.rotsand, 0.5);
    b.mauerwerk([gefach], () => giebelhaus(b, { w, d, h, rh, wand: gefach, dach: pfanne, oe: 0.4, og: 0.3, sockel: STEIN.bruch }));
    b.at(-w / 2, 0, -d / 2, -PI / 2, () => { F.rect(0, 0.5, 0.05, d - 0.05, h - 0.55, putzweiss); for (const x of [-2.4, 0.4, 2.2]) F.box(x, 2.7, 0.05, 0.5, 0.7, 0.12, FASSADE.zink, { skip: 'k', bottom: true }); });
    const rotbalken = mix(LACK.weinrot, LACK.lachs, 0.3);
    for (const y of [0.5, 2, 4.2, 5.9, 7.3]) { const halb = y < h ? w / 2 : w / 2 * (1 - (y - h) / rh); F.box(0, y, 0.03, 2 * halb - 0.15, 0.17, 0.1, rotbalken, { bottom: true }); }
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.2; const bis = h + rh * (1 - abs(x) / (w / 2)) - 0.35; F.box(x, 0.6, 0.025, 0.15, bis - 0.6, 0.08, rotbalken, { skip: 'kb' }); }
    for (const x of [-1.8, 0, 1.8]) fenster(b, x, 2.3, 0.85, 1.25); beide(s => F.box(s * 0.62, 4.75, 0.05, 0.85, 1, 0.1, rotbalken, { skip: 'k', bottom: true }));
    schlot(b, 0.5, 8, -1.2, 1.3, BACKSTEINE.backstein[1]);
  });
  // Hecke und Stauden zwischen Platz und Häusern
  for (let i = 0; i < (lod ? 9 : 24); i++) { const x = -12 + i * (lod ? 2.7 : 1); if (x > -1.5 && x < 1.2) continue; busch(b, x, 0.55, -0.9 - zufall(i, 2) * 0.7, 0.6 + zufall(i, 4) * 0.3); }
}));

// ==== Dettelbach ==========================================================================================================================
const fraenkisch = fachwerk(mix(HOLZ.dunkel, LACK.weinrot, 0.35), FASSADE.zink);
const cremeputz = mix(PUTZ.sand[3], FASSADE.creme, 0.4);
const bieber = mix(DECKE.dunkelrot, DECKE.braun, 0.45);
const bruchgrau = mix(STEIN.grauwacke, STEIN.bruch, 0.4);
const mainsand = mix(STEIN.rotsand, LACK.weinrot, 0.3);

export const bachzeileDettelbach = davorFrei(teil(46, 18, 16, b => {
  const { F, G, W, lod } = b;
  // Der Bach zwischen seinen Mauern läuft auf uns zu, dahinter eine kleine Brücke
  b.mauerwerk([bruchgrau], () => {
    beide(s => { F.box(-1.6 + s * 2.4, 0, -4.9, 0.5, 1.02, 9.6, bruchgrau, { skip: 'b' }); F.box(-1.6 + s * 2.4, 1.02, -4.9, 0.62, 0.14, 9.7, mix(bruchgrau, STEIN.kalk, 0.35), { bottom: true }); });
    F.box(-1.6, 0, -0.3, 4.3, 0.5, 0.4, bruchgrau, { skip: 'b' });
    F.extrude([[-4, 0], [-4, 1.7], [0.8, 1.7], [0.8, 0], ...arch(-1.6, 3, 0, 1.25, lod ? 5 : 9).reverse()], -10.3, -9.4, bruchgrau);
  }, BRUCHSTEIN);
  F.box(-1.6, 0, -4.9, 4.3, 0.08, 8.8, fels.tief, { skip: 'bfklr' });
  W.poolRect(-1.7, 0.24, -4.9, 1.1, 8.6, mix(SURF, LACK.see, 0.4), { rings: 0.06 });
  b.organisch(() => beide(s => F.extrude([[-1.6 + s * 0.5, 0.1], [-1.6 + s * 2.15, 0.1], [-1.6 + s * 2.15, 0.78], [-1.6 + s * 1.2, 0.55]], -9.3, -0.55, P.grass[s > 0 ? 1 : 0])), RINDE);
  for (let i = 0; i < (lod ? 4 : 12); i++) busch(b, -1.6 + (i % 2 ? 1.5 : -1.5), 0.75, -1.2 - i * (lod ? 2 : 0.68), 0.42 + zufall(i, 1) * 0.16);

  // Links das breite Fachwerkhaus mit dem hohen Dach
  b.at(-15.7, 0, -3.6, 0.1, () => {
    const [w, d, h] = [11.4, 9.6, 6.3];
    F.box(0, 0, -d / 2, w, h, d, cremeputz, { skip: 'tb' }); F.box(0, 0, -d / 2, w + 0.14, 0.6, d + 0.14, bruchgrau, { skip: 'b' });
    F.box(0, 3.3, -d / 2, w + 0.4, h - 3.3, d + 0.4, cremeputz, { bottom: true });
    b.hip(0, h + 0.1, -d / 2, w + 0.4, d + 0.4, 6.2, bieber, { oe: 0.5, ridge: 2.9 });
    b.at(0, 0, 0.2, 0, () => fraenkisch.wand(b, w + 0.3, 3.3, 3, [3, 2, 2, 2, 2, 2, 2, 4]));
    b.at(w / 2 + 0.2, 0, -1.55, PI / 2, () => fraenkisch.wand(b, 3.5, 3.3, 3, [3, 2])); // weiter hinten steht das rosa Haus davor
    for (const x of [-4.1, -2.4, 0.9, 2.6, 4.3]) fenster(b, x, 1.05, 1, 1.5, { rahmen: FASSADE.zink }); F.box(-0.7, 0.1, 0.05, 1.2, 2.4, 0.1, HOLZ.dunkel, { skip: 'k' });
    b.at(0, 0, -1.2, 0, () => { gaube(b, -0.4, 8.7, 1.6, 1.05, FASSADE.weiss, bieber, 2); fenster(b, -0.4, 8.8, 1.1, 0.75); });
    schlot(b, 3, 11.2, -4.4, 1.9, BACKSTEINE.backstein[2]); schlot(b, -3.8, 10.6, -5.4, 1.7, BACKSTEINE.backstein[2]);
  });
  // Dahinter das rosa Haus und das weiße mit den roten Läden
  for (const [x, z, wand, laden, gew] of [[-8.9, -6.4, PUTZ.land[2], 0, mainsand], [-5.2, -10.4, FASSADE.weiss, LACK.weinrot, 0]]) b.at(x, 0, z, 0.3, () => {
    const [w, d] = [laden ? 4 : 4.6, 6.6];
    F.box(0, 0, -d / 2, w, 6.1, d, wand, { skip: 'tb' }); F.box(0, 0, -d / 2, w + 0.12, 0.5, d + 0.12, bruchgrau, { skip: 'b' });
    b.gable(0, 6.1, -d / 2, w, d, 3.9, laden ? pfanne : bieber, { axis: 'x', oe: 0.35, og: 0.15, giebel: wand });
    for (const y of [1.1, 3.9]) for (const u of laden ? [-1, 1] : [-1.35, 0, 1.35]) fenster(b, u, y, laden ? 0.66 : 0.72, 1.35, laden ? { laden } : { gewaende: gew });
    b.at(w / 2, 0, -d / 2, PI / 2, () => { for (const y of [1.1, 3.9]) for (const u of [-1.8, 0, 1.8]) fenster(b, u, y, 0.72, 1.35, laden ? { laden } : { gewaende: gew }); });
    b.at(0, 0, -0.6, 0, () => { gaube(b, 0, 7.2, 1.3, 1, wand, bieber, 1.6); fenster(b, 0, 7.3, 0.8, 0.75); });
  });

  // Hinten in der Mitte das Rathaus: weiße Wände, rote Gewände, der Erker über dem Portal, zwei Staffelgiebel
  const [rx, rz] = [2.4, -11.2];
  b.at(rx, 1, rz, 0.16, () => {
    const [w, d, h, rh] = [10.2, 6, 6, 5.4];
    F.box(0, -1, -d / 2, w + 0.3, 1.1, d + 0.3, bruchgrau, { skip: 'b' });
    F.box(0, 0, -d / 2, w, h, d, FASSADE.weiss, { skip: 'tb' });
    b.gable(0, h, -d / 2, w - 0.5, d, rh, pfanne, { axis: 'x', oe: 0.35, og: 0 });
    beide(s => { const n = 5; b.at(s * w / 2, 0, -d / 2, PI / 2, () => {
      F.extrude([[-d / 2, h - 0.1], [d / 2, h - 0.1], [0, h + rh + 0.2]], -0.3 - (s > 0 ? 0.02 : -0.28), s > 0 ? 0.01 : 0.3, FASSADE.weiss);
      for (let i = 0; i < n; i++) beide(q => { const u = q * d / 2 * (1 - (i + 0.35) / n); const y = h + rh * i / n; F.box(u, y - 0.1, s > 0 ? -0.13 : 0.13, 0.34, rh / n + 0.75, 0.36, mainsand, { bottom: true }); F.frust(u, y + rh / n + 0.65, s > 0 ? -0.13 : 0.13, 0.34, 0.36, 0.05, 0.05, 0.5, mainsand); });
      F.frust(0, h + rh, s > 0 ? -0.13 : 0.13, 0.4, 0.36, 0.06, 0.06, 1.5, mainsand);
      if (s > 0) { for (const [y, us] of [[h + 0.5, [-1.5, 0, 1.5]], [h + 2.3, [-0.7, 0.7]]]) for (const u of us) fenster(b, u, y, 0.62, 1.1, { gewaende: mainsand, kreuz: false }); for (const y of [0.9, 3.7]) for (const u of [-1.6, 1.4]) fenster(b, u, y, 1.2, 1.2, { gewaende: mainsand }); }
    }); });
    for (const [x, y, n] of [[-3.5, 3.6, 3], [2.1, 3.6, 2], [4, 3.6, 2], [-3.6, 0.8, 2], [2.9, 0.8, 3], [-4.3, 0.8, 0]]) for (let i = 0; i < n; i++) fenster(b, x + (i - (n - 1) / 2) * 0.72, y, 0.6, 1.25, { rahmen: mainsand, gewaende: mainsand });
    // Erker auf der Treppe: unten das Portal, oben drei Seiten Fenster, ein spitzes Dach
    const vieleck = (r, z = 0.35) => [[-r, -0.2], [r, -0.2], [r, z], [r * 0.5, z + r * 0.55], [-r * 0.5, z + r * 0.55], [-r, z]];
    loft(F, [[vieleck(1.25), 2.7], [vieleck(1.4), 3.2], [vieleck(1.4), 5.9]], mainsand, { smooth: 2, bottom: true });
    b.at(0, 0, 1.13, 0, () => { for (const u of [-0.33, 0.33]) fenster(b, u, 3.9, 0.5, 1.5, { rahmen: mainsand }); });
    beide(s => b.at(s * 1.05, 0, 0.74, s * 0.84, () => fenster(b, 0, 3.9, 0.55, 1.5, { rahmen: mainsand })));
    b.dach(() => loft(F, [[vieleck(1.6), 5.9], [vieleck(0.05, 0.1), 8.3]], pfanne, { smooth: 2, top: false, bottom: true }));
    F.extrude(arch(0, 2.2, 0, 2.8, lod ? 5 : 9, true), 0, 0.9, mainsand, { caps: 'f' }); F.extrude(arch(0, 1.3, 0.02, 2.2, lod ? 5 : 9, true), 0.91, 0.92, mix(HOLZ.dunkel, P.ink, 0.4), EBEN);
    for (let i = 0; i < 5; i++) F.box(0, -1, 1 + 0.24 + (4 - i) * 0.35 / 1.2, 5.4 + (4 - i) * 0.5, 0.2 * (i + 1), 0.5, bruchgrau, { skip: 'b' });
    // Dachreiter mit der Glocke
    F.box(-0.5, h + rh - 0.3, -d / 2, 0.75, 1.1, 0.75, LACK.graphit, { skip: 'b' }); F.frust(-0.5, h + rh + 0.8, -d / 2, 1, 1, 0.05, 0.05, 1.2, LACK.graphit, { bottom: true });
  });
  // Rechts das kleine Fachwerkhaus und die Giebel in Ocker, Orange und Gelb
  b.at(9.3, 0, -8.6, -0.25, () => {
    const [w, d] = [4.6, 5];
    F.box(0, 0, -d / 2, w, 5.1, d, cremeputz, { skip: 'tb' }); b.hip(0, 5.1, -d / 2, w, d, 3.6, pfanne, { oe: 0.4 });
    fraenkisch.wand(b, w, 2.7, 2.3, [3, 2, 2, 4]); for (const u of [-1.5, 1.4]) fenster(b, u, 0.9, 0.9, 1.2); F.box(0, 0.1, 0.05, 0.9, 2, 0.1, HOLZ.dunkel, { skip: 'k' });
    b.at(-w / 2, 0, -d / 2, -PI / 2, () => fraenkisch.wand(b, d, 2.7, 2.3, [3, 2, 2, 4]));
    b.at(0, 0, -0.35, 0, () => { gaube(b, 0, 6.1, 1.1, 0.9, FASSADE.weiss, pfanne, 1.3); fenster(b, 0, 6.2, 0.7, 0.66); });
  });
  b.at(12.7, 0, -5.4, -0.28, () => {
    const [w, d, h, rh] = [6, 8.6, 5.9, 5.6];
    const senf = mix(PUTZ.sand[0], LACK.ocker, 0.3);
    giebelhaus(b, { w, d, h, rh, wand: senf, dach: bieber });
    for (const [y, us, k] of [[3.6, [-1.5, 0.3, 2.05], 1.45], [6.2, [-0.95, 0.75], 1.2], [8.7, [0], 0.75]]) for (const u of us) fenster(b, u, y, k > 1 ? 0.85 : 0.6, k, { gewaende: FASSADE.weiss, laden: k > 1.3 ? 0 : k > 1 ? HOLZ.grau : 0 });
    b.dach(() => F.quad([-1.9, 2.5, 1.3], [1.7, 2.5, 1.3], [1.7, 3.1, 0.05], [-1.9, 3.1, 0.05], pfanne, { beide: true })); F.box(0, 0.1, 0.05, 3, 2.3, 0.1, mix(HOLZ.dunkel, P.ink, 0.3), { skip: 'k' });
    b.at(-w / 2, 0, -d / 2, -PI / 2, () => { F.rect(0, 0.5, 0.02, d - 0.05, h - 0.9, PUTZ.land[1]); b.at(0, 0, 0.03, 0, () => { for (const y of [1.1, 3.8]) for (const u of [-2.8, -0.9, 1, 2.9]) fenster(b, u, y, 0.75, 1.35); }); });
  });
  b.at(18.4, 0, -2.7, -0.2, () => {
    // Das orange Haus hat einen gekappten Giebel
    const [w, d, h] = [6, 7.6, 5.7];
    const orange = mix(PUTZ.kraeftig[0], PUTZ.ocker[1], 0.55);
    F.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [1.35, h + 2.34], [-1.35, h + 2.34], [-w / 2, h]], -d, 0, orange);
    F.box(0, 0, -d / 2, w + 0.12, 0.6, d + 0.12, mainsand, { skip: 'b' });
    b.dach(() => { beide(s => F.extrude([[0, h + 4.25], [s * 3.4, h - 0.45], [s * 3.5, h - 0.2], [0, h + 4.55]], -d - 0.1, -1.3, pfanne)); beide(s => F.extrude([[s * 1.3, h + 2.45], [s * 3.4, h - 0.45], [s * 3.5, h - 0.2], [s * 1.4, h + 2.65]], -1.3, 0.3, pfanne)); F.tri([-1.75, h + 2.2, 0.35], [1.75, h + 2.2, 0.35], [0, h + 4.5, -1.5], pfanne, { beide: true }); });
    for (const [y, us] of [[3.5, [-1.9, 0, 1.9]], [5.95, [-0.85, 0.85]]]) for (const u of us) fenster(b, u, y, 0.95, 1.5, { gewaende: FASSADE.kiesel });
    for (const u of [-1.9, -0.6]) { F.extrude(arch(u, 1.15, 0.6, 1.9, lod ? 4 : 7), 0.01, 0.05, FASSADE.weiss, { caps: 'f' }); G.extrude(arch(u, 0.95, 0.65, 1.75, lod ? 4 : 7), 0.055, 0.06, mix(dunkel, FASSADE.zink, 0.4), { ...EBEN, licht: true }); }
    // Das Weinfass auf seinem Sockel
    F.box(2, 0, 0.75, 0.95, 1.15, 0.75, FASSADE.kiesel, { skip: 'b' });
    b.xf([2, 1.78, 0.75], [PI / 2, 0, 0], 1, () => { F.cyl(0, -0.42, 0, 0.55, 0.64, 0.42, HOLZ.braun, { seg: lod ? 8 : 14, bottom: true }); F.cyl(0, 0, 0, 0.64, 0.55, 0.42, HOLZ.braun, { seg: lod ? 8 : 14 }); });
    b.at(-w / 2, 0, -d / 2, -PI / 2, () => { for (const y of [1.2, 3.5]) for (const u of [-2.6, -0.9, 0.9, 2.6]) fenster(b, u, y, 0.85, 1.4, { gewaende: FASSADE.kiesel }); });
    schlot(b, 0.9, h + 3.2, -4, 1.7, BACKSTEINE.backstein[1]);
  });
  // Laterne auf der Mauer und die beiden Kugelbäume vor dem linken Haus
  F.cyl(1.9, 0, -1.6, 0.13, 0.07, 3.5, LACK.graphit, { seg: 6 }); F.frust(1.9, 3.5, -1.6, 0.3, 0.3, 0.52, 0.52, 0.6, FASSADE.licht, { bottom: true }); F.frust(1.9, 4.1, -1.6, 0.66, 0.66, 0.08, 0.08, 0.45, LACK.tanne, { bottom: true });
  for (const x of [-20.2, -12.6]) { b.organisch(() => F.cyl(x, 0, -0.9, 0.13, 0.1, 2.2, P.trunk, { seg: 6 }), RINDE); busch(b, x, 2.9, -0.9, 1.25); }
}));
