// Prüfstand der Running Gags aus dem Stream des Eigentümers vom 21.11.2026 (src/game/gags.js und was sie zeigt):
// Herr Schönnbrun moderiert BrunnenTV (Bauchbinde, Logo, Hymne, Gruß im Chat, Album, Abspann), die Bezahlschranke, der
// Verein, Code ADAM, Geo-Tracker und Glotzometer, die Paketsuche, Schade Schokolade, der Mitleidskauf und die
// Mysterybox; dazu drei Punkte der Fahrt (das kleine Navi im Kärtchen der Drohnenansicht, Meter auf den letzten 1,5 km
// vor der Ausfahrt, der Tempomat am Blitzer) und die Grundregel aller Gags: Sie würfeln mit eigenem Zufall – ein
// Stream verläuft mit ihnen genauso wie ohne sie.
import { gameSource } from './lib/main-source.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { fmtNum, fmtCent } from '../src/util.js';
import { vorOrt } from '../src/ortsform.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { SCHOENNBRUN, ABSPANN_REISE, GAGS, SHOP, shopPrice, fillTemplate } from '../src/data.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { SPORT } from '../src/game/rubriken.js';
import { drawSchoennbrunLogo } from '../src/ui/schoennbrun.js';
import { StreamGags, GATE, VEREIN, CODE, TRACKER, PAKET, SCHADE, MITLEID, MYSTERY } from '../src/game/gags.js';
import { FACTS } from '../src/game/game.js';
import { thanksGroups } from '../src/ui/abspann.js';
import { UI } from '../src/ui/ui.js';
import { SCHRANKE, schrankeOf, buildSchranke } from '../src/world/xxl/schranke.js';
import { places } from '../src/map/graph.js';
import { WALTE, UEWAGEN, KNOELLCHEN, WISCHWASSER, INSELRADIO, ABBRUCH } from '../src/data-memes.js';
import { APOSTROPH } from '../src/data-apostroph.js';
import { STREET } from '../src/world/kit/layout.js';
import { MARKT_KAUF } from '../src/data-weihnachtsmarkt.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// der längste Hinweis am Rand, den die Prüfung der freien Sicht im Browser misst (tools/sicht-check.js): Kein Hinweis
// der Gags ist länger (in Zeichen), so bleibt auch er oben am Rand
const LONGEST_NOTICE = /der längste Hinweis des Spiels[^\n]*\n\s*clear\(\);\n\s*ui\.toast\('([^']+)'/.exec(read('tools/sicht-check.js'))[1];
const chars = (t) => [...t].length;

/** Fährt einen Stream, bis n Folgen BrunnenTV vorbei sind (höchstens secs Sekunden). */
function episodes(sim, n, secs = 1800) {
  const out = [];
  let tv = null;
  for (let t = 0; t < secs && out.length < n; t += 0.5) {
    sim.step(0.5);
    if (sim.game.tv && !tv) tv = { t0: sim.game.tv.t0, t1: Infinity, sport: sim.game.tv.rubrik === SPORT };
    if (!sim.game.tv && tv) {
      tv.t1 = sim.game.t;
      out.push(tv);
      tv = null;
    }
  }
  return out;
}

// --- 1. Herr Schönnbrun: das Logo ----------------------------------------------------------------------------------
{
  // eine Zeichenfläche zum Mitschreiben: jeder Punkt, jeder Bogen, jede Schrift
  const pts = [];
  const calls = {};
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return (...a) => {
        calls[k] = (calls[k] || 0) + 1;
        if (k === 'arc' || k === 'ellipse') {
          const r = k === 'arc' ? a[2] : Math.max(a[2], a[3]);
          pts.push([a[0] - r, a[1] - r], [a[0] + r, a[1] + r]);
        } else if (k === 'moveTo' || k === 'lineTo') pts.push([a[0], a[1]]);
        else if (k === 'quadraticCurveTo' || k === 'bezierCurveTo') for (let i = 0; i < a.length; i += 2) pts.push([a[i], a[i + 1]]);
      };
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
  const [x, y, s] = [10, 20, 60];
  drawSchoennbrunLogo(ctx, x, y, s);
  ok(!calls.fillText && !calls.strokeText, 'Logo: mit Schrift (die Bauchbinde nennt ihn)');
  ok(calls.save === 1 && calls.restore === 1, 'Logo: save/restore nicht paarweise');
  ok(calls.fill >= 15 && calls.stroke >= 4, `Logo: nur ${calls.fill} Flächen und ${calls.stroke} Striche`);
  const out = pts.filter(([px, py]) => px < x - 0.01 || px > x + s + 0.01 || py < y - 0.01 || py > y + s + 0.01);
  ok(out.length === 0, `Logo: ${out.length} Punkte außerhalb seines Quadrats`);
  // Plakette rund und mittig: der äußerste Bogen sitzt in der Mitte und füllt fast das ganze Quadrat
  const left = Math.min(...pts.map((q) => q[0]));
  const right = Math.max(...pts.map((q) => q[0]));
  ok(Math.abs(left - (x + s * 0.02)) < 0.01 && Math.abs(right - (x + s * 0.98)) < 0.01, `Logo: Plakette ${left.toFixed(2)}…${right.toFixed(2)}`);
  console.log(`  Logo: ${calls.fill} Flächen, ${calls.stroke} Striche, ohne Schrift, im Quadrat`);
}

// --- 1. Herr Schönnbrun: Bauchbinde, Album, Abspann, Hymne (im Quelltext) --------------------------------------------
{
  const ui = read('src/ui/ui.js');
  const css = read('docs/style.css');
  const album = read('src/ui/album.js');
  const audio = read('src/audio.js');
  ok(/schoennbrunBadge\(document, 'brunnentv-badge', \d+\)/.test(ui), 'ui.js: die Bauchbinde zeigt das Logo nicht');
  ok(/'brunnentv-host', logo, SCHOENNBRUN\.host\)/.test(ui), 'ui.js: die Bauchbinde nennt Herrn Schönnbrun nicht');
  ok(SCHOENNBRUN.host === 'mit Herrn Schönnbrun' && SCHOENNBRUN.name === 'Herr Schönnbrun', 'data.js: Schreibweise von Herrn Schönnbrun');
  // (groß und klein, dazu noch kleiner auf 360 px breiten Handys)
  ok((css.match(/\.brunnentv-badge\s*\{/g) || []).length >= 2, 'style.css: das Logo hat nicht für beide Größen eine Regel');
  ok(/schoennbrunBadge\(document, 'album-badge', \d+\)/.test(album) && /SCHOENNBRUN\.host/.test(album), 'album.js: das Album nennt Herrn Schönnbrun nicht');
  ok(/schoennbrunHymne\(\)/.test(audio) && !/speak|lyrics|Text/.test(audio.slice(audio.indexOf('schoennbrunHymne()'), audio.indexOf('schoennbrunHymne()') + 1400)), 'audio.js: keine Hymne (oder eine mit Text)');
  const row = ABSPANN_REISE.find((r) => r[0] === 'BrunnenTV');
  ok(row && row[1].includes('mit Herrn Schönnbrun'), 'Abspann: BrunnenTV nennt Herrn Schönnbrun nicht');
  for (const g of SCHOENNBRUN.gruss) ok(/Schönnbrun|Hymne/.test(g) && g.length <= 48, `Gruß zu lang oder ohne Namen: ${g}`);
  ok(new Set(SCHOENNBRUN.gruss).size === SCHOENNBRUN.gruss.length && SCHOENNBRUN.gruss.length >= 6, 'Grüße: zu wenige oder doppelt');
}

// --- 1. Herr Schönnbrun: jede Folge im simulierten Stream ------------------------------------------------------------
{
  let all = 0;
  for (const seed of [2, 7]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const { game, log } = sim;
    const hymne = [];
    // stream-sim erfasst nur die Untertitel durchs Megafon. Beim Sport bleibt das Megafon im Wagen.
    const ohne = [];
    const adam = game.ui.adam.bind(game.ui);
    game.ui.adam = (...args) => {
      const line = adam(...args);
      ohne.push({ t: game.t, label: line.label, text: line.text });
      return line;
    };
    game.audio.schoennbrunHymne = () => hymne.push(game.t);
    const eps = episodes(sim, 2);
    ok(eps.length === 2, `Seed ${seed}: nur ${eps.length} Folgen`);
    for (const e of eps) {
      const inside = (t) => t >= e.t0 && t <= e.t1;
      const h = hymne.filter(inside);
      ok(h.length === 1 && Math.abs(h[0] - e.t0 - TV.card) < 0.1, `Seed ${seed}, Folge um ${e.t0.toFixed(0)} s: Hymne ${h.map((t) => (t - e.t0).toFixed(2)).join(', ') || 'nie'}`);
      const greet = log.chat.filter((m) => inside(m.t) && m.gag && SCHOENNBRUN.gruss.includes(m.text));
      ok(greet.length >= 1 && greet.length <= 2, `Seed ${seed}, Folge um ${e.t0.toFixed(0)} s: ${greet.length} Grüße an Herrn Schönnbrun`);
      ok(greet.every((m) => m.t >= e.t0 + TV.chat && m.t <= e.t0 + TV.chat + 3), `Seed ${seed}: Gruß zur falschen Zeit`);
      ok(new Set(greet.map((m) => m.text)).size === greet.length, `Seed ${seed}: derselbe Gruß zweimal`);
      const mega = log.speak.filter((x) => inside(x.t) && x.who === 'megafon');
      if (e.sport) {
        const saetze = ohne.filter((x) => inside(x.t));
        const namen = [SCHOENNBRUN.name, SPORT.reporter, SCHOENNBRUN.name, SCHOENNBRUN.name];
        ok(!mega.length && saetze.length === namen.length && saetze.every((x, i) => x.label === namen[i]), `Seed ${seed}: Sport mit Megafon oder falschen Namen: ${saetze.map((x) => x.label)}`);
        ok(SPORT.fragen.includes(saetze[1]?.text), `Seed ${seed}: unerwartete Reporterfrage: ${saetze[1]?.text}`);
      } else {
        ok(mega.length > 0 && mega.every((x) => x.label === SCHOENNBRUN.label), `Seed ${seed}: Megafon in der Folge ohne Herrn Schönnbrun`);
      }
      all++;
    }
    ok(log.chat.filter((m) => m.gag && SCHOENNBRUN.gruss.includes(m.text) && !eps.some((e) => m.t >= e.t0 && m.t <= e.t1)).length === 0, `Seed ${seed}: Gruß an Herrn Schönnbrun außerhalb einer Folge`);
  }
  console.log(`  Herr Schönnbrun: ${all} Folgen mit Hymne bei ${TV.card} s, Gruß im Chat und Sprechernamen`);
}

// --- 2. Bezahlschranke: wo sie steht --------------------------------------------------------------------------------
{
  const towns = places.filter((p) => schrankeOf({ kind: 'stadt', place: p.i, s0: 0, s1: 500 }));
  ok(towns.length > places.length * 0.15 && towns.length < places.length * 0.25, `Schranke in ${towns.length} von ${places.length} Orten`);
  ok(towns.some((p) => p.name === 'Hanau'), 'Hanau (erster Ort vieler Fahrten) ohne Schranke');
  ok(!schrankeOf({ kind: 'stadt', place: 165, s0: 0, s1: 500, start: true }) && !schrankeOf({ kind: 'park', place: 165, s0: 0, s1: 500 }) && !schrankeOf({ kind: 'ab', s0: 0, s1: 500 }), 'Schranke im Startort, im Ladepark oder auf der Autobahn');
  // hinter der Ortstafel (u 6), vor der ersten Laterne (ab u 14); Pfosten auf dem Streifen, Arm über der eigenen Spur
  ok(SCHRANKE.u > 6 + 2 && SCHRANKE.u < 14 - 1, `Schranke bei u ${SCHRANKE.u}`);
  ok(SCHRANKE.x > STREET.curbR + 0.2 && SCHRANKE.x < STREET.curbR + STREET.strip - 0.3, `Pfosten bei x ${SCHRANKE.x}`);
  const tip = SCHRANKE.x - SCHRANKE.arm;
  ok(tip < STREET.lane - 1.2 && tip > (STREET.lane + STREET.other) / 2, `Arm reicht bis x ${tip.toFixed(2)} (eigene Spur ${STREET.lane}, Gegenspur ${STREET.other})`);
  const rig = buildSchranke();
  ok(rig.k === 1, 'Schranke steht nicht offen da');
  const tipY = () => {
    rig.group.updateMatrixWorld(true);
    let y = -Infinity;
    rig.group.traverse((o) => {
      if (!o.isMesh || o.parent === rig.group) return;
      o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      y = Math.max(y, b.max.y);
    });
    return y;
  };
  ok(tipY() > SCHRANKE.arm * 0.9, `Offen ragt der Arm nur bis ${tipY().toFixed(2)} m`);
  rig.set(0);
  ok(Math.abs(tipY() - SCHRANKE.h - 0.075) < 0.05, `Zu liegt der Arm nicht waagrecht (${tipY().toFixed(2)} m)`);
  console.log(`  Bezahlschranke: in ${towns.length} Orten (u ${SCHRANKE.u} m, Arm bis x ${tip.toFixed(2)}), offen bis ${(SCHRANKE.h + SCHRANKE.arm).toFixed(1)} m hoch`);
}

/**
 * Ein Spiel zum Prüfen der Gags ohne Welt und Grafik: Spielzeit, Warteschlange, Chat, Spenden, OMI, der Wagen auf
 * einer geraden Fahrt durch die Abschnitte secs (mit Schranke: world.gate merkt sich die Stellung je Abschnitt).
 */
