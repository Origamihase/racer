// Menüs: Titel, Pause („Kappandramäßige Zusammenfassung“), Abspann, Shop, Steuerung,
// Einstellungen, „Über das Spiel“ und die große Karte (src/ui/mapscreen.js). Alles per Maus, Tastatur (Pfeile + Enter + Esc) und Gamepad.
import { pruefeUpdate, versionsText } from './update.js';
import { BUILD } from './errorbox.js';
import { POKAL } from '../data-memes.js';
import { SAMMLUNG_TEXT } from '../data-sammlung.js';
import { drawSammel } from './sammlung-bild.js';
import { SHOP, UPGRADE_LIMITS, ABSPANN_CREW, ABSPANN_REISE, CREW, SEIT_2013, GEDENKEN, GAME_TITLE, GAME_SUBTITLE, GAME_XXL, GAME_NAME, TAGLINE, ADAMS_IDEE, INCOME, FINES, damageCount, ladeCount, ladePreisText, MEGAFON_ERSTATTET, STREAM_GEBUCHT, SPIELSTAND_GESICHERT, GAGS, fmtBetrag, nameBreak, fillTemplate, shopPrice, shopLocked, canBuy, SHOP_LOCK, VERHAFTET, STADTPOLIZEI } from '../data.js';
import { fmtNum, fmtCent, fmtEuro, fmtSpan, fmtKonto, kontoMinus } from '../util.js';
import { fmtOdo } from '../map/navroute.js';
import { vorOrt } from '../ortsform.js';
import { START_MINUTEN } from '../game/tageszeit.js';
import { JAHRESWAHL, ZEITWAHL, auswahlliste } from './auswahlliste.js';
import { renderDriveSettings, driveSettings, nenne } from './drive-settings.js';
import { MapScreen, visitLine } from './mapscreen.js';
import { renderAlbum } from './album.js';
import { drawRouteMap } from './routemap.js';
import { FountainCards } from './fountaincard.js';
import { saveRescued } from '../save.js';
import { places } from '../map/graph.js';
import { seiten } from '../map/linksverkehr.js';
import { goalKind, fountainName } from '../world/kit/layout.js';
import { drawQuote } from './quotechart.js';
import { MAP_SOURCES, TERRAIN_NOTICES } from '../map/credits.js';
import { LIBRARIES, MEDIA, SPIEL_LIZENZ } from './nachweise.js';
import { canFullscreen, fullscreenLabel, toggleFullscreen, onFullscreenChange, homeScreenHint, escapeTaken, FULLSCREEN_KEY } from './fullscreen.js';
import { AKTIONEN } from './touch.js';
import { controlRows, keysOf, padOf, keyName } from './controls.js';
import { thanksGroups } from './abspann.js';
import { FIRST_START, startName } from '../game/starts.js';
import { RAIDER } from '../game/grosse.js';
import { speicherFehlt, speicherZeile, speicherErklaerung, speicherAnzeige } from './speicherhinweis.js';

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

function button(parent, text, action, cls = '') {
  const b = el('button', 'btn ' + cls, parent, text);
  b.type = 'button';
  b.dataset.action = action;
  return b;
}

/**
 * Einen Regler um einen Schritt verstellen (side 1: rechts, -1: links), mit den Ereignissen input und change wie bei
 * einer Taste des Browsers: Gamepad (Menus.pad) und D/A (Menus.onKey).
 */
