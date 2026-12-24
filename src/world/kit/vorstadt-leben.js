// Stadt-Baukasten, Teil Vorstadtleben: wer auf den Fußwegen der Vorstädte (vorstadt-plan.js) unterwegs ist. In den Orten leben
// die Menschen seit dem 23.12.2026 (stadtleben.js), also auch hier: Leute gehen allein, zu zweit, mit einem Kind an der Hand oder
// mit dem Hund, und an der Haltestelle warten welche auf den Bus. Vor großen Wohnhäusern sind es mehr als vor Bungalows.
//
// Rein rechnerisch, ohne three.js: Alles hängt nur am Plan, dieselbe Vorstadt hat immer dieselben Leute (tools/vorstadt-test.mjs).
// Wie sie gehen und stehen, steht in leben.js.
import { rng } from './citycore.js';
import { aabb, hashKey } from './layout.js';
import { FUSSWEG } from './vorstadt-bild.js';
import { bahn, gemeinsam, nimm, plaetzeAuf, stelleAufBahn, stuecke, tageszeit } from './stadtleben.js';

/** Gruppen je 100 m Runde (hin und zurück), nach der Bauart, vor der sie gehen. */
const LOS = { scheibe: 1.5, turm: 1.5, zeile: 1.3, reihe: 1, haus: 0.7 };
export const GEHEN = {
  spur: 0.46, // (m) so weit neben der Mitte des Fußwegs: rechts hin, links zurück
  breit: 0.6, // zu zweit nebeneinander, enger als auf dem breiten Gehweg der Stadt (stadtleben.js gehweg: So bleibt Platz zur Laterne)
  kurz: 18, // (m) kürzere Stücke bleiben leer
  y: 0.05, // knapp über der Oberkante des Fußwegs (siedlung-haus.js: 0,045)
  warten: FUSSWEG.w / 2 + 0.42, // (m) hinter der Mitte des Fußwegs: Dort geht noch jeder an ihnen vorbei
};
const SCHIRM = 0.62; // (m) halbe Breite eines Regenschirms
const OBST = 1.9; // (m) so weit reicht die Krone eines Obstbaums, die einzige, die tiefer hängt als ein Regenschirm

/** Die Runde auf dem Fußweg um x von u0 bis u1, an beiden Enden ein Halbkreis; schirm(u): Ist dort Platz für einen Regenschirm (0 … 1)? */
function runde(x, u0, u1, schirm, v) {
  const { spur, breit } = GEHEN;
  const pts = [];
  const n = Math.round((u1 - u0) / 0.5);
  const gerade = (i, s) => {
    const u = u0 + ((u1 - u0) * i) / n;
    pts.push([x + s * spur, u, breit, undefined, schirm(u)]);
  };
  const kehre = (u, s) => {
    for (let k = 1; k < 6; k++) {
      const w = (Math.PI * k) / 6;
      pts.push([x + s * spur * Math.cos(w), u + s * spur * Math.sin(w), 0, breit, schirm(u)]);
    }
  };
  for (let i = 0; i <= n; i++) gerade(i, 1);
  kehre(u1, 1);
  for (let i = n; i >= 0; i--) gerade(i, -1);
  kehre(u0, -1);
  return bahn(pts, v);
}

/**
 * Das Leben der Vorstadt plan (vorstadt-plan.js) zur Uhrzeit uhr (Minuten), in Teilen: { leute, dinge } wie lebenPlanen
 * (stadtleben.js), für leben.js darsteller.
 */
export function* vorstadtLeben(plan, { uhr = 840 } = {}) {
  const r = rng(hashKey(`Vorstadtleben ${plan.place.key} ${plan.seite}`));
  const teil = tageszeit(uhr);
  const spaet = teil < 0.5;
  const leute = [];
  const dazu = (art, x, u, yaw, tut, o = {}) => leute.push({ art, x, y: GEHEN.y, u, yaw, tut, ...o });

  // --- Auf den Fußwegen --------------------------------------------------------------------------------------------------
  for (const w of plan.fusswege) {
    const obst = plan.items.filter((it) => it.name === 'treeObstWiese' && Math.abs(it.x - w.x) < OBST + SCHIRM + GEHEN.spur).map((it) => -it.z);
    const schirm = (u) => (obst.some((q) => Math.abs(q - u) < OBST + SCHIRM) ? 0 : 1);
    const schnitt = stuecke(w.u0, w.u1, r, []);
    for (let k = 0; k + 1 < schnitt.length; k++) {
      const [a, b] = [schnitt[k] + 1, schnitt[k + 1] - 1];
      if (b - a < GEHEN.kurz) continue;
      // so viele, wie die Häuser an diesem Stück erwarten lassen
      let los = 0;
      for (const l of plan.lose) {
        if (l.sg !== w.sg) continue;
        const [u0, u1] = plan.seite === 'vor' ? [plan.len - l.t1, plan.len - l.t0] : [l.t0, l.t1];
        los += LOS[Object.keys(LOS).find((q) => l.bau.startsWith(q))] * Math.max(0, Math.min(b, u1) - Math.max(a, u0));
      }
      const gruppen = Math.floor(((2 * los) / 100) * teil + r());
      if (!gruppen) continue;
      const weg = { ...runde(w.x, a, b, schirm, 0.98 + r() * 0.22), side: w.sg, u0: a, u1: b };
      yield;
      const plaetze = plaetzeAuf(weg, gruppen, r);
      const hund = !spaet && r() < 0.7 ? nimm(r, plaetze) : null;
      for (const q of plaetze) stelleAufBahn(weg, q.s, q === hund ? [{ art: 'gassi' }] : gemeinsam(r, { spaet, gross: false }), dazu);
    }
  }

  // --- An der Haltestelle: hinter dem Fußweg, mit Blick dorthin, woher der Bus kommt --------------------------------------
  if (plan.halt) {
    const { sg, u } = plan.halt;
    const x = plan.fusswege.find((w) => w.sg === sg && u > w.u0 && u < w.u1)?.x;
    const n = x === undefined ? 0 : Math.round((1.2 + r() * 2.2) * teil);
    const hier = plan.items.filter((it) => it.fp.h > 0.2 && Math.abs(it.z + u) < 9).map((it) => aabb(it.fp.thin ?? it.fp));
    for (let k = 0; k < n; k++) {
      const [wx, wu] = [x + sg * (GEHEN.warten + r() * 0.12), u + (k - (n - 1) / 2) * 0.95 + (r() - 0.5) * 0.2];
      if (hier.some(([x0, x1, z0, z1]) => wx > x0 - 0.34 && wx < x1 + 0.34 && -wu > z0 - 0.34 && -wu < z1 + 0.34)) continue;
      const art = nimm(r, spaet ? ['mann', 'frau', 'fan'] : ['frau', 'mann', 'opa', 'oma', 'frau2', 'fan', 'fan2']);
      dazu(art, wx, wu, Math.atan2(-sg, sg * (0.35 + r() * 0.5)), 'steht', { y: 0 });
    }
  }
  return { leute, dinge: [] };
}
