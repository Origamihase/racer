// Die Tafel am Kaugummiautomaten (der Eigentümer, 24.12.2026, zu den Minispielen dort: „Sie sollten aber noch überarbeitet
// und besser erklärt werden.“). Sie steht da, solange Mini Adam am Automaten steht (game/kaugummi.js), und zeigt alles an
// einer Stelle, was vorher auf Rand, Chat und Ansagen verteilt war – oder gar nicht zu sehen:
//   vorher   was zu tun ist, und wie es geht: Die Scheibe dreht sich, und jemand drückt im richtigen Moment
//   beim Ziehen   die Drehscheibe von vorn (drehscheibe.js), das Loch, wie viele man hat und braucht, die Uhr, und gleich
//            nach dem Druck, ob es zu früh oder zu spät war
//   am Ende  wie es ausging, was es bringt und welche der sechs Wetten schon geschafft sind
//
// Gerechnet wird hier nichts: Kaugummi.tafel() sagt, was zu sehen ist, und alles hängt an der Spielzeit – in der Pause
// steht auch die Tafel. Wo sie steht, sagt sicht.js tafelPlatz: rechts unter dem Chat, in kleinen Fenstern quer in der
// Ecke unten rechts, hochkant im unteren Drittel. Der Wagen steht dabei, und Mini Adam bleibt neben ihr zu sehen.
import { SCHEIBE } from '../game/drehscheibe.js';
import { KG } from '../game/kaugummi.js';
import { BALL } from '../world/xxl/kaugummi.js';
import { gum, capsule } from '../models/kugelbild.js';
import { fmtCent, fmtEuro, clamp, smoothstep } from '../util.js';

const SCHRIFT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';
const EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
const TAU = Math.PI * 2;
const N = SCHEIBE.n;
const FELD = TAU / N;
const mod = (a) => ((a % N) + N) % N;
const FARBEN = { gold: '#ffd76a', gut: '#58e08a', schlecht: '#ff7468', leer: '#ff5a4f', matt: 'rgba(255,255,255,0.42)' };

/** So lange (Sekunden) steht ein Zuruf in der Nabe, und so lange springt sie bei einem Treffer. */
const RUF = 0.85;
const SPRUNG = 0.28;

const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent.appendChild(e);
  return e;
};

/**
 * Maße des Bilds in einer Fläche von b × h CSS-Pixeln: Mitte (x, y) und Halbmesser R der Scheibe, so groß es geht (rechts
 * bleibt Platz für den Pfeil der sechsten Wette). voll: Darüber passt noch der Trichter mit dem Vorrat, ohne dass sie
 * merklich oder (auf dem Handy) überhaupt kleiner wird als gut zu sehen. rp: Dort laufen die Fächer, rf: so groß ist eines,
 * nabe: Halbmesser der Nabe, schale: Mitte der Schale, in der das Gezogene liegt.
 */
export function masse(b, h) {
  const unten = 0.52;
  const gross = (oben) => Math.min(b / 2.16, (h - 2) / (2 + oben + unten));
  const voll = gross(0.33) > Math.max(75, 0.9 * gross(0.06));
  const oben = voll ? 0.33 : 0.06;
  const R = Math.max(24, gross(oben));
  const y = (h - (2 + oben + unten) * R) / 2 + (1 + oben) * R;
  return { b, h, R, x: b / 2, y, voll, rp: 0.74 * R, rf: 0.168 * R, nabe: 0.47 * R, schale: y + 1.34 * R };
}

/** Winkel eines Fachs, das d Fächer vor dem Loch liegt (0: unten): Im Uhrzeigersinn kommen sie von rechts. */
const winkel = (d) => Math.PI / 2 - d * FELD;

// --- Dinge (einmal gemalt, dann nur noch kopiert) ---------------------------------------------------------------------
const bilder = new Map();

