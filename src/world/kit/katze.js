// Eine Katze aus der Nähe: Sie sitzt, liegt, läuft, springt und streckt sich. Gebraucht wird sie im Katzencafé an der Parklücke von
// München (world/xxl/katzencafe.js). Die Katzen der Dörfer und Plätze (nature.js, platzkatze.js) stehen still und haben weniger Formen.
//
// Maße in Metern, sie schaut nach +z, ihr Ursprung liegt am Boden unter der Mitte. Jede Haltung ist ein eigener Rumpf, Kopf und Schwanz
// setzen sich dazu um. Farben: { fell, streif – Rücken und Ringe am Schwanz (fehlt: einfarbig), hell – Schnauze, Brust und Pfoten, spitze –
// Ohren und Schwanz, wenn sie anders sind, auge }.
import * as THREE from 'three';
import { FIGUR } from '../../curve.js';
import { clamp, lerp, smoothstep } from '../../util.js';
import { Bau, PAL, compose, mix } from './citycore.js';
import { schlauch } from './schlauch.js';

const TAU = Math.PI * 2;
const KOPF = 0.086;

/** Rücken getigert, Bauch hell: die Farbe eines Rumpfs. */
const pelz = (X, streifen, hellAb = 2.2) => (t, a) => {
  if (X.hell !== undefined && Math.abs(a) > hellAb) return X.hell;
  if (X.fleck?.(t, a)) return X.fleck(t, a);
  return X.streif !== undefined && Math.abs(a) < 1.9 && Math.sin(t * streifen * TAU + Math.abs(a) * 0.7) > 0.35 ? X.streif : X.fell;
};

/** Flecken brauchen kleinere Flächen als Streifen. */
const fein = (X) => (X.fleck ? { ringe: 44, seg: 30 } : { ringe: 28, seg: 18 });

const pfote = (F, X, x, y, z, r = 0.026) => F.ball(x, y, z, r, X.hell ?? X.fell, { ws: 9, hs: 6, sy: 0.72, sz: 1.35 });

const RUMPF = {
  steht(F, X) {
    schlauch(F, [[0, 0.215, -0.205, 0.002, 0.002], [0, 0.215, -0.17, 0.066, 0.07], [0, 0.208, -0.08, 0.076, 0.082], [0, 0.205, 0.02, 0.074, 0.078], [0, 0.216, 0.11, 0.068, 0.078], [0, 0.252, 0.17, 0.05, 0.058], [0, 0.29, 0.2, 0.03, 0.03]], pelz(X, 7), fein(X));
  },
  sitzt(F, X) {
    schlauch(F, [[0, 0.03, -0.12, 0.03, 0.02], [0, 0.075, -0.095, 0.088, 0.07], [0, 0.13, -0.045, 0.092, 0.086], [0, 0.21, 0.0, 0.076, 0.076], [0, 0.29, 0.03, 0.062, 0.06], [0, 0.36, 0.05, 0.045, 0.045]], pelz(X, 6, 1.75), fein(X));
    for (const s of [-1, 1]) {
      // Schenkel, Hinterpfoten, die Vorderbeine stehen dicht beieinander davor
      F.ball(s * 0.07, 0.068, -0.022, 0.06, X.fell, { ws: 12, hs: 8, sx: 0.72, sy: 1.06, sz: 1.3 });
      pfote(F, X, s * 0.078, 0.02, 0.058, 0.028);
      schlauch(F, [[s * 0.036, 0.23, 0.035, 0.03, 0.034], [s * 0.034, 0.13, 0.066, 0.024, 0.026], [s * 0.032, 0.02, 0.078, 0.02, 0.022]], () => (X.hell !== undefined && X.streif === undefined ? X.hell : X.fell), { ringe: 5, seg: 9 });
      pfote(F, X, s * 0.032, 0.018, 0.09);
    }
  },
  liegt(F, X) {
    // wie ein Laib Brot: die Pfoten eingeschlagen
    schlauch(F, [[0, 0.07, -0.215, 0.01, 0.01], [0, 0.082, -0.17, 0.086, 0.072], [0, 0.092, -0.08, 0.108, 0.09], [0, 0.092, 0.03, 0.102, 0.09], [0, 0.107, 0.12, 0.078, 0.078], [0, 0.155, 0.16, 0.05, 0.05], [0, 0.21, 0.175, 0.03, 0.03]], pelz(X, 7), fein(X));
    for (const s of [-1, 1]) {
      F.ball(s * 0.088, 0.058, -0.1, 0.055, X.fell, { ws: 11, hs: 7, sx: 0.6, sz: 1.35 });
      pfote(F, X, s * 0.036, 0.022, 0.155, 0.03);
    }
  },
};

