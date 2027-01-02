// Fünf Türme nach ihren Fotos (#680, Runde 11): das Fördergerüst der Grube Anna in Alsdorf, die Holzkirche in Elend, der Wasserturm in
// Elmshorn, die Peter-und-Paul-Kirche in Schneverdingen und das Münster in Titisee-Neustadt. Bis zum 2.1.2027 standen dort Werkhallen,
// Türme und Kirchen aus dem Baukasten. Wappen, Logos und Schriftzüge fehlen mit Absicht. Vorbilder und was fehlt: plan/ORTE.md. Maße und
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { HECKE, BACKSTEIN, BRUCHSTEIN, RINDE } from '../../curve.js';
import { BACKSTEINE, BLUMEN, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { versetzt } from './ortsbild-hessenbauten.js';
import { langdach } from './ortsbild-landkirchen.js';
import { sprossenfenster, walmdach } from './ortsbild-tuerme.js';
import { bogen, ecksteine, golduhr, seiten } from './ortsbild-turmkirchen.js';
import { ballTree, spruce } from './parts.js';
import { acht, loft, vier } from './wahrzeichen-formen.js';

const { abs, atan2, cos, sin, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const recht = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Kreuz mit Kugel auf einer Turmspitze, auf Wunsch mit Hahn. y: wo die Spitze endet. */
function kreuz(b, x, y, z, h, { kugel = 0.28, ball = P.gold, hahn = false, farbe = LACK.graphit } = {}) {
  const { F, G, lod } = b;
  F.rod([x, y - 0.3, z], [x, y + h, z], 0.05, farbe, { seg: 4 });
  G.ball(x, y + h * 0.14, z, kugel, ball, { ws: 7, hs: 5 });
  F.rod([x - h * 0.19, y + h * 0.58, z], [x + h * 0.19, y + h * 0.58, z], 0.05, farbe, { seg: lod ? 3 : 4 });
  if (hahn) G.extrude([[x - 0.5, y + h + 0.5], [x - 0.3, y + h + 0.08], [x + 0.18, y + h], [x + 0.4, y + h + 0.42], [x + 0.5, y + h + 0.62], [x + 0.2, y + h + 0.66], [x, y + h + 0.3], [x - 0.28, y + h + 0.62]], z - 0.03, z + 0.03, P.gold);
}

// ==== Fördergerüst der Grube Anna, Alsdorf ================================================================================================
const annagruen = mix(mix(mix(DECKE.gras, FASSADE.muschel, 0.55), FASSADE.kiesel, 0.1), BACKSTEINE.gelbklinker[3], 0.16); // olivgelb wie auf dem Foto, grüner gälte er als Wiese und bliebe im Schnee dunkel
const annadunkel = mix(mix(annagruen, LACK.graphit, 0.45), BACKSTEINE.gelbklinker[3], 0.3);
const annarot = mix(mix(BACKSTEINE.klinker[2], DECKE.dunkelrot, 0.35), STEIN.bruch, 0.1);
const annafeld = mix(mix(BACKSTEINE.gelbklinker[3], STEIN.bruch, 0.6), annarot, 0.28);
const annakappe = mix(annarot, P.ink, 0.45);
const annaplatte = mix(FASSADE.zink, FASSADE.beton, 0.3);

export const grubeAnnaAlsdorf = davorFrei(teil(46.4, 18.6, 44.6, b => {
  const { F, lod } = b;
  F.box(0, 0, -9.3, 45.6, 0.1, 18, mix(STEIN.granit, FASSADE.beton, 0.4), { skip: 'b' });
  const ohne = { seg: lod ? 3 : 4, caps: false };
  const stab = (p, q, r = 0.11, farbe = annagruen) => F.rod(p, q, r, farbe, ohne);
  // ---- Das Gerüst. Mitte der Fördertürme bei (tx, tz), die Streben laufen nach rechts zum Boden
  b.at(-15.4, 0, -8, 0, () => {
    const boden = 0.5;
    F.box(-1.2, 0, 0, 8, boden, 7.4, FASSADE.beton, { skip: 'b' });
    // Kreuzverband in einem Feld zwischen zwei Ecken, fern nur eine Strebe
    const feld = ([x0, z0], [x1, z1], y0, y1, r = 0.09) => { stab([x0, y0, z0], [x1, y1, z1], r); if (!lod) stab([x1, y0, z1], [x0, y1, z0], r); };
    const ring = (x0, x1, z, y, h = 0.34, t = 0.26) => { for (const s of [-1, 1]) F.box((x0 + x1) / 2, y, s * z, x1 - x0, h, t, annagruen, { bottom: true }); for (const x of [x0, x1]) F.box(x, y, 0, t, h, 2 * z, annagruen, { skip: 'fk', bottom: true }); };
    const pfosten = (x, z, y0, y1, w = 0.42) => F.box(x, y0, z, w, y1 - y0, w, annagruen, { skip: 'tb' });
    const ecken = (x0, x1, z) => [[x0, z], [x1, z], [x1, -z], [x0, -z]];
    // Unten der schmale Schacht aus Fachwerk
    const [u0, u1, uz] = [-4, 1.5, 2.5];
    const unten = ecken(u0, u1, uz);
    const stufen = lod ? 4 : 7;
    const hu = (20.2 - boden) / stufen;
    for (const [x, z] of unten) pfosten(x, z, boden, 20.4);
    for (let i = 0; i < stufen; i++) { ring(u0, u1, uz, boden + (i + 1) * hu - 0.2, 0.26, 0.2); for (let k = 0; k < 4; k++) feld(unten[k], unten[(k + 1) % 4], boden + i * hu, boden + (i + 1) * hu - 0.2); }
    for (const [x, z] of [[-2.4, 0.9], [-0.1, 0.9], [-2.4, -0.9], [-0.1, -0.9]]) F.box(x, boden, z, 0.16, 20, 0.16, annadunkel, { skip: 'tb' });
    F.box((u0 + u1) / 2, boden, 0, u1 - u0 - 0.5, 2.9, 2 * uz - 0.5, annagruen, { skip: 'b' });
    // Bühnen mit Geländer: unten die kleine, darüber zwei breite
    const buehne = (x0, x1, z, y) => {
      F.box((x0 + x1) / 2, y, 0, x1 - x0, 0.24, 2 * z, annadunkel, { bottom: true });
      for (const d of lod ? [1.05] : [0.55, 1.05]) { beide(s => stab([x0, y + 0.24 + d, s * z], [x1, y + 0.24 + d, s * z], 0.045)); for (const x of [x0, x1]) stab([x, y + 0.24 + d, -z], [x, y + 0.24 + d, z], 0.045); }
      if (!lod) { const n = 6; for (let i = 0; i <= n; i++) beide(s => stab([x0 + i * (x1 - x0) / n, y + 0.2, s * z], [x0 + i * (x1 - x0) / n, y + 1.3, s * z], 0.045)); }
    };
    buehne(u0 - 1, u1 + 1, uz + 0.9, 19.6);
    const [o0, o1, oz] = [-4, 4, 3];
    const oben = ecken(o0, o1, oz);
    // Kopf: Blechträger und Diagonalen tragen die Seilscheiben
    for (const [x, z] of [...oben, [0, oz], [0, -oz]]) pfosten(x, z, x === o1 ? 25 : 20.2, 37.9);
    for (const s of [-1, 1]) {
      F.box(0, 24.6, s * oz, o1 - o0, 1.9, 0.3, annagruen, { bottom: true });
      F.box(0, 29.9, s * oz, o1 - o0, 1.6, 0.3, annagruen, { bottom: true });
      feld([o0, s * oz], [0, s * oz], 20.6, 24.5, 0.12);
      stab([u1, 19.4, s * uz], [o1, 24.8, s * oz], 0.2);
      for (const [a, c] of [[o0, 0], [0, o1]]) { feld([a, s * oz], [c, s * oz], 27.4, 29.8, 0.11); feld([a, s * oz], [c, s * oz], 31.9, 36.6, 0.11); F.box((a + c) / 2, 36.6, s * oz, c - a, 0.26, 0.22, annagruen, { bottom: true }); }
      // Zur Strebe hin kragt das Dach aus
      stab([o1, 31.7, s * oz], [o1 + 1.9, 37.4, s * oz], 0.16);
      F.box(o1 + 0.95, 36.6, s * oz, 1.9, 0.26, 0.22, annagruen, { bottom: true });
      if (!lod) { F.box(o1 + 1.9, 36.6, s * oz, 0.24, 1.3, 0.24, annagruen, { bottom: true }); for (const u of [-3, -2, -1, 1, 2, 3]) for (const y of [24.7, 30]) F.box(u, y, s * (oz + 0.16), 0.09, 1.5, 0.08, annagruen, { skip: 'tb' }); }
    }
    for (const x of [o0, o1]) { for (const y of [24.6, 29.9]) F.box(x, y, 0, 0.3, 1.7, 2 * oz, annagruen, { skip: 'fk', bottom: true }); feld([x, -oz], [x, oz], 27.4, 29.8, 0.11); feld([x, -oz], [x, oz], 31.9, 36.6, 0.11); }
    buehne(o0 - 0.9, o1 + 0.9, oz + 0.8, 26.9);
    buehne(o0 - 0.5, o1 + 0.5, oz + 0.5, 31.5);
    // Zwei Seilscheiben
    for (const z of [-1.1, 1.1]) b.xf([0.6, 33.9, z], [PI / 2, 0, 0], 1, () => { F.torus(0, 0, 0, 2, 0.14, annadunkel, { seg: lod ? 12 : 22, tube: 4 }); for (let i = 0; i < (lod ? 3 : 5); i++) { const a = i * PI / (lod ? 3 : 5); F.rod([-2 * cos(a), 0, -2 * sin(a)], [2 * cos(a), 0, 2 * sin(a)], 0.07, annadunkel, ohne); } });
    F.box(0.6, 33.7, 0, 0.5, 0.5, 4.4, annadunkel, { bottom: true });
    // Satteldach aus Wellblech
    b.at(0, 0, 0, PI / 2, () => b.dach(() => F.extrude([[-oz - 0.95, 37.55], [0, 39.7], [oz + 0.95, 37.55], [oz + 0.95, 37.4], [0, 39.52], [-oz - 0.95, 37.4]], o0 - 0.9, o1 + 2.6, mix(FASSADE.schiefer, annagruen, 0.25))));
    for (const x of [o0 - 0.2, o1 + 1.9]) { b.at(x, 0, 0, PI / 2, () => F.extrude([[-oz, 37.5], [oz, 37.5], [0, 39.3]], -0.06, 0.06, annagruen)); }
    F.rod([o0 - 0.3, 27, oz - 0.6], [o0 - 0.3, 44.4, oz - 0.6], 0.08, annagruen, { seg: 5 });
    // Die beiden Streben: Gitterträger, die nach unten auseinanderlaufen
    const n = lod ? 5 : 11;
    const gurt = (s, aussen, t) => [(aussen ? 4.3 : 2.9) + t * (aussen ? 15 : 14.3), (aussen ? 27 : 24.9) * (1 - t) + 0.3 * t, s * (2.7 + 1.1 * t)];
    for (const s of [-1, 1]) {
      for (const a of [false, true]) stab(gurt(s, a, 0), gurt(s, a, 1), 0.19);
      for (let i = 0; i < n; i++) { stab(gurt(s, i % 2 === 0, i / n), gurt(s, i % 2 !== 0, (i + 1) / n), 0.085); if (!lod) stab(gurt(s, false, i / n), gurt(s, true, i / n), 0.07); }
      F.box(18.3, 0, s * 3.8, 3, 0.55, 1.5, FASSADE.beton, { skip: 'b' });
    }
    for (const a of [false, true]) for (let i = 1; i < (lod ? 4 : 7); i++) { const t = i / (lod ? 4 : 7); stab(gurt(-1, a, t), gurt(1, a, t), 0.1); if (!lod && a) { const v = (i - 1) / 7; stab(gurt(-1, a, v), gurt(1, a, t), 0.07); stab(gurt(1, a, v), gurt(-1, a, t), 0.07); } }
    // Treppe aus verzinktem Stahl, sie steigt in Kehren bis zur mittleren Bühne
    const grau = mix(FASSADE.zink, FASSADE.nebel, 0.2);
    const gitter = mix(FASSADE.zink, FASSADE.weiss, 0.35);
    const [tl, tr] = [-6.5, -2.2];
    const hoehe = 5.3;
    for (const [x, z] of [[tl + 0.2, 4.6], [tr - 0.15, 4.6]]) F.box(x, 0, z, 0.2, 26.4, 0.2, FASSADE.anthrazit, { skip: 'tb' });
    for (let i = 0; i < 5; i++) {
      const y = 0.5 + i * hoehe;
      const lauf = (ya, yb, z) => {
        F.extrude([[tl, ya], [tr, yb], [tr, yb + 0.26], [tl, ya + 0.26]], z - 0.45, z + 0.45, grau);
        for (const d of lod ? [1.25] : [0.5, 0.88, 1.25]) F.rod([tl, ya + d, z + 0.47], [tr, yb + d, z + 0.47], 0.035, gitter, ohne);
        if (!lod) for (let k = 0; k <= 5; k++) F.rod([tl + k * (tr - tl) / 5, ya + k * (yb - ya) / 5 + 0.2, z + 0.47], [tl + k * (tr - tl) / 5, ya + k * (yb - ya) / 5 + 1.27, z + 0.47], 0.035, gitter, ohne);
      };
      lauf(y + hoehe / 2, y, 4.1);
      lauf(y + hoehe / 2, y + hoehe, 5.2);
      for (const [x, yp] of [[tl - 0.55, y + hoehe / 2], [tr + 0.55, y + hoehe]]) {
        F.box(x, yp, 4.65, 1.3, 0.16, 2.1, grau, { bottom: true });
        const aus = x + (x < -4 ? -0.62 : 0.62);
        for (const d of lod ? [1.25] : [0.5, 0.88, 1.25]) { F.rod([x - 0.65, yp + d, 5.66], [x + 0.65, yp + d, 5.66], 0.035, gitter, ohne); F.rod([aus, yp + d, 3.65], [aus, yp + d, 5.66], 0.035, gitter, ohne); }
        if (!lod) for (const [u, z] of [[x - 0.62, 5.66], [x, 5.66], [x + 0.62, 5.66], [aus, 4.9], [aus, 4.2], [aus, 3.65]]) F.rod([u, yp + 0.2, z], [u, yp + 1.27, z], 0.035, gitter, ohne);
      }
    }
    // Zaun um den Fuß der Treppe
    if (!lod) for (let i = 0; i <= 12; i++) F.rod([-7 + i * 0.58, 0.1, 6], [-7 + i * 0.58, 2.4, 6], 0.03, grau, { seg: 3, caps: false });
    for (const y of [0.3, 2.35]) F.rod([-7, y, 6], [0, y, 6], 0.04, grau, { seg: 3, caps: false });
  });
  // Kleines Betriebsgebäude unter der Strebe
  F.box(-5.4, 0, -14.6, 6, 2.7, 3.4, mix(annagruen, LACK.salbei, 0.4), { skip: 'b' });
  F.box(-5.4, 2.66, -14.6, 6.3, 0.2, 3.7, FASSADE.beton, { bottom: true });
  // ---- Backsteinhalle mit Stufengiebel, ihre Fenster sind mit Platten verschlossen
  b.at(13.6, 0, 0, 0, () => {
    const [zf, zb] = [-3.4, -18.3];
    const halb = 9.1;
    const stufen = [[9.1, 12.5], [8.05, 11.6], [6.65, 12.35], [5.25, 13.05], [3.85, 13.7], [2.5, 14.3], [1.27, 15.65]];
    const umriss = [[-halb, 0], [halb, 0]];
    for (const [i, [u, h]] of stufen.entries()) { umriss.push([u, h]); umriss.push([stufen[i + 1]?.[0] ?? -u, h]); }
    for (const [i, [u, h]] of [...stufen].reverse().entries()) if (i) umriss.push([-stufen[stufen.length - i][0], h], [-u, h]);
    b.mauerwerk([annarot, annafeld], () => {
      F.extrude(umriss, zf - 0.7, zf, annafeld);
      F.box(0, 0, (zf - 0.6 + zb) / 2, 2 * halb - 0.1, 10.7, zf - 0.6 - zb, annarot, { skip: 'tbf' });
      b.at(0, 0, zf, 0, () => {
        // Rote Lisenen, Sockel und Bänder teilen die Front in fünf Felder
        for (const [u, w, h] of [[8.55, 1.1, 12.45], [4.75, 0.9, 12.95], [1.55, 0.78, 14.25]]) beide(s => F.box(s * u, 0, 0.1, w, h, 0.2, annarot, { skip: 'kb' }));
        F.box(0, 14.2, 0.1, 2.54, 1.4, 0.2, annarot, { skip: 'kb' });
        F.box(0, 0, 0.14, 2 * halb, 1.17, 0.28, annarot, { skip: 'kb' });
        // Über jedem Feld steigt ein rotes Band mit kleinen Konsolen an
        for (const [a, c, ya, yc] of [[8, 5.2, 9.9, 11.6], [4.3, 1.94, 11.9, 13.3], [1.16, 0, 13.2, 13.9]]) beide(s => {
          F.extrude([[s * a, ya], [s * c, yc], [s * c, yc + 0.95], [s * a, ya + 0.95]], 0.02, 0.18, annarot, { caps: 'f' });
          if (!lod) { const n = Math.round((a - c) / 0.45); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; F.box(s * (a + (c - a) * t), ya + (yc - ya) * t - 0.34, 0.1, 0.2, 0.42, 0.16, annarot, { skip: 'kt', bottom: true }); } }
        });
      });
    }, BACKSTEIN);
    for (const [i, [u, h]] of stufen.entries()) {
      const v = stufen[i + 1]?.[0] ?? -u;
      if (i === stufen.length - 1) F.box(0, h - 0.02, zf - 0.3, 2 * u + 0.3, 0.24, 1.05, annakappe, { bottom: true });
      else beide(s => F.box(s * (u + v) / 2, h - 0.02, zf - 0.3, u - v + 0.18, 0.24, 1.05, annakappe, { bottom: true }));
    }
    // (Die Platten stehen 3 cm vor dem Gewände, hinter ihnen ist nichts zu sehen)
    const offen = (u, y, w, h) => { F.extrude(arch(u, w + 0.5, y - 0.12, h + 0.42, lod ? 4 : 8), 0, 0.07, annarot, { caps: 'f' }); F.extrude(arch(u, w, y, h, lod ? 4 : 8), 0.1, 0.11, annaplatte, EBEN); F.box(u, y - 0.2, 0.12, w + 0.58, 0.16, 0.24, annakappe, { skip: 'k', bottom: true }); };
    b.at(0, 0, zf, 0, () => {
      beide(s => { offen(s * 6.6, 1.95, 2.2, 3.9); offen(s * 3.1, 1.95, 2.15, 3.9); offen(s * 6.65, 6.6, 1.15, 2.2); offen(s * 3.1, 7.6, 1.75, 2.55); });
      offen(0, 8.3, 1.85, 2.9);
      F.extrude(arch(0, 2.5, 1.2, 5.75, lod ? 5 : 10), 0, 0.16, annarot, { caps: 'f' });
      F.extrude(arch(0, 1.7, 1.2, 5.2, lod ? 5 : 10), 0.19, 0.2, annaplatte, EBEN);
      F.box(0, 1.2, 0.24, 1.34, 3.2, 0.06, FASSADE.weiss, { skip: 'kb' });
      if (!lod) { F.box(0, 1.2, 0.28, 0.06, 3.2, 0.04, FASSADE.blech, { skip: 'kb' }); beide(s => F.box(s * 0.33, 3.5, 0.28, 0.42, 0.6, 0.04, dunkel, { skip: 'k', bottom: true })); }
      for (let i = 0; i < 4; i++) F.box(0, 0.05, 0.28 + (1.5 - i * 0.35) / 2, 2.9 - i * 0.2, 0.3 * (i + 1) - 0.05, 1.5 - i * 0.35, annakappe, { skip: 'kb' });
    });
    // Dach hinter dem Giebel
    b.at(0, 0, 0, 0, () => b.dach(() => F.extrude([[-halb - 0.35, 10.75], [0, 14.1], [halb + 0.35, 10.75], [halb + 0.35, 10.5], [0, 13.82], [-halb - 0.35, 10.5]], zb - 0.1, zf - 0.65, DECKE.pech)));
    beide(s => b.at(s * (halb - 0.05), 0, 0, s * PI / 2, () => { for (let i = 0; i < 4; i++) { const u = s * (6.2 + i * 3.6); offen(u, 2.2, 1.6, 4.6); F.box(u - s * 1.75, 0, 0.1, 0.7, 10.5, 0.2, annarot, { skip: 'kb' }); } F.box(s * 11, 9.7, 0.14, 14.6, 0.75, 0.28, annarot, { skip: 'k', bottom: true }); }));
  });
}));

// ==== Holzkirche, Elend ===================================================================================================================
const elendweiss = mix(FASSADE.weiss, FASSADE.nebel, 0.12);
const elendfuge = mix(elendweiss, FASSADE.zink, 0.5);
const elendbraun = mix(HOLZ.teer, HOLZ.schwarz, 0.5);
const elendpfanne = mix(DECKE.rot, DECKE.terra, 0.4);
const elendschiefer = mix(DECKE.schiefer, DECKE.pech, 0.4);
const elendkarmin = mix(LACK.weinrot, HOLZ.ochsenblut, 0.45);
const elendbrett = mix(HOLZ.dunkel, HOLZ.laerche, 0.3);

export const holzkircheElend = Object.assign(davorFrei(teil(46, 18.6, 25, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -9.3, 45.6, 0.14, 18, mix(P.grass[0], P.field[3], 0.35), { skip: 'b' }), RINDE);
  const [x0, x1, zm, halb, H, first] = [-5.4, 8.4, -7.6, 3.5, 5.2, 9.9];
  const zf = zm + halb;
  // Stehende Bretter mit Deckleisten, unten ein Streifen liegender Bretter
  const bretter = (u0, u1, y0, y1, unten) => {
    if (lod) return;
    const n = Math.round((u1 - u0) / 0.46);
    for (let i = 1; i < n; i++) F.box(u0 + i * (u1 - u0) / n, unten ?? y0, 0.015, 0.06, (typeof y1 === 'function' ? y1(u0 + i * (u1 - u0) / n) : y1) - (unten ?? y0), 0.05, elendfuge, { skip: 'kb' });
    if (unten) { for (const y of [y0 + 0.36, y0 + 0.74]) F.box((u0 + u1) / 2, y, 0.015, u1 - u0, 0.05, 0.05, elendfuge, { skip: 'k', bottom: true }); F.box((u0 + u1) / 2, unten - 0.06, 0.04, u1 - u0, 0.12, 0.1, elendweiss, { skip: 'k', bottom: true }); }
  };
  const fenster = (u, y, w, h) => {
    bogen(b, u, y, w, h, elendbraun, { spitz: true, rand: 0.1, licht: true });
    F.box(u, y - 0.14, 0.09, w + 0.34, 0.12, 0.18, elendbraun, { skip: 'k', bottom: true });
    if (lod) return;
    // Bleiruten in Rauten
    const blei = mix(LACK.graphit, FASSADE.zink, 0.4);
    F.box(u, y, 0.12, 0.05, h - 0.06, 0.04, blei, { skip: 'kb' });
    for (let i = 0; i < 4; i++) beide(s => F.rod([u - s * w * 0.46, y + 0.08 + i * h * 0.19, 0.13], [u + s * w * 0.46, y + 0.08 + (i + 1) * h * 0.19, 0.13], 0.016, blei, { seg: 3, caps: false }));
  };
  // ---- Kirchenschiff auf einem Sockel aus Feldsteinen
  F.box((x0 + x1) / 2, 0, zm, x1 - x0 + 0.1, 0.5, 2 * halb + 0.1, STEIN.grauwacke, { skip: 'b' });
  F.box((x0 + x1) / 2, 0.5, zm, x1 - x0, H - 0.5, 2 * halb, elendweiss, { skip: 'tb' });
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, s * PI / 2, () => {
    F.extrude([[-halb, H - 0.1], [halb, H - 0.1], [0, first - 0.1]], -0.3, 0, elendweiss, { caps: 'f' });
    bretter(-halb, halb, 0.55, u => first - 0.15 - abs(u) * (first - H) / halb, 1.65);
    beide(t => F.extrude([[t * (halb + 0.55), H - 0.86], [t * (halb + 0.55), H - 0.5], [0, first + 0.24], [0, first - 0.14]], 0.3, 0.38, elendbraun));
  });
  langdach(b, x0 - 0.36, x1 + 0.36, zm, halb, H, first, elendpfanne, 0.45);
  b.at(0, 0, zf, 0, () => {
    bretter(x0, x1, 0.55, H - 0.1, 1.65);
    for (const u of [x0 + 0.08, x1 - 0.08]) F.box(u, 0.5, 0.03, 0.22, H - 0.6, 0.1, elendweiss, { skip: 'kb' });
    F.box((x0 + x1) / 2, H - 0.42, 0.12, x1 - x0, 0.16, 0.16, FASSADE.zink, { skip: 'k', bottom: true });
    for (const u of [-1.3, 4]) fenster(u, 1.85, 1.15, 2.3);
    F.rod([x0 + 0.3, 0.5, 0.13], [x0 + 0.3, H - 0.3, 0.13], 0.055, FASSADE.zink, { seg: 5 });
  });
  // ---- Chor: drei Seiten mit je einem Fenster unter einem eigenen kleinen Dach
  const chor = (r, y) => [[[x0 + 0.1, zm - 2.3 - r], [x0 - 1.7 - r * 0.4, zm - 2.3 - r], [x0 - 3.1 - r, zm - 0.95 - r * 0.4], [x0 - 3.1 - r, zm + 0.95 + r * 0.4], [x0 - 1.7 - r * 0.4, zm + 2.3 + r], [x0 + 0.1, zm + 2.3 + r]], y];
  loft(F, [chor(0.06, 0), chor(0.06, 0.5)], STEIN.grauwacke);
  loft(F, [chor(0, 0.45), chor(0, 5)], elendweiss, { top: false });
  b.dach(() => loft(F, [chor(0.34, 4.86), chor(0.34, 5), [[[x0 + 0.1, zm - 0.06], [x0 - 0.5, zm - 0.06], [x0 - 0.6, zm - 0.03], [x0 - 0.6, zm + 0.03], [x0 - 0.5, zm + 0.06], [x0 + 0.1, zm + 0.06]], 7.3]], elendpfanne, { smooth: 2, bottom: true }));
  b.at(x0 - 3.1, 0, zm, -PI / 2, () => { bretter(-0.95, 0.95, 0.55, 4.9, 1.65); fenster(0, 1.8, 0.95, 2.4); });
  b.at(x0 - 2.4, 0, zm + 1.62, -atan2(1.35, 1.4) - 0.02, () => fenster(0, 1.8, 0.95, 2.4));
  b.at(0, 0, zm + 2.3, 0, () => bretter(x0 - 1.7, x0, 0.55, 4.9, 1.65));
  // ---- Turm in drei Stufen mit gezackten Brettern, darüber der Schieferhelm mit vier Türmchen und Uhren
  const [tx, r] = [x1 + 1.9, 1.95];
  F.box(tx, 0, zm, 2 * r + 0.16, 0.5, 2 * r + 0.16, STEIN.grauwacke, { skip: 'b' });
  F.box(tx, 0.5, zm, 2 * r, 5.4, 2 * r, elendweiss, { skip: 'tb' });
  F.box(tx, 5.9, zm, 2 * r - 0.12, 7.5, 2 * r - 0.12, elendweiss, { skip: 'tb' });
  b.at(tx, 0, zm, 0, () => {
    for (const y of [5.75, 9.9]) F.box(0, y, 0, 2 * r + 0.14, 0.2, 2 * r + 0.14, elendbraun, { bottom: true });
    seiten(b, r, i => {
      bretter(-r, r, 0.55, 5.75);
      b.at(0, 0, -0.06, 0, () => { bretter(-r, r, 6, 9.9); bretter(-r, r, 10.15, 13.3); });
      if (!lod) for (const y of [5.75, 9.9]) for (let k = 0; k < 9; k++) F.extrude([[-1.72 + k * 0.43 - 0.19, y + 0.02], [-1.72 + k * 0.43 + 0.19, y + 0.02], [-1.72 + k * 0.43, y - 0.26]], 0.02, 0.07, elendbraun, { caps: 'f' });
      if (i === 2) return; // dort steht das Kirchenschiff
      fenster(0, 1.4, 0.95, 1.9);
      b.at(0, 0, -0.06, 0, () => bogen(b, 0, 10.65, 1.05, 2, elendbraun, { spitz: true, rand: 0.1, farbe: mix(HOLZ.hell, FASSADE.sand, 0.55) }));
      if (!lod) for (let k = 0; k < 7; k++) F.box(0, 10.72 + k * 0.2, 0.06, 0.98, 0.06, 0.05, mix(HOLZ.hell, HOLZ.grau, 0.5), { skip: 'k', bottom: true });
    });
    b.dach(() => loft(F, [[vier(r + 0.5, 0, 0), 13.2], [vier(r + 0.45, 0, 0), 13.34], [acht(1.3, 0, 0), 14.5], [acht(1.16, 0, 0), 16.2], [acht(0.06, 0, 0), 23]], elendschiefer, { smooth: 2, bottom: true }));
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, PI / 4 + i * PI / 2, () => {
      F.box(0, 13.9, 1.28, 0.72, 1.5, 0.72, elendschiefer, { skip: 'kb' });
      b.dach(() => F.frust(0, 15.4, 1.28, 0.86, 0.86, 0.06, 0.06, 2.3, elendschiefer, { bottom: true }));
      F.ball(0, 17.75, 1.28, 0.09, DECKE.kupfer, { ws: 5, hs: 4 });
    });
    for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => { F.box(0, 14, 1.32, 1, 1.15, 0.4, elendschiefer, { skip: 'kb' }); b.dach(() => F.extrude([[-0.62, 15.1], [0.62, 15.1], [0, 15.7]], 0.9, 1.62, elendschiefer)); golduhr(b, 0, 14.56, 0.42, 1.53); });
    kreuz(b, 0, 22.9, 0, 1.9, { kugel: 0.24, ball: DECKE.kupfer });
  });
  // ---- Links dahinter das rot-braune Holzhaus
  const [h0, h1, hm, ht] = [-22.4, -11.6, -14, 4];
  for (const [a, c, farbe] of [[h0, -16.6, elendkarmin], [-16.6, h1, elendbrett]]) F.box((a + c) / 2, 0, hm, c - a, 5.6, 2 * ht, farbe, { skip: 'tb' });
  for (const [x, s] of [[h0, -1], [h1, 1]]) b.at(x, 0, hm, s * PI / 2, () => F.extrude([[-ht, 5.5], [ht, 5.5], [0, 9.4]], -0.3, 0, s < 0 ? elendkarmin : elendbrett, { caps: 'f' }));
  langdach(b, h0 - 0.3, h1 + 0.3, hm, ht, 5.6, 9.5, mix(elendpfanne, DECKE.dunkelrot, 0.4), 0.5);
  b.at(0, 0, hm + ht, 0, () => {
    for (const u of [-20.9, -18.4]) for (const y of [0.9, 3.5]) sprossenfenster(b, u, y, 0.95, 1.2, FASSADE.weiss, { quer: [] });
    for (const u of [-14.9, -12.9]) sprossenfenster(b, u, 3.5, 0.95, 1.2, FASSADE.weiss, { quer: [] });
    F.box(-14, 0, 0.05, 1.05, 2.2, 0.1, FASSADE.weiss, { skip: 'kb' });
    F.rect(-14, 0.1, 0.13, 0.8, 1.95, mix(elendbrett, P.ink, 0.3));
    if (!lod) for (const y of [0.8, 1.6, 2.4, 3.2, 4, 4.8]) for (const [a, c, farbe] of [[h0, -16.6, elendkarmin], [-16.6, h1, elendbrett]]) F.box((a + c) / 2, y, 0.01, c - a, 0.05, 0.05, mix(farbe, P.ink, 0.2), { skip: 'k', bottom: true });
  });
  for (const [u, h] of [[-19.4, 1.5], [-13.2, 1.5]]) F.box(u, 8.6, hm, 0.7, h, 0.7, mix(BACKSTEINE.klinker[2], FASSADE.zink, 0.3), { skip: 'b' });
  // ---- Weg, Eichen rechts, Fichten hinter der Wiese
  F.box(2, 0.1, -1.9, 41.2, 0.1, 1.1, mix(FASSADE.sand, STEIN.bruch, 0.35), { skip: 'b' });
  for (const [x, z, rr, h] of [[16, -6, 2.6, 10.8], [20.4, -10.4, 2.4, 11.4], [-20.6, -4, 1.3, 5.2]]) ballTree(b, x, 0.1, z, rr, h);
  for (const [x, z, h] of [[-8.7, -15.6, 11], [-4.6, -15.4, 12.2], [14.9, -15.4, 12], [19, -15.7, 10.6], [-9.9, -12.6, 6.4]]) spruce(b, x, 0.1, z, h * 0.24, h);
  for (const [x, z, rr] of [[-10.6, -9.2, 0.9], [12.8, -4, 0.7]]) busch(b, x, rr * 0.55, z, rr);
})), { laub: true });