function fakeGame(secs, { gate = true } = {}) {
  const g = {
    t: 0, queue: [], chat: [], donations: [], omi: [], gates: new Map(), tv: null, charging: false, viewers: 500, funkloch: 0,
    player: { s: 0, speed: 0, kmh: 0 },
    fits: () => true,
    world: { trip: () => ({ cur: { sections: secs }, section: { kind: 'ab' } }) },
    navi: { target: null, stopping: null, inTown: false },
    ui: { chat: (m) => g.chat.push({ t: g.t, ...m }), toast() {} },
    audio: { pling() {} },
    cockpit: {},
    later: (d, fn) => g.queue.push({ at: g.t + d, fn }),
    donate: (name, amount, what, o) => g.donations.push({ t: g.t, name, amount, what, line: o.line }),
    say: (text, mood, o) => g.omi.push({ t: g.t, text, o }),
  };
  if (gate) g.world.gate = (sec, k) => g.gates.set(sec, Math.min(1, Math.max(0, k)));
  g.gags = new StreamGags(g);
  g.step = (dt, accel = 0) => {
    g.t += dt;
    const due = g.queue.filter((q) => q.at <= g.t);
    g.queue = g.queue.filter((q) => q.at > g.t);
    for (const q of due) q.fn();
    g.player.speed = Math.max(0, Math.min(75, g.player.speed + accel * dt));
    g.player.kmh = g.player.speed * 3.6;
    g.player.s += g.player.speed * dt;
    g.gags.update(dt);
  };
  return g;
}

// --- 2. Bezahlschranke: sie hält niemanden auf, ist selten, und der Chat zahlt -------------------------------------
{
  const town = (s0) => ({ kind: 'stadt', place: 165, s0, s1: s0 + 500 });
  // Neun Lkw reichen bis vor den Zahlbereich. Nur eine durchgehende,
  // stehende Schlange bis zum Spieler löst die Zahlung schon hier aus.
  for (const fall of ['Stau', 'weit weg', 'Lücke', 'rollt', 'andere Strecke']) {
    const sec = town(1000);
    const strecke = [sec];
    const g = fakeGame(strecke);
    const s = schrankeOf(sec).s;
    g.t = g.gags.gateT;
    g.player.s = s - 236;
    g.gags.chance = () => true;
    g.gags.updateGate();
    ok(g.gates.get(sec) === 0, 'Schranke schließt nicht, ' + fall);
    const cars = Array.from({ length: 9 }, (_, i) => ({ weg: true, speed: 0, s: s - 11.75 - i * 19.5 }));
    if (fall === 'Lücke') cars[4].weg = false;
    if (fall === 'rollt') cars[4].speed = 4;
    if (fall === 'andere Strecke') strecke.length = 0;
    g.traffic = { cars: cars.reverse() };
    g.player.s = s - (fall === 'weit weg' ? 250 : 183);
    for (let i = 0; i < 120; i++) g.step(1 / 30);
    const zahl = fall === 'Stau' ? 1 : 0;
    ok(g.donations.length === zahl && g.omi.length === zahl, fall + ' vor dem Zahlbereich: ' + g.donations.length + ' Zahlungen, ' + g.omi.length + ' Ansagen');
    if (zahl) ok(g.gates.get(sec) === 1, 'Schranke bleibt bei langer Schlange zu');
    ok(g.traffic.cars[0] === cars[0] && cars[0].s < cars[1].s, 'Reihenfolge der Fahrzeuge verändert');
  }

  // Wenn die Sperrfrist erst kurz vor einem Ort endet, ist ein Mitfahrer womöglich schon unter dem Arm.
  // Entfernungen der Lkw-Front aus der Fahrt nach Wolfsburg (mitverkehr, Keim 3, 95 m Vorsprung, Wunsch 90).
  for (const [luft, kmh, los, zu] of [[4.15, 50.2, true, false], [-5.63, 49.8, true, false], [27.95, 55.3, true, false],
    [60.68, 61.6, true, true], [-19.44, 50, true, true], [4.15, 50.2, false, false], [60.68, 61.6, false, false]]) {
    const sec = town(1000);
    const s = schrankeOf(sec).s;
    const g = fakeGame([sec]);
    const lkw = { weg: true, s: s - luft - 16.5 / 2, len: 16.5, speed: kmh / 3.6, f: { s0: 3 } };
    g.traffic = { cars: [lkw] };
    g.t = g.gags.gateT;
    g.player.s = s - 236;
    g.player.speed = 63 / 3.6;
    let lose = 0;
    g.gags.rnd = () => { lose++; return los ? GATE.play - Number.EPSILON : GATE.play; };
    g.gags.updateGate();
    const fall = `Lkw ${luft} m vor dem Arm bei ${kmh} km/h, Los ${los}`;
    ok((g.gates.get(sec) === 0) === zu && !!g.gags.gate === zu, `${fall}: Schranke soll ${zu ? 'schließen' : 'offen bleiben'}`);
    // Der Lkw ist durch. Am selben Ort kein zweiter Versuch und nach ausgelassenem Gag keine neue Sperrfrist.
    g.traffic.cars.length = 0;
    g.gags.updateGate();
    ok(lose === 1 && g.gags.gatesSeen.size === 1 && !!g.gags.gate === zu && g.gags.gateT === g.t + (zu ? GATE.gap : 0), `${fall}: Los, Sperrfrist oder Wiederholung falsch`);
  }
  let played = 0;
  let worst = Infinity;
  for (const [v0, acc] of [[3, 0], [8, 0], [14, 0], [25, 0], [40, 0], [75, 0], [4, 6], [10, 9], [0, 4]]) {
    for (let seed = 1; seed <= 12; seed++) {
      const sec = town(3000);
      const g = fakeGame([sec]);
      g.gags.reset(seed);
      // Für jedes Tempo alle zwölf Lose gleichmäßig verteilen. Verschobene Zufallsfolgen ließen
      // teilweise nur 57 von 108 Anfahrten übrig. Die Fahrt durch 40 Orte unten lost frei aus.
      const chance = g.gags.chance.bind(g.gags);
      g.gags.chance = (p) => p === GATE.play ? (seed - 1) / 12 < p : chance(p);
      g.t = 60;
      g.player.speed = v0;
      g.player.s = sec.s0 + SCHRANKE.u - 2000;
      let kAt = null;
      let tAt = null;
      let paid = null;
      while (g.player.s < sec.s0 + SCHRANKE.u + 50 && g.t < 2000) {
        g.step(1 / 30, acc);
        if (g.player.speed === 0 && acc === 0) g.player.speed = v0;
        if (paid === null && g.donations.length) paid = g.t;
        // die Front des Wagens (gut 2 m vor seiner Mitte) erreicht den Arm
        if (kAt === null && g.player.s + 2.5 >= sec.s0 + SCHRANKE.u) {
          kAt = g.gates.has(sec) ? g.gates.get(sec) : 1;
          tAt = g.t;
        }
      }
      ok(g.gates.has(sec) === (seed <= 9), `Tempo ${v0} m/s, Saat ${seed}: falsche Auslosung`);
      if (!g.gates.has(sec)) continue;
      played++;
      ok(kAt === 1, `Tempo ${v0} m/s (+${acc} m/s²), Saat ${seed}: Schranke bei der Ankunft ${kAt.toFixed(2)} offen`);
      ok(paid !== null && g.donations.length === 1 && g.donations[0].amount >= 0.5 && g.donations[0].amount <= 2, `Saat ${seed}: Spende ${JSON.stringify(g.donations)}`);
      worst = Math.min(worst, tAt - (paid + GATE.open));
      ok(g.gates.get(sec) === 1, 'Schranke nach der Durchfahrt nicht offen');
      const spam = g.chat.filter((m) => GAGS.schranke.spam.includes(m.text));
      ok(spam.length >= 2 && spam.length <= 3 && spam.every((m) => m.gag), `Saat ${seed}: ${spam.length} Rufe „Bezahlschranke“`);
      ok(g.omi.length === 1 && g.omi[0].text === GAGS.schranke.omi && g.omi[0].o.priority === false, 'OMI zur Schranke: nicht genau einmal, oder mit Vorrang');
      ok(/Bezahlschranke – Schranke auf!/.test(g.donations[0].line) && g.donations[0].line.includes(g.donations[0].name), `James: ${g.donations[0].line}`);
    }
  }
  ok(played === 81, `Schranke ${played}× statt 81× gespielt`);
  ok(worst > 2.5, `Schranke ist nur ${worst.toFixed(2)} s vor dem Wagen ganz offen`);
  // selten: höchstens eine je GATE.gap Sekunden, nie in den ersten GATE.first Sekunden; ohne world.gate gibt es keine
  {
    const secs = [];
    for (let i = 0; i < 40; i++) secs.push(town(1000 + i * 700));
    const g = fakeGame(secs);
    g.gags.reset(3);
    g.player.speed = 14;
    const starts = [];
    while (g.player.s < 1000 + 40 * 700 && g.t < 5000) {
      const n = g.donations.length;
      g.step(1 / 10);
      if (g.donations.length > n) starts.push(g.t);
    }
    const gaps = starts.slice(1).map((t, i) => t - starts[i]);
    ok(starts.length >= 4 && starts[0] > GATE.first && gaps.every((d) => d >= GATE.gap - 1), `Schranken um ${starts.map((t) => t.toFixed(0)).join(', ')} s`);
    const off = fakeGame(secs, { gate: false });
    off.player.speed = 14;
    for (let i = 0; i < 20000; i++) off.step(1 / 10);
    ok(off.donations.length === 0 && !off.chat.some((m) => GAGS.schranke.spam.includes(m.text)), 'Ohne Schranken in der Welt spielt der Gag doch');
    console.log(`  Bezahlschranke: ${played} Durchfahrten (3–75 m/s, auch beschleunigend) – offen spätestens ${worst.toFixed(1)} s vor dem Wagen; ${starts.length} in ${(g.t / 60).toFixed(0)} min durch 40 Schranken-Orte`);
  }
}

// --- 3. Der Verein: gegründet, Beitritte, Zahl nur in der Abrechnung, Namen im Abspann ----------------------------
{
  const G = GAGS.verein;
  let joins = 0;
  for (const seed of [4, 9]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const { game, log } = sim;
    sim.step(7200);
    const james = log.chat.filter((m) => m.bot === 'james' && m.gag);
    const found = james.filter((m) => m.text === G.gruendung);
    ok(found.length === 1 && found[0].t >= VEREIN.found[0] && found[0].t <= VEREIN.found[1] + 15, `Seed ${seed}: Gründung ${found.map((m) => m.t.toFixed(0)).join(', ')}`);
    // (wer in den letzten Sekunden beitreten will, wird erst danach begrüßt)
    const asks = log.chat.filter((m) => m.gag && G.beitreten.includes(m.text) && m.t < game.t - 2);
    const welcome = G.willkommen.map((w) => new RegExp('^' + w.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace('{name}', '(.+)') + '$'));
    const hellos = james.filter((m) => welcome.some((re) => re.test(m.text)) && m.t < game.t - 0.1);
    const members = game.gags.report().verein.members;
    ok(asks.length >= 2 && hellos.length === asks.length && members.length >= asks.length && members.length <= asks.length + 1, `Seed ${seed}: ${asks.length} Anträge, ${hellos.length} Begrüßungen, ${members.length} Mitglieder in 2 h`);
    // höchstens zwei Vereins-Momente (Gründung oder Beitritt) in jeder Stunde (der Eigentümer, 19.12.2026: „Mach maximal
    // 2 pro Stunde.“), und kein Lästern mehr dazu
    const momente = [...found, ...asks].map((m) => m.t).sort((a, b) => a - b);
    const dicht = momente.filter((t, i) => i >= 2 && t - momente[i - 2] < 3600);
    ok(dicht.length === 0, `Seed ${seed}: drei Vereins-Momente in einer Stunde: ${momente.map((t) => t.toFixed(0)).join(', ')} s`);
    const verein = log.chat.filter((m) => m.gag && (G.beitreten.includes(m.text) || /Verein|Brunnenfreund/.test(m.text)));
    ok(verein.length <= 2 * momente.length, `Seed ${seed}: ${verein.length} Vereinszeilen zu ${momente.length} Momenten`);
    ok(new Set(members).size === members.length, `Seed ${seed}: ein Mitglied doppelt`);
    asks.forEach((a, i) => {
      const h = hellos[i];
      ok(h && h.t - a.t >= 1.1 - 1e-9 && h.t - a.t <= 1.8 + 0.05 && h.text.includes(a.name) && members[i] === a.name, `Seed ${seed}: Antrag von ${a.name} um ${a.t.toFixed(0)} s, Begrüßung ${h && h.text}`);
      ok(!/\d/.test(h ? h.text.replace(a.name, '') : ''), `Seed ${seed}: James nennt eine Zahl: ${h && h.text}`);
      if (i) ok(a.t - asks[i - 1].t >= VEREIN.join[0] - 0.1, `Seed ${seed}: Beitritte nach ${(a.t - asks[i - 1].t).toFixed(1)} s`);
    });
    ok(asks.every((a) => !a.at.tv && !a.at.charging), `Seed ${seed}: Beitritt mitten in einer Szene`);
    // weder Abrechnung noch Abspann nennen den Verein (Eigentümer, 23./24.11.2026: komplett raus)
    const F = game.supporters();
    ok(!thanksGroups(F).some((x) => x.id === 'verein' || x.title === G.name), `Seed ${seed}: der Verein steht im Abspann`);
    joins += members.length;
  }
  {
    // am Abspann eines Streams mit gegründetem Verein geprüft (Audit 3, Befund 10)
    const { renderAbspann, overAus } = await import('./lib/abspann.mjs');
    // (bis jemand beigetreten ist. Vorher fuhr der Stream feste 2.300 Sekunden, und in der Rüttel-Probe mit der
    // Verschiebung 7 bot nach der ersten Folge niemand mehr: zu Ende nach acht Minuten, der Verein noch ohne Mitglied)
    const over = await overAus({ secs: 7200, bis: (g) => g.gags.verein.members.length > 0 });
    const text = renderAbspann(over).text;
    ok(over.gags.verein && over.gags.verein.members.length && !text.includes(over.gags.verein.name) && !/Verein/.test(text), 'Abrechnung oder Abspann nennen den Verein (Eigentümer, 24.11.2026: komplett raus)');
  }
  ok(/gags: this\.gags\.report\(\)/.test(gameSource()), 'game.js: Game.end gibt den Gags nichts mit');
  ok(thanksGroups({}).length === 0 && !thanksGroups({ verein: null }).some((x) => x.id === 'verein'), 'Abspann: Verein ohne Gründung');
  console.log(`  Verein „${G.name}“: ${joins} Beitritte in 2 × 2 h (höchstens zwei Vereins-Momente je Stunde), James begrüßt jeden ohne Zahl, Abrechnung und Abspann nennen ihn nicht`);
}

