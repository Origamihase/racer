// Der Einkauf am Weihnachtsmarkt als Szene (der Besitzer am 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf
// einen Parkplatz stellen. Dann beginnt eine Szene, ähnlich wie beim Kaugummiautomaten. In dieser Szene steht Mini Adam
// wieder auf einer Kiste und führt einen Mitleidskauf durch.“). src/game/marktkauf.js führt durch die Szene,
// src/scenes/marktkauf.js zeigt sie, gesprochen wird, was in MARKT_SZENE steht (src/data-weihnachtsmarkt.js).
//
//   1. Texte: Zu jedem der 22 Einkäufe gibt es die Szene, mit Mitbringsel und Sätzen, die man vorlesen kann. Was gesprochen
//      wird, schreibt der Chat nicht noch einmal. Die Zuschauer siezt Mini Adam nie.
//   2. Parklücke: In jedem der 33 Orte, als Durchfahrt und als Startort, beginnt die Szene in der Lücke und nur dort. Der
//      Rand sagt sie rechtzeitig an, im Ort des Navi-Ziels erst nach dem Brunnen. Zwischen den parkenden Autos kommt der
//      Wagen hinein und wieder hinaus, ohne eines zu berühren, auch rückwärts.
//   3. Ablauf: aussteigen, reden, zahlen, zeigen, einsteigen, je Durchfahrt einmal; gebucht wird genau einmal, der Wagen
//      steht so lange. Die Szene bleibt kurz, auch wenn noch jemand redet oder eine Stimme langsam spricht.
//   4. Ohne Geld bleibt er sitzen und sagt es einmal. Kommt Geld, steigt er doch noch aus.
//   5. Im Spiel: Vieles ruht wie am Kaugummiautomaten, die Hupe und Taste K gehören nicht dazu, und endet der Stream
//      mittendrin, ist nichts doppelt gebucht.
//   6. Das Bild: In jedem Ort sieht jede Kamera, wen sie zeigen soll, im Fenster wie auf dem Handy, und niemand steht davor.
//      Redet Mini Adam mit den Zuschauern, schaut er in die Kamera; redet er mit den Leuten am Stand, sind beide im Bild und
//      sehen sich an. Zu jedem Einkauf gibt es das Mitbringsel, und er hält es in den Händen.
//   7. Das Sprachstudio sagt den Markt mit seiner freien Parklücke an: an jedem Markt, je Durchfahrt einmal, rechtzeitig,
//      auch wenn noch jemand spricht. Wer dort langsam wird, hört danach noch einmal, wo er anhalten und welche Taste er
//      drücken soll. Kein Satz beginnt, der nicht mehr stimmt, und keiner kommt zu oft.
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf, limitsFor, squareOf, ZIEL_FENSTER } = await import('../src/world/xxl/plan.js');
const { BUCHT, MARKT: MARKTZEIT, buchtTiefe } = await import('../src/world/xxl/marktbucht.js');
const { STREET, aabb } = await import('../src/world/kit/layout.js');
const { Marktkauf, KAUF, LOTSE, PARK, KAUF_TEXT, doppelt } = await import('../src/game/marktkauf.js');
const { WAY } = await import('../src/game/parts/ziel.js');
const { setKeyLayout } = await import('../src/ui/controls.js');
const { ANSAGE, Studio } = await import('../src/game/studio.js');
const { StreamGags, MARKT } = await import('../src/game/gags.js');
const { MARKT_ORTE, MARKT_STUDIO, MARKT_SZENE, MARKT_KAUF } = await import('../src/data-weihnachtsmarkt.js');
const { EINKAEUFE, LAEDEN } = await import('../src/data-funde.js');
const { VOICES } = await import('../src/data.js');
const { estimateSpeech, Speech } = await import('../src/speech.js');
const { ausfuehren, aktion } = await import('../src/game/aktion.js');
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
  const saetze = [...szene.rede, ['adam', szene.dazu, 'chat']];
  ok(szene.rede.length >= 1 && szene.rede.length <= 3 && szene.rede[0][0] === 'adam', `„${e.t}“: ${szene.rede.length} Sätze vor dem Kauf, der erste von ${szene.rede[0]?.[0]}`);
  for (const [wer, text, zu] of saetze) {
    ok(['adam', 'stand'].includes(wer) && VOICES[wer], `„${text}“ spricht ${wer}`);
    // in die Kamera spricht nur er, das gilt den Zuschauern, und die duzt er; gesiezt wird nur, wer am Stand steht
    ok(zu === undefined || (zu === 'chat' && wer === 'adam'), `„${text}“ sagt ${wer} zu ${zu}`);
    ok(!zu || !/\b(Sie|Ihnen|Ihre[mnrs]?)\b/.test(text), `„${e.t}“: Mini Adam siezt die Zuschauer: „${text}“`);
    ok(zu || !/\b(Chat|Partypeople)\b/.test(text), `„${e.t}“: „${text}“ gilt den Zuschauern, er sagt es aber zu den Leuten am Stand`);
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
/** Ein Spiel nur für den Einkauf, mit der Fahrt durch die Abschnitte secs; plan(sec): der Ort. Mit Stimme (speech) auch das Sprachstudio. */
function spiel(secs, plan, { money = 100, wallet = 0, target = -1, speech = null, seed = 7 } = {}) {
  const wartet = [];
  const log = { toast: [], chat: [], adam: [], welt: [], geld: [], muenzen: 0, weg: [], studio: [] };
  const trip = { s: secs[0].s0, target, cur: { sections: secs }, get section() { return secs.find((c) => trip.s >= c.s0 && trip.s < c.s1) ?? secs[secs.length - 1]; } };
  const g = {
    t: 0, running: true, over: null, money, save: { wallet }, breakdown: {}, tv: null, charging: null, halt: null, funkloch: 0, viewers: 1000, voiceUntil: 0,
    navi: { target: null, stopping: null }, eco: { cheer: (k) => log.weg.push(k) }, audio: { coin: () => log.muenzen++, pling() {} }, fits: () => true, speech,
    player: { x: 9, speed: 0, get s() { return trip.s; }, set s(s) { trip.s = s; }, get kmh() { return g.player.speed * 3.6; } },
    later: (s, f) => wartet.push({ t: g.t + s, f }),
    chat: (text, name) => log.chat.push({ t: g.t, text, name }),
    onMood() {}, szeneTon: () => speech?.szene(!!g.automat), sayHeld: () => log.welt.push('sayHeld'),
    kaugummi: { run: null, kartonSaid: false }, akku: { stopOffer: () => false },
    get automat() { return g.kaugummi.run || g.markt.run; },
    ui: {
      toast: (text, kind, key) => log.toast.push({ t: g.t, text, kind, key }), dropKey: (key) => log.weg.push(key), money: (v, wofuer) => log.geld.push([v, wofuer]),
      adam: (text, dur, name) => log.adam.push({ t: g.t, text, dur, name }), chat: (m) => log.chat.push({ t: g.t, ...m }),
      // (t: so lange steht der Untertitel noch, wie in ui.js; 0: Das Studio nimmt ihn weg)
      studio: (text, t) => log.studio[log.studio.push({ ab: g.t, s: trip.s, v: g.player.speed, x: g.player.x, szene: !!g.automat, text, t }) - 1],
    },
    world: { trip: () => trip, town: (sec) => (plan(sec) ? { plan: plan(sec) } : null), stopping: () => false, hold: (sec) => log.welt.push(['hold', sec]), release: () => log.welt.push('release') },
  };
  g.gags = new StreamGags(g);
  g.markt = new Marktkauf(g);
  g.markt.reset(seed);
  if (speech) g.studio = new Studio(g);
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
/** Umriss des Wagens (mit Außenspiegeln), so gezeichnet um gier gedreht: Ecken und alle 0,2 m ein Punkt, als [x, s]. */
// Aufgerundet auf die äußeren Kanten von Stoßfängern, Türen und Spiegeln.
const WAGEN = { l: 2.36, b: 0.93, spiegel: 1.04 };
function umriss(s, x, gier = 0) {
  const pts = [];
  for (let u = -WAGEN.l; u <= WAGEN.l + 1e-9; u += WAGEN.l / 12) for (const q of [-WAGEN.b, WAGEN.b]) pts.push([q, u]);
  for (let q = -WAGEN.b; q <= WAGEN.b + 1e-9; q += WAGEN.b / 5) for (const u of [-WAGEN.l, WAGEN.l]) pts.push([q, u]);
  for (const q of [-WAGEN.spiegel, WAGEN.spiegel]) for (const u of [0.61, 0.75]) pts.push([q, u, true]);
  const [c, d] = [Math.cos(gier), Math.sin(gier)];
  return pts.map(([q, u, spiegel]) => [x + q * c + u * d, s + u * c - q * d, spiegel]);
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
// Die Aktionstaste bekommt nur das Angebot, das gerade auf dem Schirm steht.
function druck(S) {
  const art = aktion(S.g);
  ausfuehren(S.g, { aktion: art });
  return art;
}

const orte = Object.keys(MARKT_ORTE);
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
    const mitte = (b.s0 + b.s1) / 2;
    const S = an(mitte, 9);
    S.step(3);
    ok(!S.g.markt.run && druck(S) === 'einparken' && S.g.automat, `${wo}: Nur die Taste soll das Einparken starten`);
    ok(!druck(S) && S.g.markt.run.phase === 'einparken', `${wo}: zweiter Tastendruck während des Einparkens`);
    const erlaubt = einkaeufe.filter((e) => e.ort === key);
    ok(!erlaubt.length || erlaubt.includes(S.g.markt.run?.what), `${wo}: Er kauft ${S.g.markt.run?.what.t}, gefunden hat Adam dort ${erlaubt.map((e) => e.t)}`);
    for (const [name, s, x, v] of [['in der Lücke', mitte, BUCHT.x, 0], ['Gegenspur', mitte, 5.75, 0], ['davor', b.s0 - 0.1, 9, 0], ['dahinter', b.s1 + 0.1, 9, 0], ['im Rollen', mitte, 9, 1], ['rückwärts', mitte, 9, -1]]) {
      const T = an(s, x);
      T.g.player.speed = v;
      T.step(3);
      ok(!druck(T) && !T.g.markt.run && !T.g.gags.mitleid.n, `${wo}: Angebot oder Kauf ${name}`);
    }
    // … und weder außerhalb der Marktzeit noch, solange der Ort nicht geplant ist
    const O = spiel([sec], () => null);
    O.trip.s = mitte;
    O.g.player.x = 9;
    O.step(1);
    ok(!druck(O) && !O.g.markt.run && !O.log.toast.length, `${wo}: Szene ohne gebauten Ort`);
    MARKTZEIT.zeit = '';
    const A = an(mitte, 9);
    A.step(1);
    ok(!druck(A) && !A.g.markt.run && !A.log.toast.length, `${wo}: Szene außerhalb der Marktzeit`);
    MARKTZEIT.zeit = 'winter';
    // Die ganze Karosserie, auch die beim Rückwärtsfahren ausschwenkenden Ecken.
    const autos = parkend(sec, plan);
    for (const [s, x] of [[b.s0, PARK.links], [b.s0, PARK.rechts], [mitte, 9], [b.s1, PARK.links], [b.s1, PARK.rechts]]) {
      const T = an(s, x);
      T.step(0.1);
      const p = T.g.player;
      druck(T);
      let bord = Infinity;
      let spiegel = Infinity;
      let links = Infinity;
      const gang = new Set();
      const lenkrad = { hinein: [0, 0], hinaus: [0, 0] };
      let steht = false;
      T.step(50, (g) => {
        const r = g.markt.run;
        if (!r) return;
        if (r.geparkt) {
          steht = p.speed === 0 && p.x === BUCHT.x && !p.yaw;
          return;
        }
        gang.add(p.gear);
        const richtung = r.phase === 'einparken' ? 'hinein' : 'hinaus';
        const rad = lenkrad[richtung];
        rad[0] = Math.min(rad[0], p.wheel);
        rad[1] = Math.max(rad[1], p.wheel);
        enge[richtung] = Math.min(enge[richtung], abstand(autos, p.s, p.x, p.yaw));
        for (const [qx, qs, aussen] of umriss(p.s, p.x, p.yaw)) {
          const rand = STREET.curbR + buchtTiefe(b, qs) - qx;
          if (aussen) spiegel = Math.min(spiegel, rand);
          else bord = Math.min(bord, rand);
          links = Math.min(links, qx);
        }
      });
      ok(steht && gang.has('D') && gang.has('R') && !T.g.markt.run && Math.abs(p.x - 9) < 1e-6 && p.gear === 'D' && p.speed === 0, `${wo}: falscher Halt oder falsche Übergabe`);
      ok(Object.values(lenkrad).every(([l, r]) => l < -0.5 && r > 0.5) && Math.abs(p.wheel) < 0.01, `${wo}: Lenkrad beim Rangieren ${JSON.stringify(lenkrad)}`);
      ok(links >= (STREET.lane + STREET.other) / 2 && bord > 0.1 && spiegel > 0.05 && enge.hinein > 0.2 && enge.hinaus > 0.2, `${wo}: links ${links}, Bordstein ${bord}, Spiegel ${spiegel}, parkende Wagen ${JSON.stringify(enge)}`);
    }
    // Wo auch immer er am rechten Rand der Straße entlangfährt, bleibt neben den parkenden Autos Platz
    const lim = {};
    let rand = Infinity;
    for (let s = Math.max(sec.s0 + 2, b.s0 - 40); s < b.s1 + 40; s += 0.1) {
      const trip = { s, x: 9, section: sec, cur: { sections: [sec] }, profile: () => ({ ...PROFILES.stadt, kind: 'stadt', sec, closing: 0 }) };
      rand = Math.min(rand, abstand(autos, s, limitsFor(trip, lim).right));
    }
    ok(rand > 0.2, `${wo}: am rechten Rand entlang nur ${rand.toFixed(2)} m neben einem parkenden Auto`);
    ok(lim.right === PARK.rechts && !lim.extraLane, `${wo}: zusätzliche Fahrspur`);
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
    if (V.log.toast.some(hier) && Number.isNaN(bei)) bei = b.s0 - V.trip.s;
  });
  const T = V.log.toast.filter(hier);
  ok(T.length === 1 && Math.abs(bei - PARK.vor) < 2 && T[0].text === '🅿️ Weihnachtsmarkt in 150 m rechts · neben der Lücke anhalten', `vorbeigefahren: ${T.map((x) => x.text)} bei ${bei.toFixed(0)} m`);
  ok(!V.g.markt.run && !V.log.geld.length, 'vorbeigefahren: trotzdem eingekauft');
  // im Ort des Navi-Ziels erst nach der Folge: Dann steht der Wagen neben dem Brunnen, bis zur Bucht ist es nicht weit
  const Z = spiel([sec], () => plan, { target: sec.place });
  Z.trip.s = sec.spotS + ZIEL_FENSTER.after;
  Z.step(30);
  ok(!Z.log.toast.length, `am Navi-Ziel vor der Folge: ${Z.log.toast.map((x) => x.text)}`);
  const vorFolge = Z.trip.s;
  Z.trip.s = (b.s0 + b.s1) / 2;
  Z.step(1);
  ok(!druck(Z) && !Z.g.markt.run && !Z.log.toast.length, 'an der Lücke am Navi-Ziel vor der Folge schon Einparken angeboten');
  Z.trip.s = vorFolge;
  sec.spotDone = true;
  Z.step(40);
  ok(Z.log.toast.length === 1 && Z.log.toast[0].text === KAUF_TEXT.hier, `am Navi-Ziel nach der Folge: ${Z.log.toast.map((x) => x.text)}`);
  sec.spotDone = false;
  // Daneben in der Spur: Im Stand erinnert der Rand an die Taste. Er startet nie von selbst.
  const N = spiel([sec], () => plan);
  N.trip.s = (b.s0 + b.s1) / 2;
  N.step(90);
  ok(N.log.toast.length > 1 && N.log.toast[1].t - N.log.toast[0].t >= PARK.remind && N.log.toast.every((x) => x.text.includes('Taste E')) && !N.g.markt.run, `daneben in der Spur: ${N.log.toast.map((x) => x.t.toFixed(0) + ' s ' + x.text)}`);
  // Beim Bremsen noch keine Aktion, auch bei niedrigem Akku. Erst im Stand darf er einparken.
  const B = spiel([sec], () => plan);
  B.g.akku.stopOffer = () => true;
  B.trip.s = b.s0;
  B.g.player.speed = 1;
  B.step(0.1);
  ok(!druck(B) && !B.g.markt.run, 'beim Bremsen neben der Lücke einen Ladestopp angeboten');
  B.g.player.speed = 0;
  B.step(0.1);
  ok(druck(B) === 'einparken' && !B.g.markt.free(), 'im Stand neben der Lücke kein Einparken oder eine zweite Aktion möglich');
  // Ohne Geld erklärt der Rand erst beim Halt, warum es keinen Einkauf gibt.
  for (const [name, o, vorher] of [['ohne Geld', { money: 0 }], ['im Minus', { money: 20, wallet: -60 }], ['im Funkloch', {}, (g) => (g.funkloch = 5)], ['beim Laden', {}, (g) => (g.charging = {})], ['am Automaten', {}, (g) => (g.kaugummi.run = {})], ['in einer Folge', {}, (g) => (g.tv = {})]]) {
    const A = spiel([sec], () => plan, o);
    vorher?.(A.g);
    A.trip.s = b.s0 - 100;
    A.step(5);
    ok(!A.log.toast.length, name + ': vor der Lücke schon einen Hinweis gegeben');
    A.trip.s = (b.s0 + b.s1) / 2;
    A.step(5);
    ok(!druck(A) && A.log.toast.length === (vorher ? 0 : 1) && !A.g.markt.run, `${name}: ${A.log.toast.map((x) => x.text)}${A.g.markt.run ? ', Szene' : ''}`);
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
      g.player.x = 9;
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
      S.step(0.05, uhr);
      druck(S);
      const beginn = {};
      const t0 = g.t;
      S.step(60, (q) => {
        uhr(q);
        const R = q.markt.run;
        if (R && reihe[reihe.length - 1] !== R.phase) {
          reihe.push(R.phase);
          beginn[R.phase] = R.phaseT;
        }
        if (R && dunkel === null) dunkel = q.t;
        if (R?.geparkt && q.t - R.phaseT >= KAUF.schnitt + 0.06 && Number.isNaN(schnittX)) schnittX = q.player.x;
        if (kauf === null && q.gags.mitleid.n) kauf = q.t;
        // mitten in der Szene will OMI etwas sagen: Das wartet
        if (R?.phase === 'gabe' && !omi) {
          omi = { von: null };
          speech.say('Navi-Ziel geändert.', 'board', { stale: Infinity, onStart: () => (omi.von = q.t) });
        }
        if (dunkel !== null && !R && ende === null) ende = q.t;
      });
      ok(reihe.join() === 'einparken,aus,rede,gabe,zeigen,ein,ausparken', `${wo}: ${reihe}`);
      // Nur die Zeit am Stand, ohne die beiden auf volle Bilder gerundeten Fahrten.
      const dauerS = beginn.ausparken - beginn.aus;
      if (lage === 'geschätzte Stimme') laengen.push([dauerS, e.t]);
      ok(dunkel - t0 < 0.8 && dauerS <= bisS + 1e-9 && dauerS >= 8, `${wo}: ${dauerS?.toFixed(1)} s`);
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
      // der Wagen: eingeparkt, gehalten, wieder frei; und er kauft hier nicht noch einmal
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
    S.g.player.x = 9;
    return S;
  };
  for (const [name, o, text] of [['im Minus', { money: 5, wallet: -40 }, KAUF_TEXT.minus], ['ohne Kasse', { money: 0.5, wallet: 80 }, KAUF_TEXT.kleingeld]]) {
    const S = geparkt(o);
    S.g.akku.stopOffer = () => true;
    S.step(30);
    ok(!aktion(S.g), name + ': neben der Lücke keine Ersatzaktion anbieten');
    ok(!S.g.markt.run && S.g.money === o.money && S.log.toast.length === 1 && S.log.toast[0].text === text, `${name}: ${S.log.toast.map((x) => x.text)}${S.g.markt.run ? ', Szene' : ''}`);
    // kommt Geld, steigt er doch noch aus
    S.g.money = 90;
    S.step(1);
    druck(S);
    ok(S.g.markt.run, `${name}: mit Geld beginnt die Szene nicht`);
  }
  // Geht das Geld weg, während er schon drückt, beginnt auch nichts
  const knapp = geparkt({ money: 90 });
  knapp.step(1);
  knapp.g.money = 0.5;
  ok(druck(knapp) === 'einparken' && !knapp.g.markt.run, 'Szene, obwohl das Geld beim Druck schon weg war');
  // Mit 8 € reicht es nicht für den Elch (15 €), aber für alles andere dort
  const was = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const S = geparkt({ money: 8, seed });
    S.g.gags.reset(seed);
    S.step(1);
    druck(S);
    was.add(S.g.markt.run?.what.t);
  }
  ok(!was.has('einen Elch') && !was.has(undefined) && was.size === 2, `mit 8 €: ${[...was]}`);
}

