// Die Einblendung des Glücksrads (Regeln, Orte und Lauf: src/game/gluecksrad.js, Ablauf: src/game/memes.js): ein Rad mit
// den Orten, auf die je geboten wurde, rechts der Zeiger, darunter – in flachen Fenstern daneben – ein Schild mit
// Spender und Ort. Es steht am linken Rand wie im Vorbild oder im Feld des Chats, der so lange weicht, nie in der freien
// Sicht (sicht.js radPlatz; ui.js radPlatz misst nach). Alles hängt an der Spielzeit: In der Pause steht auch das Rad.
import { radBild } from '../game/gluecksrad.js';
import { GLUECKSRAD } from '../data-memes.js';
import { fillTemplate } from '../data.js';

const SCHRIFT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';
const TAU = Math.PI * 2;

/**
 * Farben der Felder und der Schrift darauf, so gereiht, dass sich Nachbarn gut unterscheiden – auch das letzte vom
 * ersten. Hat das Rad weniger als acht Felder, fehlen die aus WEG[n].
 */
const FARBEN = [
  ['#e2323d', '#ffffff'], ['#f6c343', '#2b1e06'], ['#0f8f88', '#ffffff'], ['#8450d8', '#ffffff'],
  ['#dc6410', '#ffffff'], ['#2f6fe4', '#ffffff'], ['#d9489a', '#ffffff'], ['#2a8f4e', '#ffffff'],
];
const WEG = { 7: [6], 6: [6, 7], 5: [2, 6, 7] };
export const radFarben = (n) => FARBEN.filter((_, i) => !(WEG[n] || []).includes(i));

// Anteile am Durchmesser: der dunkle Ring mit den Stiften und die Nabe
const RING = 0.06;
const NABE = 0.085;
// kleiner als so viele Pixel trägt das Rad keine Namen (das Schild nennt den Ort), und so klein wird ihre Schrift höchstens
const NAMEN_AB = 112;
const KLEIN = 6.5;
// schneller als so viele Felder je Sekunde nennt das Schild keinen Ort: Er wäre nicht zu lesen und flackerte nur
const LESBAR = 3.4;
// so oft misst es seinen Platz nach (Sekunden)
const MISST = 0.1;

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  e.className = cls;
  parent.appendChild(e);
  return e;
};

/** Ein Name in einer oder zwei Zeilen: geteilt an dem Leerzeichen oder Bindestrich, das die längere Hälfte am kürzesten lässt. */
export function zweiZeilen(name) {
  let best = [name];
  let len = name.length;
  for (const m of name.matchAll(/ |-(?=\S)/g)) {
    const zeilen = [name.slice(0, m.index + (m[0] === '-' ? 1 : 0)), name.slice(m.index + 1)];
    const l = Math.max(zeilen[0].length, zeilen[1].length);
    if (l < len) [best, len] = [zeilen, l];
  }
  return best;
}

/** Der Name eines Orts, wie er auf dem Rad steht: ohne den Zusatz in Klammern („Alfeld (Mittelfranken)“) – den nennt das Schild. */
export const radName = (name) => name.replace(/ \([^)]*\)$/, '');

/**
 * Wie ein Name auf ein Feld passt: { zeilen, px }. feld: Winkel des Felds, r0 … r1: von der Nabe bis zum Ring; weit(text)
 * misst die Breite in einer Schrift von 1 px. Die Zeilen stehen am Ring an und müssen nach innen ins Feld passen, das dort
 * schmaler wird. Passt es selbst in der kleinsten Schrift nicht, wird gekürzt.
 */
export function radText(name, feld, r0, r1, max, weit) {
  const enge = Math.tan(Math.min(feld / 2, 1.2));
  const platz = (zeilen, px) => zeilen.every((z) => r1 - weit(z) * px >= Math.max(r0, (zeilen.length * px * 0.56) / enge));
  let best = null;
  for (const zeilen of [[name], zweiZeilen(name)]) {
    let px = max;
    while (px > KLEIN && !platz(zeilen, px)) px = Math.max(KLEIN, px - 0.25);
    if (platz(zeilen, px) && (!best || px > best.px * 1.12)) best = { zeilen, px };
  }
  if (best) return best;
  let kurz = name;
  while (kurz.length > 2 && !platz([kurz + '…'], KLEIN)) kurz = kurz.slice(0, -1);
  return { zeilen: [kurz.trimEnd() + '…'], px: KLEIN };
}