// --- 4. Nur mit Code ADAM: die Plüschbrause im Shop und im Chat -----------------------------------------------------
{
  const coded = SHOP.filter((x) => x.code);
  const it = SHOP.find((x) => x.id === 'brause');
  ok(coded.length === 1 && it && it.code.name === 'ADAM' && it.code.off === 10 && it.cat === 'Spaß', 'Shop: Code ADAM nicht genau an der Plüschbrause-Kiste');
  ok(shopPrice(it, 0) === 171 && it.prices[0] === 190, `Shop: Plüschbrause kostet ${shopPrice(it, 0)} statt 171 €`);
  ok(SHOP.filter((x) => !x.code).every((x) => x.prices.every((p, l) => shopPrice(x, l) === p)), 'Shop: ein Artikel ohne Code kostet anders');
  const menus = read('src/ui/menus.js');
  const main = read('src/main.js');
  ok(/const price = shopPrice\(it, lvl\);/.test(menus) && /'shop-code-tag', code, `Code \$\{it\.code\.name\} −\$\{it\.code\.off\}\\u00a0%`/.test(menus) && /el\('s', '', code, fmtEuro\(it\.prices\[lvl\]\)\)/.test(menus), 'menus.js: der Shop zeigt den Code nicht (oder rechnet anders)');
  ok(/const price = shopPrice\(it, lvl\);/.test(main), 'main.js: der Kauf rechnet ohne Code');
  ok(/\.shop-code \{/.test(read('docs/style.css')), 'style.css: kein Aussehen für den Code');
  // Plüschbrause ist zuckerfrei (Eigentümer, 24.11.2026) und heißt nie wie die echte Marke: kein Text verbindet sie mit
  // Zucker (außer „zuckerfrei“), und „Holy“ steht nirgends im Spiel
  {
    const toast = read('src/game/akku.js').match(/g\.up\.brause \? '([^']+)'/);
    const texts = [...GAGS.code.chat, ...GAGS.code.antwort, it.name, it.desc, it.effect(0), toast ? toast[1] : 'kein Brause-Hinweis'];
    const sweet = texts.filter((t) => /zucker/i.test(t.replace(/zuckerfrei|null Zucker/gi, '')) || t === 'kein Brause-Hinweis');
    ok(!sweet.length, `Plüschbrause mit Zucker: ${sweet.join(' | ')}`);
    const holy = ['src/data.js', 'src/game/akku.js', 'src/game/gags.js'].filter((f) => /\bHoly\b/.test(read(f)));
    ok(!holy.length, `der echte Markenname steht im Spiel: ${holy.join(', ')}`);
  }
  // die Wirkung: der Schub nach dem Ladestopp hält 10 statt 6 s (Bananensaft macht ihn, die Brause verlängert ihn)
  for (const [up, want] of [[{}, 6], [{ brause: 1 }, 10]]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 2, upgrades: up });
    sim.step(5);
    sim.game.akku.sugarDue = true;
    sim.game.offAutobahn = false;
    sim.game.update(1 / 30, { steer: 0, throttle: 0, brake: 0 }, null);
    ok(Math.abs(sim.p.sugar - want) < 0.1, `Zuckerschub mit ${JSON.stringify(up)}: ${sim.p.sugar.toFixed(2)} s statt ${want}`);
  }
  // im Chat: erst nach CODE.first, dann alle CODE.every Sekunden (nie in einer Szene), manchmal eine Antwort
  const C = GAGS.code;
  let n = 0;
  for (const seed of [3, 8]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    sim.step(2400);
    const lines = sim.log.chat.filter((m) => m.gag && C.chat.includes(m.text));
    const replies = sim.log.chat.filter((m) => m.gag && C.antwort.includes(m.text));
    const gaps = lines.slice(1).map((m, i) => m.t - lines[i].t);
    ok(lines.length >= 5 && lines.length <= 14 && lines[0].t >= CODE.first[0] && gaps.every((d) => d >= CODE.every[0] - 0.1), `Seed ${seed}: Code ADAM um ${lines.map((m) => m.t.toFixed(0)).join(', ')} s`);
    ok(lines.every((m) => !m.at.tv && !m.at.charging), `Seed ${seed}: Code ADAM mitten in einer Szene`);
    ok(replies.every((r) => lines.some((m) => r.t - m.t >= 1.2 - 1e-9 && r.t - m.t <= 2.6 + 0.05)) && replies.length <= lines.length, `Seed ${seed}: ${replies.length} Antworten auf ${lines.length} Erinnerungen`);
    n += lines.length;
  }
  ok(C.chat.every((l) => /Code ADAM|CODE ADAM/.test(l)) && C.chat.filter((l) => /10 %/.test(l)).length >= 3, 'Code ADAM: eine Zeile ohne Code');
  console.log(`  Code ADAM: Plüschbrause-Kiste (zuckerfrei) 190 € → ${shopPrice(it, 0)} €, Schub 10 s; ${n} Erinnerungen in 2 × 40 min`);
}

// --- 5. Geo-Tracker und Glotzometer: was sie sagen, stimmt ----------------------------------------------------------
{
  const T = GAGS.tracker;
  const tags = (l) => (l.startsWith('[') ? l.slice(1, l.indexOf(']')).split(' ') : []);
  // jede Zeile der Gags, die etwas über den Moment behauptet, trägt ihr Stichwort (und nur bekannte)
  const all = Object.entries(GAGS).flatMap(([k, v]) => Object.entries(v).flatMap(([j, x]) => (Array.isArray(x) ? x.filter((l) => typeof l === 'string').map((l) => [k + '.' + j, l]) : typeof x === 'string' ? [[k + '.' + j, x]] : [])));
  for (const [where, l] of all) {
    ok(tags(l).every((k) => k in FACTS), `${where}: unbekanntes Stichwort in „${l}“`);
    if (/Geo-Tracker|gleich in|kommt gleich/.test(l)) ok(tags(l).includes('gleich'), `${where}: „${l}“ ohne Stichwort gleich`);
    if (/Glotzometer.*\{n\}|\{n\}.*(Zuschauer|zu|Leute)/.test(l)) ok(tags(l).includes('glotz'), `${where}: „${l}“ ohne Stichwort glotz`);
  }
  let geo = 0;
  let glotz = 0;
  let wuerfe = 0;
  let gelegenheiten = 0;
  for (const seed of [1, 6]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const { game } = sim;
    const said = [];
    const zeile = (text) => ({ t: game.t, text, next: game.gags.nextTown(), viewers: fmtNum(Math.round(game.viewers)), gleich: FACTS.gleich(game), glotzOk: FACTS.glotz(game), scene: !!(game.tv || game.charging) });
    const say = game.gags.say.bind(game.gags);
    game.gags.say = (text, name) => {
      said.push(zeile(text));
      say(text, name);
    };
    // Je Ort fällt der Würfel nur einmal (TRACKER.geo). Bei Rüttel 1 kam für Keim 6 keine Zeile.
    // Auf derselben Fahrt hört ein zweiter Tracker mit, der jede Gelegenheit nutzt. Seine Zeilen
    // prüfen wir für sich, die Häufigkeit unten zählt allein den echten Chat.
    const probe = new StreamGags(game);
    const immer = [];
    probe.rnd = () => 0;
    probe.glotzT = Infinity;
    probe.say = (text) => immer.push(zeile(text));
    // Auch beim echten Würfel darf keine fällige Meldung verloren gehen: Liegt der Ort nach
    // der Verzögerung noch voraus, kommt genau eine Zeile, sonst keine (updateTracker).
    const tracker = game.gags.updateTracker.bind(game.gags);
    const later = game.gags.later.bind(game.gags);
    const meldung = (dt, fn) => later(dt, () => {
      const n = said.length;
      const soll = FACTS.gleich(game) ? 1 : 0;
      fn();
      ok(said.length - n === soll, `Seed ${seed}: Geo-Tracker um ${game.t.toFixed(1)} s ${said.length - n}×, erwartet ${soll}×`);
    });
    // Gewürfelt wird genau dann, wenn ein neuer Ort voraus liegt, keine Szene läuft und die Sperre nach dem letzten
    // Treffer um ist. Das gilt je Aufruf: Über die ganze Fahrt gezählt verdeckt ein Wurf zu viel einen fehlenden.
    const chance = game.gags.chance.bind(game.gags);
    let ort = null;
    let frei = 0;
    const wurf = (p) => {
      const treffer = chance(p);
      if (p === TRACKER.geo) wuerfe++;
      if (p === TRACKER.geo && treffer) frei = game.t + TRACKER.gap + 2.2;
      return treffer;
    };
    game.gags.updateTracker = () => {
      const voraus = game.gags.nextTown();
      const neu = voraus ? voraus.sec.place + '@' + Math.round(voraus.sec.s0) : ort;
      const soll = neu !== ort && !(game.tv || game.charging || game.automat) && game.t >= frei ? 1 : 0;
      const vorher = wuerfe;
      ort = neu;
      Object.assign(game.gags, { later: meldung, chance: wurf });
      tracker();
      Object.assign(game.gags, { later, chance });
      if (soll || wuerfe > vorher) ok(wuerfe - vorher === soll, `Seed ${seed}: Geo-Tracker würfelt um ${game.t.toFixed(1)} s ${wuerfe - vorher}×, erwartet ${soll}×`);
      probe.updateTracker();
    };
    sim.step(2400);
    const g1 = said.filter((x) => /Geo-Tracker/.test(x.text));
    const g2 = said.filter((x) => /Glotzometer/.test(x.text));
    for (const x of [...g1, ...immer]) ok(/Geo-Tracker/.test(x.text) && x.gleich && x.next && x.text.includes(x.next.name) && x.next.d <= TRACKER.near, `Seed ${seed}: „${x.text}“ um ${x.t.toFixed(0)} s, voraus ${x.next ? x.next.name + ' in ' + x.next.d.toFixed(0) + ' m' : 'nichts'}`);
    for (const x of g2) ok(x.glotzOk && x.text.includes(x.viewers) && !x.scene, `Seed ${seed}: „${x.text}“ bei ${x.viewers} Zuschauern`);
    ok(immer.length >= 1 && g2.length >= 4, `Seed ${seed}: ${immer.length} Meldungen des Geo-Trackers bei jeder Gelegenheit, ${g2.length} des Glotzometers in 40 min`);
    for (const liste of [g1, immer]) ok(liste.slice(1).every((x, i) => x.t - liste[i].t >= TRACKER.gap - 0.1), `Seed ${seed}: Geo-Tracker zu oft`);
    ok([...said, ...immer].every((x) => !/\[/.test(x.text)), `Seed ${seed}: ein Stichwort steht im Chat`);
    geo += g1.length;
    glotz += g2.length;
    gelegenheiten += immer.length;
  }
  // Wie oft er sich meldet: Der Würfel fällt bei jeder Gelegenheit (oben je Aufruf geprüft), also mindestens so oft, wie
  // der zweite Tracker sich meldet (der trifft immer und wartet danach am längsten), und meistens trifft er. (Vorher
  // stand hier „mindestens dreimal in 2 × 40 min“: eine Glückszahl, mit Rüttel 2 waren es am 22.12.2026 zwei von sechs.)
  ok(wuerfe >= gelegenheiten && TRACKER.geo > 0.5 && geo >= 1, `Geo-Tracker ${geo}× in 2 × 40 min, gewürfelt ${wuerfe}× bei ${gelegenheiten} Gelegenheiten`);
  // Im Zielort kommt der Ort dahinter nicht „gleich“: Erst hält der Wagen am Brunnen, und das nächste Gebot führt vielleicht
  // ganz woandershin (Code-Audit 11 R72-A2, 23.12.2026: Am Brunnen in Valletta hieß es „Mdina kommt gleich 👀“). Auf der
  // Fahrt nach Valletta liegen erst Mellieha und Mdina am Weg und hinter dem Brunnen in Reichweite wieder Mdina. Überall
  // sonst ist der nächste Ort voraus der gemeinte, auch in einem Ort auf dem Weg und wieder ab der Folge.
  const [von, nach] = ['Mdina', 'Valletta'].map((name) => places.findIndex((p) => p.name === name));
  const fahrt = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, start: places[von].node, place: von });
  const { game: spiel, trip, p: wagen } = fahrt;
  const nv = spiel.navi;
  const bilder = { ziel: 0, brunnen: 0, durch: 0, danach: 0 };
  let folge = false;
  for (let i = 0; i < 30 * 600 && bilder.danach < 30; i++) {
    // (das Ziel steht fest: Jedes Gebot des Chats wird gleich wieder überboten)
    if (!folge && !nv.stopping && nv.target?.place !== nach) nv.overbid(wagen.s, 'Prüfstand', 10, nv.targets.find((t) => t.place === nach));
    fahrt.step(fahrt.DT);
    folge ||= !!spiel.tv;
    const voraus = trip.cur.sections.find((c) => c.kind === 'stadt' && c.s0 > wagen.s && c.s0 - wagen.s <= TRACKER.near);
    const ort = trip.section.kind === 'stadt' ? trip.section.place : -1;
    const amZiel = ort === nach && !folge;
    const next = spiel.gags.nextTown();
    const soll = amZiel || !voraus ? null : voraus;
    ok((next?.sec ?? null) === soll, `Fahrt nach Valletta, ${spiel.t.toFixed(1)} s (${ort < 0 ? 'zwischen zwei Orten' : places[ort].name}${folge ? ', nach der Folge' : ''}): gleich kommt ${next ? next.name : 'nichts'}, erwartet ${soll ? places[soll.place].name : 'nichts'}`);
    ok(FACTS.gleich(spiel) === !!next, `Fahrt nach Valletta, ${spiel.t.toFixed(1)} s: das Stichwort gleich passt nicht zum Geo-Tracker`);
    if (!voraus) continue;
    if (amZiel) bilder[nv.stopping ? 'brunnen' : 'ziel']++;
    else if (folge && !spiel.tv) bilder.danach++;
    else if (ort >= 0) bilder.durch++;
  }
  ok(bilder.ziel + bilder.brunnen >= 10 && bilder.durch >= 30 && bilder.danach >= 30, `Fahrt nach Valletta: zu wenig gesehen (${JSON.stringify(bilder)})`);
  // Sylt und Helgoland: Wer kurz vor dem Ort auf der Straße ist, ist seit der Überfahrt schon auf der Insel. (Code-Audit 11
  // R82-A36, 31.12.2026: „Laut Geo-Tracker bist du gleich auf Helgoland“ stand eine Minute nach der Fähre im Chat)
  {
    const { game } = makeStream({ driver: DRIVERS.mittel, seed: 4, endless: true });
    const { gags } = game;
    const gesagt = [];
    Object.assign(gags, { chance: () => true, later: (dt, fn) => fn(), say: (text) => gesagt.push(text) });
    for (const p of places.filter((x) => ['Sylt', 'Helgoland', 'Köln', 'Valletta', 'Wyk auf Föhr'].includes(x.name))) {
      const insel = vorOrt('in', p.name).startsWith('auf ');
      gags.nextTown = () => ({ sec: { place: p.i, s0: gesagt.length }, name: p.name, d: 500 });
      const vorher = gesagt.length;
      for (let i = 0; i < 30; i++) {
        gags.geoT = -1;
        gags.updateTracker();
      }
      const neu = gesagt.slice(vorher).filter((x) => /Geo-Tracker/.test(x));
      ok(neu.length === 30 && new Set(neu).size === 3 && neu.every((x) => x.includes(p.name) && /gleich/.test(x) !== insel), `Geo-Tracker kurz vor ${p.name}: ${[...new Set(neu)].join(' | ')}`);
    }
  }
  ok(/' · Quelle: ' \+ GAGS\.tracker\.seite/.test(read('src/ui/menus.js')), 'menus.js: die Einschaltquote nennt das Glotzometer nicht');
  console.log(`  Tracker: ${geo} Meldungen des Geo-Trackers auf ${wuerfe} Würfe (immer der nächste Ort voraus; ${gelegenheiten} bei jeder Gelegenheit), ${glotz} des ${T.seite} (immer die Zuschauerzahl) in 2 × 40 min`);
}

