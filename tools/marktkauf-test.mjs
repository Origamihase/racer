// Der Einkauf am Weihnachtsmarkt als Szene (der Besitzer am 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf
// einen Parkplatz stellen. Dann beginnt eine Szene, ähnlich wie beim Kaugummiautomaten. In dieser Szene steht Mini Adam
// wieder auf einer Kiste und führt einen Mitleidskauf durch.“). src/game/marktkauf.js führt durch die Szene,
// src/scenes/marktkauf.js zeigt sie, gesprochen wird, was in MARKT_SZENE steht (src/data-weihnachtsmarkt.js).
//
//   1. Texte: Zu jedem der 22 Einkäufe gibt es die Szene, mit Mitbringsel und Sätzen, die man vorlesen kann. Was gesprochen
//      wird, schreibt der Chat nicht noch einmal.
//   2. Parklücke: In jedem der 33 Orte, als Durchfahrt und als Startort, beginnt die Szene in der Lücke und nur dort. Der
//      Rand sagt sie rechtzeitig an, im Ort des Navi-Ziels erst nach dem Brunnen. Zwischen den parkenden Autos kommt der
//      Wagen hinein und wieder hinaus, ohne eines zu berühren, auch rückwärts.
//   3. Ablauf: aussteigen, reden, zahlen, zeigen, einsteigen, je Durchfahrt einmal; gebucht wird genau einmal, der Wagen
//      steht so lange. Die Szene bleibt kurz, auch wenn noch jemand redet oder eine Stimme langsam spricht.
//   4. Ohne Geld bleibt er sitzen und sagt es einmal. Kommt Geld, steigt er doch noch aus.
//   5. Im Spiel: Vieles ruht wie am Kaugummiautomaten, die Hupe und Taste K gehören nicht dazu, und endet der Stream
//      mittendrin, ist nichts doppelt gebucht.
//   6. Das Bild: In jedem Ort sieht jede Kamera, wen sie zeigen soll, im Fenster wie auf dem Handy, und niemand steht davor.
//      Zu jedem Einkauf gibt es das Mitbringsel, und er hält es in den Händen.
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf, limitsFor, ZIEL_FENSTER } = await import('../src/world/xxl/plan.js');
const { BUCHT, MARKT: MARKTZEIT, buchtTiefe } = await import('../src/world/xxl/marktbucht.js');
const { STREET, aabb } = await import('../src/world/kit/layout.js');
const { Marktkauf, KAUF, PARK, KAUF_TEXT, doppelt } = await import('../src/game/marktkauf.js');
const { StreamGags, MARKT } = await import('../src/game/gags.js');
const { MARKT_ORTE, MARKT_SZENE, MARKT_KAUF } = await import('../src/data-weihnachtsmarkt.js');
const { EINKAEUFE, LAEDEN } = await import('../src/data-funde.js');
const { VOICES } = await import('../src/data.js');
const { estimateSpeech, Speech } = await import('../src/speech.js');
const { Player } = await import('../src/game/player.js');
const { PROFILES } = await import('../src/game/trip.js');
const { makeStream } = await import('./stream-sim.mjs');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    console.log('FEHLER: ' + msg);
  }
};
MARKTZEIT.zeit = 'winter';

