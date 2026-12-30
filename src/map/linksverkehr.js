// Länder mit Linksverkehr (der Besitzer, 08.12.2026; wie gezeichnet wird: world/spiegel.js). Die Simulation rechnet dort
// mit einer seitenverkehrten Welt: was nach der Karte links der Straße liegt, liegt in ihr rechts (Landschaft
// world/xxl/landcover.js, Flüsse riverside.js).
import { nodes, deFrom } from './graph.js';

/**
 * Länder mit Linksverkehr (Länderkennung der Karte). Südafrika (Kapstadt) fährt ebenfalls links; dorthin kommt der
 * Wagen erst, seit Gebote per Luftfracht fliegen dürfen (17.12.2026).
 */
export const LINKS = new Set(['GB', 'IE', 'MT', 'JP', 'ZA']);

/** Linksverkehr im Land cc? */
export const linksIn = (cc) => LINKS.has(cc);

/** Das Land eines Abschnitts der Fahrt (sein Knoten), oder ''. */
export function secCountry(sec) {
  if (!sec) return '';
  const n = sec.node >= 0 ? nodes[sec.node] : sec.de >= 0 ? nodes[deFrom(sec.de)] : null;
  return (n && n.cc) || '';
}

/**
 * Liegt der Abschnitt sec in einem Land mit Linksverkehr? Ein Abschnitt zwischen zwei Knoten (Autobahn, Landstraße)
 * gehört zum Land, in dem er beginnt; die Länder mit Linksverkehr sind Inseln, ihre Straßen enden alle im eigenen Land.
 */
export function secLinks(sec) {
  return linksIn(secCountry(sec));
}


/**
 * Gilt gerade Linksverkehr? main.js setzt es je Bild nach dem Abschnitt des Wagens (world/spiegel.js zeichnet dann
 * gespiegelt); alles, was dem Spieler eine Seite nennt (Navi, Chat, Durchsagen, Hinweise), richtet sich danach.
 */
export const SPIEGEL = { on: false };

// Seiten in Texten: Die Simulation ist im Linksverkehr seitenverkehrt (die Ausfahrt geht in ihr rechts ab, die
// freigeschaltete Spur ist ihre linke); was sie sagt, stimmt im Bild erst mit getauschten Seiten. Getauscht werden
// links/rechts samt linke/rechte …, Rechtsfahrgebot/Linksfahrgebot und die Pfeile ⬅️/➡️ – nicht „Rechte“ als
// Rechte an etwas („Wir haben diverse Rechte.“, Keine-Rechte-Bildrahmen), nicht „Links“ als Verweise („Alle Links“,
// „Vorsicht mit Links“), nichts in „…“ (Zitate) und keine Seite, die überall gilt: Das Gaspedal ist auch in einem
// Rechtslenker das rechte, und auf dem Boot am Rheinfall saßen alle links.
const TAUSCH = { links: 'rechts', rechts: 'links', Links: 'Rechts', Rechts: 'Links', LINKS: 'RECHTS', RECHTS: 'LINKS', link: 'recht', recht: 'link', Link: 'Recht', Recht: 'Link' };
const WORT = /„[^“]*“|⬅️|➡️|\b(Keine[- ]Rechte|Alle Links|Gas ist rechts|sitzen alle links|Box steht rechts)\b|\b(links|rechts|Links|Rechts|LINKS|RECHTS)(?=fahrgebot\b|\b)|\b(link|recht|Link|Recht)(e[nrms]?)\b/gu;
// Rechte und Verweise mitten im Satz: großgeschrieben hinter einem kleingeschriebenen Wort, und dahinter steht weder ein
// Hauptwort („die Linke Spur“, „Linke-Spur-Sammelaktion“) noch der Rest eines Worts („Linksfahrgebot“). (Der Blick
// zurück geht über die Stelle im Text: Einen Rückblick im Muster kennt Safari vor 16.4 nicht.)
const HAUPTWORT = /^(Links|Linke|Rechte)$/;
const MITTEN = /[a-zäöüß],? $/;
const GEHT_WEITER = /^([- ][A-ZÄÖÜ]|[a-zäöüß])/;

/** Vorangestellt: Der Text nennt die Seiten schon so, wie man sie sieht (nichts tauschen; seiten nimmt es wieder ab). */
export const FEST = '\u2060';

/** text mit getauschten Seiten, solange Linksverkehr gilt (sonst unverändert). */
export function seiten(text) {
  if (typeof text !== 'string') return text;
  if (text.startsWith(FEST)) return text.slice(FEST.length);
  if (!SPIEGEL.on) return text;
  return seitenTausch(text);
}

/** text mit getauschten Seiten (immer; Prüfstand). */
export function seitenTausch(text) {
  return text.replace(WORT, (m, fest, w, stamm, end, i) => {
    if (m === '⬅️') return '➡️';
    if (m === '➡️') return '⬅️';
    if (fest || m[0] === '„') return m;
    if (HAUPTWORT.test(m) && MITTEN.test(text.slice(0, i)) && !GEHT_WEITER.test(text.slice(i + m.length))) return m;
    if (w) return TAUSCH[w];
    return TAUSCH[stamm] + end;
  });
}