// --- 6. Das Leid mit der Paketsuche: Schritt für Schritt, nie dort, wo er ist; Abholung an der Packstation ---------
{
  const P = GAGS.paket;
  const texts = JSON.stringify(GAGS);
  ok(!/\b(DHL|Hermes|DPD|GLS|UPS|FedEx|Amazon|Deutsche Post|Packstation 24)\b/i.test(texts) && /Schneckenpost/.test(P.schritte[0]), 'Paketsuche: ein echter Zusteller');
  // jede Zeile, wie sie in jedem Ort der Karte heißt: „in Köln“, aber „auf Sylt“ und „in der Vatikanstadt“ (src/ortsform.js).
  // (Bis zum 23.12.2026 stand hier das Muster „in (.+)“: Mit Rüttel 21 kam das Paket nach Sylt, und die richtige Zeile
  // galt als fremde.)
  const zeilen = new Map();
  P.schritte.forEach((l, k) => places.forEach((p) => zeilen.set(fillTemplate(l.replace(/^\[[^\]]*\] /, ''), { stadt: p.name }), { k, stadt: p.name })));
  let chains = 0;
  for (const seed of [2, 5]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const { game } = sim;
    const said = [];
    const say = game.gags.say.bind(game.gags);
    game.gags.say = (text, name) => {
      said.push({ t: game.t, text, name, here: sim.trip.section.kind === 'stadt' ? places[sim.trip.section.place].name : null, kmh: game.player.kmh, target: game.navi.target ? game.navi.target.name : null, scene: !!(game.tv || game.charging) });
      say(text, name);
    };
    sim.step(3600);
    const fuchs = said.filter((x) => x.name === P.fuchs);
    let next = 0;
    for (const x of fuchs) {
      if (x.text === P.zurueck) {
        ok(next === 5, `Seed ${seed}: zurück an den Absender nach Schritt ${next}`);
        next = 0;
        continue;
      }
      const { k = -1, stadt } = zeilen.get(x.text) ?? {};
      // nach der Packstation geht es von vorn los, wenn Mini Adam das Paket abgeholt hat (James meldet es)
      const picked = sim.log.chat.filter((m) => m.bot === 'james' && /^📦 Paket aus der Packstation .+ abgeholt!/.test(m.text) && m.t < x.t && m.t > (said.filter((y) => y.t < x.t && zeilen.get(y.text)?.k === 4).pop()?.t ?? Infinity));
      if (next === 5 && picked.length === 1) next = 0;
      ok(k === next, `Seed ${seed}: „${x.text}“ als Schritt ${k}, erwartet ${next}`);
      if (k === 1) ok(places.some((p) => p.name === stadt && p.pop >= 100000), `Seed ${seed}: Paketzentrum in ${stadt}`);
      if (k === 2 || k === 4) ok(stadt !== x.here, `Seed ${seed}: „${x.text}“ – und der Wagen ist in ${x.here}`);
      if (k === 3) ok(x.kmh >= 3, `Seed ${seed}: Zustellversuch, während der Wagen steht`);
      if (k === 4 && x.target) ok(stadt === x.target, `Seed ${seed}: Packstation in ${stadt}, Navi-Ziel ${x.target}`);
      ok(!x.scene, `Seed ${seed}: Paketsuche mitten in einer Szene`);
      next = k + 1;
      if (k === 0) chains++;
    }
    ok(fuchs.length >= 5, `Seed ${seed}: nur ${fuchs.length} Meldungen von ${P.fuchs} in 60 min`);
    ok(fuchs.length && fuchs[0].t >= PAKET.first[0], `Seed ${seed}: Paket zu früh`);
  }
  // Abholung: liegt das Paket in der Packstation am Navi-Ziel und läuft dort eine Folge, holt Mini Adam es danach ab
  const g = fakeGame([]);
  g.navi = { target: { place: 165, name: 'Hanau' } };
  g.player.speed = 20;
  g.player.kmh = 72;
  g.gags.paket.due = 0;
  for (let i = 0; i < 5; i++) {
    g.gags.paket.due = 0;
    g.step(0.1);
  }
  ok(g.chat.some((m) => m.name === P.fuchs && m.text === '📦 Paket liegt jetzt in der Packstation in Hanau'), `Packstation: ${g.chat.filter((m) => m.name === P.fuchs).map((m) => m.text).join(' | ')}`);
  g.tv = { place: 165 };
  for (let i = 0; i < 30; i++) g.step(0.1);
  ok(!g.chat.some((m) => /abgeholt/.test(m.text)), 'Paket schon während der Folge abgeholt');
  g.tv = null;
  for (let i = 0; i < 45; i++) g.step(0.1);
  const got = g.chat.filter((m) => m.bot === 'james' && /^📦 Paket aus der Packstation in Hanau abgeholt! Drin: .+ 🎉$/.test(m.text));
  ok(got.length === 1 && g.chat.some((m) => P.jubel.includes(m.text)) && g.gags.paket.n === 1 && !g.gags.paket.pack, `Abholung: ${got.map((m) => m.text).join(' | ')}`);
  console.log(`  Paketsuche: ${chains} Sendungen in 2 × 60 min, Schritt für Schritt, das Paket nie im Ort des Wagens; Abholung in Hanau: ${got[0] ? got[0].text : '—'}`);
}

// --- 7. Schade Schokolade: wenn etwas schiefgeht, höchstens alle SCHADE.gap Sekunden --------------------------------
{
  const game = gameSource();
  const at = (kind, before) => {
    const i = game.indexOf(`this.gags.fail('${kind}');`);
    return i > 0 && game.slice(Math.max(0, i - 400), i).includes(before);
  };
  ok(at('ausfahrt', "if (e.wrong && e.planned === 'exit') {"), 'game.js: verpasste Ausfahrt ohne Schade Schokolade');
  ok(at('fenster', 'A.warned = true;'), 'game.js: leeres Bieterfenster ohne Schade Schokolade');
  ok(at('rempler', 'if (!p.collide(e)) return;'), 'game.js: Rempler ohne Schade Schokolade');
  ok(at('blitzer', 'this.stats.photos++;'), 'game.js: Blitzer ohne Schade Schokolade');
  const g = fakeGame([]);
  g.auction = { phase: 'fenster' };
  const calls = [];
  for (let i = 0; i < 400; i++) {
    g.step(7.5);
    calls.push(g.t);
    g.gags.fail(['ausfahrt', 'fenster', 'rempler', 'blitzer'][i % 4]);
  }
  for (let i = 0; i < 40; i++) g.step(0.5);
  const lines = g.chat.filter((m) => GAGS.schade.includes(m.text));
  const gaps = lines.slice(1).map((m, i) => m.t - lines[i].t);
  ok(lines.every((m) => m.gag && calls.some((t) => m.t - t >= SCHADE.delay[0] - 7.6 && m.t - t <= SCHADE.delay[1] + 7.6)), 'Schade Schokolade ohne Anlass');
  ok(gaps.every((d) => d >= SCHADE.gap - 7.6), `Schade Schokolade zu oft: ${Math.min(...gaps).toFixed(1)} s`);
  ok(lines.length > 60 && lines.length < 120, `Schade Schokolade ${lines.length}× auf 400 Pannen im Abstand von 7,5 s`);
  // (Code-Audit 11 R70-A19, 23.12.2026: Der Trost kam in derselben Sekunde wie das Gebot, auf das der Chat gewartet hatte)
  // Bietet inzwischen doch jemand, braucht das leere Bieterfenster keinen Trost mehr, ein Rempler schon
  const troestet = (kind, geboten) => {
    const vorher = g.chat.length;
    for (let i = 0; i < 20; i++) {
      g.auction.phase = 'fenster';
      g.gags.fail(kind);
      if (geboten) g.auction.phase = 'offen';
      g.step(SCHADE.gap + SCHADE.delay[1]);
    }
    return g.chat.slice(vorher).filter((m) => GAGS.schade.includes(m.text)).length;
  };
  const trost = [troestet('fenster', false), troestet('fenster', true), troestet('rempler', true)];
  ok(trost[0] >= 5 && trost[1] === 0 && trost[2] >= 5, `Schade Schokolade nach 20 leeren Bieterfenstern ${trost[0]}×, mit Gebot kurz danach ${trost[1]}×, nach 20 Remplern ${trost[2]}×`);
  // ausgeschaltet: Was schon angestoßen war, kommt noch („Code ADAM ist Pflicht“ galt hier mit Rüttel 9 als Schade Schokolade,
  // 23.12.2026). Danach schweigt der Chat, auch nach zehn Pannen (eine allein tröstet er ohnehin nur mit SCHADE.chance)
  g.gags.on = false;
  for (let i = 0; i < 60; i++) g.step(1);
  const before = g.chat.length;
  for (let i = 0; i < 10; i++) {
    g.gags.fail('rempler');
    g.step(SCHADE.gap + SCHADE.delay[1]);
  }
  ok(g.chat.length === before, `Bei abgeschalteten Gags schreibt der Chat trotzdem: ${g.chat.slice(before).map((m) => m.text).join(' | ')}`);
  // im simulierten Stream: nach leeren Bieterfenstern
  const sim = makeStream({ driver: DRIVERS.troedler, seed: 3, endless: true });
  const fails = [];
  const fail = sim.game.gags.fail.bind(sim.game.gags);
  sim.game.gags.fail = (kind) => (fails.push({ t: sim.game.t, kind }), fail(kind));
  sim.step(2400);
  const said = sim.log.chat.filter((m) => m.gag && GAGS.schade.includes(m.text));
  ok(said.every((m) => fails.some((f) => m.t - f.t >= SCHADE.delay[0] - 1e-6 && m.t - f.t <= SCHADE.delay[1] + 0.05)), 'Stream: Schade Schokolade ohne Panne davor');
  console.log(`  Schade Schokolade: ${lines.length}× auf 400 Pannen (höchstens alle ${SCHADE.gap} s); im Stream des Trödlers ${said.length}× auf ${fails.length} Pannen (${[...new Set(fails.map((f) => f.kind))].join(', ') || '–'})`);
}

// --- 7 Ende