/** Die Scheibe mit Feldern, Namen, Ring und Stiften, d CSS-Pixel groß, bei Winkel 0; sieg: Das Feld leuchtet, die anderen treten zurück. */
export function malScheibe(ctx, d, dpr, namen, sieg = -1) {
  const n = namen.length;
  const feld = TAU / n;
  const R = d / 2;
  const r = R * (1 - 2 * RING);
  const farben = radFarben(n);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, d, d);
  ctx.translate(R, R);
  // Ring
  const ring = ctx.createRadialGradient(0, 0, r, 0, 0, R);
  ring.addColorStop(0, '#0c0d11');
  ring.addColorStop(0.45, '#3a3d47');
  ring.addColorStop(1, '#14161b');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(0, 0, R - 0.5, 0, TAU);
  ctx.fill();
  const keil = (i) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, (i - 0.5) * feld, (i + 0.5) * feld);
    ctx.closePath();
  };
  for (let i = 0; i < n; i++) {
    keil(i);
    ctx.fillStyle = farben[i][0];
    ctx.fill();
  }
  // nach außen heller, zur Nabe dunkler
  const licht = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  licht.addColorStop(0, 'rgba(0,0,0,0.28)');
  licht.addColorStop(0.45, 'rgba(0,0,0,0.02)');
  licht.addColorStop(1, 'rgba(255,255,255,0.16)');
  ctx.fillStyle = licht;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  // Namen, am Ring ausgerichtet: am Zeiger (drei Uhr) stehen sie waagerecht
  if (d >= NAMEN_AB) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const weit = (t) => {
      ctx.font = `700 100px ${SCHRIFT}`;
      return ctx.measureText(t).width / 100;
    };
    const r1 = r - Math.max(3, d * 0.018);
    for (let i = 0; i < n; i++) {
      const { zeilen, px } = radText(radName(namen[i]), feld, R * 2 * NABE + 3, r1, Math.min(15, d * 0.064), weit);
      ctx.save();
      ctx.rotate(i * feld);
      ctx.font = `700 ${px}px ${SCHRIFT}`;
      ctx.fillStyle = farben[i][1];
      zeilen.forEach((z, k) => ctx.fillText(z, r1, (k - (zeilen.length - 1) / 2) * px * 1.08));
      ctx.restore();
    }
  }
  if (sieg >= 0) {
    ctx.fillStyle = 'rgba(10,11,15,0.62)';
    for (let i = 0; i < n; i++) {
      if (i === sieg) continue;
      keil(i);
      ctx.fill();
    }
  }
  // Fugen zwischen den Feldern
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, d * 0.006);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * feld;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  if (sieg >= 0) {
    keil(sieg);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = Math.max(2, d * 0.016);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // Stifte auf dem Ring, einer je Fuge
  const s = Math.max(1.6, d * 0.015);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * feld;
    const x = Math.cos(a) * (r + R) * 0.5;
    const y = Math.sin(a) * (r + R) * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, s + 0.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f3f4f6';
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
  }
}

/** Die Nabe (sie dreht sich nicht mit): schwarz mit weißem „LIVE“ wie die Mütze von Mini Adam. */
export function malNabe(ctx, d, dpr) {
  const h = d * NABE * 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, h, h);
  ctx.translate(h / 2, h / 2);
  const g = ctx.createRadialGradient(-h * 0.14, -h * 0.18, h * 0.04, 0, 0, h / 2);
  g.addColorStop(0, '#4a4d57');
  g.addColorStop(0.55, '#1b1d23');
  g.addColorStop(1, '#0a0b0e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, h / 2 - 0.75, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, d * 0.006);
  ctx.stroke();
  if (h >= 18) {
    ctx.fillStyle = '#f4f4f4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${h * 0.31}px ${SCHRIFT}`;
    ctx.fillText('LIVE', 0, h * 0.02);
  }
}

/** Der Zeiger in einer Fläche von b × h CSS-Pixeln: ein rotes Dreieck, die Spitze links, gelagert rechts. */
export function malZeiger(ctx, b, h, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, b, h);
  const m = h / 2;
  const r = h * 0.3;
  ctx.beginPath();
  ctx.moveTo(1.5, m);
  ctx.lineTo(b - r - 1.5, m - r);
  ctx.arc(b - r - 1.5, m, r, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#e8212e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, h * 0.1);
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b - r - 1.5, m, r * 0.36, 0, TAU);
  ctx.fill();
}

export class Gluecksrad {
  constructor(hud) {
    this.hud = hud;
    this.el = el('div', 'gluecksrad hidden', hud);
    this.rad = el('div', 'gr-rad', this.el);
    this.scheibe = el('canvas', 'gr-scheibe', this.rad);
    this.nabe = el('canvas', 'gr-nabe', this.rad);
    this.zeiger = el('canvas', 'gr-zeiger', this.rad);
    this.schild = el('div', 'gr-schild', this.el);
    this.wer = el('div', 'gr-wer', this.schild);
    this.ort = el('div', 'gr-ort', this.schild);
    this.lauf = null;
    this.reset();
  }

  reset() {
    this.zeig(null);
    this.platz = null;
    this.misst = 0;
  }

  /** Welches Rad zu sehen ist (memes.js radLauf), oder null. */
  zeig(lauf) {
    if (lauf === this.lauf) return;
    this.lauf = lauf;
    this.gemalt = '';
    this.text = '';
    this.platz = null;
    this.misst = 0;
    if (!lauf) this.el.classList.add('hidden');
  }

  /** Steht es gerade im Feld des Chats? Dann ist der so lange weg (ui.js layout, style.css .rad-im-chat). */
  get imChat() {
    return !!this.lauf && !!this.platz && this.platz.ort === 'chat';
  }