/** Der Kopf: um seinen Hals gebaut, die Augen kommen dazu (offen) oder die Lider (zu). */
function kopf(F, X) {
  const r = KOPF;
  const spitze = X.spitze ?? X.fell;
  F.ball(0, 0.05, 0.02, r, X.fell, { ws: 20, hs: 14, sx: 1.12, sy: 0.93, sz: 0.96 });
  for (const s of [-1, 1]) {
    // Ohren: außen Fell, innen rosa
    const [l, m, h, k] = [[s * 0.022, 0.118, 0.034], [s * 0.09, 0.082, 0.026], [s * 0.074, 0.175, 0.018], [s * 0.06, 0.09, -0.022]];
    const seiten = [[l, m, h], [m, k, h], [k, l, h]];
    for (const d of seiten) F.tri(...(s > 0 ? d : [d[1], d[0], d[2]]), spitze);
    const innen = (p) => [p[0] * 0.98 + s * 0.0012, p[1] - 0.004, p[2] + 0.0022];
    const t = [[l, 0.22], [m, 0.22], [h, 0.2]].map(([p, q]) => innen(p.map((v, i) => lerp(v, (l[i] + m[i] + h[i]) / 3, q))));
    F.tri(...(s > 0 ? t : [t[1], t[0], t[2]]), ROSA);
    // Backen
    F.ball(s * 0.026, 0.026, 0.088, 0.03, X.hell ?? X.fell, { ws: 12, hs: 8, sy: 0.82, sz: 0.8 });
    // Schnurrhaare
    for (let i = 0; i < 3; i++) F.rod([s * 0.044, 0.029 - i * 0.006, 0.1], [s * 0.125, 0.043 - i * 0.017, 0.084], 0.0011, PAL.frame, { seg: 3 });
    if (X.streif !== undefined) for (let i = 0; i < 2; i++) F.ball(s * (0.014 + 0.02 * i), 0.118 - 0.01 * i, 0.058 - 0.004 * i, 0.008, X.streif, { ws: 6, hs: 4, sx: 0.6, sy: 0.6, sz: 2.4 });
  }
  F.ball(0, 0.012, 0.086, 0.02, X.hell ?? X.fell, { ws: 9, hs: 6 });
  F.ball(0, 0.043, 0.1125, 0.0095, ROSA, { ws: 8, hs: 6, sx: 1.25, sy: 0.85, sz: 0.7 });
}
/** An die Stelle eines Auges, so gedreht wie dort der Kopf: x zur Seite, z nach vorn heraus. */
const amAuge = (b, s, fn) => b.xf([s * 0.038, 0.064, 0.0955], [-0.185, s * 0.353, 0], 1, fn);
function augen(F, X) {
  for (const s of [-1, 1]) {
    amAuge(F.bau, s, () => {
      F.ball(0, 0, 0, 0.0225, X.auge, { ws: 16, hs: 12, sz: 0.36, laub: false });
      F.ball(-s * 0.002, 0, 0.0052, 0.0145, PAL.ink, { ws: 12, hs: 9, sx: 0.7, sy: 1.16, sz: 0.34 });
      F.ball(-s * 0.002 + 0.005, 0.0075, 0.0088, 0.0042, PAL.frame, { ws: 8, hs: 6, sz: 0.5 });
    });
  }
}
function lider(F, X) {
  // zufrieden: zwei Bögen
  const col = X.fell === PAL.ink || X.dunkel ? PAL.steel : PAL.ink;
  for (const s of [-1, 1]) {
    amAuge(F.bau, s, () => {
      const p = Array.from({ length: 7 }, (_, i) => [(i / 3 - 1) * 0.021, -0.01 * (1 - (i / 3 - 1) ** 2) + 0.003, 0.0035 - 0.003 * (i / 3 - 1) ** 2]);
      for (let i = 0; i < 6; i++) F.rod(p[i], p[i + 1], 0.0026, col, { seg: 6, caps: true });
    });
  }
}
const schwanzFarbe = (X) => (t) => (X.spitze !== undefined ? X.spitze : X.streif !== undefined && Math.sin(t * 34) > 0.2 ? X.streif : t > 0.86 && X.hell !== undefined ? X.hell : X.fell);
const SCHWANZ = {
  // aufgestellt, oben ein Haken; und um sie herumgelegt
  hoch: (F, X) => schlauch(F, [[0, 0, 0.02, 0.02, 0.02], [0, 0.03, -0.045, 0.021, 0.021], [0, 0.11, -0.085, 0.02, 0.02], [0, 0.2, -0.085, 0.019, 0.019], [0, 0.265, -0.055, 0.018, 0.018], [0, 0.285, -0.015, 0.008, 0.008]], schwanzFarbe(X), { ringe: 14, seg: 8 }),
  rund: (F, X) => schlauch(F, [[0, 0, 0.02, 0.022, 0.02], [0.06, 0, -0.025, 0.021, 0.02], [0.125, 0, 0.02, 0.02, 0.019], [0.145, 0, 0.1, 0.019, 0.018], [0.115, 0, 0.175, 0.018, 0.017], [0.065, 0, 0.205, 0.006, 0.006]], schwanzFarbe(X), { ringe: 14, seg: 8 }),
};
const bein = (vorn) => (F, X) => {
  // Ursprung an der Schulter oder Hüfte
  schlauch(F, vorn ? [[0, 0.02, 0, 0.03, 0.034], [0, -0.06, 0.004, 0.023, 0.025], [0, -0.155, 0.0, 0.018, 0.02]] : [[0, 0.03, 0.01, 0.036, 0.052], [0, -0.05, 0.004, 0.028, 0.034], [0, -0.1, -0.022, 0.019, 0.021], [0, -0.155, -0.004, 0.018, 0.02]], (t) => (t > 0.72 && X.hell !== undefined ? X.hell : X.spitze !== undefined && t > 0.72 ? X.spitze : X.fell), { ringe: 7, seg: 9 });
  pfote(F, X, 0, -0.16, 0.016, 0.025);
};
const ROSA = mix(PAL.wall[2], PAL.wall[5], 0.4);
/** Wo die Beine sitzen: rechts und links, vorn und hinten. */
const BEINE = [[-1, 0.178, 0.115, true], [1, 0.178, 0.115, true], [-1, 0.178, -0.135, false], [1, 0.178, -0.135, false]];
/** Wohin Kopf und Schwanz bei jeder Haltung kommen (y, z, Neigung des Kopfs; y, z, dreht des Schwanzes). */
const SITZ = {
  steht: { kopf: [0.29, 0.2], schwanz: ['hoch', 0.235, -0.185] },
  sitzt: { kopf: [0.37, 0.055], schwanz: ['rund', 0.022, -0.12] },
  liegt: { kopf: [0.165, 0.16], schwanz: ['rund', 0.022, -0.185] },
};