// --- 8. Mitleidskauf: im Ort vor einem kleinen Laden stehen bleiben ---------------------------------------------
{
  // ein Ort mit Plan: rechts eine Bäckerei bei u 200, eine Bank bei u 260 (kein Mitleidskauf), links ein Kiosk bei u 300.
  // Die Bäckerei ist ein Fachwerkhaus: Ein Haus heißt im Plan nach Laden und Bauweise (24.12.2026: In 303 von 427 Orten
  // erkannte das Spiel deshalb keinen Laden, und der Prüfstand kannte nur den bloßen Namen. Mit den echten Plänen zählt
  // tools/chatstimmung-test.mjs nach)
  const mk = () => {
    const town = { kind: 'stadt', place: 165, s0: 1000, s1: 1800 };
    const g = fakeGame([town]);
    const items = [{ name: 'shopBakery@fachwerk', x: 16, z: -200 }, { name: 'shopBank@fachwerk', x: 16, z: -260 }, { name: 'shopKiosk', x: -9, z: -300 }, { name: 'shopBooks', x: 16, z: -500 }];
    Object.assign(g, { money: 100, breakdown: {}, halt: null, navi: { stopping: null }, eco: { n: 0, cheer: (k) => k === 'mitleid' && g.eco.n++ }, toasts: [], pops: [] });
    Object.assign(g.world, { town: (sec) => (sec === town ? { plan: { items } } : null), stopping: () => false, trip: () => ({ cur: { sections: [town] }, section: g.player.s >= town.s0 && g.player.s < town.s1 ? town : { kind: 'zub' } }) });
    g.audio.kasse = () => {};
    g.ui.money = (v, label) => g.pops.push({ v, label });
    g.ui.toast = (text) => g.toasts.push(text);
    return { g, town };
  };
  const standAt = (g, s, secs) => {
    g.player.s = s;
    g.player.speed = 0;
    g.player.kmh = 0;
    for (let i = 0; i < Math.round(secs * 10); i++) g.step(0.1);
  };
  // Der Chat feiert jeden Kauf wie eine Folge BrunnenTV (der Eigentümer, 24.12.2026): Zuerst sagt jemand etwas zu genau
  // diesem Ding, dann rufen es zwei aus, und fünf jubeln. Keine Zeile kommt zweimal, vom Weihnachtsmarkt ist keine
  const M = GAGS.mitleid;
  const gefeiert = (g, kauf) => {
    const zeilen = g.chat.filter((x) => x.text === kauf?.c || [M.vor, M.ruf, M.chat, M.laden, MARKT_KAUF].some((l) => l.includes(x.text)));
    const [erste, ...weitere] = zeilen.map((x) => x.text);
    const [rufe, jubel] = [weitere.slice(0, 2), weitere.slice(2)];
    const gut = (kauf?.c ? erste === kauf.c : M.ruf.includes(erste)) && rufe.every((t) => M.ruf.includes(t)) && jubel.every((t) => M.chat.includes(t) || M.laden.includes(t));
    return { gut: gut && zeilen.length === 8 && new Set(zeilen.map((x) => x.text)).size === 8 && zeilen.every((x) => x.gag), text: [erste, ...weitere].join(' | ') };
  };
  {
    const { g, town } = mk();
    g.t = 100;
    standAt(g, town.s0 + 207, 1.3);
    ok(g.gags.mitleid.n === 0, 'Mitleidskauf schon nach 1,3 s');
    standAt(g, town.s0 + 207, 0.5);
    ok(g.gags.mitleid.n === 1, 'Kein Mitleidskauf vor der Bäckerei');
    const m = g.gags.mitleid;
    const toast = g.toasts[0] || '';
    const [where, things, [lo, hi]] = GAGS.mitleid.laeden.shopBakery;
    const kauf = things.find((w) => new RegExp(`^🛍️ Mitleidskauf ${where}: ${w.kurz ?? w.t} · −\\d+,\\d0\\s€$`).test(toast));
    ok(where === 'in der Bäckerei' && kauf, `Mitleidskauf: ${toast}`);
    ok((kauf?.preis ? m.sum === kauf.preis : m.sum >= lo && m.sum <= hi) && Math.abs(g.money - (100 - m.sum)) < 1e-9 && Math.abs(g.breakdown['Mitleidskäufe'] + m.sum) < 1e-9 && g.pops[0].v === -m.sum && g.eco.n === 1, `Mitleidskauf: ${m.sum} €, Kasse ${g.money}, Abrechnung ${g.breakdown['Mitleidskäufe']}`);
    standAt(g, town.s0 + 207, 7);
    const feier = gefeiert(g, kauf);
    ok(feier.gut, `Mitleidskauf: Der Chat schreibt ${feier.text}`);
    // einmal je Ort: auch vor dem Buchladen weiter hinten nicht noch einmal
    g.t += MITLEID.gap;
    standAt(g, town.s0 + 500, 3);
    ok(g.gags.mitleid.n === 1, 'Zwei Mitleidskäufe in einem Ort');
    ok(g.gags.report().mitleid.n === 1 && g.gags.report().mitleid.sum === m.sum, 'Abrechnung: Mitleidskäufe fehlen');
  }
  for (const [u, why] of [[255, 'vor der Bank'], [300, 'vor dem Kiosk links'], [222, '13 m neben der Bäckerei'], [-50, 'vor dem Ort']]) {
    const { g, town } = mk();
    g.t = 100;
    standAt(g, town.s0 + u, 4);
    ok(g.gags.mitleid.n === 0, `Mitleidskauf ${why}`);
  }
  for (const [what, set] of [['in einer Folge', (g) => (g.tv = { place: 165 })], ['beim Laden', (g) => (g.charging = {})], ['am Haltepunkt', (g) => (g.halt = {})], ['ohne Geld', (g) => (g.money = 1)], ['mit Guthaben im Minus (−500 €, Kasse 100 €)', (g) => (g.save = { wallet: -500 })], ['im Rollen', (g) => (g.player.speed = 0.6)]]) {
    const { g, town } = mk();
    g.t = 100;
    g.player.s = town.s0 + 205;
    set(g);
    for (let i = 0; i < 40; i++) g.step(0.1);
    ok(g.gags.mitleid.n === 0, `Mitleidskauf ${what}`);
  }
  // Stehen zwei Läden nebeneinander, kauft er im näheren
  for (const [u, soll] of [[204, 'in der Bäckerei'], [208, 'am Kiosk']]) {
    const { g, town } = mk();
    const plan = { items: [{ name: 'shopBakery@barock', x: 16, z: -200 }, { name: 'shopKiosk@barock', x: 16, z: -212 }] };
    g.world.town = () => ({ plan });
    g.t = 100;
    standAt(g, town.s0 + u, 2);
    ok(g.toasts[0]?.startsWith(`🛍️ Mitleidskauf ${soll}: `), `Mitleidskauf bei ${u} zwischen Bäckerei (200) und Kiosk (212): „${g.toasts[0]}“`);
  }
  // Bei einem Kaugummiautomaten, an dem er noch nicht war, wartet Automaten-TV: kein Kauf nebenbei (an 36 von 98 Automaten
  // ist ein Laden in Reichweite). War er dort, kauft er wieder, aber erst, wenn der Chat Automaten-TV gefeiert hat
  {
    const { g, town } = mk();
    let da = true;
    const gefragt = new Set();
    g.t = 100;
    g.kaugummi = { ahead: (max) => (gefragt.add(max), da ? {} : null) };
    standAt(g, town.s0 + 207, 5);
    ok(g.gags.mitleid.n === 0 && [...gefragt].join() === `${MITLEID.szene}`, `Mitleidskauf neben einem Kaugummiautomaten, an dem er noch nicht war (gesucht bis ${[...gefragt]} m)`);
    g.automat = true;
    standAt(g, town.s0 + 207, 5);
    g.automat = false;
    da = false;
    standAt(g, town.s0 + 207, MITLEID.gap - 1);
    ok(g.gags.mitleid.n === 0, 'Mitleidskauf gleich nach Automaten-TV');
    standAt(g, town.s0 + 207, 3);
    ok(g.gags.mitleid.n === 1, 'nach Automaten-TV in diesem Ort gar kein Mitleidskauf mehr');
  }
  // Erst ist die Kasse leer, dann nicht mehr: Der Ort ist noch nicht abgehakt. (Beim Bau des Mitleidskaufs am
  // Weihnachtsmarkt, 22.12.2026: In Krakau beginnt die Fahrt schon am Rand des Markts, und wer später dort anhielt, bekam
  // nichts mehr, weil Mini Adam beim Losfahren kein Geld hatte)
  {
    const { g, town } = mk();
    g.t = 100;
    g.money = 0;
    standAt(g, town.s0 + 207, 3);
    ok(g.gags.mitleid.n === 0 && !g.toasts.length, 'Mitleidskauf mit leerer Kasse');
    g.money = 50;
    standAt(g, town.s0 + 207, MITLEID.gap + 3);
    ok(g.gags.mitleid.n === 1 && g.toasts.length === 1, `Mitleidskauf, als wieder Geld da war: ${g.gags.mitleid.n}`);
  }
  // Der Weihnachtsmarkt (kit/weihnachtsmarkt-plan.js plan.markt): Steht der Wagen neben dem Platz, kauft er nichts nebenbei,
  // auch wenn ein Laden nahe ist – dort steigt er in der Parklücke aus und kauft in einer Szene ein (game/marktkauf.js,
  // tools/marktkauf-test.mjs). Davor und dahinter und außerhalb der Zeit (ohne plan.markt) kauft er wie immer beim Laden
  for (const [u, soll, wann = 'zur Marktzeit'] of [[191, null], [207, null], [239, null], [188, 'in der Bäckerei'], [242, 'in der Bäckerei'], [207, 'in der Bäckerei', 'im Sommer']]) {
    const { g, town } = mk();
    const plan = { items: [{ name: 'shopBakery', x: 16, z: -u }], ...(wann === 'zur Marktzeit' && { markt: { u0: 190, u1: 240, huetten: [{ name: 'xmasSterne', x: 24, z: -238 }] } }) };
    g.world.town = () => ({ plan });
    g.t = 100;
    standAt(g, town.s0 + u, 9);
    const toast = g.toasts[0] ?? '';
    ok(soll ? toast.startsWith(`🛍️ Mitleidskauf ${soll}: `) : !g.toasts.length, `Mitleidskauf ${wann} bei ${u}: „${toast}“ statt ${soll ? `„… ${soll}“` : 'keinem'}`);
    const kauf = Object.values(GAGS.mitleid.laeden).find(([wo]) => wo === soll)?.[1].find((e) => toast.includes(`: ${e.kurz ?? e.t} ·`));
    const feier = gefeiert(g, kauf);
    ok(soll ? feier.gut : !feier.text, `Mitleidskauf ${soll}: Der Chat schreibt ${feier.text}`);
  }
  // Am Ende des Platzes liegt die Parklücke. Wer ein Stück zu weit gerollt ist, kauft nicht gleich im Laden daneben
  for (const [u, soll] of [[241, 0], [250, 0], [249 + MITLEID.szene - 1, 0], [249 + MITLEID.szene + 1, 1]]) {
    const { g, town } = mk();
    const plan = { items: [{ name: 'shopBakery@fachwerk', x: 16, z: -u }], markt: { u0: 190, u1: 240, huetten: [{ name: 'xmasSterne', x: 24, z: -238 }], bucht: { u0: 229.6, u1: 249 } } };
    g.world.town = () => ({ plan });
    g.t = 100;
    standAt(g, town.s0 + u, 3);
    ok(g.gags.mitleid.n === soll, `Mitleidskauf ${u - 249} m hinter der Parklücke am Weihnachtsmarkt: ${g.gags.mitleid.n} statt ${soll}`);
  }
  // trägt die Kasse dieses Streams die Schulden ab, kauft er wieder (data.js canBuy: Guthaben samt Kasse)
  {
    const { g, town } = mk();
    g.t = 100;
    g.save = { wallet: -50 };
    standAt(g, town.s0 + 207, 2);
    ok(g.gags.mitleid.n === 1, 'Mitleidskauf mit 50 € Schulden und 100 € in der Kasse: nichts gekauft');
  }
  {
    const { renderAbspann, overAus } = await import('./lib/abspann.mjs');
    const over = await overAus({ secs: 60 });
    const row = (o) => renderAbspann(o).rows.find((r) => r[0] === 'Mitleidskäufe');
    const with2 = row({ ...over, gags: { ...over.gags, mitleid: { n: 2, sum: 7.5 } } });
    ok(with2 && with2[1] === fmtNum(2) + ' · ' + fmtCent(7.5) && !row({ ...over, gags: { ...over.gags, mitleid: { n: 0, sum: 0 } } }), `die Statistik zählt die Mitleidskäufe nicht: ${with2}`);
    const deppen = (d) => renderAbspann({ ...over, gags: { ...over.gags, deppen: d } }).rows.find((r) => /Deppenapostroph/.test(r[0]));
    ok(deppen({ n: 3, alle: 7 })?.[1] === '3 von 7' && !deppen({ n: 0, alle: 7 }) && !deppen(undefined), `die Statistik zählt die gefundenen Deppenapostrophe nicht: ${deppen({ n: 3, alle: 7 })}`);
    // ihre Beweisfotos stehen im Abspann unter eigener Überschrift, mit dem Ort darunter, neben denen der Blitzer
    const fotos = (extra) => renderAbspann(over, extra).nodes.filter((n) => ['h3', 'figcaption'].includes(n.tag)).map((n) => n.textContent).filter((t) => /foto|km\/h$|^Cochem$|^Wien$/.test(t)).join(' | ');
    const [blitzer, beweise] = [[{ url: 'data:1', alt: 'Blitzerfoto', kmh: 151 }], ['Cochem', 'Wien'].map((ort) => ({ url: 'data:2', alt: 'Deppenapostroph', ort }))];
    ok(fotos({ photos: blitzer, beweise }) === 'Blitzerfotos | 151 km/h | Beweisfotos | Cochem | Wien' && fotos({ beweise }) === 'Beweisfotos | Cochem | Wien' && fotos({}) === '', `Fotos im Abspann: ${fotos({ photos: blitzer, beweise })} · ${fotos({ beweise })} · ${fotos({})}`);
  }
  // (die Zeile der Abzüge, nicht ihr ganzer Wortlaut: Seit der Verhaftung steht dort auch die Strafe der Polizei Gifhorn)
  ok(/export const FINES = \[[^\]]*'Mitleidskäufe'[^\]]*\];/.test(read('src/data.js')), 'data.js: Mitleidskäufe nicht bei den Abzügen');
  // ohne Plan des Orts (die Prüfstände) gibt es keine
  const sim = makeStream({ driver: DRIVERS.troedler, seed: 4, endless: true });
  sim.step(600);
  ok(sim.game.gags.mitleid.n === 0 && !('Mitleidskäufe' in sim.game.breakdown), 'Mitleidskauf ohne Ort');
  // kurz wie jeder Hinweis am Rand (jeder Laden, jeder Kauf, der höchste Preis)
  const { g: kasse, town: ort } = mk();
  kasse.gags.between = (_, hi) => hi;
  for (const [laden, [wo, dinge, [, hi]]] of Object.entries(M.laeden)) {
    for (const ding of dinge) {
      kasse.money = 100;
      const bezahlt = kasse.gags.kaufe(laden, ding, ort);
      const text = kasse.toasts.pop();
      ok(text && chars(text) <= chars(LONGEST_NOTICE), `Mitleidskauf: „${text}“ übersteigt den Platz für „${LONGEST_NOTICE}“`);
      // Der Wagen ist eigentlich gratis. Für den Gag kauft Adam ihn jemandem für einen Euro ab. Drei Namen sind am Rand zu lang
      const was = { 'einen kostenfreien Einkaufswagen': 'Einkaufswagen', 'eine Guthabenkarte': 'Guthabenkarte', 'ein Herz mit der Kröte': 'ein Krötenherz' }[ding.t] ?? ding.t;
      ok(bezahlt === (ding.preis ?? hi) && text === `🛍️ Mitleidskauf ${wo}: ${was} · −${fmtCent(bezahlt)}`, `Mitleidskauf: falscher Beleg „${text}“`);
    }
  }

  console.log(`  Mitleidskauf: nach ${MITLEID.stand} s Stand vor einem kleinen Laden rechts (±${MITLEID.reach} m) oder am Weihnachtsmarkt, einmal je Ort; nicht vor Bank, links, in Szenen, ohne Geld`);
}