/** Ein Kaugummi oder eine Kapsel mit Halbmesser r als fertiges Bild. */
function ding(kammer, f, r, dpr) {
  const key = `${kammer}:${f}:${Math.round(r * 4)}:${dpr}`;
  let c = bilder.get(key);
  if (c) return c;
  if (bilder.size > 160) bilder.clear();
  c = document.createElement('canvas');
  const g = r + 1.5;
  c.width = c.height = Math.ceil(2 * g * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (kammer === 'glibber') {
    // (die Kapsel unten in der Farbe des Spielzeugs getönt: So klein sähe man sie sonst kaum)
    ctx.fillStyle = BALL[f];
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(g, g, r, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(g, g, r, Math.PI, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    capsule(ctx, g, g, r, BALL[f], 'hand', () => 0.5);
  } else {
    gum(ctx, g, g, r, BALL[f]);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(g, g, r - 0.5, 0, TAU);
    ctx.stroke();
  }
  bilder.set(key, c);
  return c;
}

function malDing(ctx, kammer, f, x, y, r, dpr) {
  const c = ding(kammer, f, r, dpr);
  const g = c.width / dpr / 2;
  ctx.drawImage(c, x - g, y - g, 2 * g, 2 * g);
}

const kreis = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
};

/** Ein Kreuz (leeres Fach) mit halber Kantenlänge a. */
function kreuz(ctx, x, y, a) {
  ctx.beginPath();
  ctx.moveTo(x - a, y - a);
  ctx.lineTo(x + a, y + a);
  ctx.moveTo(x + a, y - a);
  ctx.lineTo(x - a, y + a);
  ctx.stroke();
}

/** Text in höchstens zwei Zeilen (geteilt am Leerzeichen) mittig um (x, y), so groß, wie er in die Breite b passt, höchstens px. */
function schreib(ctx, text, x, y, b, px, stark = 800) {
  const zeilen = text.split(' ');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${stark} 100px ${SCHRIFT}`;
  const weit = Math.max(...zeilen.map((z) => ctx.measureText(z).width)) / 100;
  const g = Math.min(px, b / weit);
  ctx.font = `${stark} ${g}px ${SCHRIFT}`;
  zeilen.forEach((z, i) => ctx.fillText(z, x, y + (i - (zeilen.length - 1) / 2) * g * 1.06));
}

// --- Teile der Scheibe ------------------------------------------------------------------------------------------------

/** Der Trichter mit dem Vorrat (nur, wo Platz ist), das Gehäuse und die Schale: alles, was sich nicht dreht. */
function malGehaeuse(ctx, M, T, dpr) {
  const { x, y, R } = M;
  if (M.voll) {
    // Trichter: Glas, darin ein paar Kaugummis, wie sie nachrutschen
    const oben = y - 1.32 * R;
    ctx.beginPath();
    ctx.moveTo(x - 0.6 * R, oben);
    ctx.lineTo(x + 0.6 * R, oben);
    ctx.lineTo(x + 0.24 * R, y - 0.9 * R);
    ctx.lineTo(x - 0.24 * R, y - 0.9 * R);
    ctx.closePath();
    ctx.fillStyle = 'rgba(170, 205, 235, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 236, 250, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const farben = Object.keys(T.w.rad.farben);
    const r = 0.13 * R;
    const reihen = T.w.rad.defekt ? [] : [[-1.01, [-0.13, 0.13]], [-1.18, [-0.28, 0, 0.28]]];
    reihen.forEach(([dy, xs], j) => xs.forEach((dx, i) => malDing(ctx, T.w.kammer, farben[(3 * j + 2 * i + 1) % farben.length], x + dx * R, y + dy * R, r, dpr)));
  }
  // Schacht vom Loch in die Schale
  const b = 0.24 * R;
  ctx.fillStyle = '#15171d';
  ctx.fillRect(x - b, y + 0.6 * R, 2 * b, 0.66 * R);
  ctx.strokeStyle = 'rgba(200, 212, 230, 0.5)';
  ctx.lineWidth = Math.max(1.5, 0.025 * R);
  ctx.beginPath();
  ctx.moveTo(x - b, y + 0.95 * R);
  ctx.lineTo(x - b, y + 1.17 * R);
  ctx.moveTo(x + b, y + 0.95 * R);
  ctx.lineTo(x + b, y + 1.17 * R);
  ctx.stroke();
  // Schale
  const sb = Math.min(M.b / 2 - 3, 1.12 * R);
  ctx.beginPath();
  ctx.moveTo(x - sb, M.schale - 0.12 * R);
  ctx.quadraticCurveTo(x - sb, M.schale + 0.17 * R, x - sb + 0.22 * R, M.schale + 0.17 * R);
  ctx.lineTo(x + sb - 0.22 * R, M.schale + 0.17 * R);
  ctx.quadraticCurveTo(x + sb, M.schale + 0.17 * R, x + sb, M.schale - 0.12 * R);
  ctx.fillStyle = 'rgba(18, 20, 26, 0.75)';
  ctx.fill();
  ctx.stroke();
  // Scheibe: Rand aus Blech, dunkle Platte
  let g = ctx.createLinearGradient(x - R, y - R, x + R, y + R);
  g.addColorStop(0, '#eef1f5');
  g.addColorStop(0.5, '#8d96a5');
  g.addColorStop(1, '#5b6473');
  ctx.fillStyle = g;
  kreis(ctx, x, y, R);
  ctx.fill();
  g = ctx.createRadialGradient(x, y, 0.2 * R, x, y, 0.95 * R);
  g.addColorStop(0, '#4a5160');
  g.addColorStop(1, '#2a2e38');
  ctx.fillStyle = g;
  kreis(ctx, x, y, 0.95 * R);
  ctx.fill();
}

/**
 * Die zwölf Fächer mit ihrem Inhalt: das gesuchte leuchtet, ein leeres trägt ein rotes Kreuz, darüber liegt sein Deckel. (Ein
 * eben gezogenes trägt keins, wenn oben wieder etwas hineinrutscht, bevor es das nächste Mal ans Loch kommt.)
 */
function malFaecher(ctx, M, T, lage, t, dpr) {
  const { S } = T;
  const { ziel, deckel } = S.rad;
  const zu = S.zu(t);
  const puls = 0.5 + 0.5 * Math.sin(t * 7);
  for (let k = 0; k < N; k++) {
    const d = mod(k - lage + N / 2) - N / 2;
    const a = winkel(d);
    const x = M.x + Math.cos(a) * M.rp;
    const y = M.y + Math.sin(a) * M.rp;
    ctx.fillStyle = '#14161c';
    kreis(ctx, x, y, M.rf);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const f = S.fach[k];
    // (oben rutscht es gerade nach)
    const da = S.rad.fest || deckel ? 1 : smoothstep(0, 0.45, N / 2 - d);
    if (f !== null && da > 0) {
      if (f === ziel) {
        ctx.fillStyle = `rgba(255, 244, 190, ${0.3 + 0.25 * puls})`;
        kreis(ctx, x, y, M.rf * 1.34);
        ctx.fill();
      }
      const r = 0.152 * M.R * (0.6 + 0.4 * da);
      malDing(ctx, T.w.kammer, f, x, y - (1 - da) * 0.2 * M.R, r, dpr);
      if (f === ziel) {
        ctx.strokeStyle = FARBEN.gold;
        ctx.lineWidth = Math.max(2, 0.03 * M.R);
        kreis(ctx, x, y, M.rf * 1.12);
        ctx.stroke();
      }
    } else if (f === null && (S.rad.fest || !S.weg.has(k))) {
      ctx.strokeStyle = FARBEN.leer;
      ctx.lineWidth = Math.max(2, 0.032 * M.R);
      kreuz(ctx, x, y, 0.062 * M.R);
      if (deckel && zu < 1) {
        // (merk dir die leeren)
        ctx.globalAlpha = 0.35 + 0.65 * puls;
        kreis(ctx, x, y, M.rf * 1.12);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (deckel && zu > 0 && !S.weg.has(k)) malDeckel(ctx, x, y, M.rf * 1.06, zu, k + 1);
  }
}

/** Ein Deckel mit seiner Nummer; zu: 0 offen … 1 zu, er klappt von oben herunter. */
function malDeckel(ctx, x, y, r, zu, nr) {
  ctx.save();
  ctx.translate(x, y - r * (1 - zu));
  ctx.scale(1, zu);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#dfe5ee');
  g.addColorStop(1, '#8b95a6');
  ctx.fillStyle = g;
  kreis(ctx, 0, 0, r);
  ctx.fill();
  ctx.strokeStyle = '#4d5666';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#1d2028';
  schreib(ctx, String(nr), 0, r * 0.05, r * 1.5, r * 1.1);
  ctx.restore();
}

/** Wo gedrückt wird: ein goldener Ring um das Loch – oder, wenn die Scheibe klebt, ein Pfeil davor und der Weg bis zum Loch. */
function malLoch(ctx, M, T, t) {
  const { S } = T;
  const { x, y, R } = M;
  const frei = T.phase !== 'fertig' && S.bereit(t);
  const dick = Math.max(2.5, 0.04 * R);
  const { rutsch } = S;
  ctx.lineWidth = dick;
  ctx.strokeStyle = !rutsch && frei ? FARBEN.gold : 'rgba(255,255,255,0.6)';
  kreis(ctx, x, y + M.rp, M.rf * 1.3);
  ctx.stroke();
  if (!rutsch) return;
  const a = winkel(rutsch);
  ctx.strokeStyle = frei ? FARBEN.gold : FARBEN.matt;
  // (der Weg: am Rand der Scheibe entlang bis zum Loch)
  ctx.setLineDash([dick * 1.6, dick * 1.2]);
  ctx.beginPath();
  ctx.arc(x, y, 0.975 * R, a + 0.12, Math.PI / 2 - 0.2);
  ctx.stroke();
  ctx.setLineDash([]);
  kreis(ctx, x + Math.cos(a) * M.rp, y + Math.sin(a) * M.rp, M.rf * 1.3);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + Math.cos(a) * 0.94 * R, y + Math.sin(a) * 0.94 * R);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0.18 * R, -0.16 * R);
  ctx.lineTo(0.18 * R, -0.07 * R);
  ctx.lineTo(0.32 * R, -0.07 * R);
  ctx.lineTo(0.32 * R, 0.07 * R);
  ctx.lineTo(0.18 * R, 0.07 * R);
  ctx.lineTo(0.18 * R, 0.16 * R);
  ctx.closePath();
  ctx.fillStyle = FARBEN.gold;
  ctx.fill();
  ctx.strokeStyle = '#2a1e02';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/** Was gerade fällt (faellt: Kaugummi.run) und was schon in der Schale liegt (die letzten, der Reihe nach). */
function malGezogenes(ctx, M, T, lage, t, schale, dpr) {
  const r = 0.152 * M.R;
  const platz = Math.max(3, Math.floor((2 * Math.min(M.b / 2 - 3, 1.12 * M.R) - 0.3 * M.R) / (2.1 * r)));
  const da = schale.slice(-platz);
  // (die neuen kommen in der Mitte an und rücken nach links)
  da.forEach((c, i) => {
    const ziel = M.x + (i - (da.length - 1) / 2) * 2.1 * r;
    c.x = c.x === undefined ? M.x : c.x + (ziel - c.x) * 0.25;
    if (c.f === null) {
      ctx.strokeStyle = FARBEN.leer;
      ctx.lineWidth = Math.max(2, 0.032 * M.R);
      kreuz(ctx, c.x, M.schale, 0.07 * M.R);
    } else malDing(ctx, T.w.kammer, c.f, c.x, M.schale, r, dpr);
  });
  for (const c of T.faellt) {
    if (c.f === null) continue;
    const ab = c.dur - (T.S.rad.fluss ? c.dur : SCHEIBE.fall);
    const q = clamp((t - c.t0 - ab) / (c.dur - ab), 0, 1);
    // (bis es fällt, liegt es noch in seinem Fach)
    const a = winkel(mod(c.fach - lage + N / 2) - N / 2);
    const x0 = q > 0 ? (c.vx ??= M.x + Math.cos(a) * M.rp) : M.x + Math.cos(a) * M.rp;
    const y0 = q > 0 ? (c.vy ??= M.y + Math.sin(a) * M.rp) : M.y + Math.sin(a) * M.rp;
    malDing(ctx, T.w.kammer, c.f, x0 + (M.x - x0) * Math.min(1, 3 * q), y0 + (M.schale - y0) * q * q, r, dpr);
  }
}

/** Die Nabe: vorher die Taste, beim Ziehen der Stand und außen herum die Uhr, am Ende Haken oder Kreuz; darauf der Zuruf. */
function malNabe(ctx, M, T, t) {
  const { x, y, nabe: r } = M;
  const ruf = T.ruf && t - T.ruf.t < RUF ? T.ruf : null;
  const seit = t - T.druckT;
  const g = ctx.createRadialGradient(x - 0.3 * r, y - 0.4 * r, 0.1 * r, x, y, r);
  g.addColorStop(0, '#3b414f');
  g.addColorStop(1, '#14161c');
  ctx.fillStyle = g;
  kreis(ctx, x, y, r);
  ctx.fill();
  const dick = 0.16 * r;
  ctx.lineWidth = dick;
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  kreis(ctx, x, y, r - dick / 2);
  ctx.stroke();
  if (T.uhr !== null) {
    ctx.strokeStyle = T.uhr > 0.5 ? FARBEN.gut : T.uhr > 0.25 ? FARBEN.gold : FARBEN.schlecht;
    ctx.beginPath();
    ctx.arc(x, y, r - dick / 2, -Math.PI / 2, -Math.PI / 2 + TAU * T.uhr);
    ctx.stroke();
  }
  const b = 1.42 * r;
  if (T.phase === 'fertig') {
    ctx.strokeStyle = T.geschafft ? FARBEN.gut : FARBEN.schlecht;
    ctx.lineWidth = 0.2 * r;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (T.geschafft) {
      ctx.beginPath();
      ctx.moveTo(x - 0.4 * r, y + 0.02 * r);
      ctx.lineTo(x - 0.1 * r, y + 0.34 * r);
      ctx.lineTo(x + 0.44 * r, y - 0.32 * r);
      ctx.stroke();
    } else kreuz(ctx, x, y, 0.32 * r);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
  } else if (ruf) {
    ctx.fillStyle = ruf.gut ? FARBEN.gut : FARBEN.schlecht;
    schreib(ctx, ruf.text, x, y, b, 0.44 * r * (1 + 0.25 * Math.max(0, 1 - (t - ruf.t) / 0.15)));
  } else if (T.phase === 'angebot') malTaste(ctx, x, y, r, T.taste, seit);
  else if (t < T.phaseT + KG.los) {
    ctx.fillStyle = FARBEN.gold;
    schreib(ctx, 'Los!', x, y, b, 0.62 * r);
  } else {
    const auf = seit >= 0 && seit < SPRUNG ? 1 + 0.18 * Math.sin((Math.PI * seit) / SPRUNG) : 1;
    ctx.fillStyle = '#fff';
    schreib(ctx, `${T.hat}/${T.w.soll}`, x, y - (T.sek === null ? 0 : 0.14 * r), b * 0.94, 0.66 * r * auf);
    if (T.sek !== null) {
      ctx.fillStyle = T.uhr > 0.25 ? 'rgba(255,255,255,0.8)' : FARBEN.schlecht;
      schreib(ctx, `${Math.ceil(T.sek)}\u202fs`, x, y + 0.42 * r, b, 0.36 * r, 700);
    }
  }
}

/** Die Vorführung: die Taste (auf dem Handy ein Finger), die im richtigen Moment gedrückt wird; seit: so lange ist das her. */
function malTaste(ctx, x, y, r, taste, seit) {
  const druck = seit >= 0 && seit < 0.35 ? 1 - smoothstep(0.12, 0.35, seit) : 0;
  const a = 0.42 * r;
  const ab = 0.1 * r * druck;
  if (druck > 0) {
    ctx.fillStyle = FARBEN.gut;
    schreib(ctx, 'Jetzt!', x, y - 0.55 * r, 1.1 * r, 0.34 * r);
  }
  const yy = y + 0.1 * r;
  if (!taste) {
    // wo der Finger auftippt, läuft ein Ring auseinander
    if (druck > 0) {
      ctx.strokeStyle = FARBEN.gold;
      ctx.lineWidth = 0.07 * r;
      kreis(ctx, x - 0.04 * r, yy, (0.1 + 0.6 * seit) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${0.78 * r}px ${EMOJI}`;
    ctx.fillText('👆', x, yy + 0.36 * r - ab);
    return;
  }
  ctx.fillStyle = '#565d6c';
  kasten(ctx, x - a, yy - a + 0.12 * r, 2 * a, 2 * a, 0.14 * r);
  ctx.fillStyle = druck > 0 ? FARBEN.gold : '#f3f5f8';
  kasten(ctx, x - a, yy - a + ab, 2 * a, 2 * a, 0.14 * r);
  ctx.fillStyle = '#1b1d24';
  schreib(ctx, taste, x, yy + ab, 1.6 * a, 1.05 * a);
}

function kasten(ctx, x, y, b, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + b, y, x + b, y + h, r);
  ctx.arcTo(x + b, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + b, y, r);
  ctx.closePath();
  ctx.fill();
}

