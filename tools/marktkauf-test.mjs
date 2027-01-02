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
//   (Dasselbe für die Läden, die sonst dort stehen: tools/platzladen-test.mjs. Womit beide prüfen: tools/lib/parkluecke.mjs.)
import { FREMD, LAGEN, HALTE, abschnitt, beginne, bilderAm, breiteste, bildFuerBild, city, druck, einkauf, entschieden, kopf, mitUhr, musterTaugen, nachbarnBleiben, neben, nimm as nimmtWunsch, rangiert, saetzeTaugen, spiel, vorDrohne } from './lib/parkluecke.mjs';

const { LADEN_SZENE } = await import('../src/data-platzladen.js');
const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf, squareOf, ZIEL_FENSTER } = await import('../src/world/xxl/plan.js');
const { BUCHT, buchtTiefe } = await import('../src/world/xxl/marktbucht.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { Marktkauf, KAUF, LOTSE, PARK, KAUF_TEXT, doppelt } = await import('../src/game/marktkauf.js');
const { WAY } = await import('../src/game/parts/ziel.js');
const { setKeyLayout } = await import('../src/ui/controls.js');
const { ANSAGE } = await import('../src/game/studio.js');
const { MARKT } = await import('../src/game/gags.js');
const { ERLEBNIS_ORTE } = await import('../src/data-erlebnisse.js');
const { MARKT_ORTE, MARKT_STUDIO, MARKT_SZENE, MARKT_KAUF } = await import('../src/data-weihnachtsmarkt.js');
const { EINKAEUFE } = await import('../src/data-funde.js');
const { VOICES } = await import('../src/data.js');
const { aussprache, estimateSpeech, SATZ_PAUSE, Speech } = await import('../src/speech.js');
const { aktion } = await import('../src/game/aktion.js');
const { makeStream } = await import('./stream-sim.mjs');
const { mitStimme } = await import('./lib/stimme.mjs');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    console.log('FEHLER: ' + msg);
  }
};

// --- 1. Texte --------------------------------------------------------------------------------------------------------
musterTaugen(ok);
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
  saetzeTaugen(ok, e, szene);
  // der Chat wiederholt nicht, was eben gesprochen wurde, und es bleibt genug, was er dazu sagen kann
  const worte = saetze.map(([, text]) => text);
  ok(!doppelt(szene.c ?? e.c, worte), `„${e.t}“: Der Chat wiederholt „${szene.c ?? e.c}“`);
  const danach = Marktkauf.prototype.danach(szene, MARKT_KAUF);
  ok(danach.length >= 4 && danach.every((l) => MARKT_KAUF.includes(l) && !doppelt(l, worte)), `„${e.t}“: Danach schreibt der Chat ${danach}`);
  const secs = dauer(szene);
  ok(secs >= 8.5 && secs <= 16.5, `„${e.t}“: Die Szene dauert ${secs.toFixed(1)} s`);
}
ok(doppelt('Adam: „Ein Stand für Mitleidskäufe“ 🛍️', ['Ein Stand für Mitleidskäufe, Leute.']) && !doppelt('Mitleidskauf auf dem Weihnachtsmarkt! 🛍️🎄', ['Ein Stand für Mitleidskäufe, Leute.']), 'doppelt erkennt ein Zitat nicht');

