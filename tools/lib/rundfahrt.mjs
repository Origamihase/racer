// Die feste Rundfahrt der Bild-Prüfstände (tools/welt-probe.mjs, tools/bilderbogen.mjs): vom Start über Ziele, deren
// Wege zusammen jede Art von Straße zeigen – Zubringer, Auffahrt, Autobahn, Ausfahrt, Verbindung zweier Autobahnen,
// Landstraße, Ladepark, Ort und Brunnenplatz, dazu Brücken über Flüsse an Autobahn, Zubringer und Landstraße.
//
// Die Halte stehen nicht als Meterzahlen hier, sondern werden unterwegs aus der Fahrt gelesen (was kommt als Nächstes:
// ein neuer Abschnitt, eine Brücke, eine Ausfahrt, der Brunnenplatz). Ändert sich die Karte, wandern die Halte mit; nur
// wenn eine Art gar nicht mehr vorkommt, fällt der Prüfstand durch (MUSS).
import { places } from '../../src/map/graph.js';

export const ZIELE = ['Hanau', 'Petersberg', 'Bad Salzschlirf', 'Borken (Hessen)', 'Edertal', 'Witzenhausen', 'Beverungen'];

// so viele Halte je Art höchstens (die ersten, die kommen). Brücken je Art der Straße (bruecke-ab, -zub, -land): Eine
// Quote für alle nahm die ersten fünf, und das waren fünf Autobahnbrücken über Kinzig und Fulda – an einer Brücke von
// Zubringer oder Landstraße hielt die Rundfahrt nie (Code-Audit 8, Befund T4, 16.12.2026). Die fünf der Autobahn bleiben.
export const QUOTE = {
  stadt: 3, platz: 3, zub: 3, auf: 2, ab: 3, ausfahrt: 3, ramp: 2, conn: 2, land: 3, park: 1,
  'bruecke-ab': 5, 'bruecke-zub': 2, 'bruecke-land': 2,
};
// was die Rundfahrt mindestens zeigen muss
export const MUSS = { stadt: 2, platz: 2, zub: 2, auf: 1, ab: 2, ausfahrt: 2, ramp: 1, conn: 1, land: 2, 'bruecke-ab': 3, 'bruecke-zub': 1, 'bruecke-land': 1 };

/**
 * Läuft in der Seite: sucht ab der Stelle des Wagens den nächsten Halt, dessen Art noch frei ist (frei: { Art: Zahl }),
 * fährt ohne Bild dorthin und bleibt stehen. Gibt { art, name, s } zurück, 'ziel', wenn das Navi-Ziel erreicht ist,
 * oder null, wenn bis weit (Meter) nichts mehr kommt.
 */
function sucheHalt([frei, weit, ziel]) {
  const T = __MA.trip;
  const X = __MA.xxl;
  const start = T.s;
  const kandidaten = () => {
    const out = [];
    for (const c of T.cur.sections) {
      if (c.s1 <= T.s) continue;
      const len = c.s1 - c.s0;
      // mitten im Abschnitt, in langen 180 m nach seinem Anfang (dort steht, was ihn ausmacht: Schilder, Rampen)
      if (frei[c.kind] > 0) out.push({ art: c.kind, at: c.s0 + Math.min(len * 0.4, 180), ort: c.place });
      if (frei.ausfahrt > 0 && c.fork && !c.fork.taken && (c.fork.forced || T.planFor(c.fork) === 'exit')) out.push({ art: 'ausfahrt', at: c.fork.s - 160, ort: c.place });
      if (frei.platz > 0 && c.kind === 'stadt' && c.spotS !== undefined && !c.start) out.push({ art: 'platz', at: c.spotS - 28, ort: c.place });
    }
    for (const b of X.bridges(1500)) if (frei['bruecke-' + b.kind] > 0) out.push({ art: 'bruecke-' + b.kind, at: b.sc - b.half - 70, name: `${b.name} (${b.kind})` });
    return out.filter((k) => k.at > T.s + 30).sort((a, b) => a.at - b.at);
  };
  while (T.s - start < weit) {
    if (T.visited.includes(ziel)) return 'ziel';
    // das Spiel versteigert unterwegs selbst Ziele: Die Rundfahrt bleibt bei ihrem
    if (T.target !== ziel) T.setTarget(ziel);
    const k = kandidaten()[0];
    if (k && k.at - T.s <= 250) {
      X.standAt(k.at);
      return { art: k.art, name: k.name, ort: k.ort, s: Math.round(T.s), sec: T.section.kind };
    }
    X.warp(k ? Math.min(250, k.at - T.s - 200) : 250);
  }
  return null;
}