// --- 1. Texte --------------------------------------------------------------------------------------------------------
const einkaeufe = EINKAEUFE.filter((e) => e.laden === MARKT);
const dauer = (szene) => {
  const satz = (wer, text) => estimateSpeech(text, VOICES[wer].rate);
  return KAUF.aus + szene.rede.reduce((a, [wer, text]) => a + satz(wer, text) + KAUF.pause, 0) + KAUF.gabe + satz('adam', szene.dazu) + KAUF.zeigen + KAUF.ein;
};
ok(einkaeufe.length === 22 && Object.keys(MARKT_SZENE).length === einkaeufe.length, `${einkaeufe.length} Einkäufe, ${Object.keys(MARKT_SZENE).length} Szenen`);
for (const e of einkaeufe) {
  const szene = MARKT_SZENE[e.t];
  if (!szene) {
    ok(false, `„${e.t}“ ohne Szene`);
    continue;
  }
  const saetze = [...szene.rede, ['adam', szene.dazu]];
  ok(szene.rede.length >= 1 && szene.rede.length <= 3 && szene.rede[0][0] === 'adam', `„${e.t}“: ${szene.rede.length} Sätze vor dem Kauf, der erste von ${szene.rede[0]?.[0]}`);
  for (const [wer, text] of saetze) {
    ok(['adam', 'stand'].includes(wer) && VOICES[wer], `„${text}“ spricht ${wer}`);
    // vorlesen kann man nur Buchstaben und kleine Zahlen; im Untertitel stehen höchstens zwei Zeilen
    ok(text.length >= 3 && text.length <= 80 && !/["€%&/()„“»«]|\p{Extended_Pictographic}/u.test(text) && /[.?!…]$/.test(text), `„${text}“ lässt sich schlecht vorlesen`);
  }
  // der Chat wiederholt nicht, was eben gesprochen wurde, und es bleibt genug, was er dazu sagen kann
  const worte = saetze.map(([, text]) => text);
  ok(!doppelt(e.c, worte), `„${e.t}“: Der Chat wiederholt „${e.c}“`);
  const danach = Marktkauf.prototype.danach(szene);
  ok(danach.length >= 4 && danach.every((l) => MARKT_KAUF.includes(l) && !doppelt(l, worte)), `„${e.t}“: Danach schreibt der Chat ${danach}`);
  const secs = dauer(szene);
  ok(secs >= 8.5 && secs <= 16.5, `„${e.t}“: Die Szene dauert ${secs.toFixed(1)} s`);
}
ok(doppelt('Adam: „Ein Stand für Mitleidskäufe“ 🛍️', ['Ein Stand für Mitleidskäufe, Leute.']) && !doppelt('Mitleidskauf auf dem Weihnachtsmarkt! 🛍️🎄', ['Ein Stand für Mitleidskäufe, Leute.']), 'doppelt erkennt ein Zitat nicht');

// --- 2. Parklücke: jeder Ort ------------------------------------------------------------------------------------------
const city = createCityKit(W);
const abschnitt = (p, start) => {
  const len = townLen(p.pop);
  return start ? { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(len, 500), start: true, spotS: 0 } : { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
};
/** Ein Spiel nur für den Einkauf, mit der Fahrt durch die Abschnitte secs; plan(sec): der Ort. */
function spiel(secs, plan, { money = 100, wallet = 0, target = -1, speech = null, seed = 7 } = {}) {
  const wartet = [];
  const log = { toast: [], chat: [], adam: [], welt: [], geld: [], muenzen: 0, weg: [] };
  const trip = { s: secs[0].s0, target, cur: { sections: secs }, get section() { return secs.find((c) => trip.s >= c.s0 && trip.s < c.s1) ?? secs[secs.length - 1]; } };
  const g = {
    t: 0, running: true, over: null, money, save: { wallet }, breakdown: {}, tv: null, charging: null, halt: null, funkloch: 0, viewers: 1000,
    navi: { target: null, stopping: null }, eco: { cheer: (k) => log.weg.push(k) }, audio: { coin: () => log.muenzen++, pling() {} }, fits: () => true, speech,
    player: { x: 9, speed: 0, get s() { return trip.s; }, get kmh() { return g.player.speed * 3.6; } },
    later: (s, f) => wartet.push({ t: g.t + s, f }),
    chat: (text, name) => log.chat.push({ t: g.t, text, name }),
    onMood() {}, szeneTon: () => speech?.szene(!!g.automat), sayHeld: () => log.welt.push('sayHeld'),
    kaugummi: { run: null, kartonSaid: false },
    get automat() { return g.kaugummi.run || g.markt.run; },
    ui: {
      toast: (text, kind, key) => log.toast.push({ t: g.t, text, kind, key }), dropKey: (key) => log.weg.push(key), money: (v, wofuer) => log.geld.push([v, wofuer]),
      adam: (text, dur, name) => log.adam.push({ t: g.t, text, dur, name }), chat: (m) => log.chat.push({ t: g.t, ...m }),
    },
    world: { trip: () => trip, town: (sec) => (plan(sec) ? { plan: plan(sec) } : null), stopping: () => false, hold: (sec) => log.welt.push(['hold', sec]), release: () => log.welt.push('release') },
  };
  g.gags = new StreamGags(g);
  g.markt = new Marktkauf(g);
  g.markt.reset(seed);
  /** secs Sekunden weiter (je Bild: bild(g)). */
  const step = (dauerS, bild = null) => {
    for (let t = 0; t < dauerS - 1e-9; t += 0.05) {
      g.t += 0.05;
      for (const w of wartet.filter((q) => q.t <= g.t)) {
        wartet.splice(wartet.indexOf(w), 1);
        w.f();
      }
      g.gags.updateMitleid(0.05);
      g.markt.update(0.05);
      bild?.(g);
    }
  };
  return { g, log, trip, step };
}
/** Umriss des Wagens (ohne Spiegel), so gezeichnet um gier gedreht: Ecken und alle 0,2 m ein Punkt, als [x, s]. */
const WAGEN = { l: 2.345, b: 0.925 };
function umriss(s, x, gier = 0) {
  const pts = [];
  for (let u = -WAGEN.l; u <= WAGEN.l + 1e-9; u += WAGEN.l / 12) for (const q of [-WAGEN.b, WAGEN.b]) pts.push([q, u]);
  for (let q = -WAGEN.b; q <= WAGEN.b + 1e-9; q += WAGEN.b / 5) for (const u of [-WAGEN.l, WAGEN.l]) pts.push([q, u]);
  const [c, d] = [Math.cos(gier), Math.sin(gier)];
  return pts.map(([q, u]) => [x + q * c + u * d, s + u * c - q * d]);
}
/** Kleinster Abstand (m) des Wagens zu den parkenden Autos ([x0, x1, s0, s1]), 0: Er berührt eines, Infinity: keines ist nah. */
function abstand(autos, s, x, gier = 0) {
  let d = Infinity;
  const nah = autos.filter(([, , s0, s1]) => s0 < s + 5 && s1 > s - 5);
  if (nah.length) for (const [px, ps] of umriss(s, x, gier)) for (const [x0, x1, s0, s1] of nah) d = Math.min(d, Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(s0 - ps, 0, ps - s1)));
  return d;
}
/** Die am Bordstein rechts parkenden Autos des Orts, in Metern der Fahrt. */
const parkend = (sec, plan) => plan.items.filter((it) => city.info(it.name).kind === 'car' && it.x > STREET.curbR).map((it) => aabb(it.fp)).map(([x0, x1, z0, z1]) => [x0, x1, sec.s0 - z1, sec.s0 - z0]);
/**
 * Ein Mensch am Steuer: von s aus nach x = nach und bei ziel anhalten, mit den Grenzen der Straße (plan.js limitsFor).
 * wisch: Statt zu lenken, wischt er auf dem Handy, [[m ab dem Anfang der Lücke, Richtung, dazu kurz gelenkt], …], und
 * hält bis zum Bremsen sein Tempo. weg: wo der Wagen dabei war, alle 0,3 m [m ab dem Anfang der Lücke, x, Gier].
 */
function fahre(sec, b, { s, x, v, ziel, nach, autos, wisch = null }) {
  const p = new Player();
  Object.assign(p, { s, x, speed: v });
  let nah = Infinity;
  const weg = [];
  const wische = wisch ? [...wisch] : [];
  const trip = { s, x, section: sec, cur: { sections: [sec] }, profile: () => ({ ...PROFILES.stadt, kind: 'stadt', sec, closing: 0 }) };
  const lim = {};
  const ctl = { steer: 0, throttle: 0, brake: 0, lane: 0, horn: false, wiper: false, megafon: false };
  let schrammen = 0;
  for (let t = 0; t < 40; t += 1 / 60) {
    trip.s = p.s;
    trip.x = p.x;
    p.setLimits(limitsFor(trip, lim));
    const rest = ziel - p.s;
    // (hinein lenkt er erst kurz vor der Bucht, hinaus gleich)
    const lenkt = nach < b.s0 && (nach > x ? p.s > b.s0 - 4 : true);
    const jetzt = wische.length && p.s >= b.s0 + wische[0][0] ? wische.shift() : [];
    ctl.lane = jetzt[1] ?? 0;
    if (wisch) ctl.steer = jetzt[2] ?? 0;
    else ctl.steer = lenkt && p.speed > 0.3 ? Math.max(-1, Math.min(1, (nach - p.x - p.vx * 0.45) * 0.7)) : 0;
    const bremst = p.speed ** 2 / 2 / 5 >= rest;
    ctl.brake = bremst ? 0.75 : 0;
    ctl.throttle = !bremst && p.speed < (wisch ? v : rest > 40 ? 12 : 4.5) ? 0.5 : 0;
    p.update(1 / 60, ctl, { wet: 0, kappa: 0, grade: 0, reverse: false });
    schrammen += p.events.filter((e) => e.type === 'rail').length;
    nah = Math.min(nah, abstand(autos, p.s, p.x, p.yaw));
    const m = p.s - b.s0;
    if (!weg.length || m > weg[weg.length - 1][0] + 0.3) weg.push([m, p.x, p.yaw]);
    if (bremst && p.speed < 0.1) break;
  }
  return { s: p.s, x: p.x, schrammen, nah, weg };
}
/** Steht der Wagen bei s und x und fährt so weit zurück, wie er kann: { s, x, nah (Abstand zu den Autos), seit (seitlich verschoben) }. */
function zurueck(sec, { s, x, autos }) {
  const p = new Player();
  Object.assign(p, { s, x, sFar: s, speed: 0 });
  const trip = { s, x, section: sec, cur: { sections: [sec] }, profile: () => ({ ...PROFILES.stadt, kind: 'stadt', sec, closing: 0 }) };
  const lim = {};
  const ctl = { steer: 0, throttle: 0, brake: 1, horn: false, wiper: false, megafon: false };
  let nah = Infinity;
  let gerollt = false;
  for (let t = 0; t < 20; t += 1 / 60) {
    trip.s = p.s;
    trip.x = p.x;
    p.setLimits(limitsFor(trip, lim));
    p.update(1 / 60, ctl, { wet: 0, kappa: 0, grade: 0, reverse: true });
    nah = Math.min(nah, abstand(autos, p.s, p.x, p.yaw));
    gerollt ||= p.speed > 0.5;
    if (gerollt && p.speed === 0) break;
  }
  return { s: p.s, x: p.x, nah, seit: Math.abs(p.x - x), gerollt };
}
const orte = Object.keys(MARKT_ORTE);
// Auf dem Handy genügt ein Wisch nach rechts, auch schon ein Stück vor der Lücke und noch in der Fahrt. Wer nicht wischt,
// es sich anders überlegt oder zu schnell ist, um in ihr zu halten, bleibt in seiner Spur. (Die Grenzen der Straße sind an
// jedem Markt dieselben, darum genügt ein Ort. Neben welchen Autos der Wagen dabei steht, prüft unten jeder.)
const gewischt = [];
{
  const sec = abschnitt(places.find((q) => q.key === orte[0]), false);
  const b = buchtOf(sec);
  const mit = (kmh, wisch, ziel) => fahre(sec, b, { s: b.s0 - 60, x: 9, v: kmh / 3.6, ziel: b.s0 + ziel, nach: 9, autos: [], wisch });
  for (const kmh of [8, 15, 30, 45]) {
    for (const [bei, halt] of [[-16, 9], [-9, 12], [-3, 9], [0, 12], [3, 12]]) {
      const F = mit(kmh, [[bei, 1]], halt);
      gewischt.push(...F.weg.filter(([, x]) => x > 9.05));
      const m = F.s - b.s0;
      ok(!F.schrammen && F.x >= PARK.x && m > PARK.rand && F.s < b.s1, `mit ${kmh} km/h ${bei} m an der Lücke nach rechts gewischt: Der Wagen steht bei ${m.toFixed(1)} m, x = ${F.x.toFixed(2)}, ${F.schrammen} Schrammen`);
    }
    for (const [wie, wisch] of [['ohne Wisch', []], ['hin und zurück gewischt', [[-14, 1], [-7, -1]]], ['gewischt und dann selbst gelenkt', [[-14, 1], [-7, 0, -0.2]]], ['lange davor gewischt', [[-40, 1]]]]) {
      const F = mit(kmh, wisch, 12);
      ok(!F.schrammen && F.x < 9.2, `mit ${kmh} km/h ${wie}: Der Wagen steht bei x = ${F.x.toFixed(2)}, ${F.schrammen} Schrammen`);
    }
  }
  for (const bei of [-6, 5]) {
    const F = mit(50, [[bei, 1]], 60);
    ok(!F.schrammen && F.weg.every(([, x]) => Math.abs(x - 9) < 0.1), `mit 50 km/h ${bei} m an der Lücke gewischt und vorbeigefahren: Der Wagen kam bis x = ${Math.max(...F.weg.map(([, x]) => x)).toFixed(2)}, ${F.schrammen} Schrammen`);
  }
}
const plaene = new Map();
const enge = { hinein: Infinity, hinaus: Infinity }; // so nah kommt er den parkenden Autos dabei höchstens
for (const key of orte) {
  const p = places.find((q) => q.key === key);
  for (const start of [false, true]) {
    const wo = `${key}${start ? ' (Startort)' : ''}`;
    const sec = abschnitt(p, start);
    const plan = townPlan(city, sec, 'winter');
    plaene.set(sec, plan);
    if (!start) plaene.set(key, { sec, plan });
    const b = buchtOf(sec);
    const an = (s, x, o) => {
      const S = spiel([sec], () => plan, o);
      S.trip.s = s;
      S.g.player.x = x;
      return S;
    };
    // mitten in der Bucht beginnt sie, daneben in der Spur, vor und hinter ihr und im Rollen nicht
    const mitte = (b.s0 + b.s1) / 2;
    const S = an(mitte, BUCHT.x);
    S.step(PARK.stand + 0.1);
    ok(S.g.markt.run && S.g.automat, `${wo}: In der Parklücke beginnt keine Szene`);
    const erlaubt = einkaeufe.filter((e) => e.ort === key);
    ok(!erlaubt.length || erlaubt.includes(S.g.markt.run?.what), `${wo}: Er kauft ${S.g.markt.run?.what.t}, gefunden hat Adam dort ${erlaubt.map((e) => e.t)}`);
    for (const [name, s, x, v] of [['in der Spur daneben', mitte, 9, 0], ['noch halb in der Spur', mitte, 10.6, 0], ['davor', b.s0 - 1, BUCHT.x, 0], ['dahinter', b.s1 + 1, BUCHT.x, 0], ['im Rollen', mitte, BUCHT.x, 1]]) {
      const T = an(s, x);
      T.g.player.speed = v;
      T.step(3);
      ok(!T.g.markt.run && !T.g.gags.mitleid.n, `${wo}: Szene oder Kauf ${name}`);
    }
    // … und weder außerhalb der Marktzeit noch, solange der Ort nicht geplant ist
    const O = spiel([sec], () => null);
    O.trip.s = mitte;
    O.g.player.x = BUCHT.x;
    O.step(1);
    ok(!O.g.markt.run && !O.log.toast.length, `${wo}: Szene ohne gebauten Ort`);
    MARKTZEIT.zeit = '';
    const A = an(mitte, BUCHT.x);
    A.step(1);
    ok(!A.g.markt.run && !A.log.toast.length, `${wo}: Szene außerhalb der Marktzeit`);
    MARKTZEIT.zeit = 'winter';
    // Ein Mensch kommt hinein, ohne am Bordstein zu schrammen: aus der Fahrt und vom Halt neben dem Brunnen aus. Und
    // wieder hinaus
    const autos = parkend(sec, plan);
    for (const [woher, s, v] of [['aus der Fahrt', b.s0 - 150, 50 / 3.6], ['vom Brunnen aus', b.s0 - BUCHT.ab + ZIEL_FENSTER.after, 0]]) {
      const F = fahre(sec, b, { s: Math.max(sec.s0 + 2, s), x: 9, v, ziel: mitte + 2, nach: BUCHT.x, autos });
      const T = an(F.s, F.x);
      T.step(1);
      ok(T.g.markt.run && !F.schrammen, `${wo}, ${woher}: Der Wagen steht ${(F.s - b.s0).toFixed(1)} m in der Lücke bei x = ${F.x.toFixed(2)}, ${F.schrammen} Schrammen`);
      ok(F.nah > 0.2, `${wo}, ${woher}: ${F.nah.toFixed(2)} m neben einem parkenden Auto`);
      enge.hinein = Math.min(enge.hinein, F.nah);
    }
    const wischNah = Math.min(...gewischt.map(([m, x, gier]) => abstand(autos, b.s0 + m, x, gier)));
    ok(wischNah > 0.2, `${wo}, mit einem Wisch: ${wischNah.toFixed(2)} m neben einem parkenden Auto`);
    enge.hinein = Math.min(enge.hinein, wischNah);
    const R = fahre(sec, b, { s: mitte, x: BUCHT.x, v: 0, ziel: b.s1 + 30, nach: 9, autos });
    ok(!R.schrammen && Math.abs(R.x - 9) < 0.6 && R.nah > 0.2, `${wo}, aus der Lücke hinaus: bei x = ${R.x.toFixed(2)}, ${R.schrammen} Schrammen, ${R.nah.toFixed(2)} m neben einem parkenden Auto`);
    enge.hinaus = Math.min(enge.hinaus, R.nah);
    // Wo auch immer er am rechten Rand der Straße entlangfährt, bleibt neben den parkenden Autos Platz
    const lim = {};
    let rand = Infinity;
    for (let s = Math.max(sec.s0 + 2, b.s0 - 40); s < b.s1 + 40; s += 0.1) {
      const trip = { s, x: 9, section: sec, cur: { sections: [sec] }, profile: () => ({ ...PROFILES.stadt, kind: 'stadt', sec, closing: 0 }) };
      rand = Math.min(rand, abstand(autos, s, limitsFor(trip, lim).right));
    }
    ok(rand > 0.2, `${wo}: am rechten Rand entlang nur ${rand.toFixed(2)} m neben einem parkenden Auto`);
    // … und rückwärts bleibt er vor dem Auto hinter ihm stehen, statt seitlich hinausgeschoben zu werden
    for (const [s, x] of [[mitte, BUCHT.x], [b.s0 + PARK.rand + 0.5, PARK.x + 0.05]]) {
      const Z = zurueck(sec, { s, x, autos });
      ok(Z.gerollt && Z.nah > 0.3 && Z.seit < 0.05 && Z.s > b.s0 + WAGEN.l, `${wo}, rückwärts von ${(s - b.s0).toFixed(1)} m: Er steht bei ${(Z.s - b.s0).toFixed(1)} m, ${Z.nah.toFixed(2)} m vor dem nächsten Auto, ${Z.seit.toFixed(2)} m zur Seite geschoben`);
    }
  }
}
// Die gebaute Straße (xxl/roadkit.js): In der Bucht liegt das Pflaster auf Höhe der Fahrbahn, und der Bordstein steht
// dahinter. Vor ihr, hinter ihr und außerhalb der Marktzeit liegt dort der Gehweg. Nirgends ist ein Loch
{
  const { buildPiece, KERB } = await import('../src/world/xxl/roadkit.js');
  const stoff = {};
  const MATS = new Proxy({}, { get: (t, k) => (k === 'pave' ? () => (stoff.pave ??= { name: 'pave', isMaterial: true }) : (stoff[k] ??= { name: String(k), isMaterial: true })) });
  for (const [sec] of [...plaene].filter(([k]) => typeof k === 'object' && ['Speyer', 'Gifhorn', 'Bad Hersfeld'].includes(places[k.place].key))) {
    const wo = `${places[sec.place].key}${sec.start ? ' (Startort)' : ''}`;
    const b = buchtOf(sec);
    const sa = b.s0 - 12;
    for (const zeit of ['winter', '']) {
      MARKTZEIT.zeit = zeit;
      const g = buildPiece(MATS, { ...sec, profile: 'stadt' }, null, null, sa, b.s1 + 12, false);
      const ecken = { flaeche: [], marken: 0 };
      g.traverse((o) => {
        if (!o.isMesh) return;
        const P = o.geometry.attributes.position.array;
        const I = o.geometry.index.array;
        for (let t = 0; t < I.length; t += 3) {
          const d = [0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], sa - P[I[t + k] * 3 + 2]]);
          const [x, s] = [0, 2].map((k) => d.map((e) => e[k]));
          if (o.material !== MATS.mark) ecken.flaeche.push(d);
          else if (Math.min(...x) > STREET.curbR && Math.min(...s) > b.s0 && Math.max(...s) < b.s1) ecken.marken++;
        }
      });
      /** Höhe der obersten Fläche bei (x, s), NaN: dort ist nichts. */
      const hoehe = (x, s) => {
        let h = NaN;
        for (const [p, q, r] of ecken.flaeche) {
          const n = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
          if (Math.abs(n) < 1e-9) continue;
          const u = ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (s - p[2])) / n;
          const v = ((q[0] - p[0]) * (s - p[2]) - (x - p[0]) * (q[2] - p[2])) / n;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          const y = p[1] + u * (q[1] - p[1]) + v * (r[1] - p[1]);
          h = Number.isNaN(h) ? y : Math.max(h, y);
        }
        return h;
      };
      const falsch = [];
      for (let s = b.s0 - 10.3; s < b.s1 + 10; s += 0.9) {
        const kante = STREET.curbR + (zeit ? buchtTiefe(b, s) : 0);
        for (const x of [kante - 0.12, kante - 0.8, kante - 1.7, kante + 0.12, kante + 0.5, kante + 1.1]) {
          const h = hoehe(x, s);
          if (!(Math.abs(h - (x < kante ? 0 : KERB.h)) < 0.03)) falsch.push(`${(s - b.s0).toFixed(1)} m, x = ${x.toFixed(2)}: ${h.toFixed(3)}`);
        }
      }
      ok(!falsch.length, `${wo}, ${zeit || 'ohne Markt'}: Höhe der Straße an der Bucht falsch an ${falsch.length} Stellen: ${falsch.slice(0, 3).join('; ')}`);
      ok(zeit ? ecken.marken > 20 : !ecken.marken, `${wo}, ${zeit || 'ohne Markt'}: ${ecken.marken} Dreiecke der Markierung in der Bucht`);
    }
    MARKTZEIT.zeit = 'winter';
  }
}
console.log(`Parklücke in ${orte.length} Orten geprüft, zwischen den Autos bleiben beim Einparken ${enge.hinein.toFixed(2)} m, beim Ausparken ${enge.hinaus.toFixed(2)} m`);

