// Das Menü beim Mitleidskauf (game/kaufwahl.js, game/marktkauf.js tafel): was es hier gibt, mit Namen, Bild und Preis, wie viel
// Prozent des Chats was wollen, und welche Ware der Spieler gerade markiert hat. Es steht dort, wo am Kaugummiautomaten die
// Wette steht (automatentafel.js, sicht.js tafelMasse), denn beide gibt es nie zugleich. In der Mitte bleibt das Bild frei:
// Dort steht Mini Adam am Tresen, und vor ihm liegen dieselben Waren (scenes/marktkauf.js).
//
// Der Eigentümer, 26.12.2026: „Man sieht gar nicht, was zur Auswahl steht. Gut wäre, ähnlich wie beim Kaugummiautomaten, ein
// Menü.“ Und: „nenn es bitte nicht im Spiel so, sondern beim Namen“. Darum steht nirgends A, B oder C.
//
// Auch bei einem Erlebnis (game/erlebnis.js tafel) sucht der Spieler hier aus, was Mini Adam tut. Darüber stimmt niemand ab, Bilder
// gibt es keine, und die Wörter stehen beim Erlebnis (texte). Bei Ed Debbie’s ist die Tafel ein Kassenzettel (art 'rechnung').
import { WAHL } from '../game/kaufwahl.js';
import { fillTemplate } from '../data.js';
import { fmtCent, fmtEuro } from '../util.js';
import { hinweisTaste, keyName } from './controls.js';
import { bildLage } from './kaufbilder.js';

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  e.className = cls;
  parent.appendChild(e);
  return e;
};

/** Gibt es nur eine Sache? Dann stimmt niemand ab (kaufwahl.js einzeln). */
const allein = (T) => T.dinge.length === 1;
/** Der Name und (bei Geld) der Preis von dem, was der Spieler genommen hat. */
const genommen = ({ dinge, zeiger }) => ({ w: dinge[zeiger]?.name ?? '', t: dinge[zeiger]?.preis ? fmtEuro(dinge[zeiger].preis) : 'kein' });

/** Wie man aussucht und nimmt, je nach Gerät. kurz: Neben den Sekunden passt es sonst nicht in eine Zeile. */
function tasten(T, kurz = false) {
  const { device } = T;
  if (device === 'touch') return T.texte?.tippe ?? (allein(T) ? 'Tippe die Ware an' : kurz ? 'Tippe eine Ware an' : 'Tippe an, was es werden soll');
  const pfeil = device === 'gamepad' ? (kurz ? '✚' : 'Steuerkreuz') : allein(T) ? keyName('ArrowDown') : keyName('ArrowUp') + ' ' + keyName('ArrowDown');
  return pfeil + (allein(T) ? ' markiert' : ' sucht aus') + ' · ' + hinweisTaste('aktion', device, true) + ' ' + (T.texte?.nimmt ?? 'nimmt');
}

/**
 * Der Satz unter den Waren: Wer hat was gewählt, und was hält der Chat davon? Dass er enttäuscht ist, steht erst da, wenn er es
 * ist (der Eigentümer, 26.12.2026: „Bitte entferne "Sonst ist er enttäuscht."“).
 */
function wort(T) {
  if (T.texte) return T.texte.regel;
  const [meins, favorit] = [T.dinge[T.zeiger]?.name, T.dinge[T.favorit]?.name];
  if (allein(T)) return T.fest ? 'Deine Wahl: ' + meins : T.wahl.knapp ? 'Für mehr reicht das Geld gerade nicht.' : 'Etwas anderes gibt es hier nicht.';
  if (T.entschieden) return T.gegen ? 'Der Chat ist enttäuscht. Er wollte: ' + favorit : meins + ', wie der Chat es wollte!';
  if (T.fest && !T.gegen) return 'Deine Wahl: ' + meins;
  return favorit ? 'Der Chat will: ' + favorit : 'Der Chat stimmt ab. Das letzte Wort hast du.';
}

/** Der Streifen ganz unten: wie es geht, wie lange noch, und zum Schluss, was ohne eine Wahl geschieht. */
function hinweis(T) {
  if (T.texte && T.entschieden) return T.zeiger === null && T.texte.nichts ? T.texte.nichts : fillTemplate(T.texte.ergebnis, genommen(T));
  if (T.entschieden) return 'Mini Adam kauft: ' + T.dinge[T.zeiger].name;
  if (T.fest && !allein(T)) return 'Solange der Chat abstimmt, kannst du noch wechseln';
  if (T.rest === null) return tasten(T);
  const noch = 'Noch ' + Math.ceil(T.rest) + ' s';
  if (T.rest > WAHL.knapp) return noch + ' · ' + tasten(T, true);
  if (T.texte) return noch + ', ' + T.texte.sonst;
  return T.zeiger === null || T.device === 'touch' ? noch + ', sonst kauft er nichts' : noch + ' · ' + hinweisTaste('aktion', T.device, true) + ' nimmt, sonst nichts';
}