// ==== Wasserturm, Elmshorn ================================================================================================================
const elmrot = mix(mix(BACKSTEINE.klinker[1], DECKE.dunkelrot, 0.35), FASSADE.schiefer, 0.12);
const elmdunkel = mix(elmrot, HOLZ.schwarz, 0.42);
const elmweiss = mix(FASSADE.weiss, FASSADE.kalk, 0.3);
const elmklinker = mix(FASSADE.nebel, FASSADE.kiesel, 0.5);
const elmbalkon = mix(LACK.weinrot, BLUMEN.magenta, 0.4);
const elmsockel = mix(BACKSTEINE.backstein[0], FASSADE.lehm, 0.3);

export const wasserturmElmshorn = Object.assign(davorFrei(teil(46, 18.6, 44, b => {
  const { F, lod } = b;
  F.box(0, 0, -9.3, 45.8, 0.1, 18, mix(FASSADE.beton, STEIN.granit, 0.5), { skip: 'b' });
  // ---- Der Turm steht rechts der Mitte: Sockel, leicht kegeliger Schaft, ausladender Behälter mit weißen Rippen
  const seg = lod ? 20 : 40;
  b.at(2.6, 0, -9.3, 0, () => {
    b.mauerwerk([elmrot, elmdunkel], () => {
      F.lathe(0, 0, 0, [[5.75, 0], [5.65, 5.1]], elmrot, { seg, top: false });
      F.lathe(0, 0, 0, [[5.4, 5.3], [4.5, 29.5]], elmrot, { seg, top: false });
      F.lathe(0, 0, 0, [[7.02, 34.1], [7.02, 40.8]], mix(elmrot, elmdunkel, 0.62), { seg, top: false });
      // Vorbau mit Stufengiebel
      b.at(0, 0, 0, 0.62, () => F.extrude([[-1.75, 0], [1.75, 0], [1.75, 4.3], [1.15, 4.3], [1.15, 5.2], [0.55, 5.2], [0.55, 6.1], [-0.55, 6.1], [-0.55, 5.2], [-1.15, 5.2], [-1.15, 4.3], [-1.75, 4.3]], 7.1, 7.5, elmrot));
      b.at(0, 0, 0, 0.62, () => F.box(0, 0, 6.3, 3.3, 3.7, 1.8, elmrot, { skip: 'tbk' }));
    }, BACKSTEIN);
    const reif = (r, y, h, aus, farbe = elmrot) => F.lathe(0, 0, 0, [[r, y], [r + aus, y + h * 0.3], [r + aus, y + h * 0.75], [r - 0.05, y + h]], farbe, { seg, top: false, bottom: true });
    reif(5.6, 4.95, 0.55, 0.16);
    // Friese aus dunklem und hellem Ziegel, oben das Gesims mit Konsolen
    const rad = y => 5.4 - (y - 5.3) * 0.9 / 24.2;
    for (const y of [7, 11.6, 17.6, 18.9, 24, 27.2]) F.lathe(0, 0, 0, [[rad(y), y], [rad(y) + 0.05, y + 0.05], [rad(y + 0.24) + 0.05, y + 0.19], [rad(y + 0.24), y + 0.24]], mix(elmrot, elmdunkel, 0.55), { seg, top: false });
    if (!lod) for (const y of [11.6, 17.6, 24]) for (let i = 0; i < 32; i++) b.at(0, 0, 0, i * PI / 16, () => F.extrude([[0, y + 0.4], [0.2, y + 0.62], [0, y + 0.84], [-0.2, y + 0.62]], rad(y) - 0.05, rad(y) + 0.05, i % 2 ? mix(elmrot, elmdunkel, 0.55) : mix(elmrot, FASSADE.rosenstein, 0.3), { caps: 'f' }));
    reif(4.48, 29.3, 0.7, 0.3);
    if (!lod) for (let i = 0; i < 36; i++) b.at(0, 0, 0, i * PI / 18, () => F.box(0, 28.75, 4.58, 0.28, 0.6, 0.28, elmrot, { skip: 'kt', bottom: true }));
    const kelch = [[4.55, 30], [4.7, 30.7], [5.35, 31.7], [6.35, 32.8], [7.15, 33.7], [7.4, 34.1]];
    F.lathe(0, 0, 0, kelch, mix(elmdunkel, elmrot, 0.3), { seg, top: false });
    F.lathe(0, 0, 0, [[7.4, 34.05], [7.47, 34.15], [7.47, 34.3], [7, 34.4]], elmweiss, { seg, top: false, bottom: true });
    const n = 20;
    for (let i = 0; i < n; i++) b.at(0, 0, 0, (i + 0.5) * 2 * PI / n, () => {
      F.box(0, 34.3, 7.04, 0.15, 6.4, 0.14, elmweiss, { skip: 'tbk' });
      for (let k = lod ? 2 : 1; k + 1 < kelch.length; k++) F.rod([0, kelch[k][1], kelch[k][0] + 0.03], [0, kelch[k + 1][1], kelch[k + 1][0] + 0.03], 0.085, elmweiss, { seg: lod ? 3 : 4, caps: false });
    });
    F.lathe(0, 0, 0, [[7, 40.35], [7.75, 40.6], [7.8, 40.85]], LACK.graphit, { seg, top: false, bottom: true });
    b.dach(() => F.lathe(0, 0, 0, [[7.9, 40.8], [7.85, 40.98], [0.9, 42.8]], DECKE.pech, { seg, bottom: true }));
    F.cyl(0, 42.6, 0, 0.95, 0.9, 0.6, DECKE.pech, { seg: lod ? 8 : 14 });
    F.cyl(0, 43.15, 0, 1.1, 0.2, 0.5, LACK.graphit, { seg: lod ? 8 : 14 });
    // Im Behälter je zwei weiße Bogenfenster übereinander, im Schaft vier Reihen
    for (let i = 0; i < 5; i++) b.at(0, 0, 0, -0.628 + i * 2 * PI / 5, () => b.at(0, 0, 7, 0, () => { for (const y of [35.5, 38.2]) { bogen(b, 0, y, 0.8, 1.6, FASSADE.weiss, { rand: 0.16, licht: true }); if (!lod) F.box(0, y + 0.72, 0.12, 0.8, 0.09, 0.05, FASSADE.weiss, { skip: 'k', bottom: true }); } }));
    for (let i = 0; i < 6; i++) b.at(0, 0, 0, -0.42 + i * PI / 3, () => { for (const [y, w, h] of [[8.1, 0.75, 1.5], [14, 0.75, 1.6], [20.3, 0.75, 1.6], [25.1, 1.05, 2.1]]) b.at(0, 0, rad(y + h / 2) + 0.02, 0, () => { bogen(b, 0, y, w, h, elmdunkel, { rand: 0.2, licht: true }); if (!lod) { F.box(0, y, 0.11, 0.06, h - 0.04, 0.05, FASSADE.blech, { skip: 'kb' }); F.box(0, y + h * 0.5, 0.11, w, 0.06, 0.05, FASSADE.blech, { skip: 'k', bottom: true }); } }); });
    // Tür im Vorbau und sein Ziegeldach
    b.at(0, 0, 0, 0.62, () => {
      b.dach(() => F.extrude([[-1.95, 3.5], [0, 5.5], [1.95, 3.5], [1.95, 3.34], [0, 5.32], [-1.95, 3.34]], 5.2, 7.12, mix(DECKE.rot, DECKE.terra, 0.4)));
      b.at(0, 0, 7.5, 0, () => { bogen(b, 0, 0.1, 1.5, 2.9, elmdunkel, { rand: 0.24, farbe: mix(HOLZ.dunkel, P.ink, 0.35) }); F.extrude(arch(0, 0.5, 4.3, 0.95, lod ? 2 : 4), 0, 0.03, elmweiss, EBEN); });
      for (const [u, y, w] of [[-1.45, 4.3, 0.66], [1.45, 4.3, 0.66], [-0.85, 5.2, 0.66], [0.85, 5.2, 0.66], [0, 6.1, 1.2]]) F.box(u, y - 0.02, 7.3, w, 0.14, 0.52, elmdunkel, { bottom: true });
    });
  });
  // ---- Links das helle Wohnhaus, es stuft sich zum Turm hin ab. Balkone in Weinrot
  const g = 2.85;
  const block = (x0, x1, zf, n, achsen, balkone) => {
    F.box((x0 + x1) / 2, 0, (zf - 18.2) / 2, x1 - x0, n * g + 0.9, zf + 18.2, elmklinker, { skip: 'b' });
    F.box((x0 + x1) / 2, n * g + 0.86, (zf - 18.2) / 2, x1 - x0 + 0.2, 0.26, zf + 18.4, mix(elmsockel, DECKE.dunkelrot, 0.4), { bottom: true });
    F.box((x0 + x1) / 2, 0.05, (zf - 18.2) / 2, x1 - x0 + 0.1, g + 0.25, zf + 18.3, elmsockel, { skip: 'b' });
    b.at(0, 0, zf + 0.05, 0, () => {
      for (let e = 0; e < n; e++) {
        const y = 0.85 + e * g;
        b.at(0, 0, e ? -0.05 : 0, 0, () => { for (const u of achsen) sprossenfenster(b, u, y, 1.05, 1.35, FASSADE.weiss, { quer: [] }); });
        for (const u of balkone) {
          F.rect(u, y - 0.7, 0.03, 2.5, 2.35, mix(dunkel, FASSADE.blech, 0.25));
          if (!lod) for (const d of [-0.8, 0, 0.8]) F.box(u + d, y - 0.6, 0.07, 0.1, 2.15, 0.06, FASSADE.weiss, { skip: 'kb' });
          F.box(u, y - (e ? 0.95 : 0.925), 0.75, 2.6, 0.2, 1.5, FASSADE.kiesel, { bottom: true });
          F.box(u, y - 0.72, 1.46, 2.6, 0.95, 0.08, elmbalkon, { bottom: true });
          if (!lod) { F.box(u, y + 0.36, 1.46, 2.6, 0.06, 0.06, FASSADE.zink, { bottom: true }); beide(s => F.box(u + s * 1.26, y - 0.72, 0.75, 0.08, 0.95, 1.4, elmbalkon, { bottom: true })); }
        }
      }
      for (const u of balkone) beide(s => F.box(u + s * 1.42, 0, 0.75, 0.24, n * g + 0.6, 1.6, elmklinker, { skip: 'kb' }));
    });
  };
  block(-22.8, -15.4, -6.2, 7, [-21.9, -16.5], [-19.3]);
  block(-15.4, -10.9, -7.6, 6, [-11.65], [-13.84]);
  block(-10.9, -6.4, -9, 5, [-7.15], [-9.34]);
  // ---- Rechts ein kleines Haus aus hellem Klinker mit steilem Mansarddach
  const [h0, h1, hf] = [11.9, 22.6, -5.6];
  F.box((h0 + h1) / 2, 0, (hf - 17) / 2, h1 - h0 + 0.1, 1, hf + 17.1, STEIN.bruch, { skip: 'b' });
  F.box((h0 + h1) / 2, 1, (hf - 17) / 2, h1 - h0, 6.3, hf + 17, elmklinker, { skip: 'tb' });
  const ziegel = mix(mix(DECKE.dunkelrot, DECKE.anthrazit, 0.4), DECKE.gras, 0.12);
  b.dach(() => loft(F, [[recht(h0 - 0.4, h1 + 0.4, -17.3, hf + 0.45), 7.2], [recht(h0 - 0.38, h1 + 0.38, -17.3, hf + 0.42), 7.36], [recht(h0 + 0.9, h1 - 0.9, -16, hf - 1.2), 10.3]], ziegel, { smooth: 2, bottom: true, top: false }));
  walmdach(b, [h0 + 0.9, h1 - 0.9, -16, hf - 1.2], 10.3, 11.9, ziegel, { ueber: 0.15 });
  b.at(0, 0, hf, 0, () => {
    F.box((h0 + h1) / 2, 4, 0.05, h1 - h0, 0.2, 0.12, FASSADE.kiesel, { skip: 'k', bottom: true });
    F.box((h0 + h1) / 2, 6.95, 0.14, h1 - h0, 0.26, 0.28, FASSADE.weiss, { skip: 'k', bottom: true });
    for (const u of [13.5, 16, 18.6, 21.1]) for (const y of [1.6, 4.7]) { if (u === 18.6 && y < 2) { F.box(u, 0.1, 0.06, 1.5, 3.3, 0.12, FASSADE.weiss, { skip: 'kb' }); F.rect(u, 0.3, 0.15, 1.05, 2.5, mix(HOLZ.braun, HOLZ.dunkel, 0.4)); } else sprossenfenster(b, u, y, 1.15, 1.75, FASSADE.weiss, { quer: [0.72] }); }
  });
  for (const u of [14.4, 17.2, 20]) b.at(u, 8.3, hf - 0.1, 0, () => b.xf([0, 0, 0], [-0.504, 0, 0], 1, () => { F.box(0, 0, 0.02, 1, 1.2, 0.12, LACK.graphit, { skip: 'k', bottom: true }); F.rect(0, 0.1, 0.1, 0.8, 1, mix(dunkel, FASSADE.zink, 0.3)); }));
  for (const [x, z, rr, h] of [[-5.2, -3.2, 1.7, 7.2], [10.9, -3, 1.8, 7.8], [-20.6, -2.8, 1.7, 6.8]]) ballTree(b, x, 0.08, z, rr, h);
  b.organisch(() => F.box(-12.4, 0, -3.6, 11.4, 1, 1.1, P.crown[2], { skip: 'b' }), HECKE);
})), { laub: true });

