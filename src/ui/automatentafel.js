// Automaten-TV. Die Mischung hinter Glas ist vor der Wette sichtbar. Was in welcher
// Reihenfolge herauskommt, kennt nur das Spiel. Ein Platz in der Schale = eine Münze.
import { keyName } from './controls.js';
import { KG } from '../game/kaugummi.js';
import { mischeKugeln, VORRAT } from '../game/kaugummivorrat.js';
import { BALL, FARBE, KAMMER } from '../world/xxl/kaugummi.js';
import { gum, capsule } from '../models/kugelbild.js';
import { fmtCent, fmtEuro, mulberry32, clamp } from '../util.js';

// Derselbe Aufbau wie im bunten Fenster des 3D-Automaten, hier quer angeordnet.
const KUGELN = mischeKugeln(mulberry32(31));

const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent.appendChild(e);
  return e;
};

function fenster(ctx, w, h, frage) {
  // Am defekten Ausgabeschacht rechts in Alsfeld liegt Glibber hinter Glas.
  const spalten = w > 3.5 * h ? 15 : w > 2.3 * h ? 12 : w > 1.15 * h ? 9 : 7;
  const reihen = Math.ceil(KUGELN.length / spalten);
  const a = Math.min(w / (spalten + 0.6), h / (reihen * 0.89 + 0.26));
  const rnd = mulberry32(34);
  const glibber = Object.keys(KAMMER.glibber.farben);
  for (const [i, f] of KUGELN.entries()) {
    const j = Math.floor(i / spalten);
    const n = Math.min(spalten, KUGELN.length - j * spalten);
    const x = w / 2 + a * ((i % spalten) - (n - 1) / 2 + (j % 2 - 0.5) * 0.46);
    const y = h / 2 + a * 0.89 * ((reihen - 1) / 2 - j);
    if (frage.kaputt) capsule(ctx, x, y, a * 0.485, BALL[glibber[i % glibber.length]], 'hand', rnd);
    else gum(ctx, x, y, a * 0.485, BALL[f]);
  }
}

/** Bis zu zehn Plätze je Reihe. Das Gold am Rand kennzeichnet einen Treffer, ein Strich den Leerzug. */
function schale(ctx, b, h, T) {
  const n = T.w.n;
  const reihen = n > 10 || (n > 5 && b < h * 2.2) ? 2 : 1;
  const spalten = Math.ceil(n / reihen);
  const a = Math.min(80, b / spalten, h / (reihen + 0.24));
  const r = a * 0.42;
  for (let i = 0; i < n; i++) {
    const x = b / 2 + ((i % spalten) - (spalten - 1) / 2) * a;
    const y = h / 2 + (Math.floor(i / spalten) - (reihen - 1) / 2) * a;
    const c = T.schale[i];
    const faellt = T.faellt?.i === i + 1;
    ctx.fillStyle = '#160f1c';
    ctx.strokeStyle = c?.gut ? '#ffd465' : faellt ? '#fff2de' : '#89545a';
    ctx.lineWidth = c?.gut ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!c || c.scam) {
      ctx.fillStyle = c ? '#ffb28e' : '#cda9aa';
      ctx.font = 'bold ' + Math.round(Math.max(10, r * 0.77)) + 'px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c ? '–' : i + 1, x, y);
    }
    const zug = c || (faellt ? T.faellt : null);
    if (!zug) continue;
    const u = clamp((T.t - zug.t0) / zug.dur, 0, 1);
    const weg = (1 - u * u) * (y + r);
    for (const [k, f] of zug.farben.entries()) {
      const dx = zug.doppelt ? (k - 0.5) * 0.93 * r : 0;
      gum(ctx, x + dx - weg * 0.22, y - weg - dx * 0.48, (zug.doppelt ? 0.474 : 0.87) * r, BALL[f]);
    }
  }
}

function ergebnis(T) {
  const chat = T.chatRichtig ? 'Chat richtig' : 'Chat daneben';
  if (!T.tipp) return 'Ohne Tipp · ' + chat;
  return (T.geschafft ? 'Du gewinnst ' + fmtEuro(T.stake) : 'Du verlierst') + ' · ' + chat;
}