// --- Hinweise am Rand -------------------------------------------------------------------------------------------------
{
  const { sec, plan } = plaene.get('Fulda');
  const b = buchtOf(sec);
  const hier = (x) => x.key === 'marktkauf';
  // vorbeigefahren: einmal, rechtzeitig, mit den Metern bis zur Bucht
  const V = spiel([sec], () => plan);
  V.trip.s = b.s0 - 320;
  V.g.player.speed = 50 / 3.6;
  let bei = NaN;
  V.step(45, (g) => {
    V.trip.s += g.player.speed * 0.05;
    if (V.log.toast.some(hier) && Number.isNaN(bei)) bei = b.s0 + PARK.rand - V.trip.s;
  });
  const T = V.log.toast.filter(hier);
  ok(T.length === 1 && Math.abs(bei - PARK.vor) < 2 && T[0].text === '🅿️ Weihnachtsmarkt in 150 m rechts · in der Parklücke anhalten', `vorbeigefahren: ${T.map((x) => x.text)} bei ${bei.toFixed(0)} m`);
  ok(!V.g.markt.run && !V.log.geld.length, 'vorbeigefahren: trotzdem eingekauft');
  // im Ort des Navi-Ziels erst nach der Folge: Dann steht der Wagen neben dem Brunnen, bis zur Bucht ist es nicht weit
  const Z = spiel([sec], () => plan, { target: sec.place });
  Z.trip.s = sec.spotS + ZIEL_FENSTER.after;
  Z.step(30);
  ok(!Z.log.toast.length, `am Navi-Ziel vor der Folge: ${Z.log.toast.map((x) => x.text)}`);
  sec.spotDone = true;
  Z.step(40);
  ok(Z.log.toast.length === 2 && Z.log.toast[0].text === '🅿️ Weihnachtsmarkt in 20 m rechts · in der Parklücke anhalten' && Z.log.toast[1].text === KAUF_TEXT.hier, `am Navi-Ziel nach der Folge: ${Z.log.toast.map((x) => x.text)}`);
  sec.spotDone = false;
  // daneben in der Spur: Der Rand sagt zweimal, wo er hinmuss, dann nicht mehr
  const N = spiel([sec], () => plan);
  N.trip.s = (b.s0 + b.s1) / 2;
  N.step(90);
  ok(N.log.toast.length === 2 && N.log.toast[1].t - N.log.toast[0].t >= PARK.remind && N.log.toast.every((x) => x.text === KAUF_TEXT.hier), `daneben in der Spur: ${N.log.toast.map((x) => x.t.toFixed(0) + ' s ' + x.text)}`);
  // ohne Geld kündigt der Rand nichts an, was es nicht gibt; in einer anderen Szene auch nicht
  for (const [name, o, vorher] of [['ohne Geld', { money: 0 }], ['im Minus', { money: 20, wallet: -60 }], ['im Funkloch', {}, (g) => (g.funkloch = 5)], ['beim Laden', {}, (g) => (g.charging = {})], ['am Automaten', {}, (g) => (g.kaugummi.run = {})], ['in einer Folge', {}, (g) => (g.tv = {})]]) {
    const A = spiel([sec], () => plan, o);
    vorher?.(A.g);
    A.trip.s = b.s0 - 100;
    A.step(5);
    A.trip.s = (b.s0 + b.s1) / 2;
    A.step(5);
    ok(!A.log.toast.length && !A.g.markt.run, `${name}: ${A.log.toast.map((x) => x.text)}${A.g.markt.run ? ', Szene' : ''}`);
  }
}