// --- 2. Parklücke: jeder Ort ------------------------------------------------------------------------------------------
ok(!/kleingeld/i.test(JSON.stringify([KAUF_TEXT, MARKT_SZENE, LADEN_SZENE])), 'Bei Kartenzahlung ist noch von Kleingeld die Rede');
const orte = Object.keys(MARKT_ORTE);
/** … ohne Gifhorn und Speyer: Dort kauft er nichts, das Studio sagt das Erlebnis an (erlebnisse-test). */
const kaufOrte = orte.filter((key) => !ERLEBNIS_ORTE[key]);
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
    const mitte = (b.s0 + b.s1) / 2;
    const S = neben(sec, plan, mitte, 9);
    S.step(3);
    ok(!S.g.markt.run && druck(S) === 'einparken' && S.g.automat, `${wo}: Nur die Taste soll das Einparken starten`);
    ok(!druck(S) && S.g.markt.run.phase === 'einparken', `${wo}: zweiter Tastendruck während des Einparkens`);
    const erlaubt = einkaeufe.filter((e) => e.ort === key);
    // (in Gifhorn und Speyer kauft er nichts, dort beginnt das Erlebnis: gifhorn-test, erlebnisse-test)
    const erlebt = ERLEBNIS_ORTE[key];
    const zuKaufen = erlebt ? [] : S.g.markt.run.wahl.auswahl;
    // (hat Adam dort mindestens drei Dinge gefunden, gibt es nur die, sonst ist immer eins davon dabei)
    ok(erlebt ? S.g.markt.run.laden === erlebt && !S.g.markt.run.wahl : !erlaubt.length || (erlaubt.length > 2 ? zuKaufen.every((e) => erlaubt.includes(e)) : zuKaufen.length > 1 && zuKaufen.some((e) => erlaubt.includes(e))), `${wo}: Zu kaufen gibt es ${zuKaufen.map((e) => e.t)}, gefunden hat Adam dort ${erlaubt.map((e) => e.t)}`);
    for (const [name, s, x, v] of [['in der Lücke', mitte, BUCHT.x, 0], ['Gegenspur', mitte, 5.75, 0], ['davor', b.s0 - 0.1, 9, 0], ['dahinter', b.s1 + 0.1, 9, 0], ['im Rollen', mitte, 9, 1], ['rückwärts', mitte, 9, -1]]) {
      const T = neben(sec, plan, s, x);
      T.g.player.speed = v;
      T.step(3);
      ok(!druck(T) && !T.g.markt.run && !T.g.gags.mitleid.n, `${wo}: Angebot oder Kauf ${name}`);
    }
    // … und nicht, solange der Ort nicht geplant ist
    const O = spiel([sec], () => null);
    O.trip.s = mitte;
    O.g.player.x = 9;
    O.step(1);
    ok(!druck(O) && !O.g.markt.run && !O.log.toast.length, `${wo}: Szene ohne gebauten Ort`);
    rangiert(ok, wo, sec, plan, HALTE(b), enge);
    ok(!vorDrohne(sec, plan).length, `${wo}: zwischen Drohne und Wagen steht ${vorDrohne(sec, plan)}`);
  }
}
// Die gebaute Straße (xxl/roadkit.js): In der Bucht liegt das Pflaster auf Höhe der Fahrbahn, und der Bordstein steht
// dahinter. Vor ihr und hinter ihr liegt dort der Gehweg. Nirgends ist ein Loch
{
  const { buildPiece, KERB } = await import('../src/world/xxl/roadkit.js');
  const stoff = {};
  const MATS = new Proxy({}, { get: (t, k) => (k === 'pave' ? () => (stoff.pave ??= { name: 'pave', isMaterial: true }) : (stoff[k] ??= { name: String(k), isMaterial: true })) });
  for (const [sec] of [...plaene].filter(([k]) => typeof k === 'object' && ['Speyer', 'Gifhorn', 'Bad Hersfeld'].includes(places[k.place].key))) {
    const wo = `${places[sec.place].key}${sec.start ? ' (Startort)' : ''}`;
    const b = buchtOf(sec);
    const sa = b.s0 - 12;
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
      const kante = STREET.curbR + buchtTiefe(b, s);
      for (const x of [kante - 0.12, kante - 0.8, kante - 1.7, kante + 0.12, kante + 0.5, kante + 1.1]) {
        const h = hoehe(x, s);
        if (!(Math.abs(h - (x < kante ? 0 : KERB.h)) < 0.03)) falsch.push(`${(s - b.s0).toFixed(1)} m, x = ${x.toFixed(2)}: ${h.toFixed(3)}`);
      }
    }
    ok(!falsch.length, `${wo}: Höhe der Straße an der Bucht falsch an ${falsch.length} Stellen: ${falsch.slice(0, 3).join('; ')}`);
    ok(ecken.marken > 20, `${wo}: ${ecken.marken} Dreiecke der Markierung in der Bucht`);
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
  ok(Z.log.toast.length === 1 && Z.log.toast[0].text === KAUF_TEXT.hier.replace('{wo}', 'Weihnachtsmarkt'), `am Navi-Ziel nach der Folge: ${Z.log.toast.map((x) => x.text)}`);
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

// --- 3. Ablauf: alle Einkäufe, mit der echten Sprachausgabe auf der Uhr des Spiels -------------------------------------
// (die drei Würste aus Gifhorn gibt es nur auf anderen kleinen Märkten, dort kauft er nichts)
const orteMit = [...new Set(einkaeufe.map((e) => e.ort))].filter((key) => !ERLEBNIS_ORTE[key]);
const laengen = [];
for (const lage of LAGEN) {
  for (const e of einkaeufe) {
    const { sec, plan } = plaene.get(orteMit.includes(e.ort) ? e.ort : 'Fulda');
    laengen.push([einkauf(ok, lage, { e, szene: MARKT_SZENE[e.t], sec, plan }), e.t]);
  }
}
laengen.splice(einkaeufe.length); // (die mit der geschätzten Stimme)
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
  for (const [name, o, text] of [['im Minus', { money: 5, wallet: -40 }, KAUF_TEXT.minus], ['ohne Kasse', { money: 0.5, wallet: 80 }, KAUF_TEXT.kasse]]) {
    const S = geparkt(o);
    S.g.akku.stopOffer = () => true;
    S.step(30);
    ok(!aktion(S.g), name + ': neben der Lücke keine Ersatzaktion anbieten');
    ok(!S.g.markt.run && !S.log.zahlungen && !S.log.muenzen && S.g.money === o.money && S.log.toast.length === 1 && S.log.toast[0].text === text, `${name}: ${S.log.toast.map((x) => x.text)}${S.g.markt.run ? ', Szene' : ''}`);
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
  // Mit 8 € reicht es nicht für den Elch (15 €), aber für die beiden anderen Dinge von dort. Eins davon ist immer dabei
  const was = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const S = geparkt({ money: 8, seed });
    S.g.gags.reset(seed);
    S.step(1);
    druck(S);
    const { wahl, what } = S.g.markt.run;
    for (const e of wahl?.auswahl ?? [what]) was.add(e);
  }
  const dort = [...was].filter((e) => e?.ort === 'Rüdesheim');
  ok(!was.has(undefined) && dort.length === 2 && [...was].every((e) => e.t !== 'einen Elch' && !(e.preis > 8)), `mit 8 €: ${[...was].map((e) => e?.t)}`);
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
  for (const [wann, bis] of [['im Menü', 'wahl'], ['vor dem Bezahlen', 'rede'], ['nach dem Bezahlen', 'zeigen'], ['ganz', null]]) {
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
    // (einparken, am Menü nimmt er, sobald der Chat abgestimmt hat, seinen Wunsch, einkaufen, ausparken)
    let t = 0;
    while (g.automat && g.automat.phase !== bis && t < 55) {
      if (g.automat.phase === 'wahl' && g.automat.wahl.fertig) nimmtWunsch(g);
      S.step(0.1);
      t += 0.1;
    }
    if (bis) g.end('quit');
    ok(!g.automat && !g.markt.run, `${wann}: Die Szene hängt`);
    const weg = vorher - (g.breakdown['Mitleidskäufe'] || 0);
    ok(['wahl', 'rede'].includes(bis) ? weg === 0 : weg >= 2, `${wann}: gebucht ${weg} €`);
    // der nächste Stream beginnt ohne sie
    g.start({ upgrades: {}, best: {}, wallet: 0 });
    ok(!g.automat && !g.markt.done.has(sec), `${wann}: Der nächste Stream beginnt mitten in der Szene`);
  }
  // Wer das Menü schon kennt, dem erklärt es das Studio nicht noch einmal. Dann bittet Mini Adam den Chat um seine Meinung,
  // jedes zweite Mal, und zwar bevor er am Stand etwas sagt. (Code-Audit 11, R84, 2.1.2027: In keinem Prüfstand kam er dazu,
  // weil in der Warteschlange noch OMIs Akku-Warnung stand.)
  for (const dran of [true, false]) {
    mitStimme(({ spricht, takt }) => {
      const S = makeStream({ seed: 1 });
      const g = S.game;
      const saetze = spricht(g);
      const schritt = () => { S.step(S.DT); takt(); };
      while (g.t < 20 || g.speech.busy || g.speech.queue.length) schritt();
      g.world.town = (s) => (s === sec ? { plan } : null);
      g.world.hold = () => {};
      g.money = 60;
      g.save.kenntKaufmenue = true;
      g.markt.wahl.fragen = dran;
      Object.assign(g.player, { x: 9, s: (b.s0 + b.s1) / 2, speed: 0 });
      const ab = saetze.length;
      const run = g.markt.start({ sec, b });
      const { frage } = run.wahl;
      let rede = null;
      for (let t = 0; g.automat && t < 60; t += S.DT) {
        if (run.phase === 'wahl' && run.wahl.fertig && !run.what) nimmtWunsch(g);
        if (run.phase === 'rede') rede ??= g.t;
        schritt();
      }
      const [erster, zweiter] = saetze.slice(ab);
      if (dran) ok(frage && erster.text === frage && erster.voice === 'adam' && erster.ganz && erster.bis <= rede && zweiter.von >= rede, `Mini Adam fragt den Chat nicht, was er kaufen soll: „${erster.text}“`);
      else ok(!frage && erster.von >= rede && !saetze.slice(ab).some((s) => s.text === KAUF_TEXT.menue), `Ohne Frage kommt am Menü trotzdem jemand zu Wort: „${erster.text}“`);
    });
  }
  // Der letzte Tipp zählt (Codex, 26.12.2026): Hat der Spieler schon während der Abstimmung etwas genommen, darf er bis zu ihrem
  // letzten Bild noch wechseln. Erst einmal zählen, in welchem Schritt es sich entscheidet, dann genau dort tippen
  const kaufe = (tipps) => {
    const S = makeStream({ seed: 2 });
    const g = S.game;
    S.step(20);
    g.world.town = (s) => (s === sec ? { plan } : null);
    g.world.hold = () => {};
    g.money = 60;
    Object.assign(g.player, { x: 9, s: (b.s0 + b.s1) / 2, speed: 0 });
    const run = g.markt.start({ sec, b });
    const { favorit, auswahl } = run.wahl;
    const anderes = (favorit + 1) % auswahl.length;
    const update = g.update.bind(g);
    let n = 0;
    let bild = null;
    g.update = (dt, ctl, kamera) => {
      // (die Bilder zählen ab dem Augenblick, in dem das Menü dasteht)
      if (!run.what && run.phase === 'wahl') {
        n++;
        bild = g.markt.tafel();
      }
      const tipp = run.what ? undefined : tipps[n];
      update(dt, tipp ? { ...ctl, kaufwahl: { ding: tipp === 'wunsch' ? favorit : anderes } } : ctl, kamera);
    };
    for (let i = 0; i < 60 / S.DT && !run.what && g.automat; i++) S.step(S.DT);
    return { n, bild, lief: g.automat === run, gebucht: g.breakdown['Mitleidskäufe'] || 0, was: run.what, gegen: run.gegen, wunsch: auswahl[favorit], anderes: auswahl[anderes] };
  };
  const ohne = kaufe({ 1: 'wunsch' });
  ok(ohne.was === ohne.wunsch && !ohne.gegen && ohne.bild?.fest, `ohne letzten Tipp: ${ohne.was?.t}`);
  for (const frueher of [0, 1]) {
    const mit = kaufe({ 1: 'wunsch', [ohne.n - frueher]: 'anderes' });
    ok(mit.was === mit.anderes && mit.gegen, `${frueher ? 'Ein Bild früher, als' : 'Im letzten Bild, bevor'} der Chat abgestimmt hat, auf „${mit.anderes.t}“ getippt, gekauft ${mit.was?.t}`);
  }
  // Ohne Tipp läuft auch im echten Spiel die Bedenkzeit ab, Mini Adam kauft nichts und parkt wieder aus. Ein Tipp gilt bis zum
  // letzten Bild, in dem das Menü dasteht
  const nie = kaufe({});
  ok(!nie.was && !nie.lief && !nie.gebucht && nie.bild?.favorit !== null && nie.bild?.zeiger === null && nie.bild?.rest < 0.1, `Ohne Tipp gekauft: ${nie.was?.t} für ${nie.gebucht} € (${JSON.stringify([nie.lief, nie.bild?.zeiger, nie.bild?.rest])})`);
  for (const frueher of [0, 5]) {
    const spaet = kaufe({ [nie.n - frueher]: 'wunsch' });
    ok(spaet.was === spaet.wunsch && spaet.n === nie.n - frueher, `${frueher} Bilder vor Ablauf der Bedenkzeit getippt, gekauft: ${spaet.was?.t}`);
  }
}