/** Das ganze Bild: T aus Kaugummi.tafel(), schale: was schon gezogen ist. */
export function malTafel(ctx, M, T, schale, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, M.b, M.h);
  // (steht der Ausgang fest, lässt Mini Adam den Griff los: Die Scheibe läuft aus)
  const aus = T.phase === 'fertig' ? T.t - T.phaseT : 0;
  const t = T.t - aus;
  const { p, v } = T.S.lauf.bei(t);
  const lage = p + v * 0.15 * (1 - Math.exp(-aus / 0.15));
  malGehaeuse(ctx, M, T, dpr);
  malFaecher(ctx, M, T, lage, t, dpr);
  malLoch(ctx, M, T, t);
  malGezogenes(ctx, M, T, lage, T.t, schale, dpr);
  malNabe(ctx, M, T, T.t);
}

// --- die Tafel --------------------------------------------------------------------------------------------------------
export class AutomatenTafel {
  constructor(hud) {
    this.hud = hud;
    this.el = el('section', 'kg-tafel hidden', hud);
    const kopf = el('div', 'kg-kopf', this.el);
    this.was = el('span', 'kg-was', kopf, '');
    // die sechs Wetten: welche dran ist und welche schon geschafft sind
    const alle = el('span', 'kg-alle', kopf);
    this.alle = [1, 2, 3, 4, 5, 6].map((nr) => el('i', '', alle, String(nr)));
    this.ziel = el('div', 'kg-ziel', this.el, '');
    this.bild = el('div', 'kg-bild', this.el);
    this.flaeche = el('canvas', '', this.bild);
    this.text = el('div', 'kg-text', this.el);
    this.regel = el('div', 'kg-regel', this.text, '');
    this.kniff = el('div', 'kg-kniff', this.text, '');
    this.wette = el('div', 'kg-wette', this.text, '');
    this.los = el('div', 'kg-los', this.el);
    this.balken = el('i', '', this.los);
    this.losText = el('span', '', this.los, '');
    this.T = null;
    this.schale = [];
    this.gesehen = new Set();
    this.M = null; // Maße des Bilds (masse); null: neu messen, auch, ob der Text passt
    // ein Klick oder Tipp auf die Tafel ist ein Druck auf die Taste (main.js)
    this.onDruck = null;
    this.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onDruck?.();
    });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => (this.M = null)).observe(this.bild);
  }

  reset() {
    this.update(null);
  }

  /** Einmal je Bild: T – was zu sehen ist (Kaugummi.tafel()), oder null. */
  update(T) {
    const neu = !!T !== !!this.T;
    if (neu) {
      this.el.classList.toggle('hidden', !T);
      this.hud.classList.toggle('kg-an', !!T);
    }
    if (!T) {
      this.T = null;
      return;
    }
    // (eine andere Scheibe: Die Vorführung ist vorbei oder eine neue Runde beginnt, die Schale ist wieder leer)
    if (T.S !== this.T?.S) {
      this.schale = [];
      this.gesehen.clear();
    }
    this.T = T;
    for (const c of T.faellt) this.gesehen.add(c);
    for (const c of this.gesehen) {
      if (T.t < c.t0 + c.dur) continue;
      this.gesehen.delete(c);
      this.schale.push({ f: c.f });
      if (c.doppelt) this.schale.push({ f: c.f });
    }
    this.texte(T);
    this.mal(T);
  }

  /** Text in e, die Taste darin (hinter „Drück“ oder ganz vorn) als Kappe wie im Hinweis zur Steuerung. true: Er ist neu. */
  setz(e, text, taste = null) {
    if (e.textContent === text) return false;
    const i = !taste ? -1 : text.startsWith(`Drück ${taste}`) ? 6 : text.startsWith(`${taste} `) ? 0 : -1;
    e.textContent = i < 0 ? text : text.slice(0, i);
    if (i >= 0) {
      el('kbd', 'hint-key', e, taste);
      e.append(text.slice(i + taste.length));
    }
    return true;
  }

  texte(T) {
    const { w, phase, taste } = T;
    const fertig = phase === 'fertig';
    this.setz(this.was, fertig ? (T.geschafft ? 'Wette gewonnen' : 'Wette verloren') : phase === 'angebot' ? 'So geht’s' : 'Du bist dran!');
    this.alle.forEach((e, i) => {
      const c = (T.alle.includes(i + 1) ? 'da' : '') + (w.nr === i + 1 ? ' jetzt' : '');
      if (e.className !== c) e.className = c;
    });
    const neu = [
      this.setz(this.ziel, fertig ? (T.geschafft ? 'Geschafft!' : 'Nicht geschafft') : w.ziel),
      this.setz(this.regel, fertig ? T.bilanz : T.regel, taste),
      this.setz(this.kniff, fertig ? (T.geschafft ? `${T.name} zahlt ${fmtEuro(T.stake)}.` : `${T.name} behält die ${fmtEuro(T.stake)}.`) : T.kniff),
      this.setz(this.wette, fertig ? `${T.n === 1 ? 'Eine Ziehung' : `${T.n} Ziehungen`} für ${fmtCent(T.kosten)}, alles im Kaugummi-Heft.` : `Schaffst du es, zahlt ${T.name} ${fmtEuro(T.stake)}. ${T.glaubt} % im Chat glauben an dich.`),
    ];
    // (ein anderer Text oder eine andere Phase: Das Bild ist nicht mehr gleich groß)
    if (neu.includes(true) || !this.el.classList.contains(phase)) this.M = null;
    this.setz(this.losText, phase === 'angebot' ? (taste ? `${taste} Los!` : 'Tippe: Los!') : fertig ? `${T.alle.length} von 6 geschafft` : `Ziehung ${Math.min(w.n, T.n + T.faellt.length + 1)} von ${w.n}`, taste);
    this.balken.style.width = `${Math.round((phase === 'angebot' ? T.los : 0) * 1000) / 10}%`;
  }

  /**
   * Die Klassen der Tafel. In kleinen Fenstern passt nicht immer der ganze Text: Dann entfällt die Wette des Chats (das
   * Sprachstudio liest sie vor), und reicht das nicht, wird die Schrift kleiner, zur Not in zwei Schritten.
   */
  passe({ phase, geschafft }) {
    const stand = phase === 'fertig' ? (geschafft ? ' gut' : ' schlecht') : '';
    for (const eng of ['', ' eng1', ' eng1 eng2', ' eng1 eng2 eng3']) {
      this.el.className = `kg-tafel ${phase}${stand}${eng}`;
      if (this.text.scrollHeight <= this.text.clientHeight + 1) return;
    }
  }

  mal(T) {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (!this.M || this.dpr !== dpr) {
      this.passe(T);
      const b = this.bild.clientWidth;
      const h = this.bild.clientHeight;
      if (b < 40 || h < 40) return;
      this.dpr = dpr;
      this.M = masse(b, h);
      this.flaeche.width = Math.round(b * dpr);
      this.flaeche.height = Math.round(h * dpr);
    }
    malTafel(this.flaeche.getContext('2d'), this.M, T, this.schale, dpr);
  }
}