// --- 3. Ablauf: alle 22 Einkäufe, mit der echten Sprachausgabe auf der Uhr des Spiels -------------------------------------
/** f läuft mit einer Uhr, die nur uhr.lauf(t) weiterstellt (Zeitgeber und performance.now, wie speech.js sie liest). */
function mitUhr(f) {
  const alt = { now: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  let t = 0;
  let timers = [];
  let id = 0;
  performance.now = () => t * 1000;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++id, at: t + Math.max(0, ms) / 1000, fn }), id);
  globalThis.clearTimeout = (q) => (timers = timers.filter((x) => x.id !== q));
  const lauf = (bis) => {
    for (let k = 0; k < 200; k++) {
      timers.sort((x, y) => x.at - y.at || x.id - y.id);
      if (!timers.length || timers[0].at > bis) break;
      const x = timers.shift();
      t = Math.max(t, x.at);
      x.fn();
    }
    t = bis;
  };
  /** Eine Stimme des Geräts, tempo-mal so lang wie geschätzt; stumm: Sie meldet sich nie. */
  const stimme = (tempo, stumm = false) => {
    const speechSynthesis = { getVoices: () => [{ lang: 'de-DE', name: 'Probe' }], speak: (u) => !stumm && u.text && globalThis.setTimeout(() => u.onend?.(), estimateSpeech(u.text, u.rate) * tempo * 1000), cancel() {}, pause() {}, resume() {} };
    globalThis.window = { speechSynthesis };
    globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  };
  try {
    f({ lauf, stimme });
  } finally {
    performance.now = alt.now;
    Object.assign(globalThis, { setTimeout: alt.setTimeout, clearTimeout: alt.clearTimeout, window: alt.window, SpeechSynthesisUtterance: alt.utt });
  }
}
const FREMD = 'Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.';
const orteMit = [...new Set(einkaeufe.map((e) => e.ort))];
const laengen = [];
const [billig, teuer] = LAEDEN[MARKT][1];
for (const [lage, tempo, stumm, vorher, bisS] of [
  ['geschätzte Stimme', null, false, null, 17.5],
  ['langsame Stimme', 1.35, false, null, 24],
  ['stumme Stimme', 1, true, null, 27],
  ['ein Satz spricht noch', null, false, FREMD, 23],
]) {
  mitUhr(({ lauf, stimme }) => {
    if (tempo) stimme(tempo, stumm);
    for (const e of einkaeufe) {
      const { sec, plan } = plaene.get(orteMit.includes(e.ort) ? e.ort : 'Fulda');
      const b = buchtOf(sec);
      const wo = `„${e.t}“, ${lage}`;
      const szene = MARKT_SZENE[e.t];
      lauf(0);
      const speech = new Speech();
      const S = spiel([sec], () => plan, { speech, money: 100 });
      const { g, log, trip } = S;
      trip.s = (b.s0 + b.s1) / 2 + 3;
      g.player.x = BUCHT.x - 0.4;
      // (dieser Einkauf ist dran)
      g.gags.fund.laden[MARKT] = () => e;
      const uhr = (q) => lauf(q.t);
      if (vorher) {
        speech.say(vorher, 'kassandra', {});
        S.step(0.2, uhr);
      }
      const reihe = [];
      let dunkel = null;
      let omi = null;
      let kauf = null;
      let ende = null;
      let schnittX = NaN;
      const t0 = g.t;
      S.step(60, (q) => {
        uhr(q);
        const R = q.markt.run;
        if (R && reihe[reihe.length - 1] !== R.phase) reihe.push(R.phase);
        if (R && dunkel === null) dunkel = q.t;
        if (R && q.t - R.t0 >= KAUF.schnitt + 0.06 && Number.isNaN(schnittX)) schnittX = q.player.x;
        if (kauf === null && q.gags.mitleid.n) kauf = q.t;
        // mitten in der Szene will OMI etwas sagen: Das wartet
        if (R?.phase === 'gabe' && !omi) {
          omi = { von: null };
          speech.say('Navi-Ziel geändert.', 'board', { stale: Infinity, onStart: () => (omi.von = q.t) });
        }
        if (dunkel !== null && !R && ende === null) ende = q.t;
      });
      ok(reihe.join() === 'aus,rede,gabe,zeigen,ein', `${wo}: ${reihe}`);
      const dauerS = ende - dunkel;
      if (lage === 'geschätzte Stimme') laengen.push([dauerS, e.t]);
      ok(dunkel - t0 < 0.8 && dauerS <= bisS && dauerS >= 8, `${wo}: ${dauerS?.toFixed(1)} s`);
      // Untertitel: jeder Satz einmal, der Reihe nach, mit dem Namen, und keiner beginnt, bevor der davor gesagt ist
      const soll = [...szene.rede, ['adam', szene.dazu]];
      ok(log.adam.map((x) => x.text).join('|') === soll.map(([, t]) => t).join('|') && log.adam.every((x, i) => x.name === { adam: 'Mini Adam', stand: 'Am Stand' }[soll[i][0]]), `${wo}: ${log.adam.map((x) => `${x.name}: ${x.text}`)}`);
      ok(log.adam.every((x, i) => !i || x.t >= log.adam[i - 1].t + log.adam[i - 1].dur - 0.06), `${wo}: Zwei Untertitel überlappen sich`);
      ok(!omi || (omi.von !== null && omi.von >= ende - 0.06), `${wo}: OMI spricht in die Szene hinein (${omi?.von?.toFixed(1)} von ${ende?.toFixed(1)} s)`);
      // gebucht: einmal, der Preis von damals, in dem Augenblick, in dem das Geld auf dem Tresen liegt
      const kaeufe = log.toast.filter((x) => x.key === 'mitleid');
      const preis = 100 - g.money;
      ok(kaeufe.length === 1 && log.muenzen === 1 && g.gags.mitleid.n === 1 && Math.abs(g.breakdown['Mitleidskäufe'] + preis) < 1e-9 && (e.preis ? preis === e.preis : preis >= billig && preis <= teuer), `${wo}: ${kaeufe.length} Käufe, ${preis} € (${e.preis ?? `${billig}–${teuer}`})`);
      ok(kauf > log.adam[szene.rede.length - 1].t + 0.5 && kauf < log.adam[szene.rede.length].t, `${wo}: gebucht bei ${kauf?.toFixed(1)} s`);
      const zeile = log.chat.find((x) => x.text === e.c);
      ok(zeile && zeile.t > kauf + 1 && zeile.t < ende + 2 && log.chat.every((x) => x.t < ende + 3), `${wo}: Der Chat schreibt ${zeile ? `${(zeile.t - kauf).toFixed(1)} s nach dem Kauf` : 'nichts zum Kauf'}`);
      ok(new Set(log.chat.map((x) => x.text)).size === log.chat.length && !log.chat.some((x) => doppelt(x.text, soll.map(([, t]) => t))), `${wo}: Der Chat wiederholt etwas: ${log.chat.map((x) => x.text)}`);
      // der Wagen: im Dunkeln gerade gerückt, gehalten, wieder frei; und er kauft hier nicht noch einmal
      ok(schnittX === BUCHT.x && log.welt.filter((x) => x[0] === 'hold').length === 1 && log.welt.filter((x) => x === 'release').length === 1 && log.welt.indexOf('sayHeld') === log.welt.length - 1, `${wo}: ${JSON.stringify(log.welt.map((x) => (Array.isArray(x) ? x[0] : x)))}, x = ${schnittX}`);
      ok(!log.toast.some((x) => x.key === 'marktkauf' && x.t > ende), `${wo}: Nach dem Einkauf lädt der Rand noch einmal ein`);
      speech.stopAll();
    }
  });
}
laengen.sort((x, y) => x[0] - y[0]);
console.log(`Szene: ${laengen[0][0].toFixed(1)} s („${laengen[0][1]}“) bis ${laengen[laengen.length - 1][0].toFixed(1)} s („${laengen[laengen.length - 1][1]}“)`);

