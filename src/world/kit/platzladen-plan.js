// Der Laden an der Parklücke hinter dem Brunnenplatz: rein rechnerisch, an derselben Stelle des Ortsplans und an demselben
// Platz wie die erste Hütte des Weihnachtsmarkts (weihnachtsmarkt-plan.js planMarkt ruft planLaden, wenn markt.laden gesetzt
// ist). Welcher Laden es ist, sagt ladenwahl.js, die Bausteine baut platzladen.js, was es dort gibt, steht in
// data-platzladen.js.
//
// Der Platz bleibt, wie er ist: Marktstände, Café und Maibaum stehen weiter da. Weichen muss nur, was am Platz des Ladens
// oder gleich vor seinem Tresen steht (dort kauft Mini Adam ein, scenes/marktkauf.js), nie ein Brunnen oder eine Laterne.
import { BREIT, TIEF, BUCHT_AUTOS, buchtPlan, sichtAufLaden, davor, kleidung, platzPlan } from './bucht-plan.js';

/** Baustein des Ladens (platzladen.js): seine Art und die Bauweise des Orts, etwa „platzBakery@holz“. */
export const ladenBaustein = (laden, bau) => `platz${laden.replace(/^shop/, '').replace(/^./, (c) => c.toUpperCase())}@${bau}`;
export const parkschildVon = (laden) => (laden === 'diner' ? 'platzParkenDiner' : 'platzParken');
// Wer dort verkauft und wer zuschaut (Kleidung nach der Temperatur: garderobe.js)
const WIRTE = ['markt_stand', 'markt_stand', 'markt_wave'];
const KUNDEN = ['frau_stand', 'mann_stand', 'oma_stand', 'opa_stand', 'frau2_stand', 'kind_stand'];
/** So viel bleibt vor dem Tresen frei: halbe Breite, von, bis (m vor der Mitte des Ladens). */
const DAVOR = { halb: 1.9, von: 1.4, bis: 5.4 };
/** Steht am Platz des Ladens eine Laterne, rückt er weiter vom Gehweg weg, in diesen Schritten. */
const RUECKT = 0.4;

/** Die Bausteine, nach deren Maßen planLaden fragt (weihnachtsmarkt-plan.js marktBausteine). */
export const ladenBausteine = ({ laden, bau }) => [ladenBaustein(laden, bau), parkschildVon(laden), ...WIRTE, ...KUNDEN, ...BUCHT_AUTOS];

/**
 * Stellt den Laden auf den Hauptplatz. markt: { laden (Art), bau (Bauweise), wand, dach (Farben des Orts), bucht ({ u0, u1,
 * rand, sicht }) }, h: siehe planMarkt.
 * Ergebnis: plan.markt = { laden, u0, u1, baum: null, huetten: [{ name, x, z, ry }], schild: null, boegen: [], bucht }, gebaut
 * wie das des Weihnachtsmarkts; ohne Platz bleibt huetten leer.
 */
export function planLaden(plan, { laden, bau, wand, dach, bucht }, h) {
  const { sq, rnd, add, sx, top, infoOf } = h;
  const platz = platzPlan(plan, h);
  platz.raeume(bucht);
  const { istBaum, stelle } = platz;
  // Ein Brunnen, ein Wahrzeichen und eine Laterne bleiben, alles andere darf gehen
  const lose = (it) => it.fountain === undefined && !/^fountain/.test(it.name) && infoOf(it.name).kind !== 'landmark' && (istBaum(it) || !it.fp.thin);
  const name = ladenBaustein(laden, bau);
  const z = -(sq.u1 - TIEF / 2 - 0.25);
  let haus = null;
  for (let d = sq.d0 + 0.9 + BREIT / 2; !haus && d + BREIT / 2 <= sq.d1 - 0.2; d += RUECKT) {
    const x = sx(1, d);
    platz.weicht(x, z, BREIT, TIEF, lose);
    haus = stelle(name, x, z, 0, { tint: wand, roof: dach });
  }
  const huetten = [];
  const kleid = kleidung(infoOf, rnd);
  if (haus) {
    huetten.push({ name, x: haus.x, z: haus.z, ry: haus.ry });
    const [vx, vz] = davor(haus, 0, (DAVOR.von + DAVOR.bis) / 2);
    // (sein eigener Tresen ragt in diese Fläche)
    platz.weicht(vx, vz, DAVOR.halb * 2, DAVOR.bis - DAVOR.von, (it) => it !== haus && lose(it));
    // (er steht im Laden: darum ohne Prüfung)
    const [wx, wz] = davor(haus, -0.15 + rnd() * 0.5, -0.05);
    const wirt = WIRTE[Math.floor(rnd() * WIRTE.length)];
    add(wirt, wx, top + 0.13, wz, haus.ry, kleid(wirt));
    // Kundschaft an den Seiten: Vor dem Tresen bleibt Platz, und die Fangruppe behält ihren am Brunnen
    const mitFans = h.fans();
    let k = Math.floor(rnd() * KUNDEN.length);
    for (const seite of rnd() < 0.5 ? [-1, 1] : [1, -1]) {
      const [x, zk] = davor(haus, seite * (1.62 + rnd() * 0.1), 1.95 + rnd() * 0.3);
      const art = KUNDEN[k++ % KUNDEN.length];
      const it = stelle(art, x, zk, haus.ry + Math.PI + seite * 0.75 + (rnd() - 0.5) * 0.3, kleid(art));
      if (it && mitFans && !h.fans()) platz.weg(it);
    }
  }
  const unten = plan.items.filter((it) => platz.fest(it)).map(platz.huelle);
  plan.markt = {
    laden, u0: sq.u0, u1: sq.u1, baum: null, huetten, schild: null, boegen: [],
    bucht: buchtPlan(plan, bucht, { platz, h, schild: parkschildVon(laden), kleid, unten, gehalten: h.vorbau ? [] : null }),
  };
  if (haus) sichtAufLaden(plan, haus, bucht, platz, h);
}