// --- 9. Mysterybox: geschenkt, am Rand oben ausgepackt -------------------------------------------------------------
{
  const M = GAGS.mystery;
  let boxes = 0;
  for (const seed of [1, 7]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const { game, log } = sim;
    const shown = [];
    const toast = game.ui.toast;
    game.ui.toast = (text, kind, key, parts) => {
      if (key === 'mystery') shown.push({ t: game.t, text, kind, parts, scene: !!(game.tv || game.charging) });
      return toast(text, kind, key, parts);
    };
    sim.step(3600);
    // (kommt die letzte Box in den letzten Sekunden der Stunde, reagiert der Chat erst danach: Rüttel-Probe, 22.12.2026)
    const inDerStunde = shown.length;
    sim.step(MYSTERY.shake + MYSTERY.witz + 5);
    shown.length = inDerStunde;
    const gaps = shown.slice(1).map((x, i) => x.t - shown[i].t);
    ok(shown.length >= 4 && shown.length <= 8 && shown[0].t >= MYSTERY.first[0] && gaps.every((d) => d >= MYSTERY.every[0] - 0.1), `Seed ${seed}: Mysteryboxen um ${shown.map((x) => x.t.toFixed(0)).join(', ')} s`);
    for (const x of shown) {
      const what = x.parts && x.parts[2] && x.parts[2][0];
      ok(x.kind === 'good' && !x.scene && x.parts.length === 3 && x.parts[0][1] === 'mystery-box' && x.parts[2][1] === 'mystery-what' && M.inhalt.some((e) => e.t === what), `Seed ${seed}: Mysterybox ${JSON.stringify(x.parts)}`);
      ok(x.text === `🎁 Mysterybox: ${what}`, `Seed ${seed}: Mysterybox-Text ${x.text}`);
      // wer sie schenkt, sagt James im selben Moment im Chat
      const james = log.chat.filter((m) => m.gag && m.bot === 'james' && m.t === x.t && /^🎁 \S+ schenkt Mini Adam eine Mysterybox!$/.test(m.text));
      ok(james.length === 1, `Seed ${seed}: James nennt den Schenker der Mysterybox nicht (${james.length})`);
      const hype = log.chat.filter((m) => m.gag && M.chat.includes(m.text) && m.t >= x.t && m.t <= x.t + 1);
      // danach eine oder zwei Zeilen, die erste zu genau diesem Fundstück, wenn es eine hat
      const drin = M.inhalt.find((e) => e.t === what);
      const after = log.chat.filter((m) => m.gag && (M.danach.includes(m.text) || M.inhalt.some((e) => e.c === m.text)) && m.t >= x.t + MYSTERY.shake + 1 - 1e-6 && m.t <= x.t + MYSTERY.shake + MYSTERY.witz + 4.05);
      ok(hype.length === 1 && (after.length === 1 || (after.length === 2 && drin?.c)) && (!drin?.c || after[0].text === drin.c), `Seed ${seed}: Chat zur Mysterybox „${what}“: ${hype.length} + ${after.map((m) => m.text).join(' | ')}`);
    }
    boxes += shown.length;
  }
  // wackeln, aufspringen, zeigen: die Animation am Rand oben (Hinweiszeile), nicht in der Mitte
  const css = read('docs/style.css');
  ok(/\.toast > \.mystery-box \{[^}]*animation: mystery-shake [^}]*mystery-pop [^}]*1\.6s/.test(css) && /\.toast > \.mystery-what \{[^}]*animation: mystery-in [^}]*1\.6s both/.test(css) && /@keyframes mystery-shake/.test(css), 'style.css: die Mysterybox wackelt nicht oder springt zur falschen Zeit auf');
  ok(MYSTERY.shake === 1.6 && MYSTERY.show > MYSTERY.shake + 3, 'Mysterybox: zu kurz zu sehen');
  ok(M.inhalt.length >= 6 && M.inhalt.every((e) => ['sticker', 'sound', 'witz', undefined].includes(e.art)), 'Mysterybox: Inhalt unbekannt');
  // kurz wie jeder Hinweis am Rand
  const longest = M.inhalt.map((e) => `🎁 Mysterybox: ${e.t}`).sort((a, b) => chars(b) - chars(a))[0];
  ok(chars(longest) <= chars(LONGEST_NOTICE), `Mysterybox: „${longest}“ ist länger als der längste Hinweis „${LONGEST_NOTICE}“`);
  // die Hinweise der Memes (memes.js, stream.js) ebenso: mit der längsten Taste und dem höchsten Betrag
  for (const t of [WALTE.tipp.replace('{taste}', 'Leertaste'), APOSTROPH.tipp.replace('{taste}', 'Leertaste'), UEWAGEN.gesehen.replace('{taste}', 'Leertaste'), KNOELLCHEN.toast.replace('{betrag}', '100 €'), WISCHWASSER.voll, `📻 ${INSELRADIO.name}: ${INSELRADIO.gruss}`, `🎉 Sammelaktion geschafft: ${ABBRUCH.name}`]) {
    ok(chars(t) <= chars(LONGEST_NOTICE), `Memes: „${t}“ ist länger als der längste Hinweis „${LONGEST_NOTICE}“`);
  }
  // den Witz erzählt der Schenker im Chat, gleich nach dem Auspacken
  {
    const sim = makeStream({ seed: 2 });
    sim.step(1);
    const gg = sim.game.gags;
    const { box } = gg.fund;
    gg.fund.box = () => M.inhalt.find((e) => e.art === 'witz');
    gg.boxT = sim.game.t;
    sim.step(1 / 30);
    gg.fund.box = box;
    const t0 = sim.game.t;
    sim.step(MYSTERY.shake + MYSTERY.witz + 2.5);
    const james = sim.log.chat.find((m) => m.bot === 'james' && /^🎁 \S+ schenkt Mini Adam eine Mysterybox!$/.test(m.text));
    const gifter = james && /^🎁 (\S+) schenkt/.exec(james.text)[1];
    const witz = sim.log.chat.find((m) => m.gag && M.witze.some((w) => w.t === m.text));
    ok(gifter && witz && witz.name === gifter && witz.t >= t0 + MYSTERY.shake && witz.t <= t0 + MYSTERY.shake + 1.2, `Mysterybox mit Witz: ${JSON.stringify(witz)} (Schenker ${gifter})`);
    // gelacht wird erst, wenn er erzählt ist und gelesen werden konnte
    const lacht = sim.log.chat.filter((m) => m.gag && M.danach.includes(m.text));
    ok(witz && lacht.length === 1 && lacht[0].t >= witz.t + 1 - 1e-6, `Mysterybox mit Witz: danach ${JSON.stringify(lacht)}`);
  }
  // sie kommt nur an einen freien Rand oben: sofort zu sehen, und das Pling passt zum Aufspringen
  {
    const sim = makeStream({ seed: 3 });
    sim.step(1);
    const { game } = sim;
    const gg = game.gags;
    let busy = true;
    game.ui.noticeBusy = () => busy;
    const n0 = gg.boxes;
    gg.boxT = game.t;
    sim.step(5);
    ok(gg.boxes === n0 && gg.boxT > game.t && gg.boxT <= game.t + MYSTERY.retry + 1e-9, `Mysterybox trotz Hinweis am Rand oben (${gg.boxes - n0}, wieder in ${(gg.boxT - game.t).toFixed(2)} s)`);
    busy = false;
    sim.step(MYSTERY.retry + 0.1);
    ok(gg.boxes === n0 + 1, `Mysterybox kommt nicht an den freien Rand (${gg.boxes - n0})`);
  }
  // ausgepackt mit Pling, dann der Chat – hat Dringendes sie vor dem Aufspringen abgelöst, plingt es nicht, der Chat
  // wartet, und dieselbe Box kommt wieder, sobald der Rand frei ist (ohne neue Ansage, ohne neue Box)
  {
    const run = (mode) => {
      const sim = makeStream({ seed: 4 });
      sim.step(1);
      const { game, log } = sim;
      let plings = 0;
      const shown = [];
      game.audio.pling = () => plings++;
      const toast = game.ui.toast;
      game.ui.toast = (text, kind, key, parts) => {
        if (key !== 'mystery') return toast(text, kind, key, parts);
        shown.push({ text, t: 0, hold: 0, gone: false });
        return shown[shown.length - 1];
      };
      const t0 = game.t;
      if (mode) game.gags.boxT = game.t;
      sim.step(0.5);
      const box = shown[0];
      if (mode) ok(box && box.t === MYSTERY.show && box.hold === MYSTERY.shake + MYSTERY.read, `Mysterybox: steht ${box && box.t} s, hält ${box && box.hold} s`);
      if (mode === 'abgelöst') box.gone = true;
      sim.step(MYSTERY.shake + 1);
      const first = plings;
      const reaktion = (m) => GAGS.mystery.danach.includes(m.text) || GAGS.mystery.inhalt.some((e) => e.c === m.text);
      const chatFirst = log.chat.filter((m) => m.gag && m.t >= t0 && reaktion(m)).length;
      sim.step(MYSTERY.retry + MYSTERY.shake + MYSTERY.witz + 4.5);
      const chat = log.chat.filter((m) => m.gag && m.t >= t0);
      const after = chat.filter(reaktion).map((m) => m.text).join(' | ');
      const james = chat.filter((m) => m.bot === 'james' && /schenkt Mini Adam eine Mysterybox/.test(m.text)).length;
      return { first, plings, shown, chatFirst, after, james, gifts: game.gags.boxes };
    };
    const base = run(null);
    const open = run('ausgepackt');
    const cut = run('abgelöst');
    ok(open.first >= base.first + 1 && cut.first === base.first, `Mysterybox: Pling ohne Box ${base.first}, ausgepackt ${open.first}, abgelöst ${cut.first}`);
    ok(open.shown.length === 1 && open.after && open.james === 1, `Mysterybox ausgepackt: ${open.shown.length} × am Rand, Chat danach „${open.after}“, James ${open.james}`);
    const again = cut.shown.length === 2 && cut.shown[1].text === cut.shown[0].text && cut.plings >= base.plings + 1;
    ok(again && cut.chatFirst === 0 && cut.after === open.after && cut.james === 1 && cut.gifts === open.gifts, `Mysterybox abgelöst: ${cut.shown.map((x) => x.text).join(' / ')}, ${cut.plings - base.plings} × Pling, Chat danach ${cut.chatFirst} → „${cut.after}“ statt „${open.after}“, James ${cut.james}, Boxen ${cut.gifts}`);
  }
  // am Rand oben (ui.js): Was danach kommt, wartet, bis das Ausgepackte zu lesen war – Dringendes nicht
  {
    const { installHud } = await import('./lib/fakedom.mjs');
    installHud();
    const strip = () => new UI(document.createElement('div'));
    const run = (f, secs) => {
      for (let i = 0; i < Math.round(secs * 30); i++) f.tickNotices(1 / 30);
    };
    const give = (f) => Object.assign(f.toast('🎁 Mysterybox: ein Flummi', 'good', 'mystery'), { t: MYSTERY.show, hold: MYSTERY.shake + MYSTERY.read });
    ok(MYSTERY.shake + MYSTERY.read <= MYSTERY.show && MYSTERY.read >= 2, `Mysterybox: das Ausgepackte steht nur ${MYSTERY.read} s`);
    // nichts wartet: show Sekunden
    let f = strip();
    let box = give(f);
    run(f, MYSTERY.show - 0.1);
    ok(f.notice === box && f.noticeBusy(), 'Mysterybox: steht keine show Sekunden');
    run(f, 0.2);
    ok(!f.notice && box.gone && !f.noticeBusy(), 'Mysterybox: steht länger als show Sekunden');
    // Beim Einkauf hochkant verdeckt der Erklärsatz den Hinweis. Erst danach zählt die Lesezeit weiter.
    f = strip();
    box = give(f);
    run(f, 0.5);
    f.hud.classList.add('kauf-satz');
    run(f, MYSTERY.show + 1);
    ok(f.notice === box && !box.gone, 'Mysterybox: während der Erklärung verschwunden');
    f.hud.classList.remove('kauf-satz');
    run(f, MYSTERY.show - 0.6);
    ok(f.notice === box, 'Mysterybox: nach der Erklärung zu kurz zu sehen');
    run(f, 0.2);
    ok(box.gone && !f.noticeBusy(), 'Mysterybox: nach der Erklärung beginnt die Lesezeit von vorn');
    // ein Gruß wartet: Sie bleibt, bis das Ausgepackte read Sekunden zu lesen war, dann kommt er dran
    f = strip();
    box = give(f);
    run(f, 0.5);
    const tip = f.toast('🤑 Bieter-Chaos im Chat: Ein Gebot jagt das nächste!', 'good');
    run(f, MYSTERY.shake + MYSTERY.read - 0.6);
    ok(f.notice === box, 'Mysterybox: ein Gruß löst sie ab, bevor das Ausgepackte zu lesen war');
    run(f, 0.2);
    ok(f.notice === tip && box.gone, 'Mysterybox: der wartende Gruß kommt nicht dran');
    // Dringendes wartet nicht auf sie
    f = strip();
    box = give(f);
    run(f, 0.3);
    const warn = f.toast('⚠️ Blitzer voraus', 'warn');
    run(f, MYSTERY.shake - 0.3);
    ok(f.notice === warn && box.gone, 'Mysterybox: Dringendes wartet auf sie');
  }
  console.log(`  Mysterybox: ${boxes} Boxen in 2 × 60 min, am Rand oben (wackelt ${MYSTERY.shake} s, springt auf), Chat fiebert mit`);
}