export class AutomatenTafel {
  constructor(hud) {
    this.hud = hud;
    this.el = el('section', 'kg-tafel hidden', hud);
    const kopf = el('div', 'kg-kopf', this.el);
    this.was = el('span', 'kg-was', kopf);
    this.preis = el('span', 'kg-preis', kopf);
    this.frage = el('div', 'kg-frage', this.el);
    this.kugel = el('i', 'kg-probe', this.frage);
    this.ziel = el('div', 'kg-ziel', this.frage);
    this.bild = el('div', 'kg-bild', this.el);
    this.flaeche = el('canvas', '', this.bild);
    this.regel = el('div', 'kg-regel', this.el);
    this.wahl = el('div', 'kg-wahl', this.el);
    this.knopf = {};
    for (const seite of ['ja', 'nein']) {
      const b = el('button', 'kg-' + seite, this.wahl);
      b.type = 'button';
      this.knopf[seite] = { b, name: el('b', '', b), geld: el('strong', '', b), chat: el('small', '', b) };
      b.addEventListener('click', () => {
        if (this.T?.phase === 'angebot') this.onTipp?.(seite);
      });
    }
    this.text = el('div', 'kg-text', this.el);
    this.stand = el('b', '', this.text);
    this.wette = el('span', '', this.text);
    this.los = el('div', 'kg-los', this.el);
    this.balken = el('i', '', this.los);
    this.losText = el('span', '', this.los);
    this.T = null;
    this.el.addEventListener('pointerdown', (e) => {
      if (this.T?.phase !== 'ziehen' || e.button !== 0) return;
      e.preventDefault();
      this.onDruck?.();
    });
    this.neu = true;
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => (this.neu = true)).observe(this.bild);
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
    if (T.faellt !== alt?.faellt || T.phase !== alt?.phase || T.w !== alt?.w || T.n !== alt?.n || T.device !== alt?.device) {
      this.texte(T);
      this.neu = true;
    }
    const wahl = T.phase === 'angebot';
    const rest = T.rest === null ? 1 : T.rest / KG.angebot;
    if (wahl) {
      this.balken.style.transform = 'scaleX(' + rest + ')';
      if (T.rest !== null && (this.neu || Math.ceil(T.rest) !== Math.ceil(alt?.rest || 0))) this.losText.textContent = 'Noch ' + Math.ceil(T.rest) + ' s zum Tippen';
    }
    if (!this.neu && !(T.faellt || alt?.faellt)) return;
    const canvas = this.flaeche;
    if (this.neu) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.b = canvas.clientWidth;
      this.h = canvas.clientHeight;
      if (!this.b || !this.h) return;
      canvas.width = Math.round(this.b * dpr);
      canvas.height = Math.round(this.h * dpr);
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      this.neu = false;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, this.b, this.h);
    if (wahl) fenster(ctx, this.b, this.h, T.w);
    else schale(ctx, this.b, this.h, T);
  }

  texte(T) {
    const { w, phase, device } = T;
    const wahl = phase === 'angebot', ende = phase === 'fertig';
    this.el.className = 'kg-tafel ' + phase + (T.geschafft ? ' gut' : '');
    this.was.textContent = w.original ? 'Original aus Dillich · 24.03.2022' : w.kaputt ? 'Automaten-TV · Alsfeld' : 'Automaten-TV';
    this.preis.textContent = wahl ? Math.round(KAMMER[w.kammer].preis * 100) + ' ct / Zug' : fmtCent(T.kosten);
    this.ziel.textContent = ende ? T.bilanz : w.frage;
    this.kugel.hidden = !w.farbe;
    if (w.farbe) this.kugel.style.setProperty('--kugel', BALL[w.farbe]);
    this.regel.textContent = wahl
      ? w.farbe ? VORRAT[w.farbe] + ' von 45 Kugeln sind ' + FARBE[w.farbe] : w.kaputt ? 'Rechte Säule · Glibber' : 'Scambetrug = Münze weg, Fach leer'
      : 'Zug ' + Math.max(1, T.faellt?.i ?? T.n) + ' von ' + w.n + (w.farbe ? ' · Treffer ' + T.hat + ' / ' + w.soll : '');
    if (wahl) {
      for (const [seite, a] of Object.entries(this.knopf)) {
        const ja = seite === 'ja';
        a.name.textContent = (device === 'touch' ? '' : (ja ? '← ' : '→ ')) + (ja ? 'Ja' : 'Nein');
        a.geld.textContent = '+' + fmtEuro(w[seite]);
        a.chat.textContent = (ja ? T.glaubt : 100 - T.glaubt) + ' % vom Chat';
      }
      this.losText.textContent = device === 'touch' ? 'Tippe auf Ja oder Nein' : device === 'gamepad' ? 'Steuerkreuz links oder rechts' : 'Links oder rechts · ' + keyName('KeyA') + ' / ' + keyName('KeyD');
      return;
    }
    this.stand.textContent = ende ? ergebnis(T) : T.tipp ? 'Dein Tipp · ' + (T.tipp === 'ja' ? 'Ja' : 'Nein') : 'Nur der Chat wettet';
    this.wette.textContent = ende
      ? T.tipp ? T.name + (T.geschafft ? ' spendet ' + fmtEuro(T.stake) : ' gewinnt die Wette') : 'Kanalpunkte für ' + (T.ergebnis === 'ja' ? 'Ja' : 'Nein')
      : T.schale.at(-1)?.scam ? 'Scambetrug! Das Fach bleibt leer.' : T.schale.at(-1)?.doppelt ? 'Zwei für eine Münze!' : 'Der Chat sagt zu ' + T.glaubt + ' % Ja';
    this.losText.textContent = ende ? (T.ergebnis === 'ja' ? 'Ja' : 'Nein') + ' gewinnt die Kanalpunkte' : (T.taste || 'Antippen') + ' · schneller kurbeln';
  }
}