  /**
   * Einmal je Bild: lauf – das Rad, das dreht oder eben stand (memes.js), t – die Spielzeit, dt – die Zeit seit dem letzten
   * Bild, suche(alt) – wo es Platz hat (ui.js radPlatz: der alte Platz alt, solange er noch passt).
   */
  update(lauf, t, dt, suche) {
    const b = radBild(lauf, t);
    this.zeig(b ? lauf : null);
    if (!b) return;
    this.misst -= dt;
    if (this.misst <= 0 || !this.platz) {
      this.misst = MISST;
      this.stell(suche(this.platz));
    }
    const P = this.platz;
    this.el.classList.toggle('hidden', !P);
    if (!P) return;
    if (!this.text) this.nenn();
    this.mal(b.steht ? lauf.sieg : -1);
    // herein vom eigenen Rand, hinaus auf demselben Weg
    const weg = (1 - b.da) * (1 - b.da);
    const st = this.el.style;
    st.opacity = String(Math.round(Math.min(1, b.da * 1.6) * 100) / 100);
    st.transform = weg > 0 ? `translateX(${((P.ort === 'chat' ? 1 : -1) * weg * (P.width + 30)).toFixed(1)}px)` : '';
    this.scheibe.style.transform = `rotate(${b.winkel.toFixed(4)}rad)`;
    this.zeiger.style.transform = `rotate(${(-b.zeiger * 26).toFixed(1)}deg)`;
    // steht es, federt es einmal kurz auf
    const auf = b.steht && b.seit < 0.36 ? 1 + 0.06 * Math.sin((Math.PI * b.seit) / 0.36) : 1;
    this.rad.style.transform = auf > 1 ? `scale(${auf.toFixed(3)})` : '';
    this.el.classList.toggle('steht', b.steht);
    // das Schild: erst, woraus gewählt wird, dann der Ort unter dem Zeiger, am Ende der gewählte
    const nennt = b.steht || (t - lauf.t0 > 2 && b.tempo < LESBAR);
    this.schreib(nennt ? lauf.list[b.feld].name : fillTemplate(GLUECKSRAD.wahl, { n: String(lauf.orte) }), nennt);
  }

  /** An den Platz P (sicht.js radForm; null: keiner). */
  stell(P) {
    const alt = this.platz;
    if (P === alt) return;
    this.platz = P;
    if (!P || (alt && alt.d === P.d && alt.left === P.left && alt.top === P.top && alt.width === P.width && alt.seite === P.seite && alt.eins === P.eins)) return;
    const st = this.el.style;
    st.left = P.left + 'px';
    st.top = P.top + 'px';
    st.width = P.width + 'px';
    st.height = P.height + 'px';
    st.setProperty('--d', P.d + 'px');
    this.el.classList.toggle('seite', P.seite);
    this.el.classList.toggle('eins', P.eins);
    this.gemalt = '';
    this.text = '';
  }

  /** Die drei Bilder neu, wenn sich Größe, Auflösung oder das leuchtende Feld geändert haben. */
  mal(sieg) {
    const d = this.platz.d;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const key = d + '|' + dpr + '|' + sieg;
    if (key === this.gemalt) return;
    this.gemalt = key;
    const flaeche = (c, b, h) => {
      c.width = Math.round(b * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = b + 'px';
      c.style.height = h + 'px';
      return c.getContext('2d');
    };
    malScheibe(flaeche(this.scheibe, d, d), d, dpr, this.lauf.list.map((o) => o.name), sieg);
    const h = d * NABE * 2;
    malNabe(flaeche(this.nabe, h, h), d, dpr);
    const z = Math.max(13, d * 0.115);
    malZeiger(flaeche(this.zeiger, z * 1.1, z * 0.8), z * 1.1, z * 0.8, dpr);
  }

  /**
   * Der Text des Schilds, so groß, wie er in eine Zeile passt (neben dem Rad: in zwei). Passt ein langer Name auch in der
   * kleinsten Schrift nicht, bekommt er den ganzen Platz des Schilds und darf umbrechen, wo er will (.lang).
   */
  schreib(text, ort) {
    if (text === this.text) return;
    this.text = text;
    const e = this.ort;
    e.textContent = text;
    e.classList.toggle('wahl', !ort);
    for (const lang of [false, true]) {
      this.el.classList.toggle('lang', lang);
      for (const px of lang ? [13, 11.5, 10.5] : [0, 15, 13, 11.5, 10.5]) {
        e.style.fontSize = px ? px + 'px' : '';
        if (e.scrollWidth <= e.clientWidth + 0.5 && e.scrollHeight <= e.clientHeight + 0.5) return;
      }
    }
  }

  /** Wer gespendet hat; ist das Schild dafür zu schmal, steht nur der Name da. */
  nenn() {
    const e = this.wer;
    e.textContent = fillTemplate(GLUECKSRAD.wer, { name: this.lauf.name });
    if (e.scrollWidth > e.clientWidth + 0.5 || e.scrollHeight > e.clientHeight + 0.5) e.textContent = '🎡 ' + this.lauf.name;
  }
}
