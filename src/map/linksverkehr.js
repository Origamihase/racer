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
// Rechte an etwas (Keine-Rechte-Bildrahmen), nicht „Links“ als Verweise („Alle Links“) und nichts in „…“ (Zitate).
const TAUSCH = { links: 'rechts', rechts: 'links', Links: 'Rechts', Rechts: 'Links', LINKS: 'RECHTS', RECHTS: 'LINKS', link: 'recht', recht: 'link', Link: 'Recht', Recht: 'Link' };
const WORT = /„[^“]*“|⬅️|➡️|\b(Keine[- ]Rechte|Alle Links)|\b(links|rechts|Links|Rechts|LINKS|RECHTS)(?=fahrgebot\b|\b)|\b(link|recht|Link|Recht)(e[nrms]?)\b/gu;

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
  return text.replace(WORT, (m, fest, w, stamm, end) => {
    if (m === '⬅️') return '➡️';
    if (m === '➡️') return '⬅️';
    if (fest || m[0] === '„') return m;
    if (w) return TAUSCH[w];
    return TAUSCH[stamm] + end;
  });
}
