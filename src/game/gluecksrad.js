// Das Glücksrad: Ein Zuschauer spendet fürs Rad, und das Rad wählt das nächste Navi-Ziel. Hier stehen die Regeln, die
// Orte und der Lauf des Rads, ohne Grafik und ohne DOM; den Ablauf im Stream hält memes.js (updateRad), das Bild zeichnet
// src/ui/gluecksrad.js, seinen Platz am Rand rechnet src/ui/sicht.js (radPlatz).
//
// Vorbild ist die Glücksradspende aus SkylineTV LIVE. Das Video „Essen | 11.10.18 | Zusammenfassung“ stellt sie vor
// (24.10.2018, https://youtu.be/IiaUppeq5as?t=109): „Weiß man nicht, für welchen Ort man abstimmen möchte, kann man eine
// Glücksradspende buchen. Ein dann sofort erscheinendes Glücksrad zeigt eine Auswahl an Orten, für die jemals in der
// SkylineTV-LIVE-Geschichte gespendet wurde und ermittelt zufällig einen von diesen.“ Community-Wiki, Seite „Glücksrad“:
// Adam „blendet ein entsprechendes Glücksrad am linken Bildschirmrand ein“, und „Eine Glücksradspende muss mindestens 50%
// des derzeit Erstplatzierten betragen.“
//
// Der Eigentümer am 22.12.2026 zu dieser Beschreibung: „Das gefällt mir. Mach das Rad aber bitte nicht in die
// Bildschirmmitte. Wenn du keinen Platz findest, blende den Chat aus, platziere dort das Rad und lass es drehen, bis ein
// zufälliger Ort gefunden wurde. Das Glücksrad soll selten kommen und nicht vor 10 besuchten Brunnen (an
// unterschiedlichen Orten).“ Vorher, seit dem 27.11.2026, lief alle 10 bis 18 Minuten ein Hinweis am oberen Rand über die
// Orte, auf die gerade geboten wurde.

/**
 * Wann ein Glücksrad kommt und was darauf steht.
 * - brunnen: erst, wenn an so vielen verschiedenen Orten eine Folge BrunnenTV lief – gezählt über alle Streams, wie bei
 *   den Fernzielen (navi.js besuchteBrunnen).
 * - Selten: in einem Stream frühestens nach first Sekunden, danach every Sekunden Pause (je zufällig dazwischen). Geht
 *   es dann gerade nicht, sieht es alle warte Sekunden wieder nach.
 * - Nur in der offenen Auktion mit einem Gebot von mindestens minBid Euro, wenn das Ziel noch mindestens drive Sekunden
 *   entfernt ist, der Runde noch rest Sekunden mehr bleiben als bis zum Zuschlag und das Navi in den nächsten ausfahrt
 *   Sekunden keine Ausfahrt nimmt: Dort schaut der Spieler auf die Straße. In der Ausfahrt zum Ziel und kurz vor den
 *   letzten 5 km beginnt es auch nicht mehr (ziel.js zuschlagNah): Dort fällt der Zuschlag und bräche es ab.
 * - In einer ruhigen Pause (das nächste Gebot kommt erst in mehr als ruhig Sekunden) wartet es, solange in der Runde noch
 *   eine Zwischenstopp-Abstimmung kommen kann (ziel.js zwischenOffen).
 * - Gespendet wird share × Gebot, wie im Live-Bereich mindestens die Hälfte.
 * - felder: so viele Orte stehen auf dem Rad, mindestens und höchstens; pruef: für so viele rechnet die Fahrt nach, ob
 *   sie in die Runde passen.
 */
export const RAD = {
  brunnen: 10,
  first: [600, 3000], every: [2700, 4500], warte: 15,
  minBid: 20, drive: 90, rest: 45, ausfahrt: 20, ruhig: 90,
  share: [0.5, 0.8],
  felder: [5, 8], pruef: 14,
};

/**
 * Der Ablauf in Sekunden Stream: auf – es fährt am Rand herein; hol – jemand holt Schwung; dreh – es dreht und läuft aus;
 * zeigen – es steht, und der Ort leuchtet; ab – es blendet aus. gebot: So lange nach dem Stehen kommt frühestens das
 * nächste Gebot.
 */
export const RAD_ZEIT = { auf: 0.5, hol: 0.4, dreh: 6, zeigen: 3, ab: 0.4, gebot: 4 };
/** So viele Sekunden nach der Spende steht das Rad. */
export const RAD_STEHT = RAD_ZEIT.auf + RAD_ZEIT.hol + RAD_ZEIT.dreh;

const TAU = Math.PI * 2;
// so viele Umdrehungen macht es mindestens (höchstens eine mehr)
const RUNDEN = 3.5;
// so lange beschleunigt es (Sekunden), so läuft es aus (Exponent der Geschwindigkeit), so weit holt es aus (Bogenmaß)
const RUCK = 0.35;
const AUSLAUF = 1.5;
const HOLEN = 0.16;
// so weit von der Mitte seines Felds bleibt es höchstens stehen (Anteil des Felds: 0,5 wäre die Grenze)
const RAND = 0.34;

// --- Orte -------------------------------------------------------------------------------------------------------------