// --- 10a. Das kleine Navi im Kärtchen der Drohnenansicht auf dem Handy ----------------------------------------------
{
  const { DroneHud, COMPACT_W, drawCompactNavi } = await import('../src/ui/drone-hud.js');
  const S = await import('../src/ui/sicht.js');
  // ein Kärtchen ohne DOM: Zeichenflächen schreiben mit, was sie zeichnen (Text mit Lage und Breite)
  const record = (c) => {
    const log = { text: [], blits: 0, icons: 0 };
    let font = 10;
    const ctx = new Proxy({}, {
      get: (t, k) => {
        if (k in t) return t[k];
        if (k === 'measureText') return (s) => ({ width: String(s).length * font * 0.56 });
        if (k === 'fillText') return (s, x, y) => log.text.push({ s: String(s), x, y, w: String(s).length * font * 0.56, align: t.textAlign, size: font });
        if (k === 'drawImage') return () => log.blits++;
        return () => {};
      },
      set: (t, k, v) => {
        t[k] = v;
        if (k === 'font') font = +/(\d+)px/.exec(v)[1];
        return true;
      },
    });
    c.getContext = () => ctx;
    return log;
  };
  const elem = () => {
    const e = { style: {}, children: [], width: 0, height: 0, className: '', classList: { toggle() {}, contains: () => false }, appendChild: (c) => (e.children.push(c), c) };
    e.style.setProperty = () => {};
    return e;
  };
  const doc0 = globalThis.document;
  globalThis.document = { createElement: elem };
  const hud = new DroneHud(elem());
  const ins = { turn: 'exit', dist: 800, say: '800 m', calm: false, no: 42, head: 'Ausfahrt Hanau-Nord', short: 'Hanau-Nord', road: 'A 66' };
  let compact = 0;
  for (const [w, h, touch] of [[390, 844, true], [844, 390, true], [360, 740, true], [1280, 720, false], [1920, 1080, false]]) {
    hud.place(S.droneHud(w, h, { touch }), 3);
    const cssW = parseFloat(hud.map.style.width);
    const small = hud.compact;
    ok(small === (w < 1000), `${w} × ${h}: kleines Navi ${small} bei einer Karte von ${cssW} px`);
    hud.show(true);
    const log = record(hud.map);
    record(hud.tacho);
    hud.copy({ id: 'Mittelbildschirm' }, { ins, hop: null });
    if (!small) {
      ok(log.blits === 1 && !log.text.length && cssW >= COMPACT_W, `${w} × ${h}: Karte nicht herübergeholt`);
      continue;
    }
    compact++;
    const W = hud.map.width;
    const H = hud.map.height;
    ok(Math.abs(W - Math.floor(parseFloat(hud.map.style.width)) * 3) <= 3 && H > 60, `${w} × ${h}: kleines Navi ${W} × ${H}`);
    const big = log.text.find((x) => x.s === '800 m');
    const no = log.text.find((x) => x.s === '42');
    const name = log.text.find((x) => /^Hanau-/.test(x.s));
    ok(big && no && (!name || big.size > name.size) && log.text.length === (name ? 3 : 2), `${w} × ${h}: Entfernung, Nummer, Name (${log.text.map((x) => x.s).join(' | ')})`);
    for (const x of log.text) {
      const x0 = x.align === 'center' ? x.x - x.w / 2 : x.align === 'right' ? x.x - x.w : x.x;
      ok(x0 >= -0.5 && x0 + x.w <= W + 0.5 && x.y - x.size / 2 >= -0.5 && x.y + x.size / 2 <= H + 0.5, `${w} × ${h}: „${x.s}“ ragt aus dem kleinen Navi`);
    }
    ok(big && big.size * 3 >= 0.25 * H * 0.9, `${w} × ${h}: Entfernung nur ${big && big.size} px hoch`);
  }
  // ohne Handlung (geradeaus): nur Pfeil und Straße; in der Überfahrt kein Text
  const c = elem();
  c.width = 300;
  c.height = 180;
  const log = record(c);
  drawCompactNavi(c.getContext('2d'), 300, 180, { turn: 'straight', dist: 0, say: '', no: 0, head: '', short: '', road: 'A 66' }, null);
  ok(log.text.length === 1 && log.text[0].s === 'A 66', `geradeaus: ${log.text.map((x) => x.s).join(' | ')}`);
  const log2 = record(c);
  drawCompactNavi(c.getContext('2d'), 300, 180, ins, { kind: 'faehre' });
  ok(log2.text.length === 0, 'Überfahrt: Text im kleinen Navi');
  // eine Ausfahrt ohne kurzen Namen (wie im Spiel: „Ausfahrt Hanau“): neben dem Kästchen nur der Name, Handy quer
  hud.place(S.droneHud(844, 390, { touch: true }), 2);
  const log3 = record(hud.map);
  hud.copy({ id: 'Mittelbildschirm' }, { ins: { ...ins, no: 6, head: 'Ausfahrt Hanau', short: '' }, hop: null });
  ok(log3.text.map((x) => x.s).join(' | ') === '800 m | 6 | Hanau', `Ausfahrt ohne kurzen Namen: ${log3.text.map((x) => x.s).join(' | ')}`);
  // ohne Entfernung ein langer Name (wie im Spiel „Auffahrt A66“): Passt er nicht lesbar hinein, steht die Straße allein da
  for (const [w, h] of [[390, 844], [844, 390], [360, 740]]) {
    hud.place(S.droneHud(w, h, { touch: true }), 2);
    const t = record(hud.map).text;
    hud.copy({ id: 'Mittelbildschirm' }, { ins: { turn: 'merge', dist: 0, say: '', calm: false, no: 0, head: 'Auffahrt A66', short: '', road: 'A66' }, hop: null });
    const legible = t.length === 1 && t[0].size >= 0.14 * hud.map.height - 1 && ['Auffahrt A66', 'A66'].includes(t[0].s);
    ok(legible && (w > 400 || t[0].s === 'A66'), `${w} × ${h} ohne Entfernung: ${t.map((x) => `${x.s} (${x.size} px von ${hud.map.height})`).join(' | ')}`);
  }
  globalThis.document = doc0;
  const main = read('src/main.js');
  ok(main.includes('cockpit.screen.onDraw = (c, navi) => ui.droneHud.copy(c, navi);') && /this\.onDraw\(this\.canvas, this\.navi\)/.test(read('src/cockpit/screen.js')) && /this\.ins = ins;/.test(read('src/map/navview.js')), 'Die Ansage kommt nicht beim kleinen Navi an');
  console.log(`  Drohnen-Kärtchen: auf ${compact} Handygrößen das kleine Navi (Pfeil, „800 m“, Ausfahrt 42, Name), ab ${COMPACT_W} px die Karte`);
}

// --- 10b. Navi in Metern auf den letzten 1,5 km vor der Ausfahrt (auch auf geraffter Autobahn) ----------------------
{
  const NR = await import('../src/map/navroute.js');
  const src = read('src/map/navroute.js');
  ok(NR.NEAR_M === 1500 && NR.BOARD_M === 1000, `NEAR_M ${NR.NEAR_M}, BOARD_M ${NR.BOARD_M}`);
  ok(src.includes('out.say = fmtExit(g.dist, g.toKm, g.far ? 0 : Math.max(parkBoard(g.fork), NEAR_M));') && src.includes('nx.say = fmtExit(nx.dist, trip.reach(nx.fork.s).km, Math.max(parkBoard(nx.fork), NEAR_M));'), 'navroute.js: Ansage und nächste Ausfahrt nennen die letzten 1,5 km nicht in Metern');
  ok(NR.fmtExit(1500, 28, NR.NEAR_M) === '1500 m' && NR.fmtExit(1510, 28, NR.NEAR_M) === '28 km' && NR.fmtExit(1600, 1.5, NR.NEAR_M) === '1600 m', 'fmtExit');
  ok(src.includes('out.calm = g.far || g.dist > (parkBoard(g.fork) || BOARD_M);'), 'navroute.js: Vorschau und Spurpfeile wechseln nicht mehr an der Tafel');
  ok(read('tools/journey-test.mjs').includes('const metres = (!g.far && g.dist <= Math.max(parkBoard(g.fork), NEAR_M))'), 'journey-test prüft die Meter vor der Tafel nicht');
  ok(NR.fmtRoad(1500) === '1500 m' && NR.fmtRoad(1449) === '1450 m', 'fmtRoad');
  console.log(`  Navi: Ausfahrt ab ${NR.NEAR_M} m in Metern (Vorschau und Spurpfeile ab der Tafel bei ${NR.BOARD_M} m)`);
}

// --- 10c. Der Tempomat hält nur das Tempo des Spielers, auch am Blitzer ----------------------------------------------
// (Besitzer, 14.12.2026: Der Tempomat „darf das Tempo automatisch halten“, wenn der Spieler Strom gegeben hat; Code-Audit
// 7, seine Wahl „Tempomat hält nur dein Tempo, kein Bremsen vor Blitzern“. Vorher bremste er 250 m vor dem 120-Schild
// eines Blitzers – auch ohne Radarwarner – und vor jedem Tempolimit der Welt.)
{
  const { Player } = await import('../src/game/player.js');
  const { BRAKE_PLAN } = await import('../src/world/xxl/plan.js');
  // who: 'tempomat' (Tempomat gesetzt, kein Pedal), 'gas' (Strompedal ganz durch), 'brav' (brav wie Autopilot und
  // Prüffahrer, Pedal ganz durch); welt: ob die Welt ein Tempolimit 120 nennt (wie limitsFor: ab dem Schild bei limitS,
  // davor mit BRAKE_PLAN fallend) – so stand die Zone am Blitzer, so steht jedes Limit der Welt
  const run = (kmh, who, welt = true) => {
    const p = new Player();
    p.lawful = who === 'brav';
    if (who === 'tempomat') p.configure({ cruise: true });
    p.speed = kmh / 3.6;
    if (who === 'tempomat') p.cruiseSet = kmh / 3.6;
    const b = { limitS: 1500, camS: 2100, endS: 2280 };
    let atCam = null;
    let after = 0;
    let lowest = Infinity;
    const ctl = { steer: 0, throttle: who === 'tempomat' ? 0 : 1, brake: 0 };
    for (let i = 0; i < 30 * 120 && p.s < b.endS + 900; i++) {
      const v = 120 / 3.6;
      const d = b.limitS - p.s;
      const inZone = p.s >= b.limitS && p.s < b.endS;
      const ahead = d > 0 ? Math.sqrt(v * v + 2 * BRAKE_PLAN * d) : Infinity;
      const vmax = !welt ? Infinity : inZone ? v : p.s < b.limitS ? ahead : Infinity;
      p.setLimits({ vmax, decel: welt && d > 0 && ahead < p.vmax ? BRAKE_PLAN : 0 });
      p.update(1 / 30, ctl, { wet: 0, kappa: 0, grade: 0 });
      if (atCam === null && p.s >= b.camS) atCam = p.kmh;
      if (p.s > b.limitS - 300 && p.s < b.endS) lowest = Math.min(lowest, p.kmh);
      if (p.s > b.endS + 700) after = p.kmh;
    }
    return { atCam, after, lowest, top: p.vmax * 3.6, cruise: p.cruiseSet, braking: p.braking };
  };
  for (const kmh of [150, 200]) {
    const t = run(kmh, 'tempomat');
    ok(t.atCam !== null && Math.abs(t.atCam - kmh) < 1 && t.lowest > kmh - 1, `Tempomat auf ${kmh} km/h bremst für das Limit der Welt: an der Kamera ${t.atCam && t.atCam.toFixed(1)} km/h, am langsamsten ${t.lowest.toFixed(1)} km/h`);
    ok(Math.abs(t.after - kmh) < 1 && t.cruise !== null, `Tempomat auf ${kmh} km/h: danach ${t.after.toFixed(1)} km/h, Tempomat ${t.cruise}`);
  }
  const gas = run(200, 'gas');
  ok(gas.atCam > 190, `Das Strompedal bremst vor dem Limit (${gas.atCam.toFixed(1)} km/h an der Kamera)`);
  // Autopilot und Prüffahrer (brav) halten das Limit der Welt weiter
  const brav = run(200, 'brav');
  const bravFrei = run(200, 'brav', false);
  ok(brav.atCam <= 121 && bravFrei.atCam > 190, `Brave Fahrer halten das Limit nicht (${brav.atCam.toFixed(1)} km/h, ohne Limit ${bravFrei.atCam.toFixed(1)} km/h)`);
  // im Spiel: Ein Blitzer ändert nichts an den Grenzen des Wagens – die setzt nur die Welt
  const sim = makeStream({ seed: 3 });
  // auf der Autobahn (abseits von ihr gibt es keine Blitzer: dropRoadside)
  for (let i = 0; i < 600 && (sim.step(1) && sim.game.offAutobahn); i++);
  const g = sim.game;
  ok(!g.offAutobahn, 'Spiel: Der Wagen erreicht die Autobahn nicht');
  const s0 = g.player.s;
  g.blitzer = { limitS: s0 + 100, camS: s0 + 700, endS: s0 + 880, announced: false, checked: false };
  // (die Grenzen setzt der Stream vor jedem Bild aus der Welt, ein Aufruf; jeder weitere käme vom Spiel)
  const calls = [];
  const set = g.player.setLimits;
  g.player.setLimits = function (l) {
    calls.push(Object.keys(l).join(','));
    return set.call(this, l);
  };
  sim.step(10 / 30);
  g.player.setLimits = set;
  ok(calls.length === 10 && !('zone' in g.player.limits), `Spiel: Am Blitzer setzt das Spiel selbst Grenzen (${calls.length} Aufrufe in 10 Bildern: ${[...new Set(calls)].join(' | ')})`);
  g.blitzer = null;
  console.log(`  Tempomat vor einem Limit der Welt: auf 150/200 km/h an der Kamera ${run(150, 'tempomat').atCam.toFixed(1)}/${run(200, 'tempomat').atCam.toFixed(1)} km/h; brave Prüfstandsfahrer ${brav.atCam.toFixed(1)} km/h`);
}