// --- 5. Im Spiel: der echte Stream ---------------------------------------------------------------------------------------
{
  const { sec, plan } = plaene.get('Berlin');
  const b = buchtOf(sec);
  // Mitten im Rückwärtsbogen abbrechen. Die Szene steuert den Wagen allein,
  // auch wenn der Fahrer Strom gibt. Beim Abspann steht er gerade in der Spur.
  {
    const S = makeStream({ seed: 3 });
    const g = S.game;
    S.step(20);
    g.world.town = () => ({ plan });
    g.world.hold = () => {};
    g.money = 60;
    const p = g.player;
    Object.assign(p, { x: 9, s: (b.s0 + b.s1) / 2, speed: 0 });
    const run = g.markt.start({ sec, b });
    let physik = 0;
    const update = p.update.bind(p);
    p.update = (...args) => { physik++; update(...args); };
    for (let i = 0; i < run.fahrt.ein / S.DT; i++) {
      S.step(S.DT);
      if (p.gear === 'R' && Math.abs(p.yaw) > 0.3) break;
    }
    ok(!physik && p.gear === 'R' && Math.abs(p.yaw) > 0.3, `Parkfahrt mit ${physik} normalen Fahrschritten, Gang: ${p.gear}`);
    g.end('quit');
    ok(!g.markt.run && p.x === 9 && p.gear === 'D' && !p.speed && !p.yaw && !p.yaw1 && !p.wheel && !g.breakdown['Mitleidskäufe'], 'Abbruch beim Einparken: Wagen steht quer oder Einkauf gebucht');
  }
  for (const [wann, bis] of [['vor dem Bezahlen', 'rede'], ['nach dem Bezahlen', 'zeigen'], ['ganz', null]]) {
    const S = makeStream({ seed: 3 });
    const g = S.game;
    S.step(20);
    g.world.town = (s) => (s === sec ? { plan } : null);
    g.world.hold = () => {};
    g.money = 60;
    ok(g.markt instanceof Marktkauf && g.automat === null, 'das Spiel hat den Einkauf am Weihnachtsmarkt');
    const vorher = g.breakdown['Mitleidskäufe'] || 0;
    Object.assign(g.player, { x: 9, s: (b.s0 + b.s1) / 2, speed: 0 });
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
  const { EYE_C, EYE_R, HEAD_C, STACHE_C } = await import('../src/models/adamSculpt.js');
  const { segHitsBox, fanSpot } = await import('../src/world/kit/layout.js');
  const { stellung, stelleAuf } = await import('../src/world/kit/leben.js');
  const { GELENK } = await import('../src/world/kit/figur.js');
  const HA = await import('../src/world/kit/haltung.js');
  const { leuteIn } = await import('./lib/figuren.mjs');
  const { flaechen } = await import('./lib/ebenen.mjs');
  const { strahl } = await import('./lib/stehwagen.mjs');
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
  /** Beginnt die Szene in der Bucht von sec (Wagen bei s), mit dem Einkauf was und den Menschen leben (kit/leben.js). */
  const beginne = (sec, plan, s, was = null, leben = null) => {
    const S = spiel([sec], () => plan);
    const M = S.g.markt;
    S.trip.s = s;
    S.g.player.x = 9;
    if (was) M.angebot = () => [was];
    S.step(0.1);
    druck(S);
    S.step(M.run.fahrt.ein);
    const gruppe = new Group();
    gruppe.position.z = S.trip.s - sec.s0;
    gruppe.updateMatrixWorld(true);
    // die Menschen des Orts (kit/leben.js): Zuerst jemand anders, dann, wer an der ersten Hütte verkauft
    const [h] = plan.markt.huetten;
    const w = plan.items.find((it) => it.name.startsWith('adventwirt') && Math.abs(it.x - h.x) < 1 && Math.abs(it.z - h.z) < 1);
    gruppe.leben = leben ?? { userData: { leute: [{ x: w.x + 1.2, u: -w.z, kunde: null }, { x: w.x, u: -w.z, kunde: null }] } };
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
  const kopfC = new Vector3(...HEAD_C);
  /** Seine Augen und sein Schnurrbart (Welt). */
  const gesicht = () => [[-EYE_C[0], EYE_C[1], EYE_C[2] + EYE_R[2]], [EYE_C[0], EYE_C[1], EYE_C[2] + EYE_R[2]], STACHE_C].map((q) => mkRun.adam.head.localToWorld(new Vector3(...q).add(kopfC)));
  /** So viele Grad geht Mini Adams Blick, von oben gesehen, an p (Welt) vorbei. */
  const vorbei = (p) => {
    const { head, eyes } = mkRun.adam;
    const auge = head.localToWorld(new Vector3(0, EYE_C[1], EYE_C[2]).add(kopfC));
    const blick = new Vector3();
    // (uEyeGaze: wo auf dem Augapfel, als Einheitskugel gerechnet, die Pupille sitzt)
    for (const q of eyes.material.userData.eye.uEyeGaze.value) blick.add(new Vector3(q.x / EYE_R[0], q.y / EYE_R[1], q.z / EYE_R[2]).normalize());
    blick.transformDirection(head.matrixWorld);
    const d = Math.atan2(blick.x, blick.z) - Math.atan2(p.x - auge.x, p.z - auge.z);
    return Math.abs((Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI);
  };
  const HUETTEN = new Map();
  /** Dreiecke der Hütte h, um ihren Ursprung. */
  const huetteVon = (h) => HUETTEN.get(h.name) ?? HUETTEN.set(h.name, flaechen(city.street.geo(h.name))).get(h.name);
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
      const verkauft = gruppe.leben.userData.leute[1];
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
      /** Ab jetzt spricht wer, und zu wem; eine Sekunde später haben alle hingesehen. */
      const spricht = (wer, zu) => {
        Object.assign(M.run.satz, { wer, zu });
        mkRun.miene = '';
        for (let i = 0; i < 20; i++) {
          S.step(0.05);
          bild();
        }
        ok(Math.abs(verkauft.kunde?.laut - (wer === 'stand' ? 1 : 0)) < 0.01, `${ort}, es spricht ${wer}: Wer verkauft, redet mit ${verkauft.kunde?.laut}`);
      };
      /** Abstand der Köpfe von Mini Adam (Radius a) und dem am Stand (Radius b) im Bild, in Grad. */
      const luft = (a, b) => {
        const [k, d] = [kopf().sub(camera.position), zumWirt.clone().sub(camera.position)];
        return ((k.angleTo(d) - Math.asin(a / k.length()) - Math.asin(b / d.length())) * 180) / Math.PI;
      };
      /** Liegt zwischen der Kamera (auge, Ort) und p (Welt) Ware oder Holz der Hütte? */
      const ware = (auge, p) => {
        const von = [auge.x - huette.x, auge.y - STREET.top, auge.z - huette.z];
        const r = p.clone().sub(camera.position);
        return strahl(huetteVon(huette), von, r.clone().normalize().toArray()) < r.length();
      };
      // Mini Adam spricht zu den Zuschauern: in die Kamera, sie steht zwischen ihm und den Leuten am Stand
      M.phase('rede');
      M.run.satz.los(9);
      M.run.t0 = -9;
      spricht('adam', 'chat');
      zeige('Mini Adam spricht zu den Zuschauern', (wo, auge, hoch) => {
        const a = imBild(kopf());
        ok(a && Math.abs(a[0]) < 0.35 && Math.abs(a[1]) < 0.6 && !davor(auge, kopf()).length, `${ort}, er spricht ${wo}: Mini Adam bei ${a}, davor ${davor(auge, kopf())}`);
        ok(!hoch || augen() < HINWEISE, `${ort}, er spricht ${wo}: Seine Augen liegen bei ${augen().toFixed(2)}, unter den Hinweisen`);
        ok(Math.hypot(auge.x - wirt.x, auge.z - wirt.z) > 0.3, `${ort}, er spricht ${wo}: Die Kamera steckt im Kopf am Stand`);
        ok(vorbei(camera.position) < 3, `${ort}, er spricht zu den Zuschauern ${wo}: Sein Blick geht ${vorbei(camera.position).toFixed(0)}° an ihnen vorbei`);
      });
      // Mini Adam spricht mit den Leuten am Stand: Beide sind im Bild, er sieht dorthin und nicht in die Kamera. Vor seinem
      // Gesicht ist weder ihr Kopf noch die Ware
      spricht('adam', 'stand');
      zeige('Mini Adam spricht mit dem Stand', (wo, auge, hoch) => {
        const [a, w] = [imBild(kopf()), imBild(zumWirt)];
        ok(a && w && Math.abs(a[0]) < 0.62 && Math.abs(w[0]) < 0.9 && a[0] * w[0] < 0 && Math.abs(a[1]) < 0.6 && Math.abs(w[1]) < 0.6 && luft(0.2, 0.25) > 2.5, `${ort}, er spricht mit dem Stand ${wo}: Mini Adam bei ${a}, wer dort steht, bei ${w}, dazwischen ${luft(0.2, 0.25).toFixed(1)}°`);
        ok(!davor(auge, kopf()).length && !gesicht().some((p) => ware(auge, p)) && !ware(auge, zumWirt), `${ort}, er spricht mit dem Stand ${wo}: Vor den beiden ist ${davor(auge, kopf())} oder etwas von der Hütte`);
        ok(vorbei(zumWirt) < 3 && vorbei(camera.position) > 9, `${ort}, er spricht mit dem Stand ${wo}: Sein Blick geht ${vorbei(zumWirt).toFixed(0)}° an den Leuten dort vorbei und ${vorbei(camera.position).toFixed(0)}° an der Kamera`);
        ok(!hoch || augen() < HINWEISE, `${ort}, er spricht mit dem Stand ${wo}: Seine Augen liegen bei ${augen().toFixed(2)}, unter den Hinweisen`);
      });
      // jemand am Stand spricht: über Mini Adams Schulter, und sein Kopf verdeckt niemanden
      spricht('stand', 'stand');
      zeige('Am Stand spricht jemand', (wo, auge) => {
        const w = imBild(zumWirt);
        ok(w && Math.max(...w.map(Math.abs)) < 0.5 && luft(0.2, 0.12) > 5 && !davor(auge, zumWirt).length, `${ort}, am Stand spricht jemand ${wo}: bei ${w}, ${luft(0.2, 0.12).toFixed(1)}° neben Mini Adams Kopf, davor ${davor(auge, zumWirt)}`);
      });
      M.phase('zeigen');
      S.step(0.6);
      zeige('Er zeigt es', (wo, auge, hoch) => {
        const [a, d] = [imBild(kopf()), imBild(mkRun.ding.getWorldPosition(new Vector3()))];
        ok(a && d && Math.abs(a[0]) < 0.35 && Math.abs(d[0]) < 0.35 && d[1] > -0.7 && a[1] < 0.75 && !davor(auge, kopf()).length, `${ort}, er zeigt es ${wo}: Mini Adam bei ${a}, das Ding bei ${d}, davor ${davor(auge, kopf())}`);
        ok(!hoch || augen() < HINWEISE, `${ort}, er zeigt es ${wo}: Seine Augen liegen bei ${augen().toFixed(2)}, unter den Hinweisen`);
      });
      const bedient = mkRun.mensch === verkauft && !!verkauft.kunde;
      M.finish();
      mkTick();
      ok(!mkRun.on && !gruppe.children.length && wagen.adam.root.visible && !wagen.cabinLight.userData.woanders && gruppe.fans?.visible !== false, `${ort}: Nach der Szene bleibt etwas am Ort, oder die Fangruppe fehlt`);
      ok(bedient && !verkauft.kunde && !gruppe.leben.userData.leute[0].kunde, `${ort}: Wer verkauft, bedient Mini Adam nicht oder noch nach der Szene`);
    }
  }

  // Wer an der Hütte steht, mit den echten Menschen des Orts (je Hüttenart einer): Solange Mini Adam einkauft, sieht er ihn
  // an, nicht den Wagen, und winkt nicht. Danach geht es weiter wie vorher
  globalThis.window = { innerWidth: 1920, innerHeight: 1080 };
  let winkte = 0;
  for (const name of ['Innsbruck', 'Speyer', 'Bremen', 'Timmendorfer Strand']) {
    const O = leuteIn(city, name, { grad: 2, winter: 'winter' });
    const sec = abschnitt(places.find((q) => q.name === name), false);
    const { S, M, gruppe, bild } = beginne(sec, O.plan, buchtOf(sec).s0 + 12, null, O.gruppe);
    const w = mkRun.mensch;
    ok(w?.art === 'adventwirt', `${name}: An der Hütte verkauft ${w?.art}`);
    if (!w) continue;
    /** Wohin er in 20 Sekunden höchstens an Mini Adam vorbeisieht (Grad) und wie lange er eine Hand über der Schulter hat. */
    const sieht = () => {
      const [h, o] = [HA.neueHaltung(), {}];
      const adam = kopf().applyMatrix4(new Matrix4().copy(gruppe.matrixWorld).invert());
      let [daneben, oben] = [0, 0];
      for (let t = 0; t < 20; t += 0.25) {
        stellung(w, t, S.trip.s - sec.s0, 0, h, o);
        const B = stelleAuf(w, h, o, t, HA.neueGelenke());
        const nr = GELENK.kopf * 12;
        const d = Math.atan2(B[nr + 2], B[nr + 8]) - Math.atan2(adam.x - w.x, adam.z + w.u);
        daneben = Math.max(daneben, Math.abs((Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI));
        if ([-1, 1].some((sx) => HA.handOrt(w.K, B, sx)[1] > w.K.yS)) oben += 0.25;
      }
      return [daneben, oben];
    };
    M.phase('rede');
    for (const laut of [0, 1]) {
      Object.assign(M.run.satz, { wer: laut ? 'stand' : 'adam', von: S.g.t - 1, dur: 9 });
      bild();
      const [daneben, oben] = sieht();
      ok(w.kunde?.laut === laut && daneben < 12 && !oben, `${name}: Wer verkauft, sieht ${daneben.toFixed(0)}° an Mini Adam vorbei und hebt ${oben} s lang eine Hand (redet: ${w.kunde?.laut})`);
    }
    M.finish();
    mkTick();
    const [daneben, oben] = sieht();
    ok(!w.kunde && daneben > 20, `${name}: Nach der Szene sieht, wer verkauft, noch dorthin, wo Mini Adam stand`);
    winkte += oben;
  }
  ok(winkte > 0, 'Kein Verkäufer winkt dem Wagen, dann prüft das hier nichts');

  // Die ganze Szene, Bild für Bild: zu jedem Einkauf ein Mitbringsel, es kommt nach dem Geld und liegt in beiden Händen
  const { sec, plan } = plaene.get('Speyer');
  for (const was of einkaeufe) {
    const { S, M, bild } = beginne(sec, plan, buchtOf(sec).s0 + 12, was);
    const { ding } = MARKT_SZENE[was.t];
    const stern = was.t === 'einen kleinen Stern';
    const griff = [];
    if (stern) {
      // Drei Fotos des Besitzers: ein dicker Stern, nur vorn schwarzer Druck, kein Band.
      const gold = mkRun.ding.getObjectByName('glanz')?.geometry;
      const druck = mkRun.ding.getObjectByName('matt')?.geometry;
      gold?.computeBoundingBox();
      druck?.computeBoundingBox();
      const groesse = gold?.boundingBox.getSize(new Vector3());
      ok(groesse && groesse.z > 0.4 * groesse.x && groesse.z < 0.55 * groesse.x, 'Stressstern: Die beiden gewölbten Hälften fehlen');
      ok(druck && druck.boundingBox.min.z > 0.035 && druck.boundingBox.min.x < -0.04 && druck.boundingBox.max.x > 0.04, 'Stressstern: das Lächeln gehört auf die Vorderseite');
    }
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
      const { x, y, z } = mkRun.ding.scale;
      if (stern) {
        const hand = (arm) => arm.userData.hand.getWorldPosition(new Vector3());
        griff.push({ x, abstand: hand(mkRun.adam.armL).distanceTo(hand(mkRun.adam.armR)) });
        ok(Math.abs(x * y * z - 1) < 1e-6, 'Der Stressstern ändert beim Drücken sein Volumen');
      } else ok(x === 1 && y === 1 && z === 1, `„${was.t}“: Nur den Stressstern drücken`);
      const mitte = mkRun.ding.getWorldPosition(new Vector3());
      for (const arm of [mkRun.adam.armL, mkRun.adam.armR]) weg = Math.max(weg, arm.userData.hand.getWorldPosition(new Vector3()).distanceTo(mitte));
    }
    const { halb, tief } = haltVon(ding);
    if (stern) {
      const eng = griff.find((p) => p.x < 0.83);
      ok(griff[0]?.x === 1 && eng && griff.at(-1).x === 1, 'Stressstern erst zeigen, drücken und wieder loslassen');
      ok(eng && eng.abstand < griff[0].abstand - 0.01 && eng.abstand < griff.at(-1).abstand - 0.01, 'Beim Drücken müssen beide Hände mitgehen');
    }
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
// --- 7. Das Sprachstudio sagt den Markt an und lotst in die Lücke ---------------------------------------------------------
{
  const sek = (text) => estimateSpeech(text, VOICES.sprachstudio.rate);
  // Jeder Satz so, wie ihn die Stimme sagt: mit der Taste des Geräts, auf dem Handy mit dem Namen des Knopfs
  const GERAETE = {
    Tastatur: { druck: 'drück E' },
    Dvorak: { druck: 'drück Punkt', taste: '.' },
    Gamepad: { druck: 'drück RB', device: 'gamepad' },
    Handy: { druck: 'tipp auf Einparken', device: 'touch', touchUI: true },
  };
  const { ruhig, ...laut } = MARKT_STUDIO;
  const vorlagen = [laut, ruhig].flatMap((ort) => Object.entries(ort).flatMap(([was, liste]) => liste.map((l) => ({ l, was, ruhig: ort === ruhig }))));
  const SAETZE = new Map(); // gesprochener Satz → seine Vorlage und das Gerät
  for (const geraet of Object.keys(GERAETE)) {
    const { druck } = GERAETE[geraet];
    for (const v of vorlagen) SAETZE.set(v.l.replace('{druck}', druck).replace('{Druck}', druck[0].toUpperCase() + druck.slice(1)), { ...v, geraet });
  }
  for (const [text, { was, geraet }] of SAETZE) {
    ok(text.length <= 98 && text.split(/(?<=[.!?]) /).every((q) => q.length <= 78) && !/["€%&/()„“»«{}\d]|\p{Extended_Pictographic}/u.test(text), `„${text}“ lässt sich schlecht vorlesen`);
    if (was === 'vorn') ok(/Weihnachtsmarkt/.test(text) && /noch eine Parklücke frei\.$/.test(text), `„${text}“ nennt nicht den Weihnachtsmarkt und die freie Parklücke`);
    // (wer noch fährt, hört zuerst, wo er anhalten soll: Am Brunnen kurz davor gehört dieselbe Taste BrunnenTV, und vom P
    // spricht keiner, denn das erste steht auf dem Parkschild vor der Lücke)
    else ok(new RegExp((was === 'rein' ? 'Lücke.* Halt daneben an und |Halt neben der Lücke an und ' : '^(?!.*Halt ).*') + GERAETE[geraet].druck, 'i').test(text) && !/ P\b/.test(text), `„${text}“ sagt nicht, wo er anhalten und was er drücken soll`);
  }
  ok(new Set(vorlagen.map((v) => v.l)).size === vorlagen.length, 'ein Satz des Studios steht zweimal da');
  /**
   * Eine Fahrt mit der echten Sprachausgabe von ab Metern vor der Lücke an, mit kmh. parkt: Er bremst mit brems m/s² und
   * drückt daneben die Aktionstaste (drueckt: erst nach so vielen Sekunden). fremd: [Meter vor der Lücke, Satz, Vorrang],
   * dort beginnt jemand anders zu sprechen. plaudert: Das Studio selbst hat immer etwas zu erzählen, sobald es darf.
   * lage: noch eine Änderung am Spiel, dann: eine 60 m vor der Lücke.
   */
  const gehoert = new Set();
  const tour = (key, kmh, { ab = 520, parkt = false, brems = 1.5, drueckt = 0, geraet = 'Tastatur', fremd = [], plaudert = false, lage = null, dann = null, geld = {}, dauer = 90 } = {}) => {
    const { sec, plan } = plaene.get(key);
    const b = buchtOf(sec);
    const wann = [...fremd];
    const { taste, ...eingabe } = GERAETE[geraet];
    let S;
    let szene = null;
    let steht = null;
    setKeyLayout(taste ? new Map([['KeyE', taste]]) : null);
    mitUhr(({ lauf }) => {
      const speech = new Speech();
      // (jede Fahrt mit einem anderen Zufall: So kommt jeder Satz dran)
      S = spiel([sec], () => plan, { speech, seed: 31 * orte.indexOf(key) + kmh, ...geld });
      const { g, trip } = S;
      Object.assign(g, eingabe);
      trip.s = b.s0 - ab;
      g.player.speed = kmh / 3.6;
      lage?.(g);
      S.step(dauer, () => {
        lauf(g.t);
        while (wann.length && trip.s >= b.s0 - wann[0][0]) {
          const [, text, vorrang] = wann.shift();
          speech.say(text, vorrang ? 'board' : 'kassandra', vorrang ? { priority: true } : {});
        }
        if (plaudert && !g.studio.stumm()) g.studio.until = g.t + 0.8 + speech.say('Ein paar Neue sind im Chat, und alle sind gut drauf. Herzlich willkommen!', 'sprachstudio');
        if (dann && trip.s >= b.s0 - 60) dann = void dann(g);
        if (g.automat) return void (szene ??= g.t);
        if (szene !== null) return;
        const rest = (b.s0 + b.s1) / 2 - trip.s;
        if (parkt) {
          g.player.speed = rest < 0.03 ? 0 : Math.min(g.player.speed, Math.sqrt(2 * brems * rest));
          if (g.player.speed === 0) steht ??= g.t;
          if (steht !== null && g.t - steht >= drueckt && g.markt.bereit) druck(S);
        }
        trip.s += Math.min(g.player.speed * 0.05, parkt ? Math.max(0, rest) : Infinity);
      });
      speech.stopAll();
    });
    setKeyLayout(null);
    return { b, S, szene, steht, drueckt, geraet, ruhig: !!MARKT_ORTE[key].ruhig, saetze: S.log.studio.map((z) => ({ ...z, ...SAETZE.get(z.text) })) };
  };
  /**
   * Was für jede Fahrt gilt, wann auch immer ein Satz kommt: zuerst die Ansage, auch ihr letztes Wort fällt noch vor der
   * Mitte der Lücke. Dann höchstens ein Satz, der hineinlotst, zu diesem Gerät und diesem Ort: entweder kann der Wagen
   * noch neben der Lücke halten, oder er steht schon einen Augenblick dort. Ins Wort fällt ihnen nur, wer die Taste drückt, und wer das
   * gleich beim Anhalten tut, hört von der Ansage keinen Anfang ohne Ende.
   */
  const passt = (wo, { b, szene = null, steht = -9, drueckt = 0, saetze, geraet = 'Tastatur', ruhig: still = false }) => {
    const [vorn, lotse] = saetze;
    ok(saetze.length <= 2 && (!vorn || vorn.was === 'vorn') && (!lotse || (lotse.was !== 'vorn' && lotse.ruhig === still && lotse.geraet === geraet && lotse.ab > vorn.ab + sek(vorn.text))), `${wo}: ${saetze.map((z) => `${z.ab.toFixed(1)} s ${z.text}`)}`);
    for (const z of saetze) {
      gehoert.add(z.text);
      // (nach dem letzten Wort hält die Stimme noch einen Augenblick den Atem an)
      const nach = szene === null ? Infinity : szene - z.ab;
      const mittendrin = nach > 0 && nach < sek(z.text) + 1;
      ok(!z.szene && z.x <= PARK.rechts && (z.t > 0 || (mittendrin && (z !== vorn || drueckt > 0))), `${wo}: „${z.text}“ ${z.t > 0 ? 'in der Lücke oder in der Szene' : 'bricht ab'}`);
      ok(z.t === 0 || nach < 0 || nach > sek(z.text) - 0.2, `${wo}: „${z.text}“ läuft beim Einparken weiter`);
    }
    if (vorn) {
      const bleibt = (b.s0 + b.s1) / 2 - vorn.s - vorn.v * sek(vorn.text);
      ok(vorn.v === 0 || bleibt > -0.5, `${wo}: „${vorn.text}“ endet ${(-bleibt).toFixed(0)} m hinter der Lücke`);
    }
    // (1,6 s, bis er weiß, worum es geht, dann bremst er so fest wie vor einer Ampel, die umspringt)
    if (lotse?.was === 'rein') ok(lotse.v > 0 && lotse.s < b.s0 && lotse.s + lotse.v * 1.6 + lotse.v ** 2 / 9 < b.s1, `${wo}: „${lotse.text}“ ${(b.s0 - lotse.s).toFixed(1)} m vor der Lücke mit ${(lotse.v * 3.6).toFixed(0)} km/h`);
    if (lotse?.was === 'steht') ok(lotse.v === 0 && lotse.s >= b.s0 && lotse.s <= b.s1 && lotse.ab - steht > 1.2, `${wo}: „${lotse.text}“ ${(b.s0 - lotse.s).toFixed(0)} m vor der Lücke mit ${(lotse.v * 3.6).toFixed(0)} km/h, ${(lotse.ab - steht).toFixed(1)} s nach dem Anhalten`);
  };
  const hoert = (T) => T.saetze.map((z) => z.was).join();
  let knapp = Infinity;
  let rechtzeitig = Infinity;
  for (const key of orte) {
    // vorbeigefahren: Der Markt ist angesagt, bevor man bremsen müsste. Hinein lotst das Studio nur, wer langsam fährt
    for (const kmh of [15, 30, 50, 70, 100, 130]) {
      const T = tour(key, kmh, { dauer: 1900 / kmh });
      const wo = `${key}, mit ${kmh} km/h vorbei`;
      passt(wo, T);
      const z = T.saetze[0];
      const bleibt = z ? (T.b.s0 - z.s) / z.v - sek(z.text) : -1;
      knapp = Math.min(knapp, bleibt);
      ok(bleibt > 3.5, `${wo}: ${z ? `„${z.text}“ endet ${bleibt.toFixed(1)} s vor der Lücke` : 'keine Ansage'}`);
      ok(hoert(T) === (kmh / 3.6 < LOTSE.v ? 'vorn,rein' : 'vorn'), `${wo}: ${T.saetze.map((q) => q.text)}`);
    }
    // eingeparkt, mit jedem Gerät: erst die Ansage, dann die Taste, dann die Szene. Bevor er steht, weiß er, was er drückt
    for (const geraet of Object.keys(GERAETE)) {
      for (const kmh of [25, 50, 80]) {
        const T = tour(key, kmh, { parkt: true, geraet, dauer: 520 / (kmh / 3.6) + 15 });
        const wo = `${key}, aus ${kmh} km/h eingeparkt (${geraet})`;
        passt(wo, T);
        ok(hoert(T) === 'vorn,rein' && T.szene > T.saetze[1].ab, `${wo}: ${T.saetze.map((z) => z.text)}, Szene ${T.szene}`);
        if (T.saetze[1]) rechtzeitig = Math.min(rechtzeitig, T.steht - T.saetze[1].ab - sek(T.saetze[1].text));
      }
    }
    // Am Brunnen davor hält er für BrunnenTV mit derselben Taste: Dort lotst noch keiner zum Markt
    const { sec } = plaene.get(key);
    const vomBrunnen = buchtOf(sec).s0 - squareOf(sec).stop - WAY.after;
    ok(vomBrunnen > WAY.still * LOTSE.sek + LOTSE.nah, `${key}: Der Halt am Brunnen endet ${vomBrunnen.toFixed(1)} m vor der Lücke, da lotst das Studio schon hinein`);
  }
  ok(rechtzeitig > 0, `Der Wagen steht schon ${(-rechtzeitig).toFixed(1)} s, bis das Studio die Taste gesagt hat`);
  // Wer hart bremst, den Lotsen verpasst oder sich Zeit lässt, hört höchstens einen Satz, und immer beginnt die Szene. Redet
  // jemand, bis der Wagen steht, sagt das Studio nur noch, was er drücken muss
  for (const key of orte) {
    for (const geraet of Object.keys(GERAETE)) {
      const T = tour(key, 40, { parkt: true, drueckt: 40, dauer: 110, geraet, fremd: [[90, Array(4).fill(FREMD).join(' ')]] });
      const wo = `${key}, jemand redet, bis der Wagen steht (${geraet})`;
      passt(wo, T);
      ok(hoert(T) === 'vorn,steht' && T.szene > T.saetze[1].ab, `${wo}: ${T.saetze.map((z) => z.text)}`);
    }
  }
  // Es plaudert nicht vor der Lücke: Sonst wäre es noch mitten im Satz, wenn er wissen will, wo er anhalten soll
  for (const key of orte) {
    for (const kmh of [25, 40, 60]) {
      const T = tour(key, kmh, { parkt: true, plaudert: true });
      const wo = `${key}, aus ${kmh} km/h eingeparkt, während das Studio plaudert`;
      passt(wo, T);
      ok(hoert(T) === 'vorn,rein', `${wo}: ${T.saetze.map((z) => z.text)}`);
    }
  }
  for (const key of ['Fulda', 'Berlin']) {
    for (const kmh of [30, 50, 80, 130]) {
      for (const brems of [1.5, 3, 5, 9]) {
        for (const drueckt of [0, 1, 2, 4, 30]) {
          const T = tour(key, kmh, { parkt: true, brems, drueckt, dauer: 100 });
          const wo = `${key}, aus ${kmh} km/h mit ${brems} m/s² gebremst, nach ${drueckt} s gedrückt`;
          passt(wo, T);
          ok(T.szene !== null && T.szene - T.steht < drueckt + 0.5 && (drueckt < 30 || T.saetze.length === 2), `${wo}: ${T.saetze.map((z) => z.text)}, Szene ${T.szene}`);
        }
      }
    }
  }
  const nie = [...SAETZE.keys()].filter((text) => !gehoert.has(text));
  ok(!nie.length, `nie zu hören: ${nie}`);
  // Auf der linken Spur kann er nicht einparken: Dort sagt es nur, was es gibt. Ebenso, wenn nach der Ansage etwas
  // dazwischenkommt oder jeder Satz eben erst dran war. Dann hält es auch die anderen nicht länger auf
  for (const [name, o] of [
    ['auf der linken Spur', { lage: (g) => (g.player.x = 7) }], ['alles ausgegeben', { dann: (g) => (g.money = 0) }], ['ein Halt', { dann: (g) => (g.halt = {}) }], ['ein Funkloch', { dann: (g) => (g.funkloch = 5) }],
    ['alles eben erst gesagt', { lage: (g) => vorlagen.forEach((v) => v.was !== 'vorn' && g.markt.zuletzt.set(v.l, g.t)) }],
  ]) {
    const T = tour('Fulda', 30, { parkt: true, drueckt: 99, dauer: 100, ...o });
    passt(name, T);
    ok(T.steht && hoert(T) === 'vorn', `${name}: ${T.saetze.map((z) => z.text)}`);
    ok(!(T.S.g.dsHold > T.steht + 2), `${name}: Im Stand schweigt das Studio immer noch (${T.S.g.dsHold} nach ${T.steht})`);
  }
  // Spricht noch jemand, wartet das Studio und kommt gleich danach, vor allem, was nicht eilt. Und wann immer jemand
  // anfängt und so lang er redet: Keine Ansage beginnt, die nicht mehr stimmt
  const W1 = tour('Kiel', 50, { fremd: [[230, FREMD], [229, 'Und noch eine Durchsage, die in der Schlange wartet und nicht eilt.']] });
  ok(W1.saetze.length === 1 && W1.b.s0 - W1.saetze[0].s < 230 - 13 * 5 && W1.b.s0 - W1.saetze[0].s > 100, `hinter einer Durchsage: ${W1.saetze.map((z) => `${z.text} ${(W1.b.s0 - z.s).toFixed(0)} m`)}`);
  const reden = { einer: [[FREMD]], 'zwei nacheinander': [[FREMD], ['Akku bei zwanzig Prozent.', true]], 'einer, der nicht aufhört': [[Array(5).fill(FREMD).join(' ')]] };
  for (const kmh of [30, 50, 70]) {
    for (const [parkt, drueckt] of [[false], [true, 0], [true, 12]]) {
      for (const [wer, texte] of Object.entries(reden)) {
        // (beim Einparken dichter: Mancher redet genau so lange, bis der Wagen in der Lücke steht)
        for (let m = 260; m > -10; m -= parkt && m < 100 ? 1.5 : 9) {
          const T = tour('Weimar', kmh, { parkt, drueckt, dauer: parkt ? 80 : 1900 / kmh, fremd: texte.map((x) => [m, ...x]) });
          passt(`Weimar, ${kmh} km/h${parkt ? `, eingeparkt nach ${drueckt} s` : ''}, ab ${m} m spricht ${wer}`, T);
        }
      }
    }
  }
  // Am Navi-Ziel erst nach der Folge: Der Wagen steht am Brunnen, dann rollt er weiter. Steht er neben der Lücke, kommt sie
  // auch. Steht er in ihr oder hinter ihr, kommt keine
  for (const [name, wo, x, rollt, soll] of [
    ['am Navi-Ziel', (b) => b.s0 - BUCHT.ab + ZIEL_FENSTER.after, 9, 3, 'vorn,rein'],
    ['neben der Lücke', (b) => b.s0 + 7, 9, 0, 'vorn,steht'],
    ['in der Lücke', (b) => b.s0 + 3, BUCHT.x, 0, ''],
    ['hinter der Lücke', (b) => b.s1 + 0.1, 9, 0, ''],
  ]) {
    const { sec, plan } = plaene.get('Bremen');
    const b = buchtOf(sec);
    mitUhr(({ lauf }) => {
      const speech = new Speech();
      const Z = spiel([sec], () => plan, { speech, target: rollt ? sec.place : -1 });
      Z.trip.s = wo(b);
      Z.g.player.x = x;
      const los = (g) => {
        lauf(g.t);
        Z.trip.s += g.player.speed * 0.05;
      };
      if (rollt) {
        Z.step(20, los);
        ok(!Z.log.studio.length, `${name} vor der Folge: ${Z.log.studio.map((z) => z.text)}`);
        sec.spotDone = true;
        Z.step(8, los);
        ok(Z.log.studio.length === 1, `${name} nach der Folge: ${Z.log.studio.map((z) => z.text)}`);
      }
      Z.g.player.speed = rollt;
      Z.step(60, los);
      sec.spotDone = false;
      speech.stopAll();
      const T = { b, saetze: Z.log.studio.map((z) => ({ ...z, ...SAETZE.get(z.text) })) };
      passt(name, T);
      ok(hoert(T) === soll, `${name}: ${T.saetze.map((z) => z.text)}`);
    });
  }
  // Steht er davor, und er fährt los, während noch jemand redet: Ist das Studio dran, ist die Lücke vorbei, und es schweigt
  mitUhr(({ lauf }) => {
    const { sec, plan } = plaene.get('Bremen');
    const speech = new Speech();
    const Z = spiel([sec], () => plan, { speech });
    Z.trip.s = buchtOf(sec).s0 - 12;
    speech.say('Und noch eine Durchsage, die in der Schlange wartet und nicht eilt.', 'kassandra', {});
    Z.step(0.5, (g) => lauf(g.t));
    const gewartet = Z.g.markt.wartet;
    Z.g.player.speed = 8;
    Z.step(30, (g) => {
      lauf(g.t);
      Z.trip.s += g.player.speed * 0.05;
    });
    speech.stopAll();
    ok(gewartet && !Z.log.studio.length && !Z.g.markt.wartet, `losgefahren, während jemand redet: ${Z.log.studio.map((z) => z.text)}`);
  });
  // Sobald der Spieler die Aktion drückt, verfällt eine noch wartende Ansage.
  mitUhr(({ lauf }) => {
    const { sec, plan } = plaene.get('Fulda');
    const speech = new Speech();
    const A = spiel([sec], () => plan, { speech });
    A.trip.s = buchtOf(sec).s0 + 1;
    speech.say(FREMD, 'kassandra', {});
    A.step(0.5, (g) => lauf(g.t));
    ok(A.g.markt.wartet && druck(A) === 'einparken', 'während der wartenden Ansage kein Einparken möglich');
    A.step(55, (g) => lauf(g.t));
    ok(!A.log.studio.length && !A.g.markt.wartet && !A.g.markt.run, 'nach Tastendruck noch eine Ansage zur freien Lücke');
    speech.stopAll();
  });
  // Nimmt der Spieler ein anderes Gerät, während der Satz noch auf jemanden wartet, nennt er die Taste von dann, und der
  // Druck beendet ihn auch so (Fund von Codex zu #395)
  const nimm = (g, geraet) => {
    const { taste, device = 'keyboard', touchUI = false } = GERAETE[geraet];
    setKeyLayout(taste ? new Map([['KeyE', taste]]) : null);
    Object.assign(g, { device, touchUI });
  };
  for (const [von, zu] of [['Tastatur', 'Gamepad'], ['Gamepad', 'Tastatur'], ['Tastatur', 'Dvorak'], ['Gamepad', 'Handy']]) {
    for (const was of ['rein', 'steht']) {
      mitUhr(({ lauf }) => {
        const { sec, plan } = plaene.get('Fulda');
        const b = buchtOf(sec);
        const speech = new Speech();
        const A = spiel([sec], () => plan, { speech });
        const wo = `${was}, von ${von} zu ${zu}`;
        nimm(A.g, von);
        A.g.markt.gesprochen.add(sec);
        A.trip.s = was === 'steht' ? b.s0 + 4 : b.s0 - LOTSE.nah;
        A.g.player.speed = was === 'steht' ? 0 : 0.5;
        const weiter = (bis) => {
          for (let k = 0; k < 300 && !bis(); k++) {
            A.step(0.05, (g) => {
              lauf(g.t);
              A.trip.s += g.player.speed * 0.05;
            });
          }
        };
        // (jemand spricht, wenn das Studio dran wäre, und noch einen Augenblick länger, aber kürzer als LOTSE.warten)
        if (was === 'steht') weiter(() => A.g.t - A.g.markt.seit > LOTSE.steht - 1);
        speech.say('Wir reden hier gerade noch.', 'kassandra');
        weiter(() => A.g.markt.wartet);
        ok(A.g.markt.wartet && !A.log.studio.length, `${wo}: Kein Satz wartet`);
        nimm(A.g, zu);
        weiter(() => !A.g.markt.wartet);
        const [satz] = A.log.studio;
        const q = SAETZE.get(satz?.text);
        ok(q?.geraet === zu && q.was === was && speech.pending(satz.text), `${wo}: „${satz?.text}“`);
        A.g.player.speed = 0;
        A.trip.s = b.s0 + 4;
        A.step(0.05, (g) => lauf(g.t));
        ok(druck(A) === 'einparken' && satz?.t === 0 && !speech.pending(satz.text), `${wo}: „${satz?.text}“ läuft beim Einparken weiter`);
        speech.stopAll();
      });
    }
  }
  setKeyLayout(null);
  // Ein Druck kann auch einen bereits begonnenen Satz überholen. Im Rückwärtsgang
  // darf das Studio die Lücke nicht mehr als frei bezeichnen und nicht mehr sagen, was zu drücken ist.
  for (const welcher of [0, 1]) {
    mitUhr(({ lauf }) => {
      const { sec, plan } = plaene.get('Fulda');
      const speech = new Speech();
      const A = spiel([sec], () => plan, { speech });
      A.trip.s = buchtOf(sec).s0 + 1;
      for (let k = 0; k < 30 && A.log.studio.length <= welcher; k++) A.step(0.5, (g) => lauf(g.t));
      A.step(0.5, (g) => lauf(g.t));
      const satz = A.log.studio[welcher];
      ok(satz && speech.pending(satz.text) && druck(A) === 'einparken', `Tastendruck während „${satz?.text}“`);
      ok(satz && !speech.pending(satz.text) && satz.t === 0, `„${satz?.text}“ und sein Untertitel laufen beim Einparken weiter`);
      speech.stopAll();
    });
  }
  // Es schweigt, wo es nichts zu kaufen gibt oder etwas anderes läuft, und wenn er dort schon eingekauft hat
  for (const [name, o] of [
    ['ohne Geld', { geld: { money: 0 } }], ['im Minus', { geld: { money: 20, wallet: -60 } }], ['im Funkloch', { lage: (g) => (g.funkloch = 5) }], ['beim Laden', { lage: (g) => (g.charging = {}) }],
    ['am Automaten', { lage: (g) => (g.kaugummi.run = {}) }], ['in der Folge', { lage: (g) => (g.tv = {}) }], ['schon eingekauft', { lage: (g) => g.markt.done.add(plaene.get('Fulda').sec) }], ['außerhalb der Marktzeit', { lage: () => (MARKTZEIT.zeit = '') }],
  ]) {
    const T = tour('Fulda', 30, o);
    MARKTZEIT.zeit = 'winter';
    ok(!T.saetze.length, `${name}: ${T.saetze.map((z) => z.text)}`);
  }
  // Kein Satz kommt zu oft: Lauter Märkte im Abstand von 1500 m, und nach fünf verschiedenen Ansagen schweigt das Studio, bis
  // die erste wieder frisch ist. Wer an jedem langsam wird, hört auch den Satz danach nicht immer wieder
  for (const [kmh, arten] of [[50, ['vorn']], [30, ['vorn', 'rein']]]) {
    mitUhr(({ lauf }) => {
      const viele = ['Bochum', 'Essen', 'Köln', 'Fulda', 'Weimar', 'Kiel', 'Bremen', 'Speyer', 'Hannover', 'Hamburg'].map((key, i) => {
        const { sec, plan } = plaene.get(key);
        const ab = i * 1500 - sec.spotS;
        return { ...sec, s0: sec.s0 + ab, s1: sec.s1 + ab, spotS: i * 1500, plan };
      });
      const speech = new Speech();
      const S = spiel(viele, (sec) => sec.plan, { speech });
      S.trip.s = -700;
      S.g.player.speed = kmh / 3.6;
      S.step((viele.length * 1500) / S.g.player.speed, (g) => {
        lauf(g.t);
        S.trip.s += g.player.speed * 0.05;
      });
      speech.stopAll();
      const alle = S.log.studio;
      ok(alle.every((z) => arten.includes(SAETZE.get(z.text).was)), `lauter Märkte mit ${kmh} km/h: ${alle.map((z) => z.text)}`);
      for (const was of arten) {
        const L = alle.filter((z) => SAETZE.get(z.text).was === was);
        const zuFrueh = L.filter((z, i) => L.slice(0, i).some((q) => q.text === z.text && z.ab - q.ab < ANSAGE.sperre));
        const n = MARKT_STUDIO[was].length;
        ok(!zuFrueh.length && new Set(L.slice(0, n).map((z) => z.text)).size === n && L.length > n, `lauter Märkte mit ${kmh} km/h: ${L.map((z) => `${z.ab.toFixed(0)} s ${z.text}`)}`);
      }
    });
  }
  console.log(`Sprachstudio: Die Ansage endet frühestens ${knapp.toFixed(1)} s vor der Lücke, die Taste ist spätestens ${rechtzeitig.toFixed(1)} s vor dem Stillstand gesagt`);
}

console.log(`${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