// ==== Peter-und-Paul-Kirche, Schneverdingen ===============================================================================================
const snevstein = mix(mix(STEIN.feldstein, STEIN.bruch, 0.5), HOLZ.braun, 0.14);
const snevrot = mix(mix(BACKSTEINE.klinker[1], FASSADE.ziegelrot, 0.5), STEIN.rotsand, 0.2);
const snevpfanne = mix(DECKE.rot, DECKE.hellrot, 0.3);
const snevkupfer = mix(mix(DECKE.blechgruen, DECKE.pech, 0.5), DECKE.schiefer, 0.35);
const snevcreme = mix(FASSADE.sandstein, FASSADE.creme, 0.4);
const snevschraege = mix(HOLZ.dunkel, DECKE.braun, 0.45);

export const kircheSchneverdingen = Object.assign(davorFrei(teil(44, 18.6, 43, versetzt(0, 0.2, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -9.3, 43.6, 0.14, 18, P.grass[1], { skip: 'b' }), RINDE);
  const [x0, x1, zf, zb, H, first] = [-7.6, 9.6, -4.9, -18.1, 7.7, 14.6];
  const zm = (zf + zb) / 2;
  // ---- Schiff aus Findlingen, rechts schließt es mit drei Seiten eines Achtecks
  const [cx, cz] = [x1 + 4.9, 3.1];
  const grund = (r, y) => [[[x0 - r * 0.45, zb - r], [x1 + r * 0.4, zb - r], [cx + r, zm - cz - r * 0.45], [cx + r, zm + cz + r * 0.45], [x1 + r * 0.4, zf + r], [x0 - r * 0.45, zf + r]], y];
  b.mauerwerk([snevstein], () => {
    loft(F, [grund(0, 0), grund(0, H)], snevstein, { top: false });
    F.box(-7.1, 0, zf + 1.5, 6.2, 3.2, 3.1, snevstein, { skip: 'tbk' });
  }, BRUCHSTEIN);
  loft(F, [grund(0.12, H - 0.55), grund(0.22, H - 0.1)], snevcreme, { top: false, bottom: true });
  loft(F, [grund(0.34, H - 0.14), grund(0.42, H + 0.06)], LACK.graphit, { top: false, bottom: true });
  b.dach(() => loft(F, [grund(0.6, H - 0.06), grund(0.56, H + 0.08), [[[x0, zm - 0.06], [x1 - 1.2, zm - 0.06], [x1 - 1, zm - 0.03], [x1 - 1, zm + 0.03], [x1 - 1.2, zm + 0.06], [x0, zm + 0.06]], first]], snevpfanne, { smooth: 2, bottom: true }));
  // Kleiner Backsteinaufbau auf dem First
  F.box(-3.8, first - 1.2, zm, 1.7, 2.3, 1.5, mix(snevrot, DECKE.hellrot, 0.4), { skip: 'b' });
  b.dach(() => F.frust(-3.8, first + 1.1, zm, 2.1, 1.9, 0.3, 0.3, 0.75, snevpfanne, { bottom: true }));
  F.rect(-3.8, first - 0.1, zm + 0.78, 0.7, 0.85, P.ink);
  // Hohe Fenster in Rahmen aus Backstein, zweibahnig mit weißen Sprossen
  const fenster = (u, y, w, h) => {
    F.extrude(arch(u, w + 1, y - 0.35, h + 0.85, lod ? 4 : 9), 0, 0.05, snevrot, { caps: 'f' });
    b.at(0, 0, 0.03, 0, () => {
      bogen(b, u, y, w, h, FASSADE.weiss, { rand: 0.05, licht: true });
      F.box(u, y, 0.1, 0.34, h - 0.06, 0.08, snevrot, { skip: 'kb' });
      if (lod) return;
      for (const s of [-1, 1]) F.box(u + s * (w / 4 + 0.08), y, 0.11, 0.05, h - w * 0.2, 0.05, FASSADE.weiss, { skip: 'kb' });
      for (let i = 1; i < 7; i++) F.box(u, y + i * h / 7.6, 0.1, w - 0.02, 0.05, 0.06, FASSADE.weiss, { skip: 'k', bottom: true });
    });
    F.box(u, y - 0.42, 0.1, w + 0.4, 0.14, 0.24, snevschraege, { skip: 'k', bottom: true });
  };
  // Strebepfeiler in zwei Stufen mit schrägen Abdeckungen
  const pfeiler = (x, z, ry) => b.at(x, 0, z, ry, () => {
    b.mauerwerk([snevstein], () => { F.box(0, 0, 0.55, 1.3, 2.7, 1.9, snevstein, { skip: 'tb' }); F.box(0, 2.7, 0.35, 1.2, 3.1, 1.3, snevstein, { skip: 'tb' }); }, BRUCHSTEIN);
    b.at(0, 0, 0, -PI / 2, () => { for (const [a, c, y, h, w] of [[0.9, 1.6, 2.7, 0.55, 1.4], [-0.1, 1.1, 5.8, 1, 1.3]]) F.extrude([[a, y - 0.06], [c, y - 0.06], [c, y + 0.06], [a, y + h]], -w / 2, w / 2, snevschraege); });
  });
  b.at(0, 0, zf, 0, () => {
    for (const u of [0.4, 5.9]) fenster(u, 2.2, 1.7, 4.3);
    F.box(x0 + 0.35, 3.2, 0.03, 0.7, H - 3.8, 0.06, snevrot, { skip: 'kb' });
  });
  for (const u of [-2.6, 3.2]) pfeiler(u, zf, 0);
  const schraeg = atan2(cx - x1, zf - (zm + cz)); // Blickrichtung der Ecke zwischen Langseite und Chorhaupt
  const quer = atan2(zf - zm - cz, cx - x1);
  pfeiler(x1, zf, quer === 0 ? 0 : PI / 4 - quer / 4);
  pfeiler(cx, zm + cz, PI / 2 - quer / 2);
  b.at((x1 + cx) / 2, 0, (zf + zm + cz) / 2, PI / 2 - schraeg, () => fenster(0, 2.2, 1.7, 4.3));
  b.at(cx, 0, zm, PI / 2, () => {
    fenster(0, 4.2, 1.6, 2.6);
    F.extrude(arch(0, 2.5, 0.1, 3.1, lod ? 4 : 8), 0, 0.06, snevrot, { caps: 'f' });
    F.extrude(arch(0, 1.7, 0.1, 2.6, lod ? 4 : 8), 0.08, 0.09, mix(HOLZ.dunkel, HOLZ.schwarz, 0.5), EBEN);
  });
  // ---- Vorn links der kleine Anbau mit Walmdach
  b.dach(() => loft(F, [[recht(-10.6, -3.6, zf - 0.02, zf + 3.45), 3.1], [recht(-10.55, -3.65, zf - 0.02, zf + 3.4), 3.25], [recht(-8.4, -5.8, zf - 0.02, zf + 0.1), 6.1]], mix(snevpfanne, DECKE.dunkelrot, 0.5), { smooth: 2, bottom: true }));
  b.at(0, 0, zf + 3.05, 0, () => { F.box(-5.9, 1.3, 0.03, 1.1, 1.25, 0.06, snevrot, { skip: 'k', bottom: true }); F.box(-5.9, 1.5, 0.05, 0.66, 0.8, 0.08, FASSADE.weiss, { skip: 'k', bottom: true }); F.rect(-5.9, 1.58, 0.115, 0.5, 0.64, dunkel); });
  b.at(-10.2, 0, zf + 1.5, -PI / 2, () => { F.extrude(arch(0, 1.7, 0.1, 2.7, 6), 0, 0.06, snevrot, { caps: 'f' }); F.extrude(arch(0, 1.1, 0.1, 2.3, 6), 0.08, 0.09, mix(HOLZ.dunkel, HOLZ.schwarz, 0.4), EBEN); });
  // ---- Turm: unten quadratisch mit kleinen Giebeln, oben achteckig, der Helm aus Kupfer
  b.at(-11.7, 0, zm, 0, () => {
    const r = 2.95;
    const ring = (q, y) => [acht(q, 0, 0), y];
    b.mauerwerk([snevrot], () => {
      F.box(0, 0, 0, 7.6, 9.4, 7.6, snevrot, { skip: 'tb' });
      loft(F, [ring(r, 9), ring(r, 20)], snevrot, { top: false });
      for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => F.extrude([[-2.2, 9.3], [2.2, 9.3], [0, 12]], 2.6, 3.8, snevrot));
      beide(s => F.box(s * 3.8, 0, 3.8, 1.3, 7.4, 1.3, snevrot, { skip: 'tb' }));
    }, BACKSTEIN);
    b.dach(() => loft(F, [[vier(3.95, 0, 0), 9.3], [vier(3.9, 0, 0), 9.45], [acht(r - 0.05, 0, 0), 11.6]], snevkupfer, { smooth: 2, bottom: true, top: false }));
    for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => b.dach(() => F.extrude([[-2.5, 9.1], [0, 12.2], [2.5, 9.1], [2.5, 9.34], [0, 12.46], [-2.5, 9.34]], 2.4, 3.95, snevkupfer)));
    beide(s => F.frust(s * 3.8, 7.35, 3.8, 1.4, 1.4, 0.5, 0.5, 0.9, snevschraege, { bottom: true }));
    b.at(0, 0, 3.8, 0, () => { bogen(b, 0, 0.1, 2, 3.6, mix(snevrot, snevcreme, 0.3), { spitz: true, rand: 0.3, farbe: mix(HOLZ.dunkel, P.ink, 0.3) }); bogen(b, 0, 5.2, 1.1, 2.3, mix(snevrot, snevcreme, 0.3), { rand: 0.2, licht: true }); F.disc(0, 10.3, 0.03, 0.5, snevcreme, { seg: lod ? 8 : 14 }); });
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => {
      b.at(0, 0, 0, PI / 8, () => F.box(0, 11, r / cos(PI / 8) - 0.12, 0.42, 9, 0.42, snevrot, { skip: 'tb' }));
      if (lod && i % 2) return;
      b.at(0, 0, r, 0, () => {
        bogen(b, 0, 13.2, 1.05, 3.4, mix(snevrot, FASSADE.rosenstein, 0.25), { rand: 0.16, farbe: i % 2 ? mix(snevrot, DECKE.dunkelrot, 0.3) : HOLZ.schwarz, laeden: i % 2 ? 0 : 7 });
        // Helle Blenden unter der Traufe
        F.box(0, 17.4, 0.03, 2, 0.14, 0.1, snevcreme, { skip: 'k', bottom: true });
        if (!lod) for (let k = 0; k < 5; k++) { F.box(-0.8 + k * 0.4, 17.75, 0.02, 0.14, 1.2, 0.08, snevcreme, { skip: 'k', bottom: true }); if (k < 4) F.box(-0.6 + k * 0.4, 18.35, 0.01, 0.2, 0.28, 0.06, snevcreme, { skip: 'k', bottom: true }); }
      });
      // Spitze Giebel am Fuß des Helms
      F.extrude([[-1.16, 19.95], [1.16, 19.95], [0, 23.4]], r - 0.8, r + 0.14, snevkupfer);
      if (!lod) { F.ball(0, 23.5, r + 0.04, 0.13, snevkupfer, { ws: 5, hs: 4 }); F.rod([0, 23.5, r + 0.04], [0, 24.3, r + 0.04], 0.03, LACK.graphit, { seg: 3 }); }
      if (i % 2 === 0) golduhr(b, 0, 20.95, 0.66, r + 0.15);
    });
    loft(F, [ring(r + 0.14, 19.5), ring(r + 0.24, 19.96)], snevcreme, { bottom: true });
    b.dach(() => loft(F, [ring(r + 0.2, 19.9), ring(r + 0.12, 20.05), ring(r * 0.86, 22.6), ring(r * 0.47, 32), ring(0.06, 39.4)], snevkupfer, { smooth: 2, bottom: true }));
    loft(F, [ring(r * 0.47 + 0.08, 31.8), ring(r * 0.47 + 0.05, 32.1)], mix(snevkupfer, DECKE.pech, 0.4), { bottom: true });
    if (!lod) for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => F.extrude([[-0.34, 32.1], [0.34, 32.1], [0, 32.8]], r * 0.4, r * 0.47 + 0.05, mix(snevrot, HOLZ.ochsenblut, 0.4)));
    kreuz(b, 0, 39.2, 0, 2.4, { kugel: 0.34, ball: LACK.graphit, hahn: true });
  });
  // ---- Parkweg aus rotem Pflaster, Laternen, Hecke und alte Bäume
  F.box(6, 0.1, -1.4, 31, 0.1, 1.5, mix(STEIN.rotsand, FASSADE.klinker, 0.3), { skip: 'b' });
  for (const x of [-15.6, 11.9]) { F.cyl(x, 0.1, -2.9, 0.07, 0.05, 3.5, LACK.graphit, { seg: 5 }); F.frust(x, 3.5, -2.9, 0.26, 0.26, 0.42, 0.42, 0.5, FASSADE.kiesel, { bottom: true }); F.frust(x, 4, -2.9, 0.56, 0.56, 0.1, 0.1, 0.24, LACK.graphit, { bottom: true }); }
  for (const [x, rr] of [[-1.6, 0.55], [-0.4, 0.6], [0.9, 0.58], [2.1, 0.6], [4.4, 0.55], [5.6, 0.6], [6.8, 0.55]]) busch(b, x, 0.1 + rr * 0.45, -3.3, rr);
  for (const [x, z, rr, h] of [[-19, -4.6, 2.5, 10], [18.8, -4.4, 2.3, 9.4], [19, -14.4, 2.6, 11.4], [-18.6, -14.6, 2.5, 11.6]]) ballTree(b, x, 0.1, z, rr, h);
}))), { laub: true });

