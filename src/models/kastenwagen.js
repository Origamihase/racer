// Was Kastenwagen über die Karosserie hinaus haben (models/karosserie.js, Maße in models/autotypen.js):
// - Transporter (auch als Begleitfahrzeug): Schiebetür mit Schiene (rechts), Stoßleisten, Flügeltüren mit Scheiben,
//   Scharnieren und Griff,
// - Wohnmobil: der Aufbau mit Alkoven, Fenstern, Tür, Klappen, Zierstreifen, Markise, Leiter und Dachhauben.
// Die Schrift auf beiden kommt als eigenes Netz dazu (models/schriftflaechen.js TAFELN: Diese Felder bleiben frei).
import { lerp } from '../util.js';
import { balkenSockel } from './dachbalken.js';
import { band, Grund, oval, profilkasten, quader, rundeck, rundkasten, stab } from './blech.js';

/** Alles hinter dem Fahrerhaus. */
export function aufbau(n, K, stufe) {
  if (K.p.alkoven) wohnmobil(n, K, stufe);
  else transporter(n, K, stufe);
}

/** Rechteck mit runden Ecken aus zwei Ecken (a, b). */
const feld = (a0, a1, b0, b1, r, m = 3) => rundeck([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], r, m);

function transporter(n, K, stufe) {
  const { auf, G, p, rand, kante, langH, axles, rA } = K;
  const nah = stufe === 0;
  // Stoßleisten an der Seite, zwischen den Rädern und dahinter
  n.klein(() => {
    const s = (u) => G.seite(u);
    for (const [u0, u1] of [[axles[0] + rA + 0.1, axles[1] - rA - 0.1], [axles[1] + rA + 0.1, p.L - 0.3]]) {
      const e = [[s(u0), 0.68], [s(u1), 0.68], [s(u1), 0.77], [s(u0), 0.77]];
      auf.haut.auflegen(n, nah ? rundeck(e, 0.03, 2) : e, 'lippe', { ueber: nah ? 0.012 : 0.006, lage: 2 });
    }
    // Scheiben der Flügeltüren
    const [b0, b1] = [0.24 * langH, 0.86 * langH];
    for (const [x0, x1] of [[0.055, 0.66]]) {
      auf.heck.auflegen(n, nah ? feld(x0, x1, b0, b1, 0.06) : feld(x0, x1, b0, b1, 0), 'rahmen', { ueber: 0.004 });
      auf.heck.auflegen(n, nah ? feld(x0 + 0.022, x1 - 0.022, b0 + 0.022, b1 - 0.022, 0.05) : feld(x0 + 0.03, x1 - 0.03, b0 + 0.03, b1 - 0.03, 0), 'glas', { ueber: 0.006, lage: 2 });
    }
    if (!nah) return;
    const f = 0.012;
    const o = { ueber: 0.002 };
    // Türen: die vordere bis unter das Dach, rechts dahinter die Schiebetür, hinten der Spalt zwischen den Flügeln
    const wand = (punkte, b = f) => auf.seite.alle(n, band(punkte, b), 'fuge', o);
    const blech = (punkte, b = f) => auf.haut.alle(n, band(punkte.map(([u, y]) => [s(u), y]), b), 'fuge', o);
    const oben = kante(3) - 0.055;
    const uB = p.tueren.b;
    wand([[uB, rand(uB) - 0.03], [uB, oben]]);
    n.beide(() => {
      const uS = 3.36;
      blech([[uB, 0.36], [uS, 0.36], [uS, rand(uS)]]);
      wand([[uS, rand(uS) - 0.03], [uS, oben], [uB, oben]]);
      // ihre Schiene
      auf.haut.alle(n, band([[s(uS + 0.04), 1.17], [s(4.72), 1.17]], 0.03), 'rahmen', { ueber: 0.003, lage: 2 });
    });
    // links statt der Schiebetür eine Naht im Blech
    auf.seite.alle(n, band([[3.7, rand(3.7) - 0.03], [3.7, oben]], f * 0.7), 'fuge', { ...o, links: true });
    auf.haut.alle(n, band([[s(3.7), 0.4], [s(3.7), rand(3.7)]], f * 0.7), 'fuge', { ...o, links: true });
    // Regenrinne unter dem Dach
    wand([[uB, oben + 0.03], [p.re - 0.12, oben + 0.03]], 0.014);
    const hinten = K.G.lang;
    n.beide(() => {
      auf.haut.alle(n, band([[hinten, 0.6], [hinten, 1.3]], f), 'fuge', o);
      auf.heck.alle(n, band([[0, -0.02], [0, 0.93 * langH]], f), 'fuge', o);
      auf.heck.auflegen(n, feld(0.03, 0.17, 0.03, 0.085, 0.02, 2), 'lippe', { ueber: 0.014, lage: 3 });
    });
    // Scharniere
    for (const v of [0.14, 0.8]) auf.heck.auflegen(n, feld(0.735, 0.815, v * langH - 0.03, v * langH + 0.03, 0.012, 2), 'lippe', { ueber: 0.012, lage: 3 });
  });
}