// --- 4. Geld ----------------------------------------------------------------------------------------------------------
{
  const { sec, plan } = plaene.get('Rüdesheim');
  const b = buchtOf(sec);
  const geparkt = (o) => {
    const S = spiel([sec], () => plan, o);
    S.trip.s = (b.s0 + b.s1) / 2;
    S.g.player.x = BUCHT.x;
    return S;
  };
  for (const [name, o, text] of [['im Minus', { money: 5, wallet: -40 }, KAUF_TEXT.minus], ['ohne Kasse', { money: 0.5, wallet: 80 }, KAUF_TEXT.kleingeld]]) {
    const S = geparkt(o);
    S.step(30);
    ok(!S.g.markt.run && S.g.money === o.money && S.log.toast.length === 1 && S.log.toast[0].text === text, `${name}: ${S.log.toast.map((x) => x.text)}${S.g.markt.run ? ', Szene' : ''}`);
    // kommt Geld, steigt er doch noch aus
    S.g.money = 90;
    S.step(1);
    ok(S.g.markt.run, `${name}: mit Geld beginnt die Szene nicht`);
  }
  // Mit 8 € reicht es nicht für den Elch (15 €), aber für alles andere dort
  const was = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const S = geparkt({ money: 8, seed });
    S.g.gags.reset(seed);
    S.step(1);
    was.add(S.g.markt.run?.what.t);
  }
  ok(!was.has('einen Elch') && !was.has(undefined) && was.size === 2, `mit 8 €: ${[...was]}`);
}