/** Jemand hat auf den Ort key geboten: Der Spielstand merkt es sich für immer (save.geboten: Ort → Zahl der Gebote). */
export function merkGebot(save, key) {
  if (!save || !key) return;
  if (!save.geboten) save.geboten = {};
  save.geboten[key] = (save.geboten[key] || 0) + 1;
}

/**
 * Die Schlüssel aller Orte, auf die in der Geschichte dieses Spielstands je geboten wurde: gemerkt seit dem 22.12.2026,
 * davor weiß es das Album – an jedem Navi-Ziel mit einer Folge (album.ziele) lag einmal ein Gebot vorn.
 */
export function jeGeboten(save) {
  const out = new Set();
  for (const f of [save?.geboten, save?.album?.ziele]) for (const [k, n] of Object.entries(f || {})) if (n > 0) out.add(k);
  return out;
}

// --- Lauf -------------------------------------------------------------------------------------------------------------
// Winkel im Bogenmaß, im Uhrzeigersinn wie in CSS. Bei Winkel 0 liegt die Mitte des Felds i bei i × (Vollkreis / n), von
// drei Uhr aus gezählt; dort, am rechten Rand, steht der Zeiger.

/** Anteil des Wegs, den ein Rad nach s von T Sekunden Drehen hinter sich hat (0 … 1). */
function weg(s, T) {
  if (s <= 0) return 0;
  if (s >= T) return 1;
  const aus = T - RUCK;
  const ganz = RUCK / 2 + aus / (AUSLAUF + 1);
  if (s < RUCK) return (s * s) / (2 * RUCK) / ganz;
  return 1 - ((aus / (AUSLAUF + 1)) * Math.pow((T - s) / aus, AUSLAUF + 1)) / ganz;
}

/**
 * Ein Rad mit den Feldern list, gedreht ab der Zeit t0, das auf dem Feld sieg stehen bleibt (rnd: der Zufall für Anfang,
 * Schwung und die Stelle im Feld). Ergebnis: { list, sieg, win, t0, steht, von, bis }.
 */
export function radLauf(list, sieg, t0, rnd) {
  const feld = TAU / list.length;
  const von = rnd() * TAU;
  const bis = -(sieg + (rnd() * 2 - 1) * RAND) * feld;
  return { list, sieg, win: list[sieg], t0, steht: t0 + RAD_STEHT, von, bis: bis + Math.ceil((von + RUNDEN * TAU - bis) / TAU) * TAU };
}

/** Der Winkel des Rads r zur Zeit t. */
export function radWinkel(r, t) {
  const s = t - r.t0 - RAD_ZEIT.auf;
  if (s <= 0) return r.von;
  if (s < RAD_ZEIT.hol) return r.von - HOLEN * Math.sin((Math.PI / 2) * (s / RAD_ZEIT.hol));
  const a = r.von - HOLEN;
  return a + (r.bis - a) * weg(s - RAD_ZEIT.hol, RAD_ZEIT.dreh);
}

/** Welches der n Felder beim Winkel w unter dem Zeiger liegt. */
export const radFeld = (n, w) => ((Math.round((-w * n) / TAU) % n) + n) % n;

/** Wie viele Stifte (einer je Grenze zweier Felder) beim Winkel w schon am Zeiger vorbei sind. */
export const radStifte = (n, w) => Math.floor((w * n) / TAU + 0.5);

/** Wie weit ein Stift den Zeiger beim Winkel w mitnimmt: 0 (frei) … 1 (gleich schnellt er zurück). */
export function radZeiger(n, w) {
  const x = (w * n) / TAU + 0.5;
  const p = x - Math.floor(x);
  const k = p >= 0.88 ? p - 0.88 : p < 0.13 ? p + 0.12 : 0;
  return k / 0.25;
}

/**
 * Was die Einblendung vom Rad r zur Zeit t zeigt, oder null (noch keins, wieder weg): { winkel, feld (Feld unter dem
 * Zeiger), zeiger (0 … 1), tempo (Felder je Sekunde), da (0 … 1: herein- und wieder ausgeblendet), steht (der Ort ist
 * gefunden), seit (Sekunden seitdem) }. Endet es, ehe es steht (r.ab), hält es an und blendet aus.
 */
export function radBild(r, t) {
  if (!r || t < r.t0) return null;
  const n = r.list.length;
  const ende = r.ab ?? r.steht + RAD_ZEIT.zeigen;
  const aus = (t - ende) / RAD_ZEIT.ab;
  if (aus >= 1) return null;
  const jetzt = Math.min(t, r.ab ?? t);
  const winkel = radWinkel(r, jetzt);
  const steht = r.ab === undefined && t >= r.steht;
  return {
    winkel,
    feld: radFeld(n, winkel),
    zeiger: radZeiger(n, winkel),
    tempo: steht ? 0 : (Math.abs(radWinkel(r, jetzt + 0.02) - winkel) * n) / (0.02 * TAU),
    da: Math.min(Math.max((t - r.t0) / RAD_ZEIT.auf, 0), 1) * (1 - Math.max(aus, 0)),
    steht,
    seit: steht ? t - r.steht : 0,
  };
}