// --- 6. Das Bild: Kameras, Mini Adam und sein Einkauf -----------------------------------------------------------------------
{
  const { Matrix4 } = await import('three');
  const { mkRun, mkTick, wagenSchwenk, MK_WAGEN } = await import('../src/scenes/marktkauf.js');
  const { stellung, stelleAuf } = await import('../src/world/kit/leben.js');
  const { GELENK } = await import('../src/world/kit/figur.js');
  const HA = await import('../src/world/kit/haltung.js');
  const { leuteIn } = await import('./lib/figuren.mjs');
  for (const [sec, plan] of [...plaene].filter(([k]) => typeof k === 'object' && !ERLEBNIS_ORTE[places[k.place].key])) bilderAm(ok, sec, plan);
  // Flache Ware am rechten Ende liegt im Bild am tiefsten. Auf einem kurzen Handy lag die Mitte des Teekerzenhalters zu dicht
  // an der Tafel (Rüttel-Probe, 28.12.2026, Katowice: nur bei dieser Auslosung). Hier liegt sie immer rechts, das Los mischt nicht mit.
  {
    const { Kaufwahl } = await import('../src/game/kaufwahl.js');
    const { plane } = Kaufwahl.prototype;
    const { sec, plan } = plaene.get('Katowice');
    for (const flach of ['einen Teekerzenhalter', 'drei Würste', 'zehn Zimtsterne']) {
      const drei = ['einen kleinen Stern', 'ein hässliches Schild', flach].map((t) => einkaeufe.find((e) => e.t === t));
      Kaufwahl.prototype.plane = function (dinge, damals, ziehe, { preis, ding }) {
        return this.menue(drei, 1, '', this.abstimmung(drei, 1), preis, ding);
      };
      try {
        bilderAm(ok, sec, plan);
      } finally {
        Kaufwahl.prototype.plane = plane;
      }
    }
  }

  // Wer an der Hütte steht, mit den echten Menschen des Orts (je Hüttenart einer): Solange Mini Adam einkauft, sieht er ihn
  // an, nicht den Wagen, und winkt nicht. Danach geht es weiter wie vorher
  globalThis.window = { innerWidth: 1920, innerHeight: 1080 };
  let winkte = 0;
  for (const name of ['Innsbruck', 'Weimar', 'Bremen', 'Timmendorfer Strand']) {
    const O = leuteIn(city, name, { grad: 2, winter: 'winter' });
    const sec = abschnitt(places.find((q) => q.name === name), false);
    const { S, M, gruppe, bild } = beginne(ok, sec, O.plan, buchtOf(sec).s0 + 12, { leben: O.gruppe });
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
    entschieden(M);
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

  // Zu jedem Einkauf ein Mitbringsel, Bild für Bild
  const { sec, plan } = plaene.get('Weimar');
  for (const was of einkaeufe) bildFuerBild(ok, sec, plan, was, MARKT_SZENE[was.t].ding);
  // … und mehrere nebeneinander: Die eine bekommt er gereicht, die anderen bleiben liegen
  nachbarnBleiben(ok, 'Weimar', sec, plan, breiteste(einkaeufe, MARKT_SZENE));

  // Die Totale dreht sich zum Wagen, wenn er dann ins Bild passt, sonst nicht
  const grad = Math.PI / 180;
  const schwenk = (x, z) => wagenSchwenk(1.5, 6.4, -0.75, 0.6, 35 * grad, x, z) / grad;
  ok(schwenk(-10, -8) === 0 && schwenk(-10, 0) > 3 && schwenk(-10, 0) <= MK_WAGEN.grad && schwenk(-10, 6) === 0, `Schwenk zum Wagen: ${[-8, 0, 6].map((z) => schwenk(-10, z).toFixed(1))}`);
  console.log('Kameras in allen Orten und alle Mitbringsel geprüft');
}
// --- 7. Das Sprachstudio sagt den Markt an und lotst in die Lücke ---------------------------------------------------------
{
  const sek = (text) => estimateSpeech(text, VOICES.sprachstudio.rate);
  // Auch eine um 35 % längere Lesung samt Satzpause soll drei Sekunden zum Reagieren lassen.
  const restzeit = (text, bis) => bis - 1.35 * Math.max(sek(text), sek(aussprache(text))) - SATZ_PAUSE;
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
  for (const text of ['Parklücke am Weihnachtsmarkt!', 'Weihnachtsmarkt! Parklücke!']) SAETZE.set(text, { was: 'vorn' });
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
    let tresen = null;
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
        if (g.automat?.phase === 'wahl') tresen ??= g.t;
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
    // Am Tresen erklärt es noch das Menü (tools/kaufwahl-test.mjs), das zählt hier nicht zu den Ansagen
    const menue = S.log.studio.filter((z) => z.text === KAUF_TEXT.menue);
    ok(menue.length <= 1 && menue.every((z) => tresen !== null && z.ab >= tresen - 0.06 && z.ab < tresen + 1), `${key}: Das Menü erklärt es bei ${menue.map((z) => z.ab.toFixed(1))} s, am Tresen steht Mini Adam ab ${tresen?.toFixed(1)} s`);
    return { b, S, szene, steht, drueckt, geraet, ruhig: !!MARKT_ORTE[key].ruhig, saetze: S.log.studio.filter((z) => !menue.includes(z)).map((z) => ({ ...z, ...SAETZE.get(z.text) })) };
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
      if (vorn.v * 3.6 >= PARK.kmh) {
        const rest = restzeit(vorn.text, (b.s0 - vorn.s) / vorn.v);
        ok(rest >= 3, `${wo}: Nach „${vorn.text}“ bleiben nur ${rest.toFixed(2)} s bis zur Lücke`);
      }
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
  for (const key of kaufOrte) {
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
  for (const key of kaufOrte) {
    for (const geraet of Object.keys(GERAETE)) {
      const T = tour(key, 40, { parkt: true, drueckt: 40, dauer: 110, geraet, fremd: [[90, Array(4).fill(FREMD).join(' ')]] });
      const wo = `${key}, jemand redet, bis der Wagen steht (${geraet})`;
      passt(wo, T);
      ok(hoert(T) === 'vorn,steht' && T.szene > T.saetze[1].ab, `${wo}: ${T.saetze.map((z) => z.text)}`);
    }
  }
  // Es plaudert nicht vor der Lücke: Sonst wäre es noch mitten im Satz, wenn er wissen will, wo er anhalten soll
  for (const key of kaufOrte) {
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
  const spaet = tour('Weimar', 130, { fremd: [[445, FREMD]] });
  passt('Weimar mit 130 km/h nach der Durchsage', spaet);
  ok(hoert(spaet) === 'vorn', 'Weimar: Kurzansage fehlt');
  const nie = [...SAETZE.keys()].filter((text) => !gehoert.has(text));
  ok(!nie.length, `nie zu hören: ${nie}`);
  // Bis das Studio sprechen darf, kann sich die Zeit bis zur Lücke in beide Richtungen ändern.
  for (const key of Object.keys(ERLEBNIS_ORTE)) {
    const ort = abschnitt(places.find((p) => p.key === key), false);
    const plan = townPlan(city, ort, '');
    const { g, trip } = spiel([ort], () => plan, { money: 3000, seed: 1, speech: new Speech() });
    const m = g.markt;
    const ziel = buchtOf(ort).s0;
    let auftrag;
    g.studio.hinweis = (text, opts) => {
      auftrag = { text, ...opts };
      return 1;
    };
    g.player.speed = 10;
    trip.s = ziel - 200;
    m.ansage();
    const lang = auftrag.text;
    ok(auftrag.wortlaut() === lang, `${key}: Der ursprüngliche Satz passt noch`);
    trip.s = ziel - 65;
    const kurz = auftrag.wortlaut();
    ok(kurz && /Parklücke/.test(kurz) && !/undefined|[{}]/.test(kurz) && restzeit(kurz, 6.5) >= 3, `${key}: Unpassende Kurzansage „${kurz}“`);
    if (key === 'Chicago') ok(kurz === 'Parklücke bei Ed Debbie’s!', 'Die kurze Ansage muss das Lokal in Chicago nennen');
    trip.s = ziel - 59;
    ok(auftrag.wortlaut() === null, `${key}: Weniger als sechs Sekunden bis zur Lücke`);
    auftrag.weg();
    ok(!m.wartet && !m.gesprochen.has(ort) && m.frisch(kurz), `${key}: Ungesagter Satz gesperrt`);
    trip.s = ziel - 65;
    m.ansage();
    g.player.speed = 2;
    ok(auftrag.text === kurz && auftrag.wortlaut() === lang, `${key}: Nach dem Bremsen passt der volle Satz wieder`);
    auftrag.weg();
    g.player.speed = 10;
    for (const s of [kurz, 'Rechts ist eine Parklücke frei!', 'Parklücke rechts!']) m.zuletzt.set(s, g.t);
    auftrag = null;
    m.ansage();
    ok(!auftrag, `${key}: Alle passenden kurzen Sätze sind gesperrt`);
    g.t += ANSAGE.sperre;
    m.ansage();
    ok(auftrag?.wortlaut() === kurz, `${key}: Die Kurzfassung müsste wieder frei sein`);
    auftrag?.los(kurz);
    ok(m.gesprochen.has(ort) && !m.frisch(kurz) && m.frisch(lang), `${key}: Nur die gesprochene Fassung sperren`);
  }
  // Auf der linken Spur kann er nicht einparken: Dort sagt es nur, was es gibt. Ebenso, wenn nach der Ansage etwas
  // dazwischenkommt oder er schon weiß, wie es geht. Dann hält es auch die anderen nicht länger auf
  for (const [name, o] of [
    ['auf der linken Spur', { lage: (g) => (g.player.x = 7) }], ['alles ausgegeben', { dann: (g) => (g.money = 0) }], ['ein Halt', { dann: (g) => (g.halt = {}) }], ['ein Funkloch', { dann: (g) => (g.funkloch = 5) }],
    ['in diesem Stream schon erklärt', { lage: (g) => (g.markt.gelotst = true) }], ['schon einmal eingeparkt', { lage: (g) => (g.save.kannEinparken = true) }],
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
    nimmtWunsch(A.g);
    A.step(55, (g) => lauf(g.t));
    ok(!A.log.studio.some((z) => z.text !== KAUF_TEXT.menue) && !A.g.markt.wartet && !A.g.markt.run, 'nach Tastendruck noch eine Ansage zur freien Lücke');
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
    ['am Automaten', { lage: (g) => (g.kaugummi.run = {}) }], ['in der Folge', { lage: (g) => (g.tv = {}) }], ['schon eingekauft', { lage: (g) => g.markt.done.add(plaene.get('Fulda').sec) }],
  ]) {
    const T = tour('Fulda', 30, o);
    ok(!T.saetze.length, `${name}: ${T.saetze.map((z) => z.text)}`);
  }
  // Kein Satz kommt zu oft: Lauter Märkte im Abstand von 1500 m, und nach fünf verschiedenen Ansagen schweigt das Studio, bis
  // die erste wieder frisch ist. Wer an jedem langsam wird, hört nur am ersten, wie man einparkt, und wer es einmal getan hat, auch
  // im nächsten Stream nicht mehr (der Eigentümer, 27.12.2026: „Das Sprachstudio muss nicht jedes Mal den Mitleidskauf erklären“)
  for (const [kmh, rein, kann] of [[50, 0], [30, 1], [30, 0, true]]) {
    mitUhr(({ lauf }) => {
      const viele = ['Bochum', 'Essen', 'Köln', 'Fulda', 'Weimar', 'Kiel', 'Bremen', 'Leipzig', 'Hannover', 'Hamburg'].map((key, i) => {
        const { sec, plan } = plaene.get(key);
        const ab = i * 1500 - sec.spotS;
        return { ...sec, s0: sec.s0 + ab, s1: sec.s1 + ab, spotS: i * 1500, plan };
      });
      const speech = new Speech();
      const S = spiel(viele, (sec) => sec.plan, { speech });
      if (kann) {
        const vorher = spiel(viele, (sec) => sec.plan);
        vorher.trip.s = buchtOf(viele[0]).s0 + 1;
        vorher.step(0.1);
        ok(druck(vorher) === 'einparken', 'im Stream davor nicht eingeparkt');
        S.g.save = vorher.g.save;
      }
      S.trip.s = -700;
      S.g.player.speed = kmh / 3.6;
      S.step((viele.length * 1500) / S.g.player.speed, (g) => {
        lauf(g.t);
        S.trip.s += g.player.speed * 0.05;
      });
      speech.stopAll();
      const alle = S.log.studio;
      const L = alle.filter((z) => SAETZE.get(z.text).was === 'vorn');
      ok(alle.length - L.length === rein && alle.every((z) => ['vorn', 'rein'].includes(SAETZE.get(z.text).was)), `lauter Märkte mit ${kmh} km/h${kann ? ', schon einmal eingeparkt' : ''}: ${alle.map((z) => z.text)}`);
      const zuFrueh = L.filter((z, i) => L.slice(0, i).some((q) => q.text === z.text && z.ab - q.ab < ANSAGE.sperre));
      const n = MARKT_STUDIO.vorn.length;
      ok(!zuFrueh.length && new Set(L.slice(0, n).map((z) => z.text)).size === n && L.length > n, `lauter Märkte mit ${kmh} km/h: ${L.map((z) => `${z.ab.toFixed(0)} s ${z.text}`)}`);
    });
  }
  console.log(`Sprachstudio: Die Ansage endet frühestens ${knapp.toFixed(1)} s vor der Lücke, die Taste ist spätestens ${rechtzeitig.toFixed(1)} s vor dem Stillstand gesagt`);
}

console.log(`${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