// --- 5. Im Spiel: der echte Stream ---------------------------------------------------------------------------------------
{
  const { sec, plan } = plaene.get('Berlin');
  const b = buchtOf(sec);
  for (const [wann, bis] of [['vor dem Bezahlen', 'rede'], ['nach dem Bezahlen', 'zeigen'], ['ganz', null]]) {
    const S = makeStream({ seed: 3 });
    const g = S.game;
    S.step(20);
    g.world.town = (s) => (s === sec ? { plan } : null);
    g.world.hold = () => {};
    g.money = 60;
    ok(g.markt instanceof Marktkauf && g.automat === null, 'das Spiel hat den Einkauf am Weihnachtsmarkt');
    const vorher = g.breakdown['Mitleidskäufe'] || 0;
    ok(g.markt.start({ sec, b }) && g.automat === g.markt.run, 'Game.automat: der laufende Einkauf');
    ok(!g.wetten.quiet() && !g.akku.chargeOffer() && !g.kaugummi.offer() && !g.kaugummi.press(), 'im Einkauf: keine Spontan-Wette, kein Ladeangebot, kein Kaugummi');
    g.honk();
    let t = 0;
    while (g.automat && g.automat.phase !== bis && t < 40) {
      S.step(0.1);
      t += 0.1;
    }
    if (bis) g.end('quit');
    ok(!g.automat && !g.markt.run, `${wann}: Die Szene hängt`);
    const weg = vorher - (g.breakdown['Mitleidskäufe'] || 0);
    ok(bis === 'rede' ? weg === 0 : weg >= 2, `${wann}: gebucht ${weg} €`);
    // der nächste Stream beginnt ohne sie
    g.start({ upgrades: {}, best: {}, wallet: 0 });
    ok(!g.automat && !g.markt.done.has(sec), `${wann}: Der nächste Stream beginnt mitten in der Szene`);
  }
}