export function stepRange(r, side) {
  const was = r.value;
  if (side > 0) r.stepUp();
  else r.stepDown();
  if (r.value !== was) {
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

/**
 * Der Knopf (oder Regler) vor (dir -1) oder nach (dir 1) dem gewählten, rundherum; ist keiner gewählt (idx -1, etwa nach
 * einem Klick daneben), ↓ der erste und ↑ der letzte. (Code-Audit 11 R29-E2, 19.12.2026: Ohne Wahl rechnete ↑ vom Index
 * −1 aus und wählte den vorletzten – im Titel „Feedback“ statt „Vollbild“, in den Einstellungen „Spielstand
 * zurücksetzen“ statt „← Zurück“; ebenso am Gamepad.)
 */
export function nachbar(btns, idx, dir) {
  const n = btns.length;
  if (!n) return undefined;
  if (idx < 0) return dir > 0 ? btns[0] : btns[n - 1];
  return btns[(((idx + dir) % n) + n) % n];
}

// In den Einstellungen wechselt ↑ ↓ die Zeile und trifft die aktuelle Wahl, ← → wählt innerhalb der Zeile.
// Erst Enter oder die A-Taste am Gamepad übernimmt die Wahl. Am Rand einer Zeile bleibt die Auswahl stehen.
function einstellNachbar(btns, idx, dir, quer) {
  const b = btns[idx];
  if (quer && b) {
    if (!b.dataset?.value) return b;
    const neben = btns[idx + dir];
    return neben?.dataset?.key === b.dataset.key ? neben : b;
  }
  const zeilen = btns.filter((x) => {
    if (!x.dataset?.value) return true;
    return x.dataset.key === b?.dataset?.key ? x === b : x.classList.contains('on');
  });
  return nachbar(zeilen, zeilen.indexOf(b), dir);
}

/**
 * Die Knöpfe (Regler, Links) eines Menüs, die Pfeiltasten und Gamepad wählen können: nur, was zu sehen ist. Ein
 * ausgeblendeter Knopf nimmt keinen Fokus – stand er in der Reihe, blieb die Wahl vor ihm stehen. (Code-Audit 11 R49-D1,
 * 20.12.2026: Seit R48-T2 sind in der großen Karte bis 600 px Breite die Zoomknöpfe aus, solange eine Ortskarte offen ist;
 * am Gamepad blieb ↓ auf „← Zurück“ stehen und ↑ auf „📍 Nächsten Stream hier starten“.) Ohne Layout (Prüfstände ohne
 * Browser) zählt jeder.
 */
export function waehlbar(s, sel) {
  return [...s.querySelectorAll(sel)].filter((b) => typeof b.getClientRects !== 'function' || b.getClientRects().length > 0);
}

/** Tasten der Menüs, die je Druck einmal wirken (onKey): Ihre Wiederholungen beim Halten zählen nicht. */
export const ONCE_KEYS = new Set(['Escape', 'Backspace', 'KeyP', 'Enter', 'NumpadEnter', 'Space']);

/** Was das Pausenmenü ohne Grafik-Kontext sagt (main.js grafikWeg: eben verloren / kommt nicht wieder). */
export const GRAFIK_WEG = {
  warten: 'Die Grafik wurde zurückgesetzt – einen Moment, gleich geht es weiter.',
  neu: 'Die Grafik kommt nicht wieder. Bitte die Seite neu laden – der Stream ist gesichert und wird gebucht.',
};
/**
 * Die Rückfragen der Pause vor allem, was den laufenden Stream beendet (Menus.frage): die Frage und die Aufschrift des
 * Ja. „Stream beenden“ (der Eigentümer, 19.12.2026: „Ja, bitte. Mir ist das selbst einmal unabsichtlich passiert“) und
 * „Neustart“ (der Eigentümer, 19.12.2026, auf die Frage, ob er genauso nachfragen soll: „ja, bitte“). Das Ja heißt
 * `<Aktion>ja`, das Nein `<Aktion>nein`.
 */
export const RUECKFRAGE = {
  quit: { frage: 'Stream wirklich beenden? Danach kommt der Abspann.', ja: '⏹ Ja, Stream beenden' },
  restart: { frage: 'Stream wirklich neu starten? Dieser Stream endet ohne Abspann, ein neuer beginnt.', ja: '↻ Ja, neu starten' },
};
/** Feedback geht über GitHub: ein neues Issue im Repository des Spiels. Das Spiel selbst sendet nichts. */
export const FEEDBACK = { url: 'https://github.com/Origamihase/racer/issues/new', hint: 'GitHub · neuer Tab', mehr: ' · das Spiel sendet nichts' };

/**
 * Der Feedback-Knopf (Titel und Pause): ein echter Link in einem neuen Tab, ohne Rückgriff auf das Spiel (noopener)
 * und ohne angehängte Daten; darunter klein, wohin er führt.
 */
function feedbackLink(parent) {
  const a = el('a', 'btn feedback', parent);
  a.href = FEEDBACK.url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.title = FEEDBACK.url;
  el('span', 'fb-main', a, '💬 Feedback ↗');
  // (im Titel steht der zweite Teil nur, wo Platz für ihn ist, style.css)
  el('span', 'fb-mehr', el('span', 'fb-sub', a, FEEDBACK.hint), FEEDBACK.mehr);
  return a;
}

/**
 * Der Radio-Knopf im Titel (der Eigentümer, 24.12.2026: „Das Hauptmenü (das bei Spielstart) könnte noch einen Knopf für
 * das Radio vertragen“), gebaut wie „Feedback“ daneben: darunter klein, was läuft (Menus.radioZeile). Ein Klick schaltet
 * weiter wie Taste R und der Knopf in der Pause.
 */
function radioKnopf(parent) {
  const b = button(parent, '', 'radio', 'radio');
  el('span', 'fb-main', b, '📻 Radio');
  el('span', 'fb-sub radio-stand', b);
  return b;
}

const REASONS = {
  akku: { title: 'Akku leer', sub: 'Die Stream-Technik im Kofferraum hat den letzten Strom bekommen.' },
  werkstatt: { title: 'Ab in die Werkstatt', sub: 'Zu viele Rempler – der Tesla braucht eine kleine Pause. Mini Adam winkt trotzdem in die Kamera.' },
  quit: { title: 'Stream beendet', sub: 'Mini Adam hat den Stream vorzeitig beendet.' },
  // niemand hat nach einer Folge geboten (game.js streamOver)
  stream: { title: 'Keine Gebote mehr', sub: 'Nach der Folge kam kein Gebot mehr. Der Chat sagt tschüss, bis zum nächsten Stream!' },
  // die Sammelaktion Streamabbruch ist voll (game/memes.js, Moseltour 13.02.2021)
  // in einem anderen Tab hat ein Stream begonnen (main.js, storage): dieser ist beendet und gebucht
  tab: { title: 'Weiter im anderen Tab', sub: 'In einem anderen Tab läuft jetzt ein Stream. Was dieser hier eingebracht hat, ist gebucht.' },
  abbruch: { title: 'Reicht für heute', sub: 'Technik kaputt, reicht für heute: Der Chat hat für den Streamabbruch gesammelt. Danke fürs Zuschauen!' },
  // die Polizei Gifhorn gerammt (game.js arrest); danach das Gespräch mit der Stadtpolizei (stadtpolizeiBlock)
  verhaftet: { title: VERHAFTET.titel, sub: VERHAFTET.sub },
};

// Zeilen der Abrechnung: erst alles, was das Publikum gegeben hat (Reihenfolge wie in INCOME), ganz unten die Abzüge
const BREAKDOWN_ORDER = [...Object.keys(INCOME), ...FINES];
/** Betrag mit Vorzeichen: „+12,50 €“, „−110,00 €“ (die Schäden können einen Stream ins Minus bringen) */
const signedCent = (v) => (v < 0 ? '−' : '+') + fmtCent(Math.abs(v));

/** Die Posten einer Abrechnung in dieser Reihenfolge, ohne leere: [[Zeile, Betrag], …] */
function breakdownRows(breakdown) {
  // was (noch) nicht in der Liste steht, kommt hinter die Einnahmen und vor die Abzüge
  const rank = (k) => {
    const i = BREAKDOWN_ORDER.indexOf(k);
    return i < 0 ? BREAKDOWN_ORDER.length - FINES.length - 0.5 : i;
  };
  return Object.entries(breakdown).filter(([, v]) => Math.abs(v) >= 0.005).sort((a, b) => rank(a[0]) - rank(b[0]));
}

/** Eine Zeile der „You had 5 Jobs“-Liste, mit dem Betrag, den jemand im Chat dafür versprochen hat. */
function jobRow(parent, j) {
  const r = el('div', 'job' + (j.done ? ' done' : j.failed ? ' failed' : ''), parent);
  el('span', 'job-box', r, j.done ? '✔' : j.failed ? '✗' : '');
  el('span', 'job-text', r, seiten(j.text));
  if (j.pledge) el('span', 'job-pledge', r, fmtBetrag(j.pledge));
  return r;
}

/**
 * Die Rückfrage vor dem Löschen des Spielstands bestätigt nur ein eigener Klick (Audit 9, Befund ZS8, 16.12.2026: Ein
 * Doppelklick – zwei click auf denselben Knopf – oder Enter, etwas länger gehalten – der Browser klickt bei jeder
 * Wiederholung –, löschte alles ohne Rückfrage). Nicht der zweite Klick eines Doppelklicks (detail), nicht ein Klick der
 * Tastatur, dessen Druck schon vor der Rückfrage begann (tastenStart), und keiner in den ersten CONFIRM_PAUSE ms
 * (auch nicht mit dem Gamepad). armed: Zeit
 * der Rückfrage, e: das click-Ereignis, now: jetzt (ms, performance.now).
 */
export const CONFIRM_PAUSE = 800;
export function confirmClick(armed, e, tastenStart, now) {
  if (!(now - armed >= CONFIRM_PAUSE) || (e && e.detail > 1)) return false;
  // (ein Klick der Tastatur ist echt und hat detail 0 – Enter klickt beim Drücken und bei jeder Wiederholung)
  return !(e && e.isTrusted && e.detail === 0 && !(tastenStart > armed));
}

/**
 * Gehört ein Klick auf „Kaufen“ noch zur Geste, die eben gekauft hat? (Audit 11, Befund R7-M1, 19.12.2026: Nach dem
 * Kauf zeichnet der Shop neu, und an derselben Stelle steht der Knopf der nächsten Stufe – der zweite Klick eines
 * Doppelklicks oder der zweite Tipp eines Doppeltipps kaufte sie gleich mit: beide Stufen des
 * Sportfahrwerks auf einmal.) Nicht der zweite Klick eines Doppelklicks (detail > 1) und kein Klick in den ersten KAUF_PAUSE ms nach dem
 * letzten Kauf (ein Doppeltipp auf Touch hat in Chromium zweimal detail 1). boughtAt: Zeit des letzten Kaufs, now:
 * jetzt (ms, Zeitbasis von performance.now, auch Event.timeStamp).
 */
export const KAUF_PAUSE = 500;
export function nochKauf(e, boughtAt, now) {
  return !!(e && e.detail > 1) || now - boughtAt < KAUF_PAUSE;
}

/**
 * Trifft der zweite (dritte …) Klick eines Doppelklicks oder Doppeltipps einen anderen Knopf als der, der zuletzt
 * geklickt hat? Dann hat der erste Klick das Menü unter dem Zeiger neu gezeichnet (ein anderer Bildschirm, Zurück), und
 * der Klick gehört zu dessen Geste – er löst nichts aus. (Audit 11, Befund R8-E1, 19.12.2026: Ein Doppelklick auf
 * „← Zurück“ im Folgen-Album schloss die Pause gleich mit – der zweite Klick traf „▶ Weiterfahren“ –, aus dem Titel
 * öffnete er „Über das Spiel“.) Ein Doppelklick auf einen Knopf, der stehen bleibt (Radio), wirkt weiter zweimal; die
 * Tastatur (detail 0) und das Gamepad (unecht, detail 0) klicken einzeln. e: das click-Ereignis, b: sein Knopf, last:
 * der Knopf des letzten Klicks, der etwas ausgelöst hat.
 */
export function folgeKlick(e, b, last) {
  return !!(e && e.detail > 1) && b !== last;
}

export class Menus {
  constructor(root, handlers) {
    this.root = el('div', 'screens', root);
    this.h = handlers;
    this.screens = {};
    this.current = null;
    this.listen = [];
    this.stack = [];
    this.rollRest = 0; // (scroll)
    for (const name of ['title', 'pause', 'over', 'shop', 'about', 'controls', 'settings', 'karte', 'album', 'update']) {
      const s = el('section', 'screen screen-' + name + ' hidden', this.root);
      this.screens[name] = s;
      // Scheitert Speichern, steht in jedem Menü die Zeile dazu (speicherPlatz) – nach jedem Zeichnen, auf welchem Weg
      // auch immer es kommt (show, refresh, Kauf, Einstellung, Reiter des Albums …)
      const render = this['render_' + name];
      this['render_' + name] = (sec, d) => {
        render.call(this, sec, d);
        this.speicherPlatz(name, sec);
      };
    }
    // die Erklärung hinter dem ⓘ der Zeile steht gerade da (speicherinfo); ändert sich, ob Speichern scheitert, setzt
    // das offene Menü die Zeile neu
    this.speicherOffen = false;
    this.speicherKlick = -Infinity;
    speicherAnzeige({ menu: () => this.speicherNeu() });
    this.root.addEventListener('click', (e) => {
      if (e.isTrusted && e.detail === 0 && this.kurzbefehl) return;
      const b = e.target.closest('[data-action]');
      for (const l of this.listen) if (l.offen && l.key !== b?.dataset.liste) l.schliesse(false);
      if (!b || b.disabled) return;
      // (nicht der zweite Klick eines Doppelklicks auf einen Knopf, den der erste erst unter den Zeiger gebracht hat)
      if (folgeKlick(e, b, this.geklickt)) return;
      this.geklickt = b;
      this.h.click?.();
      this.action(b.dataset.action, b, e);
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
    // Enter klickt schon beim Drücken, die Leertaste erst beim Loslassen. Für die Rückfrage zählt jeweils
    // der Beginn. So wirkt Enter gleich nach einer Frage per Maus, die zuvor gehaltene Leertaste aber nicht.
    this.tastenStart = -Infinity;
    this.leerSeit = -Infinity;
    // wann zuletzt im Shop gekauft wurde (nochKauf)
    this.boughtAt = -Infinity;
    // Tasten, die gedrückt wurden, während ein Menü offen war, und noch unten sind (onKey: nur ihre Wiederholungen wirken)
    this.gedrueckt = new Set();
    window.addEventListener('keyup', (e) => {
      if (this.current && e.code === 'Space') {
        // Strg kann schon wieder oben sein. Dann fehlt der gültige Druck im Menü.
        if (!this.gedrueckt.has(e.code) || e.ctrlKey || e.altKey || e.metaKey) this.sperreTastenklick();
        else this.tastenStart = this.leerSeit;
      }
      this.gedrueckt.delete(e.code);
    });
    // (Fokus weg: kein keyup mehr – alles los, wie in der Fahrt)
    window.addEventListener('blur', () => this.gedrueckt.clear());
    // Vollbild an oder aus (Knopf, Taste F oder Esc): die Knöpfe sagen, was ein Klick jetzt tut. Nur die Vollbild-Knöpfe:
    // das Radio in der Pause trägt fs-btn nur für sein Aussehen und behält seine Aufschrift
    onFullscreenChange(() => {
      for (const b of this.root.querySelectorAll('.fs-btn[data-action="vollbild"]')) b.textContent = fullscreenLabel();
    });
  }

  get open() {
    return !!this.current;
  }

  show(name, data) {
    this.listen = [];
    if (this.current === 'update') this.updateStop();
    if (this.current === 'karte' && name !== 'karte') this.mapScreen.stop();
    // (eine Pause beginnt ohne Rückfrage – „Stream wirklich beenden?“, „… neu starten?“, frage)
    if (name === 'pause') this.rueckfrage = null;
    // (ein anderes Menü beginnt ohne die Erklärung hinter dem ⓘ)
    if (this.current !== name) this.speicherOffen = false;
    if (this.current && this.current !== name) this.screens[this.current].classList.add('hidden');
    this.current = name;
    this.data = data;
    const s = this.screens[name];
    this['render_' + name](s, data);
    this.watchScroll(s);
    s.classList.remove('hidden');
    this.root.classList.add('active');
    this.root.classList.toggle('dim', name !== 'title' && name !== 'karte');
    // den ersten Knopf wählen, sobald das Menü zu sehen ist – nicht mehr, wenn bis dahin schon etwas in ihm gewählt ist
    // oder ein anderes Menü offen ist (Audit 11 R18-P2: Auf einem Rechner, der kaum Bilder zeichnet, kam das Bild erst
    // nach dem Klick aufs ⓘ und nahm „Schließen“ den Fokus, ebenso „Nein“ der Rückfrage)
    requestAnimationFrame(() => {
      if (this.current !== name || s.contains(document.activeElement)) return;
      const first = s.querySelector('.btn.primary:not([disabled])') || s.querySelector('.btn:not([disabled])');
      first?.focus({ preventScroll: true });
    });
  }

  /** Untermenü öffnen und mit „Zurück“ wieder ins vorige Menü. */
  push(name, data) {
    if (this.current) this.stack.push({ name: this.current, data: this.data });
    this.show(name, data);
  }

  back() {
    const prev = this.stack.pop();
    if (prev) this.show(prev.name, prev.name === 'title' || prev.name === 'pause' || prev.name === 'over' ? this.refreshData(prev) : prev.data);
    else this.h.back?.(this.current);
  }

  /** Offenen Bildschirm neu zeichnen (z. B. nach M/C-Tastenkürzeln); Scrollstand und Fokus bleiben. */
  refresh(name) {
    if (this.current !== name) return;
    // (die große Karte an Ort und Stelle: Neu eingehängt sprängen Zoom und Ausschnitt zurück – Code-Audit 11 R38-D2)
    if (name === 'karte') return void this.mapScreen?.stand(this.h.dataFor ? this.h.dataFor(name, this.data) : this.data);
    const s = this.screens[name];
    const a = document.activeElement;
    // (die Knöpfe einer Auswahl tragen beide: dann genau dieser, nicht der erste der Reihe; sonst der Knopf mit derselben
    // Aktion, im Shop auch demselben Artikel, oder der Feedback-Link (ohne Aktion). Audit 11 R13-D1, 19.12.2026: Ging die
    // Grafik in der Pause verloren oder kam sie wieder (main.js grafikHinweis), war der Fokus fort, auch von „Nein“ der
    // Rückfrage, und Gamepad A öffnete den Feedback-Link)
    const d = a && s.contains(a) && a.dataset;
    const sel = d && (d.key || d.value) ? (d.key ? `[data-key="${d.key}"]` : '') + (d.value ? `[data-value="${d.value}"]` : '') : d && d.action ? `[data-action="${d.action}"]` + (d.id ? `[data-id="${d.id}"]` : '') : d && a.classList.contains('feedback') ? '.btn.feedback' : null;
    // (tragen mehrere Knöpfe dasselbe – „ⓘ“ und „✕ Schließen“ der Erklärung öffnen und schließen beide mit
    // speicherinfo –, dann der wievielte von ihnen; Audit 11 R14-D1, 19.12.2026: der Fokus sprang vom einen zum anderen)
    const nr = sel ? Math.max(0, [...s.querySelectorAll(sel)].indexOf(a)) : 0;
    const st = s.querySelector('.card')?.scrollTop || 0;
    this['render_' + name](s, this.h.dataFor ? this.h.dataFor(name, this.data) : this.data);
    const card = s.querySelector('.card');
    if (card) {
      card.style.animation = 'none';
      card.scrollTop = st;
    }
    this.watchScroll(s);
    if (sel) {
      const alle = s.querySelectorAll(sel);
      (alle[nr] || alle[0])?.focus({ preventScroll: true });
    }
  }

  /**
   * Geht eine Karte über den Bildschirm hinaus, zeigt ein längerer Verlauf über der Knopfzeile, dass darunter noch etwas
   * kommt (.more); ist sie heruntergescrollt, läuft auch der obere Rand weich aus (.less), statt Zeilen anzuschneiden.
   */
  watchScroll(s) {
    this.scrollObs?.disconnect();
    // (dieselbe Karte bekommt sonst bei jedem Aufruf einen Zuhörer mehr, etwa beim Auf- und Zuklappen der Hinweise)
    this.scrollCard?.removeEventListener('scroll', this.scrollFn);
    this.scrollCard = null;
    const card = s.querySelector('.card');
    if (!card) return;
    const more = () => {
      card.classList.toggle('more', card.scrollHeight - card.scrollTop - card.clientHeight > 4);
      card.classList.toggle('less', card.scrollTop > 4);
    };
    card.addEventListener('scroll', more, { passive: true });
    this.scrollCard = card;
    this.scrollFn = more;
    this.scrollObs = new ResizeObserver(more);
    this.scrollObs.observe(card);
  }

  refreshData(prev) {
    return this.h.dataFor ? this.h.dataFor(prev.name, prev.data) : prev.data;
  }

  hide() {
    this.listen = [];
    this.updateStop();
    if (this.current === 'karte') this.mapScreen.stop();
    this.rueckfrage = null;
    this.speicherOffen = false;
    if (this.current) this.screens[this.current].classList.add('hidden');
    this.current = null;
    this.stack = [];
    // (was in diesem Menü gedrückt wurde und noch gehalten ist, wiederholt sich im nächsten nicht hinein)
    this.gedrueckt.clear();
    this.root.classList.remove('active', 'dim');
  }

  /** Eine Aktion der Menüs (a: data-action, b: der Knopf, e: das click-Ereignis, falls es eins gab). */
  action(a, b, e = null) {
    switch (a) {
      case 'back':
        this.back();
        break;
      case 'update':
        this.push('update');
        break;
      case 'laden':
        if (this.current === 'update' && !this.updateAb) this.updatePruefen(this.screens.update, true);
        break;
      case 'shop':
      case 'about':
      case 'controls':
      case 'settings':
      case 'karte':
      case 'album':
        this.push(a, this.h.dataFor ? this.h.dataFor(a) : null);
        break;
      case 'albumtab':
        // BrunnenTV-Album: der andere Reiter (Folgen / Fehlen noch), der Knopf behält den Fokus
        this.data = { ...this.data, tab: b.dataset.value };
        this.render_album(this.screens.album, this.data);
        this.watchScroll(this.screens.album);
        this.screens.album.querySelector(`[data-action="albumtab"][data-value="${b.dataset.value}"]`)?.focus({ preventScroll: true });
        break;
      case 'buy': {
        // (ein Doppelklick oder Doppeltipp kauft einmal, nicht zwei Stufen – nochKauf, Audit 11 R7-M1)
        const now = e?.timeStamp ?? performance.now();
        if (nochKauf(e, this.boughtAt, now)) break;
        const id = b.dataset.id;
        // Auch wenn ein anderer Tab schneller war, den neuen Preis zeigen und den zweiten Tipp abfangen.
        this.h.buy(id, Number(b.dataset.stufe));
        this.boughtAt = now;
        // Liste bleibt, wo sie war: Scrollstand übernehmen, ohne die Einblend-Animation
        const st = this.screens.shop.querySelector('.card')?.scrollTop || 0;
        this.render_shop(this.screens.shop, this.h.dataFor('shop'));
        const card = this.screens.shop.querySelector('.card');
        if (card) {
          card.style.animation = 'none';
          card.scrollTop = st;
        }
        this.watchScroll(this.screens.shop);
        const nb = this.screens.shop.querySelector(`[data-id="${id}"]`);
        const next = nb && !nb.disabled ? nb : this.screens.shop.querySelector('.btn.back');
        next?.focus({ preventScroll: true });
        next?.scrollIntoView({ block: 'nearest' });
        break;
      }
      case 'liste':
      case 'listenwert':
        this.listen.find((l) => l.key === b.dataset.liste)?.klick(b);
        break;
      case 'toggle':
      case 'choice': {
        if (b.classList.contains('on')) break;
        const { key, value } = b.dataset;
        this.h.setting(key, a === 'toggle' ? value === 'true' : value);
        // Auch beim Tippen (Safari fokussiert Knöpfe nicht von selbst) die Wahl und den Scrollstand behalten.
        b.focus({ preventScroll: true });
        this.refresh('settings');
        break;
      }
      case 'quit':
      case 'restart':
        // „Stream beenden“ und „Neustart“ in der Pause fragen nach, wie „Spielstand zurücksetzen“ (frage). „Nochmal
        // fahren“ im Abspann (auch restart) fragt nicht: Der Stream ist schon zu Ende, es geht nichts verloren.
        if (this.current === 'pause') this.frage(a);
        else this.h.action?.(a, b);
        break;
      case 'quitnein':
      case 'restartnein':
        this.frage(null);
        break;
      case 'quitja':
      case 'restartja':
        // (bestätigt nur mit einem eigenen Klick, nicht mit dem zweiten eines Doppelklicks oder Doppeltipps, gehaltenem
        // Enter oder zweimal A am Gamepad – confirmClick, wie beim Zurücksetzen)
        if (!confirmClick(Number(b.dataset.armed), e, this.tastenStart, performance.now())) break;
        this.rueckfrage = null;
        this.h.action?.(a.slice(0, -2), b);
        break;
      case 'reset':
        if (b.dataset.confirm === '1') {
          // (bestätigt nur mit einem eigenen Klick, nicht mit dem zweiten eines Doppelklicks oder gehaltenem Enter)
          if (!confirmClick(Number(b.dataset.armed), e, this.tastenStart, performance.now())) break;
          this.h.resetSave();
          this.render_settings(this.screens.settings, this.h.dataFor('settings'));
          this.watchScroll(this.screens.settings);
        } else {
          b.dataset.confirm = '1';
          b.dataset.armed = String(performance.now());
          b.textContent = 'Wirklich alles löschen? Nochmal klicken';
          b.classList.add('danger');
        }
        break;
      case 'vollbild':
        toggleFullscreen();
        break;
      case 'speicherinfo': {
        // ⓘ hinter „Spielstand wird nicht gespeichert“ öffnet die Erklärung, ✕ Schließen (oder noch einmal ⓘ) schließt
        // sie. Der zweite Klick eines Doppelklicks oder Doppeltipps schließt sie nicht gleich wieder (ein Doppeltipp hat
        // in Chromium zweimal detail 1: auch keiner in den ersten KAUF_PAUSE ms nach dem letzten – wie nochKauf)
        const now = e?.timeStamp ?? performance.now();
        if (e && e.detail >= 1) {
          if (e.detail > 1 || now - this.speicherKlick < KAUF_PAUSE) break;
          this.speicherKlick = now;
        }
        this.speicherInfo(!this.speicherOffen);
        break;
      }
      case 'stadtpolizei': {
        // Abspann nach der Verhaftung: die Frage wandert ins Gespräch, die Antwort darunter; main.js spricht sie
        const i = Number(b.dataset.value);
        if (!STADTPOLIZEI[i] || !this.verhoer || this.verhoer.asked.includes(i)) break;
        this.verhoer.asked.push(i);
        const box = b.closest('.stadtpolizei');
        this.verhoerZeile(box.querySelector('.sp-log'), i);
        const next = b.nextElementSibling || b.previousElementSibling;
        b.remove();
        if (!box.querySelector('.sp-frage')) el('p', 'sp-ende', box, 'Alles gefragt.');
        (next || this.screens.over.querySelector('.btn.primary'))?.focus({ preventScroll: true });
        this.h.action?.(a, b, STADTPOLIZEI[i]);
        break;
      }
      case 'credits': {
        // „Über das Spiel“: die Hinweise der Höhendaten oder einen Lizenztext auf- und zuklappen (der Knopf bleibt, wo er
        // ist; was er aufklappt, steht direkt hinter ihm)
        const box = b.nextElementSibling;
        const open = !box.classList.toggle('hidden');
        b.setAttribute('aria-expanded', String(open));
        b.textContent = (open ? '▾' : '▸') + b.textContent.slice(1);
        this.watchScroll(this.screens.about);
        if (open) box.scrollIntoView({ block: 'nearest' });
        break;
      }
      default:
        this.h.action?.(a, b);
    }
  }

  /**
   * „Stream beenden“ und „Neustart“ in der Pause fragen nach (der Eigentümer, 19.12.2026, auf Code-Audit 11, Runde 2,
   * Frage 2: „Ja, bitte. Mir ist das selbst einmal unabsichtlich passiert“, und zum Neustart: „ja, bitte“ – vorher
   * endete der Stream beim ersten Klick, auch mitten in einer Folge). was ('quit', 'restart', RUECKFRAGE): Die Knopfzeile
   * der Pause wird zur Frage („Stream wirklich beenden?“ / „… neu starten?“) mit „Nein“ (hat den Fokus) und dem Ja; das
   * Ja bestätigt nur ein eigener Klick (confirmClick, die Zeit der Frage in data-armed – wie beim Zurücksetzen des
   * Spielstands). null: zurück zur Knopfzeile, der Fokus auf dem Knopf, der gefragt hat. Esc, Rücktaste, P und B am
   * Gamepad nehmen die Frage zurück (die Pause bleibt).
   */
  frage(was) {
    if (this.current !== 'pause') return;
    const vorher = this.rueckfrage?.was;
    this.rueckfrage = was ? { was, armed: performance.now() } : null;
    this.refresh('pause');
    const a = was ? was + 'nein' : vorher;
    [...this.screens.pause.querySelectorAll('.btn')].find((b) => b.dataset.action === a)?.focus({ preventScroll: true });
  }

  /**
   * Scheitert Speichern (src/ui/speicherhinweis.js), steht in jedem Menü die Zeile „Spielstand wird nicht gespeichert“
   * mit dem ⓘ dahinter (der Eigentümer, 19.12.2026: „Menüs fest, Fahrt kurz als Toast“; Code-Audit 11, Runde 2, Befund
   * V2: unten rechts am Rand lag sie auf Handy und Tablet über dem untersten Knopf der Pause). Sie steht in der Karte
   * selbst, so liegt sie auf nichts: im Titel über den Knöpfen; im Abspann über seiner Knopfzeile; auf der Karte unter
   * den Chips; sonst in der Knopfzeile am Kartenende, die beim Scrollen stehen bleibt, über den Knöpfen. Die Erklärung
   * (speicherOffen) steht direkt dahinter, bei der Knopfzeile am Kartenende direkt darüber. Ohne Fehler: nichts.
   */
  speicherPlatz(name, s) {
    // (auch aus den übrigen Menüs: Die Erklärung gibt es nur einmal, ihre Kennung auch)
    for (const e of this.root.querySelectorAll('.speicher-erklaerung')) e.remove();
    for (const e of s.querySelectorAll('.speicher-zeile')) e.remove();
    if (!speicherFehlt()) {
      this.speicherOffen = false;
      return;
    }
    const zeile = speicherZeile(this.speicherOffen);
    const box = this.speicherOffen ? speicherErklaerung() : null;
    const card = s.querySelector('.card') || s.querySelector('.title-card');
    const last = card && card.lastElementChild;
    const ende = last && last.classList.contains('menu') && last.classList.contains('row') ? last : null;
    // (vor ref, im selben Elternteil; ref null: ans Ende von parent)
    const vor = (parent, ref, ...els) => els.forEach((x) => x && parent.insertBefore(x, ref));
    const head = name === 'karte' && s.querySelector('.map-head');
    const titel = name === 'title' && card && card.querySelector('.menu');
    const over = name === 'over' && card && card.querySelector('.over-menu');
    if (head) vor(head, null, zeile, box);
    else if (titel) {
      // (über den Knöpfen: Unter den Zahlen lag sie auf Handys quer, 844 × 390, unter dem Bildrand, ganz oben hochkant
      // unter dem Knopf „Vollbild“ – wie den übrigen Hinweisen des Titels macht ihr der Tastenhinweis unten Platz)
      vor(card, titel, zeile, box);
      s.classList.add('has-note');
    } else if (over) vor(card, over, zeile, box);
    else if (ende) {
      vor(ende, ende.firstElementChild, zeile);
      vor(card, ende, box);
    } else if (card) vor(card, null, zeile, box);
  }

  /**
   * Titel: die Zeile unter „📻 Radio“, Sender und Empfang wie auf dem Mittelbildschirm („JAM FM · sucht …“) – beim Zeichnen
   * und bei jedem Wechsel (main.js radio.onChange). Der Hinweis am Rand („kein Empfang“) ist im Titel nicht zu sehen.
   */
  radioZeile() {
    const z = this.screens.title.querySelector('.radio-stand');
    if (!z) return;
    const { text, an } = this.h.radioStand();
    z.textContent = text;
    z.classList.toggle('an', an);
  }

  /** Speichern gelingt wieder oder scheitert neu (speicherhinweis.js): die Zeile im offenen Menü neu setzen. */
  speicherNeu() {
    if (!this.current) return;
    const s = this.screens[this.current];
    const a = document.activeElement;
    const war = !!a && [...s.querySelectorAll('.speicher-zeile, .speicher-erklaerung')].some((x) => x.contains(a));
    // (der Titel ganz neu: Ob sein Tastenhinweis am unteren Rand einem Hinweis Platz macht, weiß render_title)
    if (this.current === 'title') this.refresh('title');
    else this.speicherPlatz(this.current, s);
    if (war) (s.querySelector('.speicher-info') || s.querySelector('.btn.primary:not([disabled])') || s.querySelector('.btn:not([disabled])'))?.focus({ preventScroll: true });
  }

  /** Die Erklärung hinter dem ⓘ öffnen (offen) oder schließen; der Fokus geht auf „Schließen“ bzw. zurück aufs ⓘ. */
  speicherInfo(offen) {
    if (!this.current) return;
    this.speicherOffen = !!offen && speicherFehlt();
    const s = this.screens[this.current];
    this.speicherPlatz(this.current, s);
    const box = s.querySelector('.speicher-erklaerung');
    // (zu: zurück aufs ⓘ, die Karte rollt dorthin, wenn es nicht mehr zu sehen ist)
    (box ? box.querySelector('.speicher-zu') : s.querySelector('.speicher-info'))?.focus({ preventScroll: !!box });
    // (oben an die Erklärung, wo „Schließen“ steht; über der Knopfzeile am Kartenende ist sie auf dem Handy höher als der
    // Platz)
    if (box) box.scrollIntoView?.({ block: 'start' });
  }

  // Trotz Kurzbefehl klickt der Browser mitunter den Knopf an, in Firefox sogar ohne ctrlKey am Klick.
  // Nur diesen Tastaturklick abfangen. Der Kurzbefehl selbst bleibt dem Browser (#541).
  sperreTastenklick() {
    this.tastenStart = -Infinity;
    this.kurzbefehl = true;
    setTimeout(() => { this.kurzbefehl = false; }, 0);
  }

  onKey(e) {
    if (!this.current) return;
    // Esc im Vollbild beendet nur das Vollbild (der Browser), nicht auch noch die Pause oder ein Untermenü
    if (escapeTaken(e)) return;
    // Kurzbefehle mit Strg, Alt oder ⌘ gehören dem Browser, wie in der Fahrt (input.js). Tasten, die einmal wirken –
    // Esc, Rücktaste und P (Weiterfahren, Zurück, Auswahl der Karte weg), Enter und Leertaste (ein Klick) –, wirken mit
    // ihren Wiederholungen nicht noch einmal; die Pfeile, WASD und + − wiederholen weiter. (Audit 9, Befunde BR1 und ZS5,
    // 16.12.2026: Strg+S/Strg+D blätterten im Menü statt zu speichern bzw. ein Lesezeichen zu setzen; Esc oder P etwas
    // länger gehalten öffnete die Pause, und die erste Wiederholung schloss sie gleich wieder – ein gehaltenes Esc sprang
    // durch mehrere Untermenüs, ein gehaltenes Enter klickte einen Knopf immer wieder)
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter';
    this.kurzbefehl = false;
    if (e.ctrlKey || e.altKey || e.metaKey) {
      if (enter || e.code === 'Space') this.sperreTastenklick();
      return;
    }
    // Eine Wiederholung wirkt nur, wenn ihre Taste gedrückt wurde, während ein Menü offen war (gedrueckt) – wie in der
    // Fahrt (input.js). (Audit 11 R9-I2, 19.12.2026: Endete der Stream, während ↑ oder W noch gehalten war, liefen deren
    // Wiederholungen im Abspann ~30-mal je Sekunde durch die Knöpfe; Enter nach dem Loslassen traf einen beliebigen)
    if (!e.repeat) {
      this.gedrueckt.add(e.code);
      if (enter) this.tastenStart = performance.now();
      if (e.code === 'Space') this.leerSeit = performance.now();
    } else if (ONCE_KEYS.has(e.code) || !this.gedrueckt.has(e.code)) {
      e.preventDefault();
      return;
    }
    if (this.listen?.some((l) => l.taste(e.code))) {
      e.preventDefault();
      return;
    }
    // (Esc schließt zuerst die Erklärung hinter dem ⓘ, auch auf der Karte, die Esc sonst selbst nimmt)
    if (this.speicherOffen && (e.code === 'Escape' || e.code === 'Backspace')) {
      e.preventDefault();
      this.speicherInfo(false);
      return;
    }
    if (this.current === 'karte' && this.mapScreen.onKey(e)) return;
    // Eingabefelder behalten ihre Tasten – der Lautstärke-Regler nur ← →, mit ↑ ↓ geht es weiter
    if (e.target && /input/i.test(e.target.tagName) && e.target.type !== 'range' && e.code !== 'Escape') return;
    const s = this.screens[this.current];
    // (Links stehen mit in der Reihe: Mit den Pfeiltasten angesteuert, öffnet Enter sie wie einen Knopf)
    const btns = waehlbar(s, '.btn:not([disabled]), input[type=range], a.link');
    const idx = btns.indexOf(document.activeElement);
    const weiter = this.current === 'settings' ? einstellNachbar : nachbar;
    if (e.code === 'ArrowDown' || e.code === 'ArrowRight' || e.code === 'KeyS' || e.code === 'KeyD') {
      if (e.target.type === 'range' && (e.code === 'ArrowRight' || e.code === 'KeyD')) {
        // → verstellt der Browser; D wie → (der Browser kennt D am Regler nicht – Audit 11 R9-I3: D und A taten dort nichts)
        if (e.code === 'KeyD') {
          e.preventDefault();
          stepRange(e.target, 1);
        }
        return;
      }
      e.preventDefault();
      weiter(btns, idx, 1, e.code === 'ArrowRight' || e.code === 'KeyD')?.focus();
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowLeft' || e.code === 'KeyW' || e.code === 'KeyA') {
      if (e.target.type === 'range' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) {
        if (e.code === 'KeyA') {
          e.preventDefault();
          stepRange(e.target, -1);
        }
        return;
      }
      e.preventDefault();
      weiter(btns, idx, -1, e.code === 'ArrowLeft' || e.code === 'KeyA')?.focus();
    } else if (e.code === 'Escape' || e.code === 'Backspace' || (e.code === 'KeyP' && this.current === 'pause')) {
      e.preventDefault();
      if (this.speicherOffen) this.speicherInfo(false);
      else if (this.current === 'pause' && this.rueckfrage) this.frage(null);
      else if (this.current === 'pause') this.h.action('resume');
      else if (this.current !== 'title' && this.current !== 'over') this.back();
    } else if (enter || e.code === 'Space') {
      // (auch die Knöpfe, die nicht in der Reihe der Pfeiltasten stehen: das × der Ortskarte und das des Fehlerkastens.
      // 30.12.2026: Mit Tab angesteuert, schloss Enter dort die ganze Karte, und im Titel begann der Stream)
      const knopf = document.activeElement?.closest?.('button:not([disabled]), a[href]');
      const eigener = knopf && (s.contains(knopf) || knopf.closest('.errbox'));
      if (document.activeElement && (eigener || btns.includes(document.activeElement))) {
        // einen Link (Feedback, Wiki) öffnet der Browser nur mit Enter selbst – mit der Leertaste wie einen Knopf
        if (e.code === 'Space' && document.activeElement.tagName === 'A') {
          e.preventDefault();
          document.activeElement.click();
        }
        return; // Browser klickt selbst
      }
      e.preventDefault();
      (s.querySelector('.btn.primary:not([disabled])') || btns[0])?.click();
    }
  }

  /**
   * Gamepad-Navigation (vom Hauptprogramm aufgerufen): dir wählt wie ↑ ↓ den Knopf oder Regler davor oder danach, side
   * (-1, 1) verstellt einen gewählten Regler um einen Schritt wie ← → (mit dem Ereignis input, wie die Tastatur).
   * (Audit 8, Befund UT-5, 16.12.2026: Die Regler – Lautstärken, Lenkempfindlichkeit – ließen sich mit dem Gamepad
   * weder wählen noch verstellen)
   * start: der Start-Knopf. In der Pause wie B (weiterfahren; eine offene Rückfrage nimmt er zurück), in ihren
   * Untermenüs (Karte, Folgen, Steuerung, Einstellungen) gleich weiterfahren, sonst – Titel, Abspann und ihre Untermenüs –
   * wie A. Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R30-Antwort-r (bis dahin wirkte Start in den
   * Untermenüs der Pause wie A und klickte den gewählten Knopf – in den Einstellungen etwa „Geräusche An/Aus“).
   */
  pad(dir, confirm, cancel, side = 0, start = false) {
    if (!this.current) return;
    if (start) {
      if (this.current === 'pause') cancel = true;
      else if (this.stack.some((x) => x.name === 'pause')) return void this.h.action('resume');
      else confirm = true;
    }
    const s = this.screens[this.current];
    const liste = this.listen?.find((l) => l.offen);
    if (liste) return liste.pad(dir || side, confirm, cancel);
    const btns = waehlbar(s, '.btn:not([disabled]), input[type=range]');
    const idx = btns.indexOf(document.activeElement);
    if (this.current === 'settings' && (dir || (side && btns[idx]?.dataset?.value))) {
      einstellNachbar(btns, idx, dir || side, !dir)?.focus();
    } else if (dir) nachbar(btns, idx, dir)?.focus();
    const r = document.activeElement;
    if (side && r && r.type === 'range' && btns.includes(r)) stepRange(r, side);
    // (ohne Wahl wie Enter der Hauptknopf, sonst der erste Knopf, nie ein Regler – in der Pause ist der erste Knopf der
    // Feedback-Link nach GitHub, Audit 11 R13-D1)
    if (confirm) (document.activeElement && btns.includes(document.activeElement) ? document.activeElement : s.querySelector('.btn.primary:not([disabled])') || s.querySelector('.btn:not([disabled])'))?.click();
    if (cancel) {
      if (this.speicherOffen) this.speicherInfo(false);
      else if (this.current === 'pause' && this.rueckfrage) this.frage(null);
      else if (this.current === 'pause') this.h.action('resume');
      else if (this.current !== 'title' && this.current !== 'over') this.back();
    }
  }

  /** Gamepad: Der rechte Stick scrollt die offene Karte (lange Listen: Abspann mit „Danke an“, Shop, Steuerung). */
  scroll(dy) {
    const card = this.current && this.current !== 'karte' ? this.screens[this.current].querySelector('.card') : null;
    // (scrollTop nimmt auf vielen Schirmen nur ganze Pixel: Der Bruchteil wartet auf das nächste Bild, sonst käme ein
    // leicht gekippter Stick bei vielen Bildern je Sekunde nie vom Fleck)
    const weg = dy ? this.rollRest + dy : 0;
    const ganz = Math.trunc(weg);
    this.rollRest = weg - ganz;
    if (card && ganz) card.scrollTop += ganz;
  }

  /** Am Titel ist „Losfahren“ gedrückt, die Fahrt beginnt in einem Moment (main.js losfahren). */
  gleichLos() {
    const b = this.root.querySelector('.screen-title [data-action="start"]');
    if (!b) return;
    b.textContent = '▶  Gleich geht’s los …';
    b.setAttribute('aria-busy', 'true');
  }

  // --- Bildschirme -------------------------------------------------------------
  render_title(s, d) {
    s.textContent = '';
    const card = el('div', 'title-card', s);
    const logo = el('div', 'title-logo', card);
    el('span', 'title-live', logo, '● LIVE');
    el('h1', '', card, GAME_TITLE);
    const h2 = el('h2', '', card, GAME_SUBTITLE + ' ');
    el('span', 'title-xxl', h2, GAME_XXL);
    el('p', 'tagline', card, TAGLINE);
    const menu = el('div', 'menu', card);
    button(menu, '▶  Losfahren', 'start', 'primary');
    button(menu, '🛒  Shop', 'shop');
    button(menu, '🗺️  Karte', 'karte');
    // die Reise sammelt ihre BrunnenTV-Folgen in einem Album (src/ui/album.js)
    button(menu, '⛲  BrunnenTV-Folgen', 'album');
    button(menu, '🎮  Steuerung', 'controls');
    button(menu, '⚙️  Einstellungen', 'settings');
    button(menu, 'ℹ️  Über das Spiel', 'about');
    // (die beiden teilen sich die letzte Zeile, style.css)
    if (this.h?.radioStand) {
      radioKnopf(menu);
      this.radioZeile();
    }
    feedbackLink(menu);
    const stats = el('div', 'title-stats', card);
    // im Minus mit Minuszeichen und in der Farbe der Abzüge (Schäden und Bußgelder dürfen es unter null ziehen)
    el('span', kontoMinus(d.wallet) ? 'minus' : '', stats, '💶 ' + fmtKonto(d.wallet) + ' Guthaben');
    // Rekord und Summe in Reisekilometern, dazu die besuchten Orte (dieselbe Zahl wie auf der großen Karte)
    el('span', '', stats, '🏆 Rekord ' + fmtOdo((d.best.reise || 0) / 1000));
    el('span', '', stats, '🛣️ ' + fmtOdo(d.stats.reiseKm || 0) + ' gesamt');
    el('span', '', stats, '❤️ ' + visitLine(d.visits));
    // wo der nächste Stream beginnt (game/starts.js; dort steht der Wagen schon im Ladepark)
    el('span', '', stats, '📍 Start ' + startName(d.startNext || FIRST_START));
    // das gekaufte Megafon ist erstattet worden (save.js refundMegafon): die Zeile steht bis zum ersten Besuch im Shop
    if (d.megafonNote) el('p', 'refund-note', card, MEGAFON_ERSTATTET(fmtEuro(d.megafonNote)));
    // der letzte Stream endete ohne Abspann (Seite zu, Absturz): Er ist gebucht, bis zur nächsten Fahrt steht es hier
    const sn = d.streamNote;
    if (sn) el('p', 'refund-note', card, STREAM_GEBUCHT(fmtOdo(sn.distance / 1000).replace(/ /g, '\u00a0'), fmtCent(Math.abs(sn.money)), sn.money < 0));
    // mit einem Hinweis wird die Karte höher: Der Tastenhinweis am unteren Rand macht ihr Platz (style.css)
    // der gespeicherte Spielstand war unlesbar: Er ist gesichert, das Spiel beginnt neu (save.js, Audit 4, Befund 7)
    const kaputt = saveRescued();
    if (kaputt) el('p', 'refund-note', card, SPIELSTAND_GESICHERT(kaputt.key));
    s.classList.toggle('has-note', !!(d.megafonNote || sn || kaputt));
    // ein langer Startort (Frankfurt am Main, Bad Homburg vor der Höhe) bricht die Zeile um: Dann stünde die zweite auf
    // dem Tastenhinweis am unteren Rand, der macht ihr Platz wie einem Hinweis
    // (nach dem Layout gemessen; in den Prüfständen ohne Browser gibt es kein requestAnimationFrame)
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => {
      const first = stats.firstElementChild;
      if (first && stats.lastElementChild.offsetTop > first.offsetTop + 2) s.classList.add('has-note');
    });
    // (die Tasten aus der Belegung: auf AZERTY „ZQSD“, auf Dvorak „, A O E“ – Audit 9, Befund BR7)
    const fahrTasten = ['gas', 'left', 'brake', 'right'].map((a) => keysOf(a)[1]);
    const wasd = fahrTasten.join(fahrTasten.every((k) => /^\p{L}$/u.test(k)) ? '' : ' ');
    el('div', 'title-hint', s, `Enter: Losfahren · Pfeiltasten oder ${wasd}: fahren · Esc: Pause` + (canFullscreen() ? ` · ${keyName(FULLSCREEN_KEY)}: Vollbild` : ''));
    const beta = button(s, 'Beta', 'update', 'title-beta');
    beta.title = 'Auf Updates prüfen';
    beta.setAttribute('aria-label', 'Beta – auf Updates prüfen');
    // Vollbild: oben rechts in der Ecke (die Liste darunter bleibt kurz); ein iPhone kann es nur vom Home-Bildschirm
    if (canFullscreen()) button(s, fullscreenLabel(), 'vollbild', 'fs-btn fs-corner');
    else if (homeScreenHint()) el('p', 'fs-hint', card, '📱 Ohne Leisten spielen: Teilen ⬆️ → „Zum Home-Bildschirm“');
  }

  render_update(s) {
    this.updateStop();
    s.textContent = '';
    const card = el('div', 'card update-card', s);
    el('h2', '', card, 'Mini Adam · Beta');
    const vergleich = el('div', 'update-vergleich', card);
    for (const [label, wert, cls] of [['Deine Version', versionsText(BUILD, document.documentElement?.dataset?.stand), ''], ['Online-Version', '…', 'update-online']]) {
      const feld = el('div', '', vergleich, label);
      el('strong', cls, feld, wert);
    }
    el('p', 'update-stand', card).setAttribute('role', 'status');
    const zeile = el('div', 'menu row', card);
    button(zeile, 'Schließen', 'back', 'primary');
    button(zeile, 'Update ziehen', 'laden');
    this.updatePruefen(s, false);
  }

  updateStop() {
    this.updateAb?.abort();
    this.updateAb = null;
  }

  async updatePruefen(s, bestaetigt) {
    const ab = new AbortController();
    this.updateAb = ab;
    const b = s.querySelector('[data-action="laden"]');
    const info = s.querySelector('.update-stand');
    const zu = s.querySelector('[data-action="back"]');
    zu.classList.add('primary');
    b.classList.remove('primary');
    b.disabled = true;
    info.textContent = 'Online-Version wird geprüft …';
    if (bestaetigt) zu.focus({ preventScroll: true });
    const { status, online, stand } = await pruefeUpdate(ab, BUILD);
    // Nach „Schließen“ kann Mini Adam schon wieder auf der Straße sein.
    if (this.updateAb !== ab || this.current !== 'update') return;
    this.updateAb = null;
    s.querySelector('.update-online').textContent = versionsText(online, stand);
    b.classList.toggle('hidden', status === 'gleich');
    b.disabled = status === 'gleich';
    if (status === 'gleich') info.textContent = 'Du hast schon die neueste Version.';
    else if (status === 'fehler') info.textContent = 'Die Spielseite ist gerade nicht erreichbar. Mit „Update ziehen“ versuchst du es erneut.';
    else if (speicherFehlt()) info.textContent = 'Dein Spielstand ist nicht gesichert. Das Spiel bleibt geöffnet.';
    else if (bestaetigt) location.reload();
    else {
      info.textContent = 'Auf die neueste Version aktualisieren? Dein Spielstand und deine Einstellungen bleiben erhalten.';
      // Nur ein nachgewiesener Unterschied macht das Update zur Vorauswahl. Ein unbekannter Stand
      // bietet es ebenfalls an, die Wahl bleibt dann auf „Schließen“.
      if (online && BUILD && BUILD !== 'dev') {
        zu.classList.remove('primary');
        b.classList.add('primary');
        if (document.activeElement === zu) b.focus({ preventScroll: true });
      }
    }
  }

  render_pause(s, g) {
    s.textContent = '';
    const card = el('div', 'card pause-card', s);
    // neben der Überschrift Feedback und der Knopf fürs Vollbild (die Knöpfe unten bleiben in einer Zeile)
    const head = el('div', 'pause-head', card);
    el('h2', '', head, '⏸ Pause');
    const tools = el('div', 'pause-tools', head);
    feedbackLink(tools);
    // das Autoradio (Taste R): ein Klick schaltet weiter, aus → JAM FM → Bayern 1 → Bananensaft Boost → Push Don’t Blush → aus
    if (this.h?.radioLabel) button(tools, this.h.radioLabel(), 'radio', 'fs-btn radio-btn');
    if (canFullscreen()) button(tools, fullscreenLabel(), 'vollbild', 'fs-btn');
    el('p', 'sub', card, 'Kappandramäßige Zusammenfassung für alle, die gerade erst reingekommen sind:');
    const grid = el('div', 'summary-grid', card);
    // (das Navi-Ziel ist oft das längste Wort der Seite: Am Handy bekommt es eine ganze Zeile, style.css .sum.breit)
    const item = (k, v, cls = '') => {
      const r = el('div', k === 'Navi-Ziel' ? 'sum breit' : 'sum', grid);
      el('span', 'k', r, k);
      el('span', cls ? 'v ' + cls : 'v', r, v);
    };
    item('Strecke', fmtOdo(g.odometer / 1000));
    // im Minus mit Minuszeichen in der Farbe der Abzüge wie die Posten der Kasse darunter (nie „−0,00 €“)
    item('Einnahmen dieser Fahrt', fmtKonto(g.money), kontoMinus(g.money) ? 'minus' : '');
    // ein echter Ort – oder, zwischen Ankunft und erstem Gebot der Runde, was gerade gilt (WorldNavi.label)
    item('Navi-Ziel', g.navi.label);
    item('Navi-Gebote', fmtNum(g.stats.naviChanges));
    item('Zuschauer', fmtNum(Math.round(g.viewers)));
    item('Sendezeit', fmtSpan(g.airtime));
    // woher das Geld bisher kam – dieselben Posten wie später in der Abrechnung
    const rows = breakdownRows(g.breakdown);
    if (rows.length) {
      const kasse = el('p', 'kasse', card);
      el('span', 'kasse-k', kasse, 'Stream-Kasse: ');
      rows.forEach(([k, v], i) => {
        if (i) kasse.append(' · ');
        const part = el('span', 'kasse-item' + (v < 0 ? ' minus' : ''), kasse);
        part.textContent = `${k}\u00a0${v < 0 ? '−' : ''}${fmtCent(Math.abs(v))}`;
      });
    }
    const jobs = el('div', 'job-list', card);
    el('h3', '', jobs, 'You had 5 Jobs');
    for (const j of g.jobs) jobRow(jobs, j);
    // Die Hinweise zu den Knöpfen stehen in der Knopfzeile am Kartenende, über den Knöpfen: Sie klebt am unteren Rand der
    // Karte (style.css), was davor steht, lag auf dem Handy unter ihr oder unterhalb der Karte, solange niemand
    // herunterscrollt. (Audit 11 R12-D1, 19.12.2026: Wer „Stream beenden“ antippte, sah in 360 × 740 bis 844 × 390 nur
    // „Nein“ und „Ja, Stream beenden“, nicht die Frage; ebenso fehlte der Hinweis, warum „Weiterfahren“ nicht geht.)
    const menu = el('div', 'menu row', card);
    // ohne Grafik-Kontext geht „Weiterfahren“ nicht (main.js resume): sagen, warum, und was hilft (Audit 11, Befund B5)
    const grafik = this.h?.grafikWeg?.();
    if (grafik) {
      const note = el('p', 'refund-note grafik-note', menu, GRAFIK_WEG[grafik]);
      note.setAttribute('role', 'status');
    }
    if (this.rueckfrage) {
      // die Rückfrage vor dem Ende oder Neustart des Streams (frage): statt der Knöpfe, in derselben Knopfzeile (R12-D1)
      const { was, armed } = this.rueckfrage;
      el('p', 'pause-frage', menu, RUECKFRAGE[was].frage).setAttribute('role', 'status');
      // (grün mit ▶: Nein heißt, der Stream läuft weiter; Eigentümer, 24.12.2026)
      button(menu, '▶ Nein', was + 'nein', 'primary weiter');
      button(menu, RUECKFRAGE[was].ja, was + 'ja', 'danger').dataset.armed = String(armed);
      return;
    }
    button(menu, '▶ Weiterfahren', 'resume', 'primary');
    button(menu, '↻ Neustart', 'restart');
    button(menu, '🗺️ Karte', 'karte');
    button(menu, '⛲ Folgen', 'album');
    button(menu, '🎮 Steuerung', 'controls');
    button(menu, '⚙️ Einstellungen', 'settings');
    button(menu, '⏹ Stream beenden', 'quit');
  }

  /**
   * Nach der Verhaftung (REASONS.verhaftet): das Gespräch mit der Stadtpolizei, wie es die echte Sprachdurchsage anbietet
   * („Sie können sich gerne mit der Stadtpolizei unterhalten.“). Mini Adam fragt per Knopf, die Stadtpolizei antwortet
   * darunter (und spricht, main.js); jede Frage einmal. Was gefragt ist, bleibt stehen, auch nach dem Shop und zurück
   * (this.verhoer, je Stream).
   */
  stadtpolizeiBlock(card, o) {
    const key = o.clock + '|' + o.distance;
    if (this.verhoer?.key !== key) this.verhoer = { key, asked: [] };
    const box = el('div', 'stadtpolizei', card);
    el('h3', '', box, '🚓 Gespräch mit der Stadtpolizei');
    el('p', 'sp-durchsage', box, `Sprachdurchsage: „${VERHAFTET.durchsage}“`);
    const log = el('div', 'sp-log', box);
    for (const i of this.verhoer.asked) this.verhoerZeile(log, i);
    const fragen = el('div', 'menu sp-fragen', box);
    STADTPOLIZEI.forEach((q, i) => {
      if (this.verhoer.asked.includes(i)) return;
      const b = button(fragen, q.frage, 'stadtpolizei', 'sp-frage');
      b.dataset.value = String(i);
    });
    if (!fragen.children.length) el('p', 'sp-ende', box, 'Alles gefragt.');
  }

  /** Eine Frage und ihre Antwort im Gespräch mit der Stadtpolizei (STADTPOLIZEI[i]), mit der Quelle klein darunter. */
  verhoerZeile(log, i) {
    const q = STADTPOLIZEI[i];
    const z = el('div', 'sp-zeile', log);
    const f = el('p', 'sp-f', z);
    el('b', '', f, 'Mini Adam: ');
    f.append(q.frage);
    const a = el('p', 'sp-a', z);
    el('b', '', a, 'Stadtpolizei: ');
    a.append(q.antwort);
    el('p', 'sp-q', z, q.quelle);
  }

  render_over(s, o) {
    s.textContent = '';
    const card = el('div', 'card over-card', s);
    const r = REASONS[o.reason] || REASONS.quit;
    el('div', 'abspann-tag', card, 'ABSPANN');
    el('h2', '', card, r.title);
    el('p', 'sub', card, r.sub);
    const big = el('div', 'over-big', card);
    const dist = el('div', 'over-dist', big);
    const strecke = (m) => fmtOdo(m / 1000);
    el('span', 'num', dist, strecke(o.distance));
    el('span', 'lbl', dist, o.newRecord ? '🏆 Neuer Rekord!' : 'Rekord: ' + strecke(o.best));
    const mon = el('div', 'over-money' + (o.money < 0 ? ' minus' : ''), big);
    el('span', 'num', mon, signedCent(o.money));
    const now = el('span', 'lbl', mon, 'Guthaben · jetzt ');
    el('span', 'konto' + (kontoMinus(o.wallet) ? ' minus' : ''), now, fmtKonto(o.wallet));
    const menu = el('div', 'menu row over-menu', card);
    button(menu, '↻ Nochmal fahren', 'restart', 'primary');
    button(menu, '🛒 Shop', 'shop');
    button(menu, '🏠 Hauptmenü', 'menu');
    // Vollbild wie im Titel und in der Pause: Der Knopf sagt, was ein Klick jetzt tut („Vollbild“ / „Vollbild beenden“),
    // und wechselt mit jedem fullscreenchange (onFullscreenChange oben, auch nach Esc oder Taste F)
    if (canFullscreen()) button(menu, fullscreenLabel(), 'vollbild', 'fs-btn');
    if (o.reason === 'verhaftet') this.stadtpolizeiBlock(card, o);
    // die Route des Tages auf der Karte, daneben die Summen
    this.routeObs?.disconnect();
    this.routeCards?.reset();
    this.quoteObs?.disconnect();
    if (o.route) this.routeBlock(card, o);
    if (o.quote && o.quote.v.length > 1) this.quoteBlock(card, o.quote);
    const cols = el('div', 'over-cols', card);
    const left = el('div', 'over-col', cols);
    // (endet der Stream, bevor Geld floss, steht hier nichts, auch keine Überschrift, wie in der Pause)
    const posten = breakdownRows(o.breakdown);
    if (posten.length) el('h3', '', left, 'Abrechnung');
    for (const [k, v] of posten) {
      const row = el('div', 'bd' + (v < 0 ? ' minus' : ''), left);
      // die Schäden mit ihrer Zahl: „Schäden (2 Rempler · 1 Kratzer)“, der Ladestrom mit dem Preis der Säulen:
      // „Ladestrom (1 Ladestopp · 71,3 kWh à 0,52 €/kWh)“
      const count = k === 'Schäden' && o.damage ? damageCount(o.damage.hits, o.damage.marks, o.damage.front || 0)
        : k === 'Ladestrom' && o.laden && o.laden.n ? ladeCount(o.laden.n, o.laden.kwh, ladePreisText(o.laden)) : '';
      el('span', '', row, count ? `${k} (${count})` : k);
      el('span', '', row, (v < 0 ? '−' : '+') + fmtCent(Math.abs(v)));
    }
    el('h3', '', left, 'You had 5 Jobs');
    for (const j of o.jobs) jobRow(left, j);
    // die Kanalpunkte-Wette, sofern Mini Adam das Format ausgerufen hat (fivejobs.js): „Ja“ nur mit allen fünf
    const fj = o.fiveJobs;
    if (fj && fj.wette) el('div', 'jobs-wette' + (fj.alle ? ' ja' : ''), left, `🎲 Kanalpunkte-Wette: ${fj.alle ? 'Ja' : 'Nein'} gewinnt`);
    const right = el('div', 'over-col', cols);
    el('h3', '', right, 'Statistik');
    const st = o.stats;
    const line = (k, v) => {
      const row = el('div', 'bd', right);
      el('span', '', row, k);
      el('span', '', row, v);
    };
    line('Navi-Ziele erreicht', fmtNum(st.naviReached));
    // die Zahl der Folgen steht mit der Route des Tages schon groß in deren Kachel (Audit 11 R2, wie die Einnahmen nach
    // der Entscheidung des Besitzers vom 25.11.: keine Zahl doppelt); die Zeile „BrunnenTV · X Folgen mit Herrn
    // Schönnbrun“ im Abspann bleibt (Regel des Besitzers)
    if (st.brunnenTV && !o.route) line('BrunnenTV-Folgen', fmtNum(st.brunnenTV));
    // („höchstes“ mit dem Cent mehr, wenn er das höchste Gebot war – geschrieben wie die Summen der Bieter unter „Danke
    // an“, fmtBetrag: „90 €“, „90,01 €“. Der Eigentümer, 19.12.2026: „Ja, mit Cent“)
    line('Navi-Gebote · höchstes', fmtNum(st.naviChanges) + ' · ' + fmtBetrag(st.topBid));
    // (st.donations zählt jede Art, die Game.donate bucht – wie „Unterstützt“ unter „Danke an“; „Spenden“ heißt in der
    // Abrechnung nur die Chat-Spenden. Der Eigentümer, 19.12.2026: „kannst du gerne machen“, abspann.js)
    line('Unterstützt · Abos · neue VIPs', fmtNum(st.donations) + ' · ' + fmtNum(st.subs) + ' · ' + fmtNum(st.vips));
    line('Haarscharf überholt', fmtNum(st.nearMisses));
    line('Rempler', fmtNum(st.crashes));
    line('Höchstgeschwindigkeit', fmtNum(Math.round(st.maxSpeedKmh)) + ' km/h');
    line('Zuschauer-Spitze', fmtNum(o.peakViewers));
    // die Running Gags (game/gags.js); der Verein steht weder hier noch im Abspann (Eigentümer, 24.11.2026)
    if (o.gags?.mitleid.n) line('Mitleidskäufe', fmtNum(o.gags.mitleid.n) + ' · ' + fmtCent(o.gags.mitleid.sum));
    if (o.gags?.deppen?.n) line('Deppenapostrophe gefunden', `${o.gags.deppen.n} von ${o.gags.deppen.alle}`);
    // (der Hausmeister der Großfamilie: „Sie löschen jetzt alle Frequenzen!“)
    const weg = o.gags?.frequenzen?.n;
    if (weg) line('Gelöschte Frequenzen', weg === 1 ? 'alle' : `alle, ${fmtNum(weg)}-mal`);
    line('Wischer: gezuckt / gewischt', fmtNum(st.twitches) + ' / ' + fmtNum(st.wipes));
    // die Memes aus Wiki, Medien und Podcast (game/memes.js): nur, was es in diesem Stream gab
    const M = o.memes;
    if (M?.zooms) line('Zooms gezählt', fmtNum(M.zooms));
    if (M?.tv) line('Kurz im Fernsehen', M.tv === 1 ? 'einmal' : fmtNum(M.tv) + '-mal');
    if (M?.walte) line('Walte gefunden', M.walte === 1 ? 'einmal' : fmtNum(M.walte) + '-mal');
    // die Kaugummiautomaten (game/kaugummi.js): Ziehungen, davon Scambetrug
    const K = o.kaugummi;
    if (K?.ziehungen) line('Kaugummi gezogen · Scambetrug', fmtNum(K.ziehungen) + ' · ' + fmtNum(K.scam));
    line('Sendezeit', fmtSpan(o.air) + ' (bis ' + o.clock + ' Uhr)');
    const beruf = el('div', 'beruf', right);
    el('div', 'beruf-k', beruf, 'Erlogene Berufsbezeichnung des Tages');
    el('div', 'beruf-v', beruf, 'Mini Adam, ' + o.beruf.job);
    el('div', 'beruf-src', beruf, '(aus dem Stream vom ' + o.beruf.src + ')');
    // die Polaroids des Streams (ui.js polaroid): vom Blitzer, von den gefundenen Schildern (game/schilderjagd.js) und das
    // Selfie vor der Großfamilie (game/lafamila.js)
    const polaroids = (titel, fotos, unter) => {
      if (!fotos?.length) return;
      el('h3', '', right, titel);
      const ph = el('div', 'over-photos', right);
      for (const p of fotos.slice(-3)) {
        const f = el('figure', '', ph);
        const img = el('img', '', f);
        img.src = p.url;
        img.alt = p.alt;
        el('figcaption', '', f, unter(p));
      }
    };
    polaroids('Blitzerfotos', o.photos, (p) => p.kmh + ' km/h');
    polaroids('Beweisfotos', o.beweise, (p) => p.ort);
    polaroids('Selfie', o.selfies, (p) => p.ort);
    const credit = (grid, k, lines, wide) => {
      const c = el('div', wide ? 'crew-row wide' : 'crew-row', grid);
      el('span', 'k', c, k);
      for (const v of lines) el('span', 'v', c, v);
    };
    const crew = el('div', 'crew', card);
    for (const [k, v] of ABSPANN_CREW) credit(crew, k, [v]);
    // die Leute des Streams, mit ausgedachten Berufen, und die BrunnenTV-Folgen der Reise
    const folgen = st.brunnenTV === 1 ? '1 Folge' : fmtNum(st.brunnenTV || 0) + ' Folgen';
    for (const [k, v, wide] of ABSPANN_REISE) if (st.brunnenTV || !v.includes('{folgen}')) credit(crew, k, [fillTemplate(v, { folgen })], wide === 'wide');
    // Trier, 2021 zweimal verfehlt (game/memes.js): Kam Mini Adam diesmal an, steht es hier
    if (o.memes?.trier) credit(crew, 'Trier', ['endlich erreicht 🍷'], true);
    // „Trödel Mini Adam“ (der Eigentümer, 19.12.2026): Rief ihn der Chat in diesem Stream oft genug so (game.js
    // TROEDEL.titel), trägt er den Titel – wie Adam, den die Community Trödeladam nennt
    if (o.troedel?.titel) credit(crew, 'Titel des Tages', [`Trödel Mini Adam · ${fmtNum(o.troedel.n)}-mal vom Chat beim Trödeln erwischt 🐌`], true);
    // der Pokal (data-memes.js POKAL; Adam prämierte 2026 Gäste, die es live in seinen Stream geschafft hatten): für
    // die großen Streamer, die geraidet haben, und für einen kleinen, den mit den meisten Gästen (danach sind die Raids
    // sortiert, game.js supporters), wenn er mindestens CREW.klein.pokal mitbrachte. (Am 23.12.2026 brauchte ein kleiner
    // einen Abend lang genau 150: einer von 740 Raids.) Jeder, der raidete, steht unter „Danke an“
    const raids = o.fans?.raids || [];
    const gross = (gast) => RAIDER.some((w) => w.name === gast.name);
    const kleiner = raids.find((gast) => !gross(gast) && gast.sum >= CREW.klein.pokal);
    for (const gast of raids) if (gross(gast) || gast === kleiner) credit(crew, POKAL.titel, [fillTemplate(POKAL.text, { name: gast.name })], true);
    // eine stille Zeile (Stuttgarter Zeitung, 20.10.2026: mobile Streams seit 2013)
    el('p', 'seit2013', card, SEIT_2013);
    // Wie im echten Abspann danach die Unterstützenden, alle mit Namen, je Art (src/ui/abspann.js); eine eigene Zeile
    // „Größte Spende“ gibt es nicht mehr (Besitzer, 25.11.: „Den Punkt sollte es auch gar nicht mehr geben“), die Spender
    // stehen nach ihrer Summe sortiert unter „Spenden“
    // jeder, der gespendet, geboten, Abos verschenkt hat, neu VIP wurde oder geraidet hat – die Karte scrollt, so weit es
    // nötig ist
    const F = o.fans;
    const groups = thanksGroups(F);
    if (groups.length) {
      const thanks = el('div', 'crew thanks', card);
      el('h3', '', thanks, 'Danke an');
      for (const g of groups) {
        const box = el('div', 'crew-row wide thanks-group', thanks);
        box.dataset.group = g.id;
        const k = el('span', 'k', box, g.title);
        el('span', 'thanks-sum', k, ' · ' + g.sub);
        const names = el('ul', 'thanks-names', box);
        for (const x of g.names) {
          const li = el('li', '', names, nameBreak(x.name));
          if (x.what) el('span', 'thanks-what', li, ' ' + x.what);
        }
      }
    }
    // ganz am Ende, allein und leise
    el('p', 'gedenken', card, GEDENKEN);
  }

  /**
   * Abspann der Reise: die Karte mit dem gefahrenen Weg, Start, Folgen und Ladestopps (src/ui/routemap.js), daneben
   * die Zahl der Folgen und der Ladestopps (Strecke und Einnahmen stehen groß oben). Gezeichnet wird, sobald die Karte
   * ihre Größe hat, und neu, wenn sie sich ändert (Handy gedreht).
   */
  routeBlock(card, o) {
    const R = o.route;
    const box = el('section', 'over-route', card);
    el('h3', '', box, 'Route des Tages');
    const row = el('div', 'route-row', box);
    const left = el('div', 'route-left', row);
    const wrap = el('div', 'route-map-wrap', left);
    const canvas = el('canvas', 'route-map', wrap);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Karte der gefahrenen Route');
    this.episodesBlock(left, o);
    const legend = el('div', 'route-legend', left);
    const lg = (cls, mark, text) => {
      const e = el('span', 'lg', legend);
      el('i', 'lg-' + cls, e, mark);
      e.append(text);
    };
    lg('start', '', places[R.home] ? 'Start ' + places[R.home].name : 'Start');
    lg('tv', '1', 'BrunnenTV-Folge');
    lg('park', '', 'Ladestopp');
    const tv = R.marks.filter((m) => m.type === 'brunnen');
    const stops = R.marks.filter((m) => m.type === 'laden').length;
    const towns = new Set(tv.map((m) => m.place)).size;
    const tot = el('div', 'route-totals', row);
    const item = (icon, v, k) => {
      const r = el('div', 'rt', tot);
      el('span', 'rt-i', r, icon);
      el('span', 'rt-v', r, v);
      el('span', 'rt-k', r, k);
    };
    // Besitzer, 25.11.: Die Einnahmen stehen schon groß oben auf der Karte, eine zweite Kachel dafür entfällt. „Brunnen
    // besucht“ und „BrunnenTV-Folgen“ zeigten fast immer dieselbe Zahl (jede Folge spielt an einem Brunnen) – eine Kachel;
    // nur wenn ein Brunnen zwei Folgen bekam, sagt sie, an wie vielen Brunnen es waren. Ebenso die Strecke (Audit 11 R2):
    // R.km ist der Kilometerzähler, der schon groß oben steht – keine Kachel „gefahren“
    const folgen = tv.length === 1 ? 'BrunnenTV-Folge' : 'BrunnenTV-Folgen';
    item('📺', fmtNum(tv.length), towns < tv.length ? `${folgen} an ${fmtNum(towns)} Brunnen` : folgen);
    item('🔌', fmtNum(stops), stops === 1 ? 'Ladestopp' : 'Ladestopps');
    const draw = () => {
      const w = Math.round(wrap.clientWidth);
      const h = Math.round(wrap.clientHeight);
      if (w < 20 || h < 20 || (canvas.dataset.size === w + 'x' + h)) return;
      canvas.dataset.size = w + 'x' + h;
      this.routeMarks = drawRouteMap(canvas, R, w, h, Math.min(2, window.devicePixelRatio || 1));
    };
    this.routeObs = new ResizeObserver(draw);
    this.routeObs.observe(wrap);
  }

  /**
   * Abspann der Reise: die Folgen dieses Streams als Bilderleiste – je Folge ihr Standbild (o.pics: Nummer → Bild,
   * save.js loadPictures) oder die gezeichnete Karte ihres Brunnens (fountaincard.js) mit der Nummer des Stopps, darunter Ort und Brunnen,
   * Folgen an einem Brunnen unterwegs tragen „unterwegs“.
   */
  episodesBlock(card, o) {
    const eps = o.route.marks.filter((m) => m.type === 'brunnen' && places[m.place]);
    if (!eps.length) return;
    const box = el('section', 'over-eps', card);
    box.setAttribute('aria-label', 'Folgen dieses Streams');
    const grid = el('div', 'eps-grid', box);
    for (const m of eps) {
      const p = places[m.place];
      const fig = el('figure', 'eps-tile', grid);
      const pic = o.pics && o.pics.get(m.n);
      const frame = el('div', 'eps-pic', fig);
      if (pic) {
        const img = el('img', '', frame);
        img.alt = `BrunnenTV Folge ${m.n} ${vorOrt('in', p.name)}`;
        img.decoding = 'async';
        img.loading = 'lazy';
        img.src = pic;
      } else {
        this.routeCards ??= new FountainCards();
        this.routeCards.append(frame, { kind: goalKind(p), place: p.name, n: m.n, plain: true });
      }
      el('span', 'eps-n', frame, fmtNum(m.n)).setAttribute('aria-hidden', 'true');
      const cap = el('figcaption', '', fig);
      if (m.way) el('span', 'eps-way', cap, 'unterwegs');
      el('span', 'eps-place', cap, p.name);
      el('span', 'eps-kind', cap, fountainName(p));
    }
  }

  /**
   * Abspann der Reise: die Einschaltquote – wie viele zugeschaut haben, über die ganze Sendezeit (ui/quotechart.js),
   * im Stil der Route darüber. Neu gezeichnet, wenn sich die Größe ändert.
   */
  quoteBlock(card, q) {
    const box = el('section', 'over-route over-quote', card);
    const head = el('h3', '', box, 'Einschaltquote');
    // die Zahlen „laut Glotzometer“ (GAGS.tracker: die ausgedachte Statistikseite, die der Chat zitiert)
    el('span', 'quote-src', head, ' · Quelle: ' + GAGS.tracker.seite);
    const wrap = el('div', 'route-map-wrap quote-wrap', box);
    const canvas = el('canvas', 'route-map', wrap);
    canvas.setAttribute('role', 'img');
    let peak = 0;
    for (const v of q.v) peak = Math.max(peak, v);
    canvas.setAttribute('aria-label', `Zuschauer im Lauf des Streams, Spitze ${fmtNum(peak)}`);
    const legend = el('div', 'route-legend', box);
    const e = el('span', 'lg', legend);
    el('i', 'lg-quote', e, '');
    e.append('Zuschauer im Lauf des Streams');
    if (q.tv.length) {
      const f = el('span', 'lg', legend);
      el('i', 'lg-tv', f, '1');
      f.append('BrunnenTV-Folge');
    }
    const draw = () => {
      const w = Math.round(wrap.clientWidth);
      const h = Math.round(wrap.clientHeight);
      if (w < 20 || h < 20 || canvas.dataset.size === w + 'x' + h) return;
      canvas.dataset.size = w + 'x' + h;
      drawQuote(canvas, q, w, h, Math.min(2, window.devicePixelRatio || 1));
    };
    this.quoteObs = new ResizeObserver(draw);
    this.quoteObs.observe(wrap);
  }

  render_shop(s, d) {
    s.textContent = '';
    const card = el('div', 'card shop-card', s);
    const head = el('div', 'shop-head', card);
    el('h2', '', head, '🛒 Shop');
    el('div', 'wallet' + (kontoMinus(d.wallet) ? ' minus' : ''), head, '💶 ' + fmtKonto(d.wallet));
    el('p', 'sub', card, 'Upgrades für den schwarzen Model 3 Long Range AWD. Bezahlt wird mit den Stream-Einnahmen: Spenden, Abos, Navi-Gebote.');
    if (d.refund) el('p', 'refund-note', card, MEGAFON_ERSTATTET(fmtEuro(d.refund)));
    // im Minus ist der Shop zu: der Grund oben, jeder Kauf-Knopf gesperrt (Spielen und Laden gehen weiter)
    const locked = shopLocked(d.wallet);
    if (locked) el('p', 'shop-lock', card, SHOP_LOCK);
    const grid = el('div', 'shop-grid', card);
    // die Sammlung (data-sammlung.js) steht unter den Upgrades in der Vitrine: mit Bild, Herkunft und Zähler
    const items = SHOP.filter((it) => !it.sammel);
    const sammel = SHOP.filter((it) => it.sammel);
    let vitrine = null;
    if (sammel.length) {
      const head2 = el('div', 'shop-head vitrine-head', card);
      el('h2', '', head2, SAMMLUNG_TEXT.title);
      el('div', 'vitrine-count', head2, SAMMLUNG_TEXT.have(sammel.filter((it) => d.upgrades[it.id]).length, sammel.length));
      el('p', 'sub', card, SAMMLUNG_TEXT.sub);
      vitrine = el('div', 'shop-grid vitrine', card);
    }
    for (const it of [...items, ...sammel]) {
      const max = UPGRADE_LIMITS[it.id];
      // (höchstens die letzte Stufe: Kaufen zwei Tabs sie zugleich, steht eine mehr im Spielstand – tools/PRUEFEN.md,
      // Grenze der Zeile „Ein Tab schreibt über einen Stand, den er noch nicht kennt“; die Texte der Stufen enden bei
      // max, darüber stand „Höchstgeschwindigkeit undefined km/h“ – Audit 11 R7-M2)
      const lvl = Math.min(d.upgrades[it.id] || 0, max);
      const c = el('div', 'shop-item' + (it.sammel ? ' sammel' : '') + (lvl >= max ? ' maxed' : ''), it.sammel ? vitrine : grid);
      if (it.sammel) {
        const pic = el('canvas', 'sammel-bild', c);
        pic.setAttribute('role', 'img');
        pic.setAttribute('aria-label', it.name);
        drawSammel(pic, it.id, lvl >= max);
      }
      const top = el('div', 'shop-top', c);
      el('span', 'shop-icon', top, it.icon);
      const t = el('div', 'shop-title', top);
      el('div', 'shop-name', t, it.name);
      el('div', 'shop-cat', t, it.cat);
      // (ein Sammelstück gibt es nur einmal: keine Stufen)
      if (!it.sammel) {
        const pips = el('div', 'pips', c);
        for (let i = 0; i < max; i++) el('span', 'pip' + (i < lvl ? ' on' : ''), pips);
      }
      el('p', 'shop-desc', c, it.desc.replace(/(\d) €/g, '$1\u00a0€')); // („15“ und „€“ standen in zwei Zeilen, #680)
      const eff = el('div', 'shop-eff', c);
      // (ein Sammelstück: nur seine Herkunft)
      if (it.sammel) el('div', lvl > 0 ? 'now' : 'next', eff, it.effect(1));
      else {
        if (lvl > 0) el('div', 'now', eff, 'Aktuell: ' + it.effect(lvl));
        if (lvl < max) el('div', 'next', eff, (lvl > 0 ? 'Nächste Stufe: ' : 'Bringt: ') + it.effect(lvl + 1));
      }
      if (lvl < max) {
        const price = shopPrice(it, lvl);
        // mit Rabattcode (die Plüschbrause: Code ADAM): der Code, daneben der alte Preis durchgestrichen
        if (it.code) {
          const code = el('div', 'shop-code', c);
          el('span', 'shop-code-tag', code, `Code ${it.code.name} −${it.code.off}\u00a0%`);
          el('s', '', code, fmtEuro(it.prices[lvl]));
        }
        const ok = canBuy(d.wallet, price);
        // reicht das Guthaben nicht, steht da, wie viel noch fehlt; im Minus nur der Preis mit dem Schloss
        const label = ok ? 'Kaufen · ' + fmtEuro(price) : locked ? '🔒 Gesperrt · ' + fmtEuro(price) : fmtEuro(price) + ' · fehlt noch ' + fmtCent(price - d.wallet);
        const b = button(c, label, 'buy', ok ? 'buy' : 'buy poor');
        nenne(b, it.name);
        b.dataset.id = it.id;
        b.dataset.stufe = lvl;
        if (!ok) b.disabled = true;
      } else el('div', 'maxed-tag', c, it.sammel ? SAMMLUNG_TEXT.owned : 'Ausgebaut ✔');
    }
    const menu = el('div', 'menu row', card);
    button(menu, '← Zurück', 'back', 'back primary');
  }

  render_controls(s) {
    s.textContent = '';
    const card = el('div', 'card', s);
    el('h2', '', card, '🎮 Steuerung');
    // jede Zeile aus den echten Belegungen (src/ui/controls.js): Tasten und Knöpfe als Kappen, gleichwertige mit „oder“
    const tbl = el('div', 'controls-grid', card);
    const head = el('div', 'crow head', tbl);
    for (const h of ['Aktion', 'Tastatur', 'Gamepad', 'Touch']) el('span', '', head, h);
    for (const r of controlRows(driveSettings(this.h.dataFor('settings')))) {
      const row = el('div', 'crow', tbl);
      const act = el('span', 'c-act', row);
      el('span', 'c-name', act, r.text);
      if (r.note) el('span', 'c-note', act, r.note);
      for (const [dev, list] of [['Tastatur', r.keys], ['Gamepad', r.pad], ['Touch', r.touch]]) {
        const c = el('span', 'c-in', row);
        c.dataset.dev = dev;
        if (!list.length) el('span', 'c-none', c, '–');
        list.forEach((k, i) => {
          if (i) el('span', 'c-or', c, 'oder');
          // Tasten und Knöpfe als Kappe, Beschreibungen („jede Taste“, „aufs Bild tippen“) als Text
          if (/^[a-zäöü]/.test(k)) el('span', 'c-say', c, k);
          else el('kbd', 'ckey', c, k);
        });
      }
    }
    const tips = el('div', 'tips', card);
    el('h3', '', tips, 'Tipps');
    const aktion = (knopf) => `„${keysOf('aktion')[0]}“ (am Gamepad ${padOf('aktion')[0]}, auf dem Handy „${AKTIONEN[knopf].label}“)`;
    for (const t of [
      'Geld gibt es nur vom Publikum: Spenden, Abos, Navi-Gebote. Fürs Fahren selbst zahlt niemand – aber wer flott, knapp und sauber fährt, hat einen gut gelaunten Chat, und der gibt gern.',
      'Wenn OMI sagt „Die linke Fahrspur ist freigeschaltet.“ (oder es am Rand steht), hat jemand dafür gespendet: Eine Minute lang darfst du ganz links fahren. Nutzt du sie, freut sich der Chat. Danach gilt wieder das Rechtsfahrgebot, sonst kommt die Polizei Gifhorn.',
      'Das Navi-Ziel ist ein echter Ort – jeder Bieter legt mindestens einen Zehner drauf und schickt dich woandershin. Stehst du am Brunnen des Ziels, bevor wieder jemand überbietet, läuft dort eine Folge BrunnenTV. Dort rechnet auch die Werkstatt die Rempler der Runde ab, und je zügiger du von Ziel zu Ziel kommst, desto zufriedener ist der Chat – und desto lieber gibt er.',
      'Die Ausfahrt kündigt das Navi an: Halte dich ab dem 1000-m-Schild rechts und nimm den Streifen, der abgeht. Wer vorbeifährt, bekommt einfach eine neue Route.',
      'Blitzer kündigt niemand an. Wer vorher gewarnt werden will, kauft im Shop den Radarwarner.',
      'Das Sprachstudio (🎧) sagt dir ab und zu ins Ohr, wie der Chat gerade drauf ist.',
      `Halte neben einem Brunnen auf dem Weg und drücke ${aktion('brunnen')}. Am Brunnen des Navi-Ziels beginnt die Folge von selbst.`,
      `Neben einer Ladesäule oder Bucht startest du mit ${aktion('laden')} den Ladevorgang. Bei niedrigem Akku bietet dieselbe Taste unterwegs „${AKTIONEN.ladestopp.label}“ an. Mit „${keysOf('ladestopp')[0]}“ oder ${padOf('ladestopp')[0]} geht das auch bei vollem Akku. Koriander liegt trotzdem auf der Straße.`,
      `Hinter dem Brunnenplatz im Ort ist eine Parklücke frei. Halte daneben und drücke ${aktion('einparken')}: Mini Adam macht dort einen Mitleidskauf. Danach parkt der Wagen selbst aus.`,
      `Am Kaugummiautomaten startest du mit ${aktion('kaugummi')} die Runde. Tippe auf Ja oder Nein (links oder rechts, A oder D, am Gamepad mit dem Steuerkreuz). Der Chat wettet mit Kanalpunkten. Jeder Zug kostet eine Münze. Die Aktionstaste oder ein Tipp ins Bild beschleunigt nur das Kurbeln.`,
      'Wer gut fährt, bekommt Regen, bei Frost Schnee – dann wird der Chat erst richtig wach. Der automatische Wischer ist allerdings noch in der Beta.',
      `In den ersten Minuten erklären kurze Tipps am Bildrand, was gerade dran ist – jeder kommt nur einmal. ${keysOf('confirm')[0]} (am Gamepad ${padOf('confirm')[0]}) oder ✕ schaltet sie ab.`,
    ]) el('p', '', tips, '• ' + t);
    const menu = el('div', 'menu row', card);
    button(menu, '← Zurück', 'back', 'primary');
  }

  render_settings(s, d) {
    s.textContent = '';
    const card = el('div', 'card settings-card', s);
    el('h2', '', card, '⚙️ Einstellungen');
    const list = el('div', 'settings-list', card);
    const werte = { ...d, ...driveSettings(d), facecam: d.facecam !== false };
    const row = (label, text) => {
      const r = el('div', 'set-row', list);
      el('span', 'set-label', r, label);
      if (text) el('div', 'set-note', r, text);
      return r;
    };
    // Ein Knopf je Wert, immer von links nach rechts. Auch „Aus“ ist eine sichtbare Wahl.
    const choice = (key, label, options, text) => {
      const seg = el('div', 'set-choice', row(label, text));
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', label);
      for (const [v, name] of options) {
        const aktiv = werte[key] === v;
        const b = button(seg, name, typeof v === 'boolean' ? 'toggle' : 'choice', aktiv ? 'on' : 'off');
        b.dataset.key = key;
        b.dataset.value = String(v);
        b.setAttribute('aria-pressed', String(aktiv));
        nenne(b, label);
      }
    };
    const toggle = (key, label, text) => choice(key, label, [[false, 'Aus'], [true, 'Ein']], text);
    const slider = (key, label, text) => {
      const feld = el('div', 'set-meter', row(label, text));
      const range = el('input', 'range', feld);
      range.type = 'range';
      range.min = '0';
      range.max = '1';
      range.step = '0.05';
      range.value = String(werte[key]);
      range.dataset.key = key;
      nenne(range, label);
      const zahl = el('span', 'set-value', feld);
      zahl.setAttribute('aria-hidden', 'true');
      const zeige = () => {
        zahl.textContent = Math.round(Number(range.value) * 100) + ' %';
        range.setAttribute('aria-valuetext', zahl.textContent);
      };
      zeige();
      // Auf dem Handy verschiebt schon das Aufsetzen den Regler. Erst beim Abheben steht fest,
      // ob es ein Tipp/Ziehen war oder der Browser die Liste gerollt hat (pointercancel).
      let finger = null;
      range.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' && e.isPrimary) finger = { id: e.pointerId, vor: range.value };
      });
      range.addEventListener('pointercancel', (e) => {
        if (!finger || e.pointerId !== finger.id) return;
        range.value = finger.vor;
        finger = null;
        zeige();
      });
      range.addEventListener('pointerup', (e) => {
        if (!finger || e.pointerId !== finger.id) return;
        const vor = finger.vor;
        finger = null;
        if (vor !== range.value) this.h.setting(key, parseFloat(range.value));
      });
      range.addEventListener('input', () => {
        zeige();
        if (!finger) this.h.setting(key, parseFloat(range.value));
      });
    };
    el('h3', 'set-head', list, 'Ton & Radio');
    toggle('sound', 'Geräusche');
    toggle('speech', 'Sprachausgabe', d.speechSupported ? 'OMI, Sprachstudio und Durchsagen' : 'Dieser Browser hat keine deutsche Stimme. Du siehst nur die Untertitel.');
    slider('volume', '🎚️ Lautstärke gesamt');
    slider('radioVolume', '📻 Radio');
    slider('speechVolume', '🗣️ Sprache');
    slider('effectsVolume', '🔊 Effekte');
    el('h3', 'set-head', list, 'Bild & Stream');
    toggle('chat', 'Live-Chat');
    toggle('facecam', 'Facecam', 'Mini Adam im Bild');
    choice('quality', 'Grafik', [['niedrig', 'Niedrig'], ['mittel', 'Mittel'], ['hoch', 'Hoch'], ['auto', 'Auto']], 'Auto passt die Grafik an dein Gerät an.');
    const inPause = this.stack?.some((x) => x.name === 'pause');
    const hinweis = 'Feste und Weihnachtsmärkte gibt es nur bei „Nach dem Datum“.';
    const abWann = 'Die Wahl gilt ab dem nächsten Stream.';
    const jahr = row(JAHRESWAHL.label, inPause ? abWann + ' ' + hinweis : hinweis);
    const zeit = row(ZEITWAHL.label, inPause ? abWann : 'Um wie viel Uhr soll der Stream beginnen?');
    this.listen = [
      auswahlliste(jahr, JAHRESWAHL, d.jahreszeit, (wert) => this.h.setting('jahreszeit', wert)),
      auswahlliste(zeit, ZEITWAHL, d.startzeit ?? START_MINUTEN, (wert) => this.h.setting('startzeit', wert)),
    ];
    el('h3', 'set-head', list, 'Fahren');
    renderDriveSettings({ slider, choice, toggle });
    const rr = row('Spielstand');
    button(rr, 'Spielstand zurücksetzen', 'reset', 'off');
    const menu = el('div', 'menu row', card);
    button(menu, '← Zurück', 'back', 'primary');
  }

  render_album(s, d) {
    renderAlbum(s, d);
  }

  render_karte(s, d) {
    (this.mapScreen || (this.mapScreen = new MapScreen())).mount(s, d);
  }

  render_about(s) {
    s.textContent = '';
    const card = el('div', 'card about-card', s);
    el('h2', '', card, 'ℹ️ Über das Spiel');
    const p = (t) => el('p', '', card, t);
    const ext = (parent, text, href) => {
      const a = el('a', 'link', parent, text);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      return a;
    };
    p(`„${GAME_NAME}“ ist ein liebevolles, nicht-kommerzielles Fan-Spiel rund um SkylineTV LIVE. Mini Adam – der Plüsch-Adam mit Kappe, Bart und LIVE-Shirt – fährt den schwarzen Tesla Model 3 Long Range AWD mit 75-kWh-Akku vom Supercharger in Erlensee (und jeden weiteren Stream von einem anderen Ort) über echte Autobahnen, Landstraßen und Ortsdurchfahrten, während der Chat das Navi fernsteuert.`);
    ext(p(ADAMS_IDEE.t + ' '), ADAMS_IDEE.link, 'https://youtu.be/' + ADAMS_IDEE.q);
    p('Jedes Navi-Ziel ist der Hauptbrunnen eines echten Orts, und jedes Gebot legt mindestens einen Zehner drauf, bis der Zuschlag fällt: spätestens 5 km vor der Ankunft oder mit der Ausfahrt zum Ziel. Am Brunnen kurbelt Mini Adam das Fenster herunter und macht mit dem Megafon BrunnenTV aus dem Auto – jede Folge kommt ins Album. Geladen wird in den Ladeparks an Ausfahrten und Rasthöfen und an der Ladesäule jedes Orts.');
    p('Fast alle Witze stammen aus dem SkylineTV LIVE Wiki, den Videos des Kanals und dem Podcast: die freigeschaltete linke Spur, das Navi-Bieten, BrunnenTV mit Herrn Schönnbrun, Elsa, die Polizei Gifhorn, Meister Pünktlich (kommt gleich), Walte, die Farbe der Bank, Rahmen aus dem Live-Bereich, Sprachdurchsagen von Fräulein Kassandra und Brüll-William, das Sprachstudio in Mini Adams Ohr, Bananensaft statt Koriander, „You had 5 Jobs“ und die erlogenen Berufsbezeichnungen im Abspann.');
    p('Geld gibt es wie im echten Stream nur vom Publikum: Spenden, Ortsspenden, Abos, VIPs und Navi-Gebote. Wie der Chat gerade gelaunt ist, steht nirgends – das Sprachstudio sagt es Mini Adam ins Ohr.');
    // (Code-Audit 11, Befund D2: hier stand „… ohne Bilder- oder Tondateien“, ausgeliefert werden aber MP3-Dateien;
    // welche, sagt die Liste MEDIA unter „Bilder, Musik und Töne“, die tools/auslieferung-test.mjs gegen docs/ prüft)
    p('OMI ist der Boardcomputer auf dem Armaturenbrett. Fast alle Grafiken, die Stimmen und die meisten Geräusche entstehen direkt im Browser; welche Bild- und Tondateien dazukommen, steht unten unter „Bilder, Musik und Töne“.');
    ext(card, 'SkylineTV LIVE Wiki öffnen', 'https://skylinetv.live/wiki/index.php?title=Hauptseite');
    // die Lizenz des Spiels selbst (src/ui/nachweise.js, LICENSE.md)
    const lizenz = el('div', 'credits', card);
    el('h3', '', lizenz, 'Lizenz');
    ext(el('p', '', lizenz, SPIEL_LIZENZ.text), SPIEL_LIZENZ.name, SPIEL_LIZENZ.url);
    // Kartendaten: Quelle, Lizenz und was angepasst wurde (src/map/credits.js); die Hinweise der Höhenquellen stehen
    // im Wortlaut dahinter – aufgeklappt mit einem Knopf, damit die Karte kurz bleibt
    const credits = el('div', 'credits', card);
    /** Der Wortlaut einer Lizenz hinter einem Knopf (l: name und licenseText). */
    const wortlaut = (in_, l) => {
      const lic = button(in_, `▸ Lizenztext von ${l.name}`, 'credits', 'credit-more');
      lic.setAttribute('aria-expanded', 'false');
      const text = el('div', 'credit-notices hidden', in_);
      text.lang = 'en';
      for (const t of l.licenseText) el('p', '', text, t);
    };
    el('h3', '', credits, 'Kartendaten');
    for (const q of MAP_SOURCES) {
      const row = el('p', '', credits, q.what + ': ');
      if (q.url) ext(row, q.name, q.url);
      else row.append(q.name);
      if (q.by) row.append(` (${q.by})`);
      if (q.license) {
        row.append(q.licenseUrl ? ', Lizenz ' : ` (${q.license})`);
        if (q.licenseUrl) ext(row, q.license, q.licenseUrl);
      }
      if (q.changed) row.append(' · ' + q.changed);
      if (q.licenseText) wortlaut(credits, q);
    }
    const more = button(credits, '▸ Hinweise der Höhendaten', 'credits', 'credit-more');
    more.setAttribute('aria-expanded', 'false');
    const notices = el('ul', 'credit-notices hidden', credits);
    notices.lang = 'en';
    for (const n of TERRAIN_NOTICES) el('li', '', notices, n.text);
    // Ton- und Bilddateien in docs/ und von wem sie sind (src/ui/nachweise.js; Code-Audit 11, D2)
    const media = el('div', 'credits', card);
    el('h3', '', media, 'Bilder, Musik und Töne');
    for (const m of MEDIA) el('p', '', media, `${m.what}: ${m.by}`);
    // Programmbibliotheken im Spiel, mit Copyright und Lizenztext im Wortlaut (src/ui/nachweise.js; Code-Audit 11, D1)
    const libs = el('div', 'credits', card);
    el('h3', '', libs, 'Programmbibliotheken');
    for (const l of LIBRARIES) {
      const row = el('p', '', libs);
      ext(row, l.name, l.url);
      row.append(` (${l.by}), ${l.license}`);
      wortlaut(libs, l);
    }
    const mem = el('div', 'tribute', card);
    el('span', 'heart', mem, '🖤');
    el('span', '', mem, 'In Erinnerung an Adam Wolke – danke für die Live-Eskalationen.');
    const menu = el('div', 'menu row', card);
    button(menu, '← Zurück', 'back', 'primary');
  }
}
