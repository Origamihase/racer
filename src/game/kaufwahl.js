// Das Menü beim Mitleidskauf. Seit dem 24.12.2026 entscheidet der Chat, was Mini Adam kauft (#305, Kommentar 8046119576), seit
// dem 26.12.2026 sieht man auch, was zur Wahl steht, und das letzte Wort hat der Spieler. Der Eigentümer: „Gut wäre, ähnlich wie
// beim Kaugummiautomaten, ein Menü. … Man sieht für welches Produkt der Chat abstimmt, aber die letzte Wahl liegt beim
// Spieler. Wenn man etwas anderes wählt, als der Chat, wird aber der Chat enttäuscht und die Stimmung sinkt.“ Und: „nenn es
// bitte nicht im Spiel so, sondern beim Namen“. Also steht nirgends eine Nummer oder ein Buchstabe, auch nicht im Chat.
//
// Hier: was zur Wahl steht, wie der Chat abstimmt (Zeile für Zeile, stand) und was der Spieler ausgesucht hat
// (zeiger, fest). Wann das in der Szene geschieht, steht in marktkauf.js, das Bild dazu macht ui/kauftafel.js.
import { warenname } from '../data-funde.js';
import { folge, stapel, wuerfel } from '../zufall.js';

const FRAGEN = [
  'Ich lasse den Chat mal entscheiden.', // Hero Fest, kGGewwvJBLs?t=409
  'Könnt ihr mal reinschreiben, was ich hier einkaufen soll?', // Berlin, sczCF5oOubM?t=1021
  'Und dann sollen die hier mal entscheiden, was ich kaufe.', // Coburg, 9W-j7EIyuj4?t=3743
];

/** So stimmt der Chat ab: mit dem Namen der Ware, nie mit einer Nummer ({n}: ihr Name, {t}: im Akkusativ, wie Mini Adam sie kauft). */
export const STIMMZETTEL = ['{n}!', '{n}!!! 🙋', 'Ich bin für {t} 🗳️', 'Nimm {t}! 🛍️', '{n} bitte 🙏', 'Meine Stimme: {n} 🗳️', 'Kauf {t}! 😍', 'Auf jeden Fall {t} 👍', '{n}, ganz klar 😎', 'Ich stimme für {t} ✋'];

/**
 * Takt der Abstimmung (Sekunden, ab dem Augenblick, in dem Mini Adam am Tresen steht): vorlauf – dann kommt die erste Stimme,
 * takt – so weit liegen zwei auseinander, ergebnis – so lange nach der letzten steht der Wunsch des Chats fest. Markiert ist dann
 * trotzdem nichts (der Eigentümer, 27.12.2026: „Beim Mitleidskauf sollte die Wahl nicht automatisch auf das getroffen werden, was
 * der Chat will“). bedenkzeit – so lange wartet Mini Adam ab da auf den Spieler, und von vorn, sooft er etwas anderes markiert.
 * Nimmt er nichts, kauft Mini Adam nichts („Wenn beim Mitleidskauf nichts gewählt wird, wird auch nichts gekauft“). knapp – in den
 * letzten Sekunden sagt das auch das Menü. zeigt – so lange steht nach einer Wahl noch da, was es wurde.
 */
export const WAHL = { vorlauf: 0.7, takt: 0.7, ergebnis: 0.6, bedenkzeit: 20, knapp: 8, zeigt: 1.1 };

/** So viele Zeilen schreibt der Chat, je nachdem, wie viel zur Wahl steht: erst für den Gewinner, dann für die anderen. */
const STIMMEN = { 2: [3, 2], 3: [3, 2, 1] };