/**
 * Baut eine Katze in diesen Farben: { root, haltung(name) – 'steht', 'sitzt' oder 'liegt', stelle({ schau: [quer, hoch] (rad), zu – schließt
 * die Augen (0 … 1), gang – Winkel der Beine, wenn sie läuft, streckt (0 … 1): vorn tief, hinten hoch, fliegt (−1 … 1): sie springt hinauf
 * oder hinunter, pfote (0 … 1): sie hebt eine, schwanz (rad) }), kopf – der Ort für alles, was sie im Blick hat }.
 */
export function baueKatze(core, X, name = 'Katze') {
  const teil = (fn) => {
    const b = new Bau({ fade: 1, low: 1 });
    b.organisch(() => fn(b.F, X), FIGUR);
    const g = compose(core, [{ g: b.done({}) }], { shadows: false });
    for (const m of g.children) m.receiveShadow = true;
    return g;
  };
  const root = new THREE.Group();
  root.name = name;
  const leib = new THREE.Group();
  const k = new THREE.Group();
  k.rotation.order = 'YXZ';
  const [auf_, zu_] = [teil(augen), teil(lider)];
  k.add(teil(kopf), auf_, zu_);
  const rumpf = {};
  for (const [n, fn] of Object.entries(RUMPF)) leib.add((rumpf[n] = teil(fn)));
  const schwanz = {};
  for (const [n, fn] of Object.entries(SCHWANZ)) leib.add((schwanz[n] = teil(fn)));
  const beine = BEINE.map(([s, y, z, vorn]) => {
    const g = teil(bein(vorn));
    g.position.set(s * 0.043, y, z);
    leib.add(g);
    return g;
  });
  leib.add(k);
  root.add(leib);
  let wie = '';
  const katze = {
    root, kopf: k, farben: X,
    get wie() {
      return wie;
    },
    haltung(n) {
      if (wie === n) return;
      wie = n;
      const S = SITZ[n];
      for (const [m, g] of Object.entries(rumpf)) g.visible = m === n;
      for (const [m, g] of Object.entries(schwanz)) g.visible = m === S.schwanz[0];
      for (const g of beine) g.visible = n === 'steht';
      schwanz[S.schwanz[0]].position.set(0, S.schwanz[1], S.schwanz[2]);
    },
    stelle({ schau = [0, 0], schief = 0, zu = 0, gang = null, streckt = 0, fliegt = null, pfote: hebt = 0, schwanz: wedelt = 0, atmet = 0 } = {}) {
      const S = SITZ[wie];
      auf_.visible = zu < 0.6;
      auf_.scale.y = 1 - 0.75 * smoothstep(0, 0.6, zu);
      auf_.position.y = 0.064 * (1 - auf_.scale.y);
      zu_.visible = !auf_.visible;
      leib.rotation.x = 0;
      leib.position.set(0, 0, 0);
      leib.scale.y = 1 + 0.012 * atmet;
      let nick = 0;
      if (wie === 'steht') {
        const [vl, vr, hl, hr] = beine;
        for (const g of beine) g.rotation.x = 0;
        if (gang !== null) {
          // über Kreuz, wie Katzen gehen
          vl.rotation.x = hr.rotation.x = 0.55 * Math.sin(gang);
          vr.rotation.x = hl.rotation.x = -0.55 * Math.sin(gang);
          leib.position.y = 0.008 * Math.abs(Math.cos(gang));
        }
        if (fliegt !== null) {
          leib.rotation.x = -0.75 * fliegt;
          vl.rotation.x = vr.rotation.x = -0.9;
          hl.rotation.x = hr.rotation.x = 0.9;
          nick = 0.5 * fliegt;
        }
        if (streckt) {
          // sie schiebt die Vorderbeine weit vor und streckt den Po hoch
          leib.rotation.x = 0.52 * streckt;
          leib.position.set(0, -0.012 * streckt, -0.03 * streckt);
          vl.rotation.x = vr.rotation.x = -1.72 * streckt;
          hl.rotation.x = hr.rotation.x = -0.5 * streckt;
          nick = -0.75 * streckt;
        }
        if (hebt) vr.rotation.x = -1.35 * hebt;
      }
      k.position.set(0, S.kopf[0], S.kopf[1]);
      k.rotation.set(clamp(-schau[1], -0.7, 0.6) + nick, clamp(schau[0], -1.25, 1.25), schief);
      const g = schwanz[S.schwanz[0]];
      if (S.schwanz[0] === 'hoch') g.rotation.set(fliegt === null ? 0 : -0.9, 0, 0.5 * wedelt);
      else g.rotation.set(0, 0.16 * wedelt, 0);
    },
  };
  katze.haltung('sitzt');
  katze.stelle();
  return katze;
}