export class KaufTafel {
  constructor(hud) {
    this.hud = hud;
    this.el = el('section', 'kg-tafel kauf-tafel hidden', hud);
    const kopf = el('div', 'kg-kopf', this.el);
    this.was = el('span', 'kg-was', kopf);
    this.laden = el('span', '', kopf);
    this.frage = el('div', 'kg-ziel', this.el);
    const waren = el('div', 'kauf-waren', this.el);
    this.waren = [0, 1, 2].map((i) => {
      const b = el('button', 'kauf-ware', waren);
      b.type = 'button';
      const w = { b, bild: el('i', 'kauf-bild', b), name: el('b', '', b), preis: el('span', 'kauf-preis', b), balken: el('i', '', el('span', 'kauf-balken', b)) };
      const stand = el('small', '', b);
      // (wo wenig Platz ist, steht nur die Zahl neben dem Balken, style.css)
      w.stand = el('span', '', stand);
      w.zusatz = el('span', 'kauf-zusatz', stand);
      b.addEventListener('click', () => {
        if (this.T && !this.T.entschieden && i < this.T.dinge.length) this.onTipp?.(i);
        // (sonst nähme die Leertaste danach noch einmal diese Ware statt der markierten)
        b.blur?.();
      });
      return w;
    });
    this.wort = el('div', 'kauf-wort', this.el);
    this.los = el('div', 'kg-los', this.el);
    this.balken = el('i', '', this.los);
    this.losText = el('span', '', this.los);
    this.T = null;
  }

  reset() {
    this.update(null);
  }

  update(T) {
    const alt = this.T;
    this.T = T;
    if (!!T !== !!alt) {
      this.el.classList.toggle('hidden', !T);
      this.hud.classList.toggle('kg-an', !!T);
    }
    if (!T) return;
    if (T.wahl !== alt?.wahl) this.auslage(T);
    if (T.wahl !== alt?.wahl || T.stimmen !== alt.stimmen || T.zeiger !== alt.zeiger || T.fest !== alt.fest || T.favorit !== alt.favorit || T.entschieden !== alt.entschieden || (T.rest === null) !== (alt.rest === null) || T.device !== alt.device) this.stand(T);
    if (T.rest !== null) {
      this.balken.style.transform = 'scaleX(' + T.rest / (T.dauer ?? WAHL.bedenkzeit) + ')';
      if (Math.ceil(T.rest) !== Math.ceil(alt?.rest ?? 0)) this.losText.textContent = hinweis(T);
    }
  }

  /** Neue Waren: Name, Bild und Preis. */
  auslage(T) {
    const E = T.texte;
    this.was.textContent = E?.kopf ?? 'Mitleidskauf';
    this.laden.textContent = E ? fillTemplate(E.wo, { r: fmtEuro(T.rechnung ?? 0) }) : T.laden;
    this.frage.textContent = E?.frage ?? (allein(T) ? 'Soll er das kaufen?' : 'Was soll es werden?');
    for (const art of ['rechnung', 'erlebnis']) this.el.classList.toggle(art, T.art === art);
    this.el.classList.toggle('allein', allein(T) || !!E);
    this.el.style.setProperty('--waren', T.dinge.length);
    this.el.classList.toggle('drei', T.dinge.length > 2);
    for (const [i, w] of this.waren.entries()) {
      const d = T.dinge[i];
      w.b.hidden = !d;
      if (!d) continue;
      w.name.textContent = d.name;
      w.preis.textContent = d.preis === null ? '' : E ? fmtEuro(d.preis) : fmtCent(d.preis);
      const lage = d.ding && bildLage(d.ding);
      w.bild.hidden = !lage;
      if (lage) Object.assign(w.bild.style, lage);
    }
  }

  stand(T) {
    this.el.classList.toggle('gegen', T.gegen);
    this.el.classList.toggle('fest', T.fest);
    this.el.classList.toggle('entschieden', T.entschieden);
    this.el.classList.toggle('wartet', T.rest !== null);
    for (const [i, w] of this.waren.entries()) {
      if (!T.dinge[i]) continue;
      const p = T.stand?.[i] ?? 0;
      const [markiert, liebling] = [i === T.zeiger, i === T.favorit];
      w.b.classList.toggle('zeiger', markiert);
      w.b.classList.toggle('liebling', liebling);
      w.b.setAttribute('aria-pressed', String(markiert && T.fest));
      w.balken.style.transform = 'scaleX(' + p / 100 + ')';
      w.stand.textContent = T.stand ? p + ' %' : '';
      w.zusatz.textContent = allein(T) ? '' : !T.stand ? 'Noch keine Stimme' : liebling ? ' · Wunsch des Chats' : ' vom Chat';
    }
    this.wort.textContent = wort(T);
    this.losText.textContent = hinweis(T);
  }
}
