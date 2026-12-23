// Wer am Straßenrand parkt: dieselben Typen wie im Verkehr, in ihren echten Längen (Bausteine in street.js, gezeichnet in
// standwagen.js).
//
// Der Ortsplan (layout.js) vergibt zwischen zwei Laternen bis zu drei Plätze in drei Größen. Ihre Folge hängt an den
// Zufallszahlen des ganzen Orts: Änderte sie sich, rückten in jedem Ort auch Bäume, Bänke und Menschen. Darum bleiben die
// Plätze, wie sie sind, und erst danach sucht parkreihe aus, welcher Wagen auf jedem steht, mit einer eigenen Zufallsfolge.

/** Länge (m) der Plätze, die der Plan vergibt, nach der Größe des Wagens. */
export const PLATZ = { carSmall: 3.32, carCompact: 4.02, carVan: 4.62 };
/** Was auf einem Platz dieser Größe steht, mit Gewicht. (Ein langer Wagen schiebt seine Nachbarn ein Stück weiter.) */
const WAHL = {
  carSmall: [['carSmall', 1]],
  carCompact: [['carCompact', 5], ['carEstate', 2], ['carSedan', 2], ['carSport', 1], ['carVan', 1]],
  carVan: [['carVan', 5], ['carEstate', 3], ['carSedan', 3], ['carDelivery', 2], ['carCompact', 1]],
};
/** Höher als 2 m: nicht, wo man zwischen den Häusern hindurch auf ein Wahrzeichen sieht. */
const HOCH = new Set(['carDelivery']);
/**
 * So weit hinter dem Bordstein (m) beginnt ein Wagen frühestens (daneben fährt der Tesla mit seinen Spiegeln vorbei), und
 * weiter reicht nur der Lieferwagen: Dahinter geht, wer einen Hund an der Leine hat (layout.js planWalkers).
 */
const STREIFEN = { von: 0.19, bis: 2.11 };
/** Wenigstens so viele Meter liegen zwischen zwei Wagen. */
const LUFT = 0.75;
/** So weit (m) darf die Reihe an jedem Ende über ihre Plätze hinauswachsen: immer, und wo dort frei ist. */
const RAND = { immer: 0.45, frei: 1 };
/** Kaum einer steht genau in der Reihe: bis zu so viele Meter weiter hinten und so weit gedreht (rad). */
const SCHIEF = { quer: 0.1, dreh: 0.018 };

/** Farbton (0 … 360) eines Lacks, null: Weiß, Silber, Grau und Schwarz haben keinen. */
function ton(farbe) {
  const [r, g, b] = [farbe >> 16, (farbe >> 8) & 255, farbe & 255];
  const hell = Math.max(r, g, b);
  const d = hell - Math.min(r, g, b);
  if (d < 20) return null;
  return 60 * (hell === r ? ((g - b) / d + 6) % 6 : hell === g ? (b - r) / d + 2 : (r - g) / d + 4);
}
/** Sehen sich zwei Lacke ähnlich (zweimal Blau, Rot neben Rosa, zwei ohne Farbe)? */
export function aehnlich(a, b) {
  const [s, t] = [ton(a), ton(b)];
  if (s === null || t === null) return s === t;
  const d = Math.abs(s - t);
  return Math.min(d, 360 - d) < 40;
}

const waehle = (liste, r) => {
  let w = r * liste.reduce((s, [, g]) => s + g, 0);
  for (const [name, g] of liste) if ((w -= g) < 0) return name;
  return liste[0][0];
};

/**
 * Die Wagen einer Reihe. plaetze: [{ wahl (Größe), u (Anfang des Platzes, m längs der Straße, aufsteigend), lack }];
 * infoOf(name): Angaben des Bausteins (Länge d); rnd: eigene Zufallsfolge; lacke: alle Farben; davor: die Lacke der Wagen,
 * die davor an dieser Straßenseite stehen; frei(u): Hier darf ein Wagen stehen; hoch: auch ein Lieferwagen; surf: Der SUV
 * hat ein Surfbrett auf dem Dach (Küstenorte).
 * Ergebnis je Wagen: { name, u (Mitte), quer (m hinter dem Bordstein), schief (rad), lack }.
 */
export function parkreihe(plaetze, { infoOf, rnd, lacke, davor = [], frei, hoch = true, surf = false }) {
  if (!plaetze.length) return [];
  const wagen = [];
  const bunt = davor.slice(-2);
  for (const p of plaetze) {
    // (zwei gleiche hintereinander sind selten)
    const voriger = wagen[wagen.length - 1]?.name;
    const liste = WAHL[p.wahl].filter(([name]) => hoch || !HOCH.has(name)).map(([name, g]) => [name, name === voriger ? g / 4 : g]);
    const name = waehle(liste, rnd());
    // (keiner sieht einem der beiden vor ihm ähnlich: Die Reihe bleibt bunt. Den Lieferwagen lackiert seine Firma,
    // standwagen.js beschriften)
    let { lack } = p;
    for (let k = Math.floor(rnd() * lacke.length); bunt.some((l) => aehnlich(l, lack)); k++) lack = lacke[k % lacke.length];
    if (!HOCH.has(name)) bunt.push(lack);
    if (bunt.length > 2) bunt.shift();
    wagen.push({ name, wahl: p.wahl, lack, mitte: p.u + PLATZ[p.wahl] / 2, quer: rnd(), schief: rnd() * 2 - 1 });
  }
  // von wo bis wo die Reihe reichen darf
  const letzter = plaetze[plaetze.length - 1];
  let von = plaetze[0].u - RAND.immer;
  let bis = letzter.u + PLATZ[letzter.wahl] + RAND.immer;
  while (von > plaetze[0].u - RAND.frei && frei(von - 0.1)) von -= 0.1;
  while (bis < letzter.u + PLATZ[letzter.wahl] + RAND.frei && frei(bis + 0.1)) bis += 0.1;
  // Jeder steht möglichst in der Mitte seines Platzes. Wer zu lang ist, schiebt die nächsten nach vorn, und was vorn
  // hinausragt, schiebt alle zurück. Passt es so nicht, tauscht der längste mit dem Wagen, für den sein Platz gedacht war
  const halb = (w) => infoOf(w.name).d / 2;
  for (;;) {
    let ab = von;
    for (const w of wagen) {
      w.u = Math.max(w.mitte, ab + halb(w));
      ab = w.u + halb(w) + LUFT;
    }
    ab = bis;
    for (const w of wagen.toReversed()) {
      w.u = Math.min(w.u, ab - halb(w));
      ab = w.u - halb(w) - LUFT;
    }
    if (ab + LUFT >= von) break;
    const lang = wagen.reduce((a, w) => (halb(w) - PLATZ[w.wahl] / 2 > halb(a) - PLATZ[a.wahl] / 2 ? w : a));
    if (lang.name === lang.wahl) break;
    lang.name = lang.wahl;
  }
  return wagen.map(({ name, u, quer, schief, lack }) => {
    const { w, d } = infoOf(name);
    // (ein breiter Wagen hat weniger Spiel auf dem Streifen)
    const luft = Math.max(0, STREIFEN.bis - STREIFEN.von - w);
    const dreh = schief * Math.min(SCHIEF.dreh, luft / d);
    const e = (Math.abs(dreh) * d) / 2;
    return {
      name: surf && name === 'carVan' ? 'carVanSurf' : name, u, schief: dreh, lack,
      quer: STREIFEN.von + w / 2 + e + quer * Math.min(SCHIEF.quer, luft - 2 * e),
    };
  });
}