/** Gewichte zu ganzen Prozenten, zusammen genau 100 (größte Reste zuerst). */
export function prozente(gewicht) {
  const summe = gewicht.reduce((a, b) => a + b, 0);
  const roh = gewicht.map((g) => (100 * g) / summe);
  const p = roh.map(Math.floor);
  const rest = roh.map((x, i) => [x - p[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 100 - p.reduce((a, b) => a + b, 0), i = 0; k > 0; k--, i++) p[rest[i][1]]++;
  return p;
}

export class Kaufwahl {
  constructor(seed) {
    this.rnd = folge((seed ^ 0x7f39) >>> 0);
    this.vorher = [];
    this.frage = Math.floor(this.rnd() * FRAGEN.length);
    this.fragen = this.rnd() < 0.6;
    this.rufe = stapel(wuerfel(folge((seed ^ 0x3d17) >>> 0)), STIMMZETTEL);
  }

  mische(liste) {
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(this.rnd() * (i + 1));
      [liste[i], liste[j]] = [liste[j], liste[i]];
    }
    return liste;
  }

  /**
   * Was zur Wahl steht. dinge: was sich Mini Adam dort leisten kann (EINKAEUFE), damals: was Adam an diesem Ort gekauft hat.
   * Etwas davon steht immer dabei und gewinnt beim Chat im Mittel jedes zweite Mal. ziehe: der Stapel des Ladens, er
   * bestimmt den Liebling des Chats innerhalb der passenden Gruppe. preis(e): was e heute kostet, ding(e): sein Mitbringsel,
   * danach richtet sich das Bild.
   */
  plane(dinge, damals, ziehe, { preis = () => 0, ding = () => null } = {}) {
    const hier = dinge.filter((e) => damals?.includes(e.t));
    const gemischt = hier.length > 0 && hier.length < dinge.length;
    const lokal = gemischt && this.rnd() < 0.5;
    const liebling = ziehe((e) => dinge.includes(e) && (!gemischt || hier.includes(e) === lokal));
    const auswahl = [liebling];
    if (gemischt && !lokal) auswahl.push(hier.length > 1 ? this.mische([...hier])[0] : hier[0]);
    const rest = this.mische(dinge.filter((e) => !auswahl.includes(e)));
    const n = dinge.length > 2 && this.rnd() < 0.6 ? 3 : 2;
    while (auswahl.length < n) auswahl.push(rest.pop());

    // Bei drei oder mehr Artikeln eine andere Zusammenstellung, bei nur zweien eine andere Reihenfolge.
    if (auswahl.length === this.vorher.length && auswahl.every((e) => this.vorher.includes(e))) {
      if (n === 3) auswahl.pop();
      else if (rest.length) auswahl.push(rest.pop());
    }
    this.mische(auswahl);
    if (auswahl.length === 2 && this.vorher.length === 2 && auswahl[0] === this.vorher[0] && auswahl[1] === this.vorher[1]) auswahl.reverse();
    this.vorher = auswahl;
    const favorit = auswahl.indexOf(liebling);
    const frage = this.fragen ? FRAGEN[this.frage++ % FRAGEN.length] : '';
    this.fragen = !this.fragen;
    return this.menue(auswahl, favorit, frage, this.abstimmung(auswahl, favorit), preis, ding);
  }

  /**
   * Nur eine Sache ist zu haben, etwa weil das Geld für mehr nicht reicht: Abzustimmen gibt es nichts (favorit: null), aber ob Mini
   * Adam sie kauft, entscheidet auch dann der Spieler (Codex, 27.12.2026: Bis dahin kaufte er sie von selbst). knapp: Es gäbe
   * mehr, wenn mehr Geld da wäre.
   */
  einzeln(e, { preis = () => 0, ding = () => null, knapp = false } = {}) {
    return { ...this.menue([e], null, '', { stimmen: [], stand: [null] }, preis, ding), knapp };
  }

  /** Das Menü zu dieser Auswahl, bevor jemand abgestimmt oder etwas ausgesucht hat. */
  menue(auswahl, favorit, frage, abstimmung, preis, ding) {
    return {
      auswahl, favorit, frage, ...abstimmung,
      dinge: auswahl.map((e) => ({ name: warenname(e), preis: preis(e), ding: ding(e) })),
      nicks: new Set(), i: 0, fertig: false,
      // was der Spieler ausgesucht hat: zeiger – die markierte Ware (null: noch keine), fest – er nimmt sie, ab – seit wann seine
      // Bedenkzeit läuft
      zeiger: null, fest: false, ab: 0,
    };
  }

  /**
   * Wie der Chat abstimmt: stimmen – je sichtbarer Zeile { i: wofür, t: der Text }, stand[k] – die Prozente nach k Zeilen
   * (stand[0]: null). Hinter jeder Zeile stehen viele, die nur klicken: Kommt eine Zeile für eine Ware, wächst ihr Anteil, und
   * am Ende liegt der Liebling in den Zeilen wie in den Prozenten klar vorn.
   */
  abstimmung(auswahl, favorit) {
    const andere = this.mische(auswahl.map((_, i) => i).filter((i) => i !== favorit));
    const zahl = STIMMEN[auswahl.length];
    const wahl = this.mische([favorit, ...andere].flatMap((i, k) => Array(zahl[k]).fill(i)));
    const gewicht = auswahl.map((_, i) => (i === favorit ? 1.5 + 0.8 * this.rnd() : (i === andere[0] ? 0.8 : 0.5) + 0.3 * this.rnd()));
    const da = auswahl.map(() => 0);
    const soll = auswahl.map((_, i) => wahl.filter((w) => w === i).length);
    const texte = new Set();
    const stimmen = [];
    const stand = [null];
    for (const i of wahl) {
      const e = auswahl[i];
      const ruf = this.rufe((l) => !texte.has(l));
      texte.add(ruf);
      stimmen.push({ i, t: ruf.replace('{t}', e.kurz ?? e.t).replace('{n}', warenname(e)) });
      da[i]++;
      stand.push(prozente(gewicht.map((g, k) => g * (0.3 + (0.7 * da[k]) / soll[k]))));
    }
    return { stimmen, stand };
  }
}

/**
 * Der Spieler sucht aus. schritt: −1 hinauf, +1 hinunter, nimm: die markierte Ware nehmen, ding: diese Ware nehmen (Klick
 * oder Tipp auf sie). Ist noch nichts markiert, nimmt nimm auch nichts. Solange der Chat abstimmt, darf er es sich anders
 * überlegen. Gibt zurück, ob sich etwas geändert hat.
 */
export function waehle(w, { schritt = 0, nimm = false, ding = null }) {
  const n = w.auswahl.length;
  const [alt, altFest] = [w.zeiger, w.fest];
  if (ding !== null && ding >= 0 && ding < n) [w.zeiger, w.fest] = [ding, true];
  else {
    if (schritt) [w.zeiger, w.fest] = [alt === null ? (schritt > 0 ? 0 : n - 1) : (alt + schritt + n) % n, false];
    if (nimm && w.zeiger !== null) w.fest = true;
  }
  return w.zeiger !== alt || w.fest !== altFest;
}
