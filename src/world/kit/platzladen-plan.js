// Der Laden an der Parklücke hinter dem Brunnenplatz: rein rechnerisch, an derselben Stelle des Ortsplans und an demselben
// Platz wie die erste Hütte des Weihnachtsmarkts (weihnachtsmarkt-plan.js planMarkt ruft planLaden, wenn markt.laden gesetzt
// ist). Welcher Laden es ist, sagt ladenwahl.js, die Bausteine baut platzladen.js, was es dort gibt, steht in
// data-platzladen.js.
//
// Der Platz bleibt, wie er ist: Marktstände, Café und Maibaum stehen weiter da. Weichen muss nur, was am Platz des Ladens
// oder gleich vor seinem Tresen steht (dort kauft Mini Adam ein, scenes/marktkauf.js), nie ein Brunnen oder eine Laterne.
import { BREIT, TIEF, BUCHT_AUTOS, buchtPlan, sichtAufLaden, davor, kleidung, platzPlan } from './bucht-plan.js';

/**
 * Baustein des Ladens (platzladen.js): seine Art und die Bauweise des Orts, etwa „platzBakery@holz“, bei einem Namen aus Buchstaben
 * im Ausland dazu dessen Sprache (ladenlettern.js), etwa „platzScambetrug@putz@fr“.
 */
export const ladenBaustein = (laden, bau, lang = 'de') => `platz${laden.replace(/^shop/, '').replace(/^./, (c) => c.toUpperCase())}@${bau}${lang === 'de' ? '' : '@' + lang}`;
// Wer dort verkauft und wer zuschaut (Kleidung nach der Temperatur: garderobe.js)
const WIRTE = ['markt_stand', 'markt_stand', 'markt_wave'];
const KUNDEN = ['frau_stand', 'mann_stand', 'oma_stand', 'opa_stand', 'frau2_stand', 'kind_stand'];
/** So viel bleibt vor dem Tresen frei: halbe Breite, von, bis (m vor der Mitte des Ladens). */
const DAVOR = { halb: 1.9, von: 1.4, bis: 5.4 };
/** Steht am Platz des Ladens eine Laterne, rückt er weiter vom Gehweg weg, in diesen Schritten. */
const RUECKT = 0.4;

// Ed Debbie’s in Chicago (eddebevics.js) ist ein ganzes Lokal: Es hat eigene Maße (info.steht: breit, tief, rand – so weit
// hinter dem Rand des Platzes beginnt es), sein Personal kommt aus world/xxl/eddebevics.js, und das Parkschild nennt es. Mit dem
// Stand der Massagemaschine in San Francisco (wassermassage.js), dem Supermarkt in Königsbrunn (kasse.js), dem Bällebad in Leuna
// (baellebad.js), dem Katzencafé in München (katzencafe.js), dem Bullenring in Fort Worth (bullenring.js), der Ballonwiese in
// Warstein (ballon.js) und dem Stand mit den Glückskeksen in Speyer (kekse.js) ist es genauso. Alle sind Erlebnisse (data-erlebnisse.js).
export const LOKALE = {
  edDebevics: { name: 'platzEdDebevics', schild: 'platzParkenEd' },
  wassermassage: { name: 'platzMassage', schild: 'platzParkenMassage' },
  kasse2: { name: 'platzKasse', schild: 'platzParkenKasse' },
  baellebad: { name: 'platzBaellebad', schild: 'platzParkenBad' },
  katzencafe: { name: 'platzKatzencafe', schild: 'platzParkenKatze' },
  bulle: { name: 'platzBullenring', schild: 'platzParkenBulle' },
  ballon: { name: 'platzBallon', schild: 'platzParkenBallon' },
  glueckskekse: { name: 'platzKekse', schild: 'platzParkenKeks' },
};

/** So viel Luft bleibt rund um ein Lokal (m): Ein Sonnenschirm genau an seiner Ecke berührte es sonst (Königsbrunn). */
const LUFT = 0.1;
/** So viele Meter vor seiner Fensterfront steht nichts, auch nicht die Fangruppe (layout.js fanSpot). */
const VOR_FENSTER = 4.5;

/** Die Bausteine, nach deren Maßen planLaden fragt (weihnachtsmarkt-plan.js marktBausteine). */
export const ladenBausteine = ({ laden, bau, lettern }) => {
  const lokal = LOKALE[laden];
  return lokal ? [lokal.name, lokal.schild, ...BUCHT_AUTOS] : [ladenBaustein(laden, bau, lettern), 'platzParken', ...WIRTE, ...KUNDEN, ...BUCHT_AUTOS];
};

/**
 * Stellt den Laden auf den Hauptplatz. markt: { laden (Art), bau (Bauweise), lettern (Sprache der Buchstaben), wand, dach (Farben des Orts), bucht ({ u0, u1,
 * rand, sicht }) }, h: siehe planMarkt.
 * Ergebnis: plan.markt = { laden, u0, u1, baum: null, huetten: [{ name, x, z, ry }], schild: null, boegen: [], bucht } (bei einem Lokal
 * dazu fenster: die Fläche davor, in der niemand steht), gebaut wie das des Weihnachtsmarkts; ohne Platz bleibt huetten leer.
 */
export function planLaden(plan, { laden, bau, lettern, wand, dach, bucht }, h) {
  const { sq, rnd, add, sx, top, infoOf } = h;
  const platz = platzPlan(plan, h);
  platz.raeume(bucht);
  const { istBaum, stelle } = platz;
  // Ein Brunnen, ein Wahrzeichen und eine Laterne bleiben, alles andere darf gehen
  const lose = (it) => it.fountain === undefined && !/^fountain/.test(it.name) && infoOf(it.name).kind !== 'landmark' && (istBaum(it) || !it.fp.thin);
  const lokal = LOKALE[laden];
  const name = lokal?.name ?? ladenBaustein(laden, bau, lettern);
  const { breit, tief, rand } = lokal ? infoOf(name).steht : { breit: BREIT, tief: TIEF, rand: 0.9 };
  const z = -(sq.u1 - tief / 2 - 0.25);
  const luft = lokal ? LUFT : 0;
  let haus = null;
  for (let d = sq.d0 + rand + breit / 2; !haus && d + breit / 2 <= sq.d1 - 0.2; d += RUECKT) {
    const x = sx(1, d);
    platz.weicht(x, z, breit + luft, tief + luft, lose);
    haus = stelle(name, x, z, 0, lokal ? {} : { tint: wand, roof: dach });
  }
  const huetten = [];
  const kleid = kleidung(infoOf, rnd);
  if (haus) huetten.push({ name, x: haus.x, z: haus.z, ry: haus.ry });
  // Vor den Fenstern bleibt frei: Man soll vom Wagen aus hineinsehen
  const fenster = haus && lokal ? [haus.x - breit / 2, haus.x + breit / 2, haus.z + tief / 2, haus.z + tief / 2 + VOR_FENSTER] : null;
  if (fenster) platz.weicht(haus.x, haus.z + (tief + VOR_FENSTER) / 2, breit + luft, VOR_FENSTER, (it) => it !== haus && lose(it));
  if (haus && !lokal) {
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
    laden, u0: sq.u0, u1: sq.u1, baum: null, huetten, schild: null, boegen: [], ...(fenster ? { fenster } : {}),
    bucht: buchtPlan(plan, bucht, { platz, h, schild: lokal?.schild ?? 'platzParken', kleid, unten, gehalten: h.vorbau ? [] : null }),
  };
  if (haus) sichtAufLaden(plan, haus, bucht, platz, h);
}