/**
 * Was der Transporter als Begleitfahrzeug eines Schwertransports zusätzlich hat: rot-weiße Warnstreifen an den Seiten und
 * am Heck, auf dem Dach hinten ein Schild mit dem Warndreieck, vorn den Sockel für das Gelblicht.
 */
export function begleitung(n, K, stufe) {
  const { auf, G, z, dach } = K;
  balkenSockel(n, K, stufe);
  n.klein(() => {
    const streifen = (grund, a0, a1, b0, b1, zahl, o = {}) => {
      grund.auflegen(n, feld(a0, a1, b0, b1, 0), 'dachHell', { ueber: 0.004, lage: 1, ...o });
      const [w, h] = [(a1 - a0) / zahl / 2, (b1 - b0) * (a1 > a0 ? 1 : -1)];
      for (let k = 0; k < zahl; k++) {
        // (schräg: oben um die Höhe des Streifens versetzt, an den Enden gekappt)
        const kapp = (a) => (a1 > a0 ? Math.min(a1, Math.max(a0, a)) : Math.max(a1, Math.min(a0, a)));
        const a = a0 + (2 * k + 0.5) * w;
        grund.auflegen(n, [[kapp(a), b0], [kapp(a + w), b0], [kapp(a + w + h), b1], [kapp(a + h), b1]], 'sattel', { ueber: 0.006, lage: 2, ...o });
      }
    };
    const s = (u) => G.seite(u);
    streifen(auf.haut, s(2.25), s(5.5), 0.96, 1.1, 14);
    streifen(auf.haut, G.hinten(0.74), G.hinten(0.03), 0.8, 0.98, 3);
  });
  // Schild: steht hinten quer auf dem Dach
  const [u, b, h] = [5.35, 0.62, 0.52];
  const y0 = dach.f(0, u)[1] + 0.05;
  rundkasten(n, [0, b], [y0, y0 + h], [z(u) - 0.05, z(u) + 0.05], 0.03, 'rahmen', { rund: 1 });
  rundkasten(n, [0.42, 0.48], [y0 - 0.12, y0 + 0.02], [z(u) - 0.03, z(u) + 0.03], 0.01, 'rahmen');
  n.klein(() => n.beide(() => {
    const tafel = new Grund();
    tafel.quad(...[[-b, y0], [b, y0], [b, y0 + h], [-b, y0 + h]].map(([x, y]) => ({ a: x, b: y, e: [x, y, z(u) + 0.05, 0, 0, 1] })));
    const dreieck = (k, teil, lage) => tafel.auflegen(n, rundeck([[-0.24 * k, y0 + h * 0.47 - 0.15 * k], [0.24 * k, y0 + h * 0.47 - 0.15 * k], [0, y0 + h * 0.47 + 0.27 * k]], 0.03 * k, stufe === 0 ? 2 : 0), teil, { ueber: 0.002 + 0.002 * lage, lage });
    dreieck(1, 'sattel', 1);
    dreieck(0.66, 'dachHell', 2);
    const m = y0 + h * 0.47;
    tafel.auflegen(n, [[-0.012, m - 0.03], [0.012, m - 0.03], [0.02, m + 0.1], [-0.02, m + 0.1]], 'rahmen', { ueber: 0.008, lage: 3 });
    tafel.auflegen(n, feld(-0.014, 0.014, m - 0.075, m - 0.047, 0), 'rahmen', { ueber: 0.008, lage: 3 });
    for (const x of [-0.47, 0.47]) tafel.auflegen(n, oval(x, y0 + h / 2, 0.075, 0.075, stufe === 0 ? 14 : 8), 'seitenlicht', { ueber: 0.006, lage: 2 });
  }));
}

// ---------------------------------------------------------------------------
// Wohnmobil