// --- Grundregel: mit und ohne Gags derselbe Stream -----------------------------------------------------------------
// (Dreimal hört der Chat auf sich selbst, da zählen auch die Zeilen der Gags: Neu ist nur, wer noch nichts geschrieben hat
// – R70-A4, stream.js bekannte –, „Chat schweigt“ steht nur da, wenn er das tut – R70-A12, chatStill –, und was eben fiel,
// erzählt er nicht gleich noch einmal – R83-A51, game.js gefallen. Hier zählt deshalb nicht, wer schon schrieb, still ist es
// nie, und er merkt sich keine Geschichte: Ohne das dritte waren von 40 weiteren Verschiebungen sieben rot, denn nach einem
// Gag mit Elsa kam im Chat eine andere Zeile. Bis 01.01.2027 stand das erste nur bei neuerName. Nach dem Kauf einer
// Sprachdurchsage fragt aber auch ereignisse.js updateDurchsagen danach: Springt für sie eine andere ein, darf „meine erste
// Spende“ nur von jemandem kommen, der noch nichts schrieb. Mit der Verschiebung 1 schrieb der Käufer vorher einen Gag)
{
  const run = (on) => {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
    sim.game.gags.on = on;
    const g = sim.game;
    const bekannte = g.bekannte;
    g.bekannte = function () {
      return bekannte.call(Object.create(this, { schrieb: { value: [] } }));
    };
    g.chatStill = () => false;
    g.gefallen = () => {};
    sim.step(900);
    return { log: sim.log, money: g.money, mood: g.eco.peek().mood, s: g.player.s, tv: sim.log.tv.length };
  };
  const a = run(true);
  const b = run(false);
  const plain = (log) => log.chat.filter((m) => !m.gag).map((m) => `${m.t.toFixed(3)} ${m.name}: ${m.text}`);
  const pa = plain(a.log);
  const pb = plain(b.log);
  const diff = pa.findIndex((x, i) => x !== pb[i]);
  ok(pa.length === pb.length && diff < 0, `Gags verändern den Stream: ${pa.length} gegen ${pb.length} Zeilen, erste Abweichung ${pa[diff]} / ${pb[diff]}`);
  ok(Number.isFinite(a.mood), `Stimmung nicht gemessen: ${a.mood}`); // (bis 01.01.2027 verglich die Prüfung zweimal undefined)
  ok(a.money === b.money && a.mood === b.mood && a.s === b.s && a.tv === b.tv, `Gags verändern Geld, Stimmung oder Fahrt: ${a.money}/${b.money} ${a.mood}/${b.mood} ${a.s}/${b.s}`);
  ok(b.log.chat.every((m) => !m.gag), 'Gags abgeschaltet und doch im Chat');
  const gags = a.log.chat.filter((m) => m.gag).length;
  ok(gags > 0, 'In 15 Minuten kein einziger Gag');
  console.log(`  Grundregel: 15 Minuten mit ${gags} Gag-Zeilen, sonst Zeile für Zeile derselbe Stream (${pa.length} Zeilen, ${a.tv} Folgen)`);
}

// --- Konfetti an der Scheibe (cockpit.js addConfetti) ----------------------------------------------------------------
// Nach gut sechs Zielen ist die Scheibe voll (400 Schnipsel). Danach ersetzen neue Schnipsel die ältesten, statt dass
// jede weitere Kanone und jedes Ziel ohne Konfetti bleibt; das Leeren beim Fahrtstart fängt wieder vorn an.
{
  const THREE = await import('three');
  const { Cockpit } = await import('../src/cockpit/cockpit.js');
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.012, 0.008), new THREE.MeshBasicMaterial(), 400);
  mesh.count = 0;
  const ck = { confetti: mesh, confettiNext: 0, rigOnGlass: [] };
  const at = (i) => mesh.instanceMatrix.array.slice(i * 16, i * 16 + 16).join();
  for (let k = 0; k < 7; k++) Cockpit.prototype.addConfetti.call(ck, 70);
  ok(mesh.count === 400, `Konfetti: ${mesh.count} Schnipsel nach 7 Zielen`);
  const next = ck.confettiNext ?? 0;
  const slots = Array.from({ length: 30 }, (_, i) => (next + i) % 400);
  const before = slots.map(at);
  Cockpit.prototype.addConfetti.call(ck, 30);
  ok(mesh.count === 400 && slots.every((j, i) => at(j) !== before[i]), 'Konfetti: Bei voller Scheibe kommt nichts mehr dazu (die ältesten bleiben)');
  ok(ck.confettiNext === (next + 30) % 400, `Konfetti: Ring steht bei ${ck.confettiNext} statt ${(next + 30) % 400}`);
  Cockpit.prototype.clearConfetti.call(ck);
  ok(mesh.count === 0 && ck.confettiNext === 0, 'Konfetti: Leeren setzt den Ring nicht zurück');
}

// Die Kofferraum-Kamera (screen.js drawTrunkCam) in einen Kontext gezeichnet, der Schrift und Konfetti-Schnipsel zählt
const { CenterScreen } = await import('../src/cockpit/screen.js');
function kofferraum(st, spin) {
  const out = { text: [], schnipsel: 0 };
  let fill = '';
  const CONF = /^#(ff4d6d|ffd23f|3bceac|4d8dff|c86bfa|ff8c42)$/i;
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k === 'fillStyle') return fill;
      if (k === 'fillText') return (s) => out.text.push(s);
      if (k === 'fillRect') return (x, y, w, h) => void (w === 8 && h === 5 && CONF.test(fill) && out.schnipsel++);
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return k in o ? o[k] : () => {};
    },
    set(o, k, v) {
      if (k === 'fillStyle') fill = v;
      else o[k] = v;
      return true;
    },
  });
  const scr = Object.create(CenterScreen.prototype);
  scr.spin = spin;
  scr.drawTrunkCam(ctx, st);
  return out;
}

// --- Konfetti nur aus der gekauften Kanone, an erreichten Navi-Zielen ------------------------------------------------
// (der Eigentümer, 19.12.2026: „Konfetti wird aktuell sehr random und ohne ersichtlichen Grund eingesetzt. Auch, wenn gar
// keine Konfetti-Kanone gekauft wurde.“ – vorher regnete es auch aus der Mysterybox, nach der Sammelaktion
// „Konfetti-Regen im Tesla“ und beim Zuschauerrekord)
{
  const srcs = ['src/game/game.js', ...['ziel', 'stream', 'ereignisse', 'spur-wetter', 'spezial'].map((n) => `src/game/parts/${n}.js`), 'src/game/gags.js', 'src/game/memes.js', 'src/main.js']
    .map((f) => [f, readFileSync(new URL('../' + f, import.meta.url), 'utf8')]);
  const calls = srcs.flatMap(([f, t]) => [...t.matchAll(/addConfetti\(/g)].map((m) => f + ':' + t.slice(0, m.index).split('\n').length));
  ok(calls.length === 1 && calls[0].startsWith('src/game/parts/ziel.js'), `Konfetti wird ausgelöst in ${calls.join(', ')}`);
  // (… und sonst gibt es nirgends Konfetti im Bild: Code-Audit 11 R27-G-Antwort-e, 19.12.2026 – bei klemmender
  // Kofferraumklappe (Heck Stufe 3) rieselte es aus dem Spalt, auch ohne Kanone, damage-fx.js ConfettiTrail. Im Code
  // (ohne Kommentare) steht „confetti“ nur in der Scheibe der Kanone, ihrem Klang, ihrem Auslöser und dem Leeren beim
  // Start; ausgelöst wird es nur über cockpit.addConfetti, und das nur in ziel.js. In aufschriften/fahrzeuge.js steht es als
  // Wort: Die Spedition „Konfetti-Transporte“ heißt in Frankreich „Transports Confetti“, #603)
  {
    const ERLAUBT = ['src/cockpit/cockpit.js', 'src/audio.js', 'src/game/parts/ziel.js', 'src/game/game.js', 'src/aufschriften/fahrzeuge.js'];
    const alle = [];
    const walk = (dir) => {
      for (const e of readdirSync(new URL('../' + dir, import.meta.url), { withFileTypes: true })) {
        if (e.isDirectory()) walk(dir + e.name + '/');
        else if (e.name.endsWith('.js')) alle.push(dir + e.name);
      }
    };
    walk('src/');
    const fremd = [];
    const ausloeser = [];
    for (const f of alle) {
      const code = readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').map((z) => z.replace(/(^|[^:'"`])\/\/.*$/, '$1').replace(/^\s*\*.*$/, ''));
      code.forEach((z, i) => {
        if (/confetti/i.test(z) && !ERLAUBT.includes(f)) fremd.push(`${f}:${i + 1}`);
        if (/\.addConfetti\(/.test(z) && f !== 'src/game/parts/ziel.js') ausloeser.push(`${f}:${i + 1}`);
      });
    }
    ok(alle.length > 50 && !fremd.length, `Konfetti außerhalb der Kanone im Code: ${fremd.join(', ')}`);
    ok(!ausloeser.length, `Konfetti an der Scheibe ausgelöst in ${ausloeser.join(', ')}`);
  }
  const reasons = [];
  for (const [konfetti, seed] of [[false, 3], [true, 3], [false, 8]]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, upgrades: konfetti ? { konfetti: 1 } : {} });
    const { game } = sim;
    const shots = [];
    game.cockpit.addConfetti = () => shots.push({ t: game.t, arrive: game.navi.arrived && game.navi.reached });
    sim.step(1500);
    const arrivals = game.stats.naviReached;
    if (!konfetti) ok(shots.length === 0, `Keim ${seed}: ${shots.length}× Konfetti ohne Kanone`);
    else ok(shots.length === arrivals && arrivals > 0 && shots.every((x) => x.arrive), `Keim ${seed}: ${shots.length}× Konfetti mit Kanone bei ${arrivals} Ankünften`);
    reasons.push(`${konfetti ? 'mit' : 'ohne'} Kanone: ${shots.length}× bei ${arrivals} Zielen`);
    // (… auch im Bild der Kofferraum-Kamera, Bitspende „Kofferraum öffnen“: Entscheidung des Eigentümers 19.12.2026
    // auf Code-Audit 11 R27, Frage 2 – R29-G-Antwort-k. Ohne Kanone fliegen keine Schnipsel aus der Kiste, und sie trägt
    // keine Aufschrift „KONFETTI“; mit Kanone bleibt es, wie es war. Der Zustand des Mittelbildschirms aus dem echten
    // Stream, gezeichnet in einen Kontext, der Schrift und Schnipsel (8 × 5 in den Konfettifarben) mitschreibt, zu
    // mehreren Zeiten)
    const st = { ...game.screenState(), trunk: 5 };
    ok(st.konfetti === konfetti, `Keim ${seed}: Mittelbildschirm meldet konfetti ${st.konfetti} ${konfetti ? 'mit' : 'ohne'} Kanone`);
    for (const spin of [0.3, 1.7, 4.2]) {
      const k = kofferraum(st, spin);
      if (konfetti) ok(k.schnipsel === 26 && k.text.includes('KONFETTI'), `Keim ${seed}: Kofferraum-Kamera mit Kanone: ${k.schnipsel} Schnipsel, Schrift ${k.text.join(', ')}`);
      else ok(k.schnipsel === 0 && !k.text.some((x) => /konfetti/i.test(x)) && k.text.includes('ROUTER'), `Keim ${seed}: Kofferraum-Kamera ohne Kanone: ${k.schnipsel} Konfetti-Schnipsel, Schrift ${k.text.join(', ')}`);
    }
  }
  ok(/this\.drawTrunkCam\(ctx, st\)/.test(read('src/cockpit/screen.js')), 'Kofferraum-Kamera: draw gibt ihr den Zustand des Bildschirms nicht mit');
  console.log(`  Konfetti nur aus der Kanone am Ziel und in der Kofferraum-Kamera: ${reasons.join(' · ')}`);
}

// --- 10d. OMI zeichnet nur, wenn man sie sieht und sich etwas ändert --------------------------------------------------
{
  const { Nomi } = await import('../src/cockpit/nomi.js');
  let draws = 0;
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : k === 'clearRect' ? () => draws++ : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}),
    set: (t, k, v) => ((t[k] = v), true),
  });
  const doc0 = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
  const n = new Nomi();
  globalThis.document = doc0;
  const run = (sec, visible) => {
    const d0 = draws;
    const steps = Math.round(sec * 60);
    for (let i = 0; i < steps; i++) n.update(1 / 60, (tt += 1 / 60), -0.16, visible);
    return draws - d0;
  };
  let tt = 0;
  n.nextBlink = 99; // kein Blinzeln dazwischen
  run(2, true); // eingeschwungen
  const hidden = run(3, false);
  ok(hidden === 0, `OMI: in der Drohnenansicht ${hidden}-mal gezeichnet`);
  const still = run(3, true);
  ok(still <= 1, `OMI: ruhig im Cockpit ${still}-mal in 3 s gezeichnet (nichts hat sich geändert)`);
  n.speak(1);
  const talking = run(1, true);
  ok(talking >= 25, `OMI: beim Sprechen nur ${talking}-mal in 1 s gezeichnet`);
  run(2, true);
  n.nextBlink = 0;
  const blink = run(0.5, true);
  ok(blink >= 3, `OMI: Blinzeln nur ${blink}-mal gezeichnet`);
  n.setMood('love', 1);
  ok(run(0.5, true) >= 12, 'OMI: das pochende Herz steht still');
  n.setMood('happy', 5);
  run(0.2, true);
  ok(run(1, true) === 0, 'OMI: fröhliche Augen werden ohne Änderung neu gezeichnet');
  ok(/visible: cockpitOn,/.test(read('src/main.js')) && /this\.nomi\.update\(dt, t, -0\.16, st\.visible !== false\)/.test(read('src/cockpit/cockpit.js')), 'OMI erfährt nicht, ob das Cockpit zu sehen ist');
  console.log(`  OMI: unsichtbar ${hidden}, ruhig ${still} in 3 s, sprechend ${talking} in 1 s`);
}

console.log(fails ? `streamgags-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `streamgags-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