// ==== Münster St. Jakobus, Titisee-Neustadt ===============================================================================================
const jakobputz = mix(PUTZ.hell[1], FASSADE.creme, 0.5);
const jakobstein = mix(mix(STEIN.rotsand, STEIN.bruch, 0.45), FASSADE.schiefer, 0.18);
const jakobdunkel = mix(jakobstein, HOLZ.schwarz, 0.35);
const jakobschiefer = mix(mix(DECKE.anthrazit, DECKE.pech, 0.5), DECKE.schindel, 0.15);
const jakobhelm = mix(mix(DECKE.schindel, DECKE.gras, 0.4), HOLZ.teer, 0.35);
const jakobkupfer = mix(DECKE.kupfer, DECKE.blechgruen, 0.35);

export const muensterNeustadt = davorFrei(teil(46.6, 18.6, 46.4, versetzt(0, 0.1, b => {
  const { F, lod } = b;
  F.box(0, 0, -9.3, 46.2, 0.1, 18, mix(FASSADE.beton, STEIN.granit, 0.4), { skip: 'b' });
  const [n0, n1] = [-20.4, 12.4]; // Langhaus
  const [af, nf, zb, zm] = [-4, -7.9, -18.2, -13.05]; // Front des Seitenschiffs, des Mittelschiffs, Rückseite, First
  const [AH, NH, first] = [6.4, 11.6, 17.4];
  F.box((n0 + n1) / 2, 0, (nf + zb) / 2, n1 - n0, NH, nf - zb, jakobputz, { skip: 'tb' });
  F.box((n0 + n1) / 2, 0, (af + nf) / 2, n1 - n0, AH, af - nf, jakobputz, { skip: 'tb' });
  F.box((n0 + n1) / 2, 0.05, (af + nf) / 2 + 0.06, n1 - n0, 1, af - nf + 0.12, jakobstein, { skip: 'b' });
  b.at(n0, 0, zm, -PI / 2, () => F.extrude([[-5.15, NH - 0.1], [5.15, NH - 0.1], [0, first - 0.1]], -0.3, 0, jakobputz, { caps: 'f' }));
  langdach(b, n0 - 0.2, n1, zm, zm - zb, NH, first, jakobschiefer, 0.45);
  // Pultdach über dem Seitenschiff
  b.at(0, 0, 0, PI / 2, () => b.dach(() => F.extrude([[-af - 0.5, AH - 0.2], [-nf + 0.05, AH + 1.75], [-nf + 0.05, AH + 1.45], [-af - 0.5, AH - 0.48]], n0, n1, jakobschiefer)));
  // ---- Obergaden: Spitzbogenfenster, Traufgesims, Fallrohre
  const feld = 4.1;
  const mitte = i => n0 + 5.1 + i * feld;
  b.at(0, 0, nf, 0, () => {
    for (let i = 0; i < 7; i++) bogen(b, mitte(i) + 0.4, AH + 2.3, 1.15, 2, jakobstein, { spitz: true, rand: 0.24, licht: true });
    F.box((n0 + n1) / 2, NH - 0.5, 0.12, n1 - n0, 0.26, 0.24, jakobdunkel, { skip: 'k', bottom: true });
    F.box((n0 + n1) / 2, AH + 1.75, 0.08, n1 - n0, 0.16, 0.16, jakobstein, { skip: 'k', bottom: true });
    for (const i of [1, 3, 5]) F.rod([mitte(i) + 2.3, AH + 1.9, 0.12], [mitte(i) + 2.3, NH - 0.3, 0.12], 0.06, FASSADE.anthrazit, { seg: 5 });
  });
  // ---- Seitenschiff: Maßwerkfenster zwischen Strebepfeilern mit Kupferdächern
  const masswerk = (u, y, w, h) => {
    bogen(b, u, y, w, h, jakobstein, { spitz: true, rand: 0.24, licht: true });
    F.box(u, y - 0.3, 0.1, w + 0.6, 0.18, 0.24, jakobstein, { skip: 'k', bottom: true });
    if (lod) return;
    F.box(u, y, 0.115, 0.12, h * 0.68, 0.08, jakobstein, { skip: 'kb' });
    beide(s => F.rod([u, y + h * 0.66, 0.13], [u + s * w * 0.3, y + h * 0.84, 0.13], 0.045, jakobstein, { seg: 4, caps: false }));
    F.box(u, y + h * 0.36, 0.11, w - 0.04, 0.06, 0.06, jakobdunkel, { skip: 'k', bottom: true });
  };
  const pfeiler = (x, z, h, w = 0.95, t = 1.1) => {
    F.box(x, 0, z + t / 2, w, h, t, jakobstein, { skip: 'tbk' });
    F.box(x, h * 0.52, z + t / 2 + 0.03, w + 0.14, 0.16, t + 0.12, jakobdunkel, { skip: 'k', bottom: true });
    b.at(x, 0, z, -PI / 2, () => b.dach(() => F.extrude([[-0.02, h + 0.7], [-0.02, h - 0.08], [t + 0.14, h - 0.08], [t + 0.14, h + 0.06]], -w / 2 - 0.1, w / 2 + 0.1, jakobkupfer)));
  };
  b.at(0, 0, af, 0, () => {
    for (let i = 0; i < 7; i++) if (i !== 1) masswerk(mitte(i), i === 6 ? 3.5 : 1.7, 1.35, i === 6 ? 2.4 : 4);
    beide(s => bogen(b, mitte(6) + s * 0.42, 1.2, 0.56, 1.3, jakobstein, { spitz: true, rand: 0.14 }));
    F.box((n0 + n1) / 2, AH - 0.5, 0.1, n1 - n0, 0.22, 0.2, jakobdunkel, { skip: 'k', bottom: true });
  });
  for (let i = 0; i < 7; i++) {
    pfeiler(mitte(i) - feld / 2, af, 5.9);
    // Kleine Giebel über den Pfeilern
    const x = mitte(i) + feld / 2;
    if (i < 6) b.dach(() => F.extrude([[x - 0.7, AH - 0.05], [x + 0.7, AH - 0.05], [x, AH + 0.75]], af - 1.6, af + 0.36, jakobschiefer));
  }
  // Vorhalle mit Rundbogen im zweiten Feld
  b.at(mitte(1), 0, af, 0, () => {
    const [l, r, ...rund] = arch(0, 1.9, 0, 3.1, lod ? 5 : 10);
    F.extrude([[-1.5, 0], l, ...rund.reverse(), r, [1.5, 0], [1.5, 3.4], [-1.5, 3.4]], 0, 1.5, jakobstein);
    b.at(0, 0, 0, -PI / 2, () => b.dach(() => F.extrude([[-0.02, 4.4], [-0.02, 3.34], [1.75, 3.34], [1.75, 3.5]], -1.7, 1.7, jakobschiefer)));
    F.rect(0, 0.1, 0.36, 1.9, 3, mix(HOLZ.dunkel, P.ink, 0.4)); // (vor dem Sockel)
    bogen(b, 0, 4.7, 1, 1.1, jakobstein, { spitz: true, rand: 0.2, licht: true });
  });
  // ---- Links das Querhaus mit eigenem Walmdach und zwei Spitzen
  const [q0, q1, qf, QH] = [-22.9, -17.4, -3.1, 11.4];
  F.box((q0 + q1) / 2, 0, (qf - 17.6) / 2, q1 - q0, QH, qf + 17.6, jakobputz, { skip: 'tb' });
  b.at((q0 + q1) / 2, 0, -8.2, PI / 2, () => walmdach(b, [-5.1, 5.1, (q0 - q1) / 2, (q1 - q0) / 2], QH, 16.6, jakobschiefer, { ueber: 0.35 }));
  for (const z of [-5.9, -10.5]) kreuz(b, (q0 + q1) / 2, 16.4, z, 1.9, { kugel: 0.2, ball: LACK.graphit });
  for (const [x, s] of [[q0, -1], [q1, 1]]) { ecksteine(b, x, qf, 0.1, QH - 0.3, jakobstein, s, 1); F.box(x - s * 0.55, 0, qf + 0.35, 1, QH - 0.9, 0.7, jakobstein, { skip: 'tbk' }); b.dach(() => F.frust(x - s * 0.55, QH - 0.95, qf + 0.3, 1.2, 1, 1, 0.1, 0.8, jakobkupfer, { bottom: true })); }
  b.at((q0 + q1) / 2, 0, qf, 0, () => { bogen(b, 0, 7.2, 1.5, 2.9, jakobstein, { spitz: true, rand: 0.26, licht: true }); masswerk(0, 1.8, 1.2, 3.6); F.box(0, QH - 0.4, 0.1, q1 - q0, 0.28, 0.2, jakobdunkel, { skip: 'k', bottom: true }); });
  // ---- Gauben im Dach und der Dachreiter
  const auf = y => nf - (y - NH) * (zm - zb) / (first - NH) + 0.5;
  for (const u of [-10.4, -5.4, 2.6, 7.6]) {
    const z = auf(NH + 1.2);
    F.box(u, NH + 1.1, z - 0.8, 0.85, 0.95, 1.6, jakobstein, { skip: 'kb' });
    F.rect(u, NH + 1.3, z + 0.02, 0.5, 0.6, P.ink);
    b.dach(() => F.extrude([[u - 0.62, NH + 2], [u + 0.62, NH + 2], [u, NH + 2.8]], z - 1.8, z + 0.14, jakobschiefer));
  }
  b.at(-1.6, 0, zm, 0, () => {
    const zinn = mix(FASSADE.zink, DECKE.kupfer, 0.3);
    F.box(0, first - 0.6, 0, 1.25, 1.9, 1.25, zinn, { skip: 'b' });
    F.box(0, first + 1.28, 0, 1.45, 0.14, 1.45, zinn, { bottom: true });
    beide(s => beide(t => { F.box(s * 0.5, first + 1.4, t * 0.5, 0.16, 1.2, 0.16, zinn, { skip: 'tb' }); F.frust(s * 0.56, first + 2.5, t * 0.56, 0.22, 0.22, 0.03, 0.03, 1, zinn, { bottom: true }); }));
    F.box(0, first + 1.4, 0, 0.72, 1.1, 0.72, mix(zinn, P.ink, 0.5), { skip: 'tb' });
    b.dach(() => loft(F, [[vier(0.72, 0, 0), first + 2.5], [vier(0.42, 0, 0), first + 3.3], [vier(0.05, 0, 0), first + 6.2]], zinn, { smooth: 2, bottom: true }));
    kreuz(b, 0, first + 6, 0, 1.6, { kugel: 0.16, ball: LACK.graphit, hahn: true });
  });
  // ---- Turm: unten glatt, oben hohe Schallfenster zwischen Lisenen, Maßwerkbrüstung und steiler Helm
  b.at(17.1, 0, -9.3, 0, () => {
    const r = 4.2;
    F.box(0, 0, 0, 2 * r + 0.3, 1.1, 2 * r + 0.3, jakobstein, { skip: 'b' });
    F.box(0, 0.5, 0, 2 * r, 26.6, 2 * r, jakobputz, { skip: 'tb' });
    for (const y of [6.3, 11.4, 17]) F.box(0, y, 0, 2 * r + 0.24, 0.24, 2 * r + 0.24, jakobstein, { bottom: true });
    // Strebepfeiler rechts treten stufenweise zurück
    for (const [s, t] of [[1, 1], [1, -1]]) { for (const [y, h, w] of [[0, 6.4, 1.5], [6.4, 5.1, 1.15], [11.5, 5.5, 0.8]]) { F.box(s * r, y, t * (r + w / 2 - 0.3), 1.15, h, w + 0.6, jakobstein, { skip: 'tb' }); F.box(s * (r + w / 2 - 0.3), y, t * r, w + 0.6, h, 1.15, jakobstein, { skip: 'tb' }); F.box(s * r, y + h - 0.02, t * (r + w / 2 - 0.3), 1.27, 0.2, w + 0.74, jakobdunkel, { bottom: true }); F.box(s * (r + w / 2 - 0.3), y + h - 0.02, t * r, w + 0.74, 0.16, 1.27, jakobdunkel, { bottom: true }); } }
    for (const [s, t] of [[1, 1], [-1, -1], [1, -1]]) F.box(s * (r - 0.35), 17, t * (r - 0.35), 1, 9.9, 1, jakobstein, { skip: 'tb' });
    seiten(b, r, i => {
      if (i === 2) { bogen(b, 0, 19.5, 2.1, 6.4, jakobstein, { spitz: true, rand: 0.28, farbe: HOLZ.schwarz }); return; }
      for (const u of [-1.85, 1.85, -2.9, 2.9]) F.box(u, 17.2, 0.07, 0.3, 9.3, 0.14, jakobstein, { skip: 'kb' });
      bogen(b, 0, 19.5, 2.1, 6.4, jakobstein, { spitz: true, rand: 0.28, farbe: HOLZ.schwarz });
      if (!lod) {
        for (const u of [-0.36, 0.36]) F.box(u, 19.5, 0.13, 0.11, 5.2, 0.08, jakobstein, { skip: 'kb' });
        for (const y of [21.2, 22.9]) F.box(0, y, 0.12, 2.06, 0.11, 0.08, jakobputz, { skip: 'k', bottom: true });
        for (let k = 0; k < 9; k++) F.box(0, 19.7 + k * 0.52, 0.115, 2, 0.1, 0.05, HOLZ.grau, { skip: 'k', bottom: true });
        b.at(0, 24.6, 0.13, 0, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.42, 0.06, jakobstein, { seg: 10, tube: 4 })));
      }
      // Uhr auf quadratischem schwarzem Feld
      F.box(0, 17.25, 0.1, 2.3, 2.1, 0.2, jakobdunkel, { skip: 'k', bottom: true });
      F.rect(0, 17.35, 0.225, 2.1, 1.9, LACK.graphit);
      golduhr(b, 0, 18.3, 0.92, 0.23);
      bogen(b, 0, 13.2, 0.8, 1.9, jakobstein, { spitz: true, rand: 0.22 });
      if (i === 0) bogen(b, 0, 1.2, 1.5, 3.4, jakobstein, { spitz: true, rand: 0.3, licht: true });
      // Bogenfries unter der Brüstung
      if (!lod) for (let k = 0; k < 13; k++) F.box(-3.6 + k * 0.6, 26, 0.1, 0.2, 0.7, 0.2, jakobstein, { skip: 'kt', bottom: true });
    });
    // Runder Treppenturm an der linken vorderen Ecke
    b.at(-r + 0.15, 0, r - 0.15, 0, () => {
      F.lathe(0, 0, 0, [[1.5, 10.9], [1.5, 27.6]], jakobputz, { seg: lod ? 10 : 20, top: false });
      F.lathe(0, 0, 0, [[0.4, 9.6], [1.55, 10.8], [1.6, 11.1]], jakobstein, { seg: lod ? 10 : 20, top: false });
      F.lathe(0, 0, 0, [[1.56, 17], [1.66, 17.08], [1.66, 17.24], [1.5, 17.3]], jakobstein, { seg: lod ? 10 : 20, top: false });
      const krone = (w, y) => [acht(w, 0, 0), y];
      loft(F, [krone(1.5, 26.8), krone(1.72, 27.15), krone(1.72, 28.3)], jakobstein, { bottom: true, top: false });
      if (!lod) for (let k = 0; k < 8; k++) b.at(0, 0, 0, k * PI / 4, () => { F.extrude(arch(0, 0.62, 27.3, 0.85, 4), 1.7, 1.75, jakobdunkel, { caps: 'f' }); b.at(0, 0, 0, PI / 8, () => F.frust(0, 28.2, 1.72, 0.22, 0.22, 0.03, 0.03, 0.7, jakobstein, { bottom: true })); });
      b.dach(() => loft(F, [krone(1.8, 28.25), krone(1.76, 28.38), krone(0.1, 29.6)], jakobschiefer, { smooth: 2, bottom: true }));
      F.rod([0, 29.3, 0], [0, 30.6, 0], 0.07, jakobdunkel, { seg: 4 });
      for (let k = 0; k < (lod ? 4 : 7); k++) for (const a of [-0.5, 0.55]) b.at(0, 0, 0, a + (k % 2) * 0.12, () => F.extrude(arch(0, 0.34, 12 + k * (lod ? 3.6 : 2.1), 0.95, lod ? 2 : 4, true), 1.3, 1.53, jakobdunkel, { caps: 'f' }));
    });
    // Brüstung aus Maßwerk mit Fialen, dahinter das zurückgesetzte Geschoss
    F.box(0, 26.7, 0, 2 * r + 0.7, 0.34, 2 * r + 0.7, jakobstein, { bottom: true });
    for (const [x, z, w, d] of [[0, r + 0.15, 2 * r + 0.6, 0.24], [0, -r - 0.15, 2 * r + 0.6, 0.24], [r + 0.15, 0, 0.24, 2 * r + 0.3], [-r - 0.15, 0, 0.24, 2 * r + 0.3]]) {
      F.box(x, 27, z, w, 0.28, d, jakobstein, { bottom: true });
      F.box(x, 28, z, w, 0.24, d, jakobstein, { bottom: true });
      const n = lod ? 5 : 13;
      for (let k = 0; k <= n; k++) F.box(x + (w > d ? (k / n - 0.5) * (w - 0.3) : 0), 27.2, z + (w > d ? 0 : (k / n - 0.5) * (d - 0.3)), 0.16, 0.86, 0.16, jakobstein, { skip: 'tb' });
    }
    for (const [s, t] of [[1, 1], [1, -1], [-1, -1]]) { F.box(s * (r + 0.1), 26.9, t * (r + 0.1), 0.6, 1.7, 0.6, jakobstein, { bottom: true }); F.frust(s * (r + 0.1), 28.6, t * (r + 0.1), 0.62, 0.62, 0.06, 0.06, 1.5, jakobstein, { bottom: true }); F.ball(s * (r + 0.1), 30.15, t * (r + 0.1), 0.15, jakobstein, { ws: 5, hs: 4 }); F.rod([s * (r + 0.2), 26.8, t * (r + 0.2)], [s * (r + 1.5), 27.5, t * (r + 1.5)], 0.17, jakobdunkel, { seg: 5, r1: 0.1 }); }
    F.box(0, 27, 0, 6.5, 2.6, 6.5, jakobputz, { skip: 'tb' });
    seiten(b, 3.25, () => { for (const u of [-2.2, -0.75, 0.75, 2.2]) bogen(b, u, 27.6, 0.55, 1.3, jakobstein, { spitz: true, rand: 0.14 }); beide(s => F.box(s * 3.1, 27, 0.03, 0.5, 2.5, 0.1, jakobstein, { skip: 'kb' })); });
    F.box(0, 29.4, 0, 6.9, 0.3, 6.9, jakobstein, { bottom: true });
    const q = (w, y) => [vier(w, 0, 0), y];
    b.dach(() => loft(F, [q(3.62, 29.66), q(3.55, 29.82), q(2.4, 31.4), q(1.75, 33.5), q(1.15, 37.2)], jakobhelm, { smooth: 2, bottom: true }));
    for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => { F.box(0, 30.6, 2.5, 0.55, 0.7, 0.7, jakobhelm, { skip: 'kb' }); F.rect(0, 30.7, 2.87, 0.34, 0.45, P.ink); });
    // Krone aus Fialen, darüber die durchbrochene Spitze mit Krabben
    F.box(0, 37.1, 0, 2.7, 0.3, 2.7, jakobdunkel, { bottom: true });
    beide(s => beide(t => { F.frust(s * 1.12, 37.4, t * 1.12, 0.4, 0.4, 0.05, 0.05, 1.7, jakobdunkel, { skip: 'b' }); if (!lod) F.rod([s * 1.1, 37.3, t * 1.1], [s * 1.8, 37.9, t * 1.8], 0.1, jakobdunkel, { seg: 4, r1: 0.05 }); }));
    F.frust(0, 37.4, 0, 1.7, 1.7, 0.16, 0.16, 7, mix(jakobdunkel, jakobhelm, 0.3), { skip: 'b' });
    if (!lod) for (let k = 0; k < 8; k++) beide(s => beide(t => { const y = 38.6 + k * 0.7; const w = 0.85 * (1 - (y - 37.4) / 7) + 0.08; F.ball(s * w, y, t * w, 0.13, jakobdunkel, { ws: 4, hs: 3 }); }));
    F.box(0, 44.1, 0, 0.66, 0.16, 0.66, jakobdunkel, { bottom: true });
    F.ball(0, 44.7, 0, 0.26, jakobdunkel, { ws: 6, hs: 5 });
    F.box(0, 44.9, 0, 0.14, 1.3, 0.14, jakobdunkel, { skip: 'b' });
    F.box(0, 45.5, 0, 0.66, 0.15, 0.14, jakobdunkel, { bottom: true });
  });
  // ---- Zwischen Seitenschiff und Turm ein achteckiges Türmchen mit grünem Kupferhelm
  b.at(12.3, 0, -3.5, 0, () => {
    const ring = (w, y) => [acht(w, 0, 0), y];
    loft(F, [ring(1.5, 0), ring(1.5, 7.2)], jakobputz, { top: false });
    for (const y of [0, 4.1, 7]) loft(F, [ring(1.58, y), ring(1.58, y + (y ? 0.26 : 1))], jakobstein, { bottom: true });
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => { b.at(0, 0, 0, PI / 8, () => F.box(0, 1, 1.5, 0.4, 6, 0.3, jakobstein, { skip: 'tb' })); if (i < 2 || i > 5) b.at(0, 0, 1.5, 0, () => { for (const y of [2, 5]) bogen(b, 0, y, 0.4, 1.2, jakobstein, { spitz: true, rand: 0.12 }); }); });
    b.dach(() => loft(F, [ring(1.85, 7.2), ring(1.78, 7.34), ring(1, 8.9), ring(0.4, 10.6), ring(0.05, 11.8)], jakobkupfer, { smooth: 2, bottom: true }));
    F.rod([0, 11.6, 0], [0, 12.9, 0], 0.05, LACK.graphit, { seg: 4 });
    F.ball(0, 12.2, 0, 0.16, LACK.graphit, { ws: 6, hs: 4 });
  });
  // Kahle Sträucher vor der Südwand sind weggelassen, am Turm steht eine Laterne
  for (const x of [-12.9, 6.9]) { F.cyl(x, 0.1, -1.5, 0.06, 0.05, 3.4, FASSADE.anthrazit, { seg: 5 }); b.G.cyl(x, 3.5, -1.5, 0.16, 0.2, 0.7, FASSADE.weiss, { seg: 8, licht: true }); }
})));