/** Aufbau (m): halbe Breite b, von u0 bis u1 längs, Unterkante y0; darüber vorn der Alkoven. */
const HAUS = { b: 1.15, u0: 2.04, u1: 6.985, y0: 0.88, r: 0.1 };

function wohnmobil(n, K, stufe) {
  const { p, z } = K;
  const nah = stufe === 0;
  const H = p.gesamt ? 3.0 : p.H;
  const { b, u0, u1, y0, r } = HAUS;
  const rund = [2, 1, 1][stufe];
  rundkasten(n, [0, b], [y0, H], [z(u0), z(u1)], r, 'lack', { rund });
  // Alkoven: die Nase über dem Fahrerhaus
  // (bis hinter die Rundungen beider Körper, sonst klafft dort eine Fuge)
  const innen = u0 + 2.2 * r;
  const N = [[innen, 2.26], [0.98, 2.26], [0.55, 2.42], [0.4, 2.66], [0.52, 2.9], [0.85, H], [innen, H]];
  profilkasten(n, (nah ? N : [N[0], N[1], [0.5, 2.46], [0.42, 2.72], [0.7, H], N[6]]).map(([u, y]) => [z(u), y]), { bis: b, r, rund, weich: 80, ohne: nah ? [6] : [5] }, 'lack');
  // Flächen für die Auflagen: Seitenwand (a längs u, b Höhe), Rückwand (a quer x, b Höhe), Stirn des Alkovens
  const eben = (P) => {
    const g = new Grund();
    g.quad(...P.map(([aa, bb, x, y, zz, ...m]) => ({ a: aa, b: bb, e: [x, y, zz, ...m] })));
    return g;
  };
  const W = eben([[0, 0], [7, 0], [7, 3.2], [0, 3.2]].map(([u, y]) => [u, y, b, y, z(u), 1, 0, 0]));
  K.auf.wand = W;
  K.auf.rueck = eben([[-1.2, 0], [1.2, 0], [1.2, 3.2], [-1.2, 3.2]].map(([x, y]) => [x, y, x, y, z(u1), 0, 0, 1]));
  // (die Nase zwischen ihrer unteren und oberen Kante: b von 0 bis 1)
  const [q0, q1] = nah ? [N[2], N[3]] : [[0.5, 2.46], [0.42, 2.72]];
  const nl = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
  const nn = [0, -(q0[0] - q1[0]) / nl, -(q1[1] - q0[1]) / nl];
  const S = eben([[-1.2, 0], [1.2, 0], [1.2, 1], [-1.2, 1]].map(([x, v]) => [x, v, x, lerp(q0[1], q1[1], v), z(lerp(q0[0], q1[0], v)), ...nn]));
  // Stoßfänger hinten (fern nur seine Rückseite und die Enden, aufgesetzt)
  profilkasten(n, [[z(6.8), 0.42], [z(7.0), nah ? 0.46 : 0.42], [z(7.0), nah ? 0.7 : 0.74], [z(6.8), 0.74]], { bis: 1.1, r: 0.03, rund: 1, ohne: stufe === 2 ? [0, 2, 3] : [], lage: stufe === 2 ? 1 : 0 }, 'lippe');
  n.klein(() => {
    const scheibe = (grund, a0, a1, c0, c1, e = 0.03, rr = 0.07) => {
      grund.auflegen(n, feld(a0, a1, c0, c1, nah ? rr : 0, 3), 'rahmen', { ueber: 0.012, lage: 2 });
      grund.auflegen(n, feld(a0 + e, a1 - e, c0 + e, c1 - e, nah ? rr * 0.8 : 0, 3), 'glas', { ueber: 0.015, lage: 3 });
    };
    // Fenster über dem Schriftzug, im Alkoven vorn und an der Seite, in der Rückwand
    for (const [a0, a1] of [[2.5, 3.35], [3.75, 5.1], [5.62, 6.12]]) scheibe(W, a0, a1, 2.3, 2.76);
    scheibe(W, 0.95, 1.6, 2.46, 2.8);
    n.beide(() => {
      scheibe(S, -0.62, 0.62, ...(nah ? [0.12, 0.9] : [0.01, 0.68]), 0.028, 0.05);
      scheibe(K.auf.rueck, -0.62, 0.62, 2.05, 2.62);
    });
    // Zierstreifen: zwei Bänder, die hinten nach oben laufen
    const zier = (dy, breit, teil) => {
      const P = [[u0 + 0.1, 1.16 + dy], [4.6, 1.16 + dy], [5.6, 1.24 + dy], [6.3, 1.44 + dy], [u1 - 0.1, 1.68 + dy]];
      W.alle(n, band(stufe < 2 ? P : [P[0], P[1], P[2], P[4]], breit), teil, { ueber: 0.003, lage: 1 });
    };
    zier(0.1, 0.1, 'zierA');
    zier(0, 0.05, 'zierB');
    // dritte Bremsleuchte
    n.beide(() => K.auf.rueck.auflegen(n, feld(-0.2, 0.2, 2.84, 2.875, nah ? 0.012 : 0, 2), 'bremse', { ueber: 0.008, lage: 2 }));
    // Markise rechts unter der Dachkante
    n.beide(() => {
      if (nah) rundkasten(n, [b - 0.02, b + 0.1], [2.83, 2.94], [z(2.5), z(5.45)], 0.035, 'felge');
      else if (stufe === 1) quader(n, [b + 0.05, 2.885, z(3.975)], [0.05, 0.053, 1.475], 'felge', 0, 0, 'x-');
      else W.auflegen(n, feld(2.5, 5.45, 2.83, 2.94, 0), 'felge', { ueber: 0.02, lage: 2 });
    });
    if (!nah) return;
    const f = 0.012;
    const fuge = (P) => W.alle(n, band(P, f), 'fuge', { ueber: 0.004, lage: 2 });
    // Klappen unten (beidseitig), rechts die Tür mit Tritt und Griff
    fuge([[2.3, 0.94], [3.2, 0.94], [3.2, 1.11], [2.3, 1.11], [2.3, 0.94]]);
    n.beide(() => {
      const [t0, t1] = [5.55, 6.2];
      fuge([[t0, 0.93], [t1, 0.93], [t1, 2.82], [t0, 2.82], [t0, 0.93]]);
      W.auflegen(n, feld(t0 + 0.05, t0 + 0.19, 1.62, 1.68, 0.02, 2), 'lippe', { ueber: 0.02, lage: 3 });
      rundkasten(n, [b - 0.3, b + 0.1], [0.6, 0.64], [z(t0 + 0.05), z(t1 - 0.05)], 0.018, 'rahmen');
    });
    // Gitter des Kühlschranks (links)
    for (const y of [1.36, 1.6]) {
      W.auflegen(n, feld(3.9, 4.3, y, y + 0.13, 0.015, 2), 'felge', { ueber: 0.006, lage: 2, links: true });
      for (let k = 0; k < 3; k++) W.auflegen(n, feld(3.93, 4.27, y + 0.025 + k * 0.034, y + 0.04 + k * 0.034, 0), 'felgeTief', { ueber: 0.008, lage: 3, links: true });
    }
    // Begrenzungsleuchten oben
    K.auf.rueck.auflegen(n, oval(0.98, 2.86, 0.03, 0.03, 8), 'licht', { ueber: 0.01, lage: 2 });
    W.auflegen(n, feld(4.3, 4.4, 0.95, 0.985, 0.01, 2), 'seitenlicht', { ueber: 0.012, lage: 2 });
  });
  if (stufe > 1) return;
  // Dachhauben
  n.beide(() => {
    for (const [u, x] of [[2.9, 0.1], [4.5, -0.25], [5.9, 0.2]]) {
      if (nah) rundkasten(n, [x - 0.25, x + 0.25], [H - 0.02, H + 0.07], [z(u - 0.25), z(u + 0.25)], 0.03, 'klarglas');
      else quader(n, [x, H + 0.025, z(u)], [0.24, 0.042, 0.24], 'klarglas', 0, 0, 'y-');
    }
    if (!nah) return;
    // Leiter an der Rückwand (links), oben über die Dachkante gebogen
    const x = -0.78;
    const hinten = z(u1) + 0.07;
    for (const s of [-0.16, 0.16]) stab(n, [[x + s, 1.72, z(u1) - 0.01], [x + s, 1.79, hinten], [x + s, H + 0.06, hinten], [x + s, H + 0.09, z(u1) - 0.12], [x + s, H - 0.01, z(u1) - 0.22]], 0.013, 'chrom', { enden: false, hoch: [1, 0, 0] });
    for (let k = 0; k < 5; k++) stab(n, [[x - 0.16, 1.86 + k * 0.25, hinten], [x + 0.16, 1.86 + k * 0.25, hinten]], 0.011, 'chrom', { enden: false });
  });
}