/**
 * Fährt die Rundfahrt auf der Seite s (tools/lib/spielseite.mjs) und ruft an jedem Halt halt({ nr, zahl (der wievielte seiner Art), art, name, s, ziel }).
 * Gibt die Liste der Halte zurück; wirft, wenn eine Art aus MUSS zu selten vorkam.
 */
export async function rundfahrt(s, halt, { ziele = ZIELE, quote = QUOTE, muss = MUSS, log = () => {} } = {}) {
  const frei = { ...quote };
  const halte = [];
  await s.ev(() => {
    __MA.xxl.auto = false;
  });
  for (const ziel of ziele) {
    const idx = places.findIndex((p) => p.name === ziel);
    if (idx < 0) throw new Error(`Rundfahrt: Ziel „${ziel}“ gibt es auf der Karte nicht`);
    await s.ev((i) => {
      // (ein Ort, der schon besucht wurde, gälte sofort als erreicht)
      const v = __MA.trip.visited;
      if (v.includes(i)) v.splice(v.indexOf(i), 1);
      __MA.trip.setTarget(i);
    }, idx);
    for (;;) {
      const h = await s.ev(sucheHalt, [frei, 40000, idx]);
      if (h === 'ziel') break;
      if (!h) throw new Error(`Rundfahrt: ${ziel} nach 40 km nicht erreicht`);
      const z = await s.wo();
      if (z.state !== 'drive') throw new Error(`Rundfahrt: Die Fahrt ist zu Ende (${z.state}) bei ${ziel}`);
      frei[h.art]--;
      const zahl = quote[h.art] - frei[h.art];
      await s.setzen();
      const eintrag = { nr: halte.length + 1, zahl, ...h, name: h.name || (h.ort >= 0 && places[h.ort] ? places[h.ort].name : ''), ziel };
      halte.push(eintrag);
      log(eintrag);
      await halt(eintrag);
    }
  }
  // (eine Art, die MUSS nennt und die Quote nicht, fehlt ganz – vorher ergab das NaN, und niemand merkte es)
  const fehlt = Object.entries(muss).map(([art, n]) => [art, n - ((quote[art] ?? 0) - (frei[art] ?? 0))]).filter(([, n]) => n > 0);
  if (fehlt.length) throw new Error(`Rundfahrt zeigt zu wenig: ${fehlt.map(([art, n]) => `${n} × ${art} fehlt`).join(', ')}`);
  return halte;
}

/** Kameras der Halte (Text von Funktionen für s.kamera): hinter dem Wagen zurückschauen, von der Seite quer. */
export const KAMERA = {
  // 9 m voraus in 5 m Höhe, Blick zurück: was hinter dem Wagen liegt (Rückspiegel, Drohne, BrunnenTV zeigen es)
  zurueck: (c, m) => {
    const e = m.elements;
    c.position.set(e[12] + 1.5, e[13] + 5, e[14] - 9);
    c.lookAt(e[12], e[13] + 1, e[14] + 80);
    c.updateMatrixWorld();
  },
  // hoch über der Straße schräg nach vorn: Anlagen im Ganzen (Anschlussstelle, Brücke, Ortsbild)
  hoch: (c, m) => {
    const e = m.elements;
    c.position.set(e[12] + 10, e[13] + 38, e[14] + 30);
    c.lookAt(e[12] - 4, e[13], e[14] - 90);
    c.updateMatrixWorld();
  },
};