// --- 6. Das Bild: Kameras, Mini Adam und sein Einkauf -----------------------------------------------------------------------
{
  const { PerspectiveCamera, Group, Vector3, Matrix4 } = await import('three');
  const { setSceneContext } = await import('../src/scenes/context.js');
  const { setFov } = await import('../src/main/kameras.js');
  const { mkRun, mkBegin, mkPlace, mkTick, wagenSchwenk, MK_WAGEN } = await import('../src/scenes/marktkauf.js');
  const { MITBRINGSEL, haltVon } = await import('../src/models/mitbringsel.js');
  const { segHitsBox, fanSpot } = await import('../src/world/kit/layout.js');
  ok([...MITBRINGSEL].sort().join() === Object.values(MARKT_SZENE).map((z) => z.ding).sort().join(), `Mitbringsel ${[...MITBRINGSEL].sort()} passen nicht zu den Einkäufen`);

  const camera = new PerspectiveCamera(60, 1, 0.05, 4000);
  const wagen = { adam: { root: { visible: true } }, cabinLight: { userData: {}, target: { userData: {} } } };
  const ton = [];
  const kontext = {
    camera, setFov, view: 'cockpit', UP_AXIS: new Vector3(0, 1, 0), carMatrix: new Matrix4().makeTranslation(BUCHT.x, 0, 0), updateCarMatrix() {}, tesla: wagen,
    simT: 0, worldT: 0, drone: { init: true }, fxState: { fade: 0 }, audio: { kgAussteigen: () => ton.push('aus'), kgEinsteigen: () => ton.push('ein') }, cockpit: { placeCamera() {} }, placeDrone() {}, game: null, xxl: null,
  };
  setSceneContext(kontext);
  const FENSTER = [['im Fenster', 1920, 1080], ['auf dem Handy', 390, 844], ['auf dem Handy quer', 844, 390]];
  const BODEN = /^(pavement|plaza|lawn)/;
  const v = new Vector3();
  /** Beginnt die Szene in der Bucht von sec (Wagen bei s); weiter(phase, i, t): bis t Sekunden in dieser Phase. */
  const beginne = (sec, plan, s, was = null) => {
    const S = spiel([sec], () => plan);
    const M = S.g.markt;
    S.trip.s = s;
    S.g.player.x = BUCHT.x;
    if (was) M.angebot = () => [was];
    S.step(PARK.stand + 0.1);
    const gruppe = new Group();
    gruppe.position.z = s - sec.s0;
    gruppe.updateMatrixWorld(true);
    // die Fangruppe des Brunnens (kit/city.js), dort, wo sie am Navi-Ziel steht
    const platz = fanSpot(plan, city.fanExt());
    if (platz) {
      gruppe.fans = new Group();
      gruppe.fans.position.set(platz.x, STREET.top, platz.z);
    }
    Object.assign(kontext, { game: Object.assign(S.g, { over: null }), xxl: { town: () => ({ plan, group: gruppe }) } });
    ok(mkBegin(M.run), 'Die Szene beginnt nicht');
    /** Das Bild jetzt; gibt zurück, wo die Kamera steht (Ort). */
    const bild = () => {
      kontext.worldT = S.g.t;
      const { inside } = mkPlace(0.05);
      camera.updateMatrixWorld(true);
      return { inside, auge: camera.position.clone().applyMatrix4(new Matrix4().copy(gruppe.matrixWorld).invert()) };
    };
    return { S, M, gruppe, bild };
  };
  /** Punkt p der Welt im Bild: x und y von −1 bis 1, hinter der Kamera null. */
  const imBild = (p) => {
    v.copy(p).project(camera);
    return v.z < 1 ? [v.x, v.y] : null;
  };
  const kopf = (h = 0.1) => mkRun.adam.head.localToWorld(new Vector3(0, h, 0));
  /** So hoch im Bild sind seine Augen. Hochkant reichen die Hinweise in den ersten Minuten bis HINWEISE herunter. */
  const augen = () => imBild(kopf(0.2))[1];
  const HINWEISE = 0.1;
  /** Grundfläche der Fangruppe, die bei p steht. */
  const fanBox = (p) => {
    const [x0, x1, z0, z1] = city.fanExt();
    return { cx: p.x + (x0 + x1) / 2, cz: p.z + (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, ang: 0 };
  };

  for (const [sec, plan] of [...plaene].filter(([k]) => typeof k === 'object')) {
    const ort = places[sec.place].name + (sec.start ? ' (Startort)' : '');
    const b = buchtOf(sec);
    const huette = plan.markt.huetten[0];
    const wirt = plan.items.find((it) => it.name.startsWith('adventwirt') && Math.abs(it.x - huette.x) < 1 && Math.abs(it.z - huette.z) < 1);
    // (das Schild hängt über den Dächern)
    const steht = plan.items.filter((it) => it !== wirt && !BODEN.test(it.name) && !it.name.startsWith('xmasSchild') && !(it.x === huette.x && it.z === huette.z) && it.fp.h > STREET.top + 0.3);
    // vorn und hinten in der Bucht
    for (const s of [b.s0 + 7.6, b.s1 - 9]) {
      const { S, M, gruppe, bild } = beginne(sec, plan, s);
      const zumWirt = new Vector3(wirt.x, STREET.top + 0.13 + 1.42, wirt.z).applyMatrix4(gruppe.matrixWorld);
      /** Steht zwischen der Kamera (auge, Ort) und p (Welt) etwas im Weg? */
      const davor = (auge, p) => {
        const z = p.clone().applyMatrix4(new Matrix4().copy(gruppe.matrixWorld).invert());
        const fans = gruppe.fans?.visible && segHitsBox(auge.x, auge.z, z.x, z.z, fanBox(gruppe.fans.position), 0.05) ? ['Fangruppe'] : [];
        return fans.concat(steht.filter((it) => it.fp.h > Math.min(auge.y, z.y) && segHitsBox(auge.x, auge.z, z.x, z.z, it.fp.thin ?? it.fp, 0.05)).map((it) => it.name));
      };
      const zeige = (name, treffer) => {
        for (const [wo, B, H] of FENSTER) {
          globalThis.window = { innerWidth: B, innerHeight: H };
          const { inside, auge } = bild();
          const im = steht.filter((it) => it.fp.h > auge.y && Math.hypot(it.x - auge.x, it.z - auge.z) < 0.45).map((it) => it.name);
          ok(!inside && !im.length && auge.y > STREET.top + 1, `${ort}, ${name}: Die Kamera steckt in ${im}`);
          treffer(wo, auge, H > B);
        }
      };
      S.step(KAUF.aus - 0.3);
      zeige('Totale', (wo, auge) => {
        const [a, f] = [imBild(kopf()), imBild(mkRun.kiste.getWorldPosition(new Vector3()))];
        ok(a && f && Math.max(...[a, f].flat().map(Math.abs)) < 0.85 && !davor(auge, kopf()).length, `${ort}, Totale ${wo}: Mini Adam bei ${a}, die Kiste bei ${f}, davor ${davor(auge, kopf())}`);
      });
      // Mini Adam spricht: mit den Augen der Leute am Stand
      M.phase('rede');
      M.run.satz.los(9);
      M.run.t0 = -9;
      S.step(0.5);
      zeige('Mini Adam spricht', (wo, auge, hoch) => {
        const a = imBild(kopf());
        ok(a && Math.abs(a[0]) < 0.35 && Math.abs(a[1]) < 0.6 && !davor(auge, kopf()).length, `${ort}, er spricht ${wo}: Mini Adam bei ${a}, davor ${davor(auge, kopf())}`);
        ok(!hoch || augen() < HINWEISE, `${ort}, er spricht ${wo}: Seine Augen liegen bei ${augen().toFixed(2)}, unter den Hinweisen`);
        ok(Math.hypot(auge.x - wirt.x, auge.z - wirt.z) > 0.3, `${ort}, er spricht ${wo}: Die Kamera steckt im Kopf am Stand`);
      });
      // jemand am Stand spricht: über Mini Adams Schulter, und sein Kopf verdeckt niemanden
      M.run.satz.wer = 'stand';
      S.step(0.1);
      zeige('Am Stand spricht jemand', (wo, auge) => {
        const w = imBild(zumWirt);
        const [k, d] = [kopf().sub(camera.position), zumWirt.clone().sub(camera.position)];
        const winkel = ((k.angleTo(d) - Math.asin(0.2 / k.length()) - Math.asin(0.12 / d.length())) * 180) / Math.PI;
        ok(w && Math.max(...w.map(Math.abs)) < 0.5 && winkel > 5 && !davor(auge, zumWirt).length, `${ort}, am Stand spricht jemand ${wo}: bei ${w}, ${winkel.toFixed(1)}° neben Mini Adams Kopf, davor ${davor(auge, zumWirt)}`);
      });
      M.phase('zeigen');
      S.step(0.6);
      zeige('Er zeigt es', (wo, auge, hoch) => {
        const [a, d] = [imBild(kopf()), imBild(mkRun.ding.getWorldPosition(new Vector3()))];
        ok(a && d && Math.abs(a[0]) < 0.35 && Math.abs(d[0]) < 0.35 && d[1] > -0.7 && a[1] < 0.75 && !davor(auge, kopf()).length, `${ort}, er zeigt es ${wo}: Mini Adam bei ${a}, das Ding bei ${d}, davor ${davor(auge, kopf())}`);
        ok(!hoch || augen() < HINWEISE, `${ort}, er zeigt es ${wo}: Seine Augen liegen bei ${augen().toFixed(2)}, unter den Hinweisen`);
      });
      M.finish();
      mkTick();
      ok(!mkRun.on && !gruppe.children.length && wagen.adam.root.visible && !wagen.cabinLight.userData.woanders && gruppe.fans?.visible !== false, `${ort}: Nach der Szene bleibt etwas am Ort, oder die Fangruppe fehlt`);
    }
  }

  // Die ganze Szene, Bild für Bild: zu jedem Einkauf ein Mitbringsel, es kommt nach dem Geld und liegt in beiden Händen
  globalThis.window = { innerWidth: 1920, innerHeight: 1080 };
  const { sec, plan } = plaene.get('Speyer');
  for (const was of einkaeufe) {
    const { S, M, bild } = beginne(sec, plan, buchtOf(sec).s0 + 12, was);
    const { ding } = MARKT_SZENE[was.t];
    ton.length = 0;
    const gesehen = { geld: 0, ding: 0, aussen: 0, innen: 0, dunkel: false };
    let weg = 0;
    for (let i = 0; i < 1200 && M.run; i++) {
      S.step(0.05);
      mkTick();
      if (!M.run) break;
      const { inside } = bild();
      gesehen[inside ? 'innen' : 'aussen']++;
      ok(wagen.adam.root.visible === inside && mkRun.rahmen.visible === !inside, `„${was.t}“: Mini Adam ist zweimal oder gar nicht da`);
      if (inside) continue;
      // (gleich nach dem Schnitt, im Dunkeln, zeichnet die Grafikkarte beides einmal mit, damit es später nicht ruckelt)
      if (M.run.phase === 'aus') {
        ok(mkRun.ding.visible === kontext.fxState.fade > 0.8 && mkRun.geld.visible === mkRun.ding.visible, `„${was.t}“: beim Aussteigen ist es bei ${kontext.fxState.fade.toFixed(2)} Dunkelheit ${mkRun.ding.visible ? 'da' : 'nicht da'}`);
        gesehen.dunkel = gesehen.dunkel || mkRun.ding.visible;
        continue;
      }
      gesehen.geld += mkRun.geld.visible ? 1 : 0;
      gesehen.ding += mkRun.ding.visible ? 1 : 0;
      ok(!mkRun.ding.visible || (gesehen.geld && ['gabe', 'zeigen', 'ein'].includes(M.run.phase)), `„${was.t}“: Das Mitbringsel ist vor dem Bezahlen da`);
      if (M.run.phase !== 'zeigen') continue;
      const mitte = mkRun.ding.getWorldPosition(new Vector3());
      for (const arm of [mkRun.adam.armL, mkRun.adam.armR]) weg = Math.max(weg, arm.userData.hand.getWorldPosition(new Vector3()).distanceTo(mitte));
    }
    const { halb, tief } = haltVon(ding);
    ok(!M.run && !mkRun.on && gesehen.dunkel && gesehen.geld > 8 && gesehen.ding > 20 && gesehen.innen > 8, `„${was.t}“: ${JSON.stringify(gesehen)}`);
    ok(weg < Math.hypot(halb, tief) + 0.05, `„${was.t}“: Eine Hand ist ${(weg * 100).toFixed(0)} cm vom Mitbringsel weg`);
    ok(ton.join() === 'aus,ein', `„${was.t}“: Türen ${ton}`);
  }

  // Die Totale dreht sich zum Wagen, wenn er dann ins Bild passt, sonst nicht
  const grad = Math.PI / 180;
  const schwenk = (x, z) => wagenSchwenk(1.5, 6.4, -0.75, 0.6, 35 * grad, x, z) / grad;
  ok(schwenk(-10, -8) === 0 && schwenk(-10, 0) > 3 && schwenk(-10, 0) <= MK_WAGEN.grad && schwenk(-10, 6) === 0, `Schwenk zum Wagen: ${[-8, 0, 6].map((z) => schwenk(-10, z).toFixed(1))}`);
  console.log('Kameras in allen Orten und alle Mitbringsel geprüft');
}
console.log(`${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
