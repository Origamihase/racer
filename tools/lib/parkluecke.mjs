// Werkzeug für die Prüfstände des Mitleidskaufs an der Parklücke: tools/marktkauf-test.mjs (am Weihnachtsmarkt) und
// tools/platzladen-test.mjs (im Laden). Ein Spiel nur für den Einkauf (spiel), die Fahrt in die Lücke und wieder hinaus
// (rangiert), ein ganzer Einkauf mit der echten Sprachausgabe (einkauf) und das Bild der Szene: was jede Kamera sieht
// (bilderAm) und was Mini Adam dabei in den Händen hat (bildFuerBild). ok(bedingung, meldung) kommt vom Prüfstand.
import { readFileSync } from 'node:fs';
import { installDom } from './fakedom.mjs';

installDom();
const { W } = await import('../../src/curve.js');
const { createCityKit } = await import('../../src/world/kit/city.js');
const { places, townLen } = await import('../../src/map/graph.js');
const { buchtOf, limitsFor } = await import('../../src/world/xxl/plan.js');
const { BUCHT, buchtTiefe } = await import('../../src/world/xxl/marktbucht.js');
const { STREET, aabb, segHitsBox, fanSpot } = await import('../../src/world/kit/layout.js');
const { Marktkauf, AUSPACKEN, KAUF, KAUF_TEXT, PARK, doppelt } = await import('../../src/game/marktkauf.js');
const { Studio } = await import('../../src/game/studio.js');
const { StreamGags, MARKT } = await import('../../src/game/gags.js');
const { LAEDEN, SCAMTUETE, SCAM_DANACH, SCAM_DAVOR } = await import('../../src/data-funde.js');
const { LADEN_SZENE } = await import('../../src/data-platzladen.js');
const { MARKT_SZENE } = await import('../../src/data-weihnachtsmarkt.js');
const { VOICES } = await import('../../src/data.js');
const { estimateSpeech, Speech } = await import('../../src/speech.js');
const { ausfuehren, aktion } = await import('../../src/game/aktion.js');
const { WAHL, waehle } = await import('../../src/game/kaufwahl.js');
const { tafelFrei, tafelMasse } = await import('../../src/ui/sicht.js');
const { PROFILES } = await import('../../src/game/trip.js');
const { PerspectiveCamera, Group, Vector3, Matrix4, Box3 } = await import('three');
const { setSceneContext } = await import('../../src/scenes/context.js');
const { DROHNE, setFov } = await import('../../src/main/kameras.js');
const { parkZiel } = await import('../../src/world/xxl/parkfahrt.js');
const { MK_STAND, mkRun, mkBegin, mkPlace, mkTick } = await import('../../src/scenes/marktkauf.js');
const { haltVon } = await import('../../src/models/mitbringsel.js');
const { EYE_C, EYE_R, HEAD_C, STACHE_C } = await import('../../src/models/adamSculpt.js');
const { flaechen } = await import('./ebenen.mjs');
const { strahl } = await import('./stehwagen.mjs');
/** Wie breit jedes Mitbringsel ist (tools/mitbringsel-bilder.mjs): MASS[ding][1], in Millimetern. */
const MASS = JSON.parse(readFileSync(new URL('./mitbringsel-mass.json', import.meta.url), 'utf8'));

export const city = createCityKit(W);
/** Die Ortsdurchfahrt durch den Ort p (places[…]), oder der Ort als Startort: Der Wagen steht mitten darin. */
export const abschnitt = (p, start) => {
  const len = townLen(p.pop);
  return start ? { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(len, 500), start: true, spotS: 0 } : { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
};
/**
 * Ein Spiel nur für den Einkauf, mit der Fahrt durch die Abschnitte secs; plan(sec): der Ort. Mit Stimme (speech) auch das
 * Sprachstudio.
 */
export function spiel(secs, plan, { money = 100, wallet = 0, target = -1, speech = null, seed = 7 } = {}) {
  const wartet = [];
  const log = { toast: [], chat: [], adam: [], welt: [], geld: [], muenzen: 0, zahlungen: 0, klicks: 0, laune: [], weg: [], studio: [] };
  const trip = { s: secs[0].s0, target, cur: { sections: secs }, get section() { return secs.find((c) => trip.s >= c.s0 && trip.s < c.s1) ?? secs[secs.length - 1]; } };
  const g = {
    t: 0, running: true, over: null, money, save: { wallet }, breakdown: {}, tv: null, charging: null, halt: null, funkloch: 0, viewers: 1000, voiceUntil: 0,
    navi: { target: null, stopping: null }, eco: { cheer: (k) => log.laune.push(k) }, zufrieden: { enttaeuscht: () => log.laune.push('enttaeuscht') }, audio: { coin: () => log.muenzen++, kasse: () => log.zahlungen++, pling() {}, click: () => log.klicks++ }, fits: () => true, speech,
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
  /** dauerS Sekunden weiter, in Schritten von takt (je Bild: bild(g)). */
  const step = (dauerS, bild = null, takt = 0.05) => {
    for (let t = 0; t < dauerS - 1e-9; t += takt) {
      g.t += takt;
      for (const w of wartet.filter((q) => q.t <= g.t)) {
        wartet.splice(wartet.indexOf(w), 1);
        w.f();
      }
      g.gags.updateMitleid(takt);
      g.markt.update(takt);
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
export const parkend = (sec, plan) => plan.items.filter((it) => city.info(it.name).kind === 'car' && it.x > STREET.curbR).map((it) => aabb(it.fp)).map(([x0, x1, z0, z1]) => [x0, x1, sec.s0 - z1, sec.s0 - z0]);
/** Drückt die Aktionstaste: Sie bekommt nur das Angebot, das gerade auf dem Schirm steht. */
export function druck(S) {
  const art = aktion(S.g);
  ausfuehren(S.g, { aktion: art });
  return art;
}


/** Der Spieler nimmt im Menü, was der Chat will (gegen: etwas anderes), sobald der abgestimmt hat, oder das Einzige, was es gibt. */
export function nimm(g, gegen = false) {
  const w = g.markt.run?.wahl;
  if (w) waehle(w, { ding: gegen ? (w.favorit + 1) % w.auswahl.length : w.favorit ?? 0 });
}

/** Im Menü des Einkaufs M ist es jetzt entschieden: Der Spieler nimmt, was er markiert hat, sonst den Wunsch des Chats. */
export function entschieden(M) {
  if (M.run.what) return;
  if (M.run.wahl.zeiger === null) nimm(M.g);
  M.entscheide();
}

/** Der Wagen steht in sec bei s auf x, das Spiel (o: siehe spiel) hat noch nicht begonnen. */
export function neben(sec, plan, s, x, o) {
  const S = spiel([sec], () => plan, o);
  S.trip.s = s;
  S.g.player.x = x;
  return S;
}

/** Wo neben der Lücke b er anhalten kann: vorn, in der Mitte und hinten, links und rechts in seiner Spur ([s, x]). */
export const HALTE = (b) => [[b.s0, PARK.links], [b.s0, PARK.rechts], [(b.s0 + b.s1) / 2, 9], [b.s1, PARK.links], [b.s1, PARK.rechts]];

/**
 * Was der Drohne den geparkten Wagen verdeckt (Namen): was im Ort so hoch ist wie ihr Blick und zwischen ihr und dem Dach
 * oder den Rückleuchten steht. (Code-Audit 12, 29.12.2026: In Gifhorn, Siegen und Hagen parkt vor der Lücke kein Auto. Dort stand das
 * Parkschild 80 cm vor der Drohne, das P in ihrer Augenhöhe: Beim Ein- und Ausparken war nichts als ein blaues Feld zu sehen)
 */
export function vorDrohne(sec, plan) {
  const u = parkZiel(buchtOf(sec)) - sec.s0;
  const auge = [BUCHT.x, DROHNE.hinter - u];
  const ziele = [[0, -0.5], [-0.8, -2.2], [0.8, -2.2]];
  return plan.items
    .filter((it) => it.fp.h > DROHNE.y - 0.5 && Math.hypot(it.x - auge[0], it.z - auge[1]) < 14 && ziele.some(([dx, du]) => segHitsBox(auge[0], auge[1], BUCHT.x + dx, -(u + du), it.fp.thin ?? it.fp, 0.05)))
    .map((it) => it.name);
}

/**
 * Der Wagen parkt von jedem Halt aus lagen (HALTE) ein und wieder aus: Die ganze Karosserie, auch die beim Rückwärtsfahren
 * ausschwenkenden Ecken, bleibt weg vom Bordstein, von der Mittellinie und von den parkenden Autos. enge ({ hinein, hinaus })
 * merkt sich, wie nah er denen dabei höchstens kommt.
 */
export function rangiert(ok, wo, sec, plan, lagen, enge) {
  const b = buchtOf(sec);
  const autos = parkend(sec, plan);
  for (const [s, x] of lagen) {
    const T = neben(sec, plan, s, x);
    T.step(0.1);
    const p = T.g.player;
    druck(T);
    nimm(T.g);
    let bord = Infinity;
    let spiegel = Infinity;
    let links = Infinity;
    const gang = new Set();
    const lenkrad = { hinein: [0, 0], hinaus: [0, 0] };
    let steht = false;
    // (das Auspacken der Scambetrugstüte dauert mit, der Besuch bei Ed Debbie’s über eine Minute)
    T.step(T.g.markt.run?.besuch ? 150 : 75, (g) => {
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

/** f läuft mit einer Uhr, die nur uhr.lauf(t) weiterstellt (Zeitgeber und performance.now, wie speech.js sie liest). */
export function mitUhr(f) {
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
/** Lässt sich der gesprochene Satz text vorlesen (Buchstaben und kleine Zahlen), und passt er in zwei Zeilen Untertitel? */
export const vorlesbar = (text) => text.length >= 3 && text.length <= 80 && !/["€%&/()„“»«]|\p{Extended_Pictographic}/u.test(text) && /[.?!…]$/.test(text);
/**
 * Sätze, die nach der Wahl nicht mehr passen: Da liegt die Ware ausgesucht vor ihm. [was der Satz tut, Muster, Gegenbeispiele].
 * Die Gegenbeispiele standen bis zum 29.12.2026 im Spiel oder in den Streams, aus denen die Gespräche sind.
 */
const NACH_DER_WAHL = [
  ['sucht noch', /(?<!\p{L})(such(e|en|t|st)?|gesucht|gefunden|im Lager|wo (ist|sind|finde|gibt))(?!\p{L})|gesehen\?/iu, [
    'Ich suche den Elch.', 'Hat jemand den Elch gesehen?', 'Ich habe den Elch gefunden, das macht mich sehr froh.', 'Ich such ein progressives Geschenk.', 'Ich guck noch mal im Lager.', 'Wo sind denn hier die Kekse?',
  ]],
  ['fragt, ob es das gibt', /(?<!\p{L})(haben Sie|habt ihr|hast du|verfügen Sie|gibt es|gibt’s|führen Sie|verkaufen Sie|verkauft ihr)(?!\p{L}|.*(Batterien|Serviette|Tüte))/iu, [
    'Haben Sie Bananensaft?', 'Habt ihr Melonen?', 'Verfügen Sie über sogenannte Ladenhüter?', 'Haben Sie so eine Banane einfach mit Schokoüberzug?', 'Gibt es das auch ohne Brot?',
  ]],
  ['überlegt noch', /(?<!\p{L})(vielleicht (käuflich|nehme|kaufe)|entscheiden|überlege|überlegen|irgendwas|irgendetwas|irgendein(e[nmrs]?)?|(der|die|das) (günstigste|billigste|leckerste)n?)(?!\p{L})|^(was|welche[nrs]?) (sind|soll|würde|empfehl)/iu, [
    'Da weiß ich gar nicht, wo ich mich entscheiden soll.', 'Also irgendwas muss ich doch jetzt kaufen.', 'Ist das der günstigste?', 'Oh, die würde ich vielleicht käuflich erwerben.', 'Was sind die leckersten Kekse, die Sie haben?', 'Was soll ich nehmen?',
  ]],
];
/** Was an dem Satz text nicht passt, wenn die Ware schon ausgesucht auf dem Tresen liegt (sonst undefined). */
const nachDerWahl = (text) => NACH_DER_WAHL.find(([, muster]) => muster.test(text))?.[0];
/** Preise, wie sie jemand am Stand sagt: „Fünfzehn.“, „Zwei Euro.“, „Vier fünfzig.“ (in Euro, sonst undefined). */
const ZAHLEN = ['null', 'ein(?:en)?', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn'];
const wert = (wort) => (/^zwanzig$/i.test(wort) ? 20 : ZAHLEN.findIndex((z) => new RegExp(`^${z}$`, 'i').test(wort)));
function gesagterPreis(text) {
  const [, ganz, halb] = text.match(/(?:^|\s)(\p{L}+)(?: Euro| (fünfzig))\b/u) ?? text.match(/^(\p{L}+)\.$/u) ?? [];
  const w = ganz ? wert(/^eins$/i.test(ganz) ? 'ein' : ganz) : -1;
  return w < 0 ? undefined : w + (halb ? 0.5 : 0);
}
/** Prüft die Muster oben an ihren Gegenbeispielen, einmal je Prüfstand. */
export function musterTaugen(ok) {
  for (const [was, , gegen] of NACH_DER_WAHL) for (const text of gegen) ok(nachDerWahl(text), `„${text}“ ${was}, das fällt nicht auf`);
  for (const [text, soll] of [['Fünfzehn.', 15], ['Den kleinen? Drei Euro.', 3], ['Vier fünfzig.', 4.5], ['Eins fünfzig.', 1.5], ['Einen Euro. Brauchst du eine Tüte?', 1], ['Ganz genau.', undefined], ['Genau.', undefined]]) ok(gesagterPreis(text) === soll, `„${text}“ nennt ${gesagterPreis(text)} € statt ${soll}`);
}
/**
 * Die gesprochenen Sätze einer Szene (rede, dann dazu) zum Einkauf e: wer sie sagt, zu wem, ob man sie vorlesen kann, und ob sie
 * zu der Ware passen, die da schon ausgesucht vor ihm liegt.
 */
export function saetzeTaugen(ok, e, szene) {
  for (const [wer, text] of [...szene.rede, ['adam', szene.dazu]]) {
    const was = nachDerWahl(text);
    ok(!was, `„${e.t}“ liegt schon ausgesucht auf dem Tresen, und „${text}“ ${was}`);
    const preis = wer === 'stand' ? gesagterPreis(text) : undefined;
    ok(preis === undefined || preis === e.preis, `„${e.t}“ kostet ${e.preis} €, am Stand heißt es „${text}“`);
  }
  for (const [wer, text, zu] of [...szene.rede, ['adam', szene.dazu, 'chat']]) {
    ok(['adam', 'stand'].includes(wer) && VOICES[wer], `„${text}“ spricht ${wer}`);
    // in die Kamera spricht nur er, das gilt den Zuschauern, und die duzt er; gesiezt wird nur, wer am Stand steht
    ok(zu === undefined || (zu === 'chat' && wer === 'adam'), `„${text}“ sagt ${wer} zu ${zu}`);
    ok(!zu || !/\b(Sie|Ihnen|Ihre[mnrs]?)\b/.test(text), `„${e.t}“: Mini Adam siezt die Zuschauer: „${text}“`);
    ok(zu || !/\b(Chat|Partypeople)\b/.test(text), `„${e.t}“: „${text}“ gilt den Zuschauern, er sagt es aber zu den Leuten am Stand`);
    ok(vorlesbar(text), `„${text}“ lässt sich schlecht vorlesen`);
  }
}
/** Das sagt jemand anders, zehn Sekunden lang. */
export const FREMD = 'Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.';

/**
 * So kann ein Einkauf gesprochen werden: [Name, Tempo der Stimme gegenüber der Schätzung (null: gar keine Stimme), sie meldet
 * sich nie, was jemand anders davor noch sagt, so viele Sekunden dauert es am Stand höchstens].
 */
export const LAGEN = [
  ['geschätzte Stimme', null, false, null, 17.5],
  ['langsame Stimme', 1.35, false, null, 24],
  ['stumme Stimme', 1, true, null, 27],
  ['ein Satz spricht noch', null, false, FREMD, 23],
];

/**
 * Ein Einkauf in der Ortsdurchfahrt sec vom Druck auf die Taste bis zum Ausparken, mit der echten Sprachausgabe auf der Uhr
 * des Spiels: Mini Adam kauft e (EINKAEUFE) mit der Szene szene. inhalt: was in der Scambetrugstüte ist, dann darf es mehr
 * Sekunden länger dauern. lage: eine aus LAGEN. Gibt zurück, wie lange es am Stand dauert, wenn alle wie geschätzt sprechen.
 */
export function einkauf(ok, [lage, tempo, stumm, vorher, bisS], { e, szene, sec, plan, inhalt = null, mehr = 0 }) {
  const wo = `„${e.t}“${inhalt ? ` mit ${inhalt.t}` : ''}, ${lage}`;
  const [wer, [billig, teuer]] = LAEDEN[e.laden];
  const verkauft = e.laden === MARKT ? 'Am Stand' : wer[0].toUpperCase() + wer.slice(1);
  const b = buchtOf(sec);
  let dauer = null;
  mitUhr(({ lauf, stimme }) => {
    if (tempo) stimme(tempo, stumm);
    const speech = new Speech();
    const S = spiel([sec], () => plan, { speech, money: 100 });
    const { g, log, trip } = S;
    trip.s = (b.s0 + b.s1) / 2 + 3;
    g.player.x = 9;
    // (dieser Einkauf ist dran)
    g.gags.fund.laden[e.laden] = () => e;
    if (inhalt) g.markt.tuete.drin = () => inhalt;
    const uhr = (q) => lauf(q.t);
    if (vorher) {
      speech.say(vorher, 'kassandra', {});
      S.step(0.2, uhr);
    }
    const reihe = [];
    let dunkel = null;
    let omi = null;
    let kauf = null;
    let offen = null; // wann die Scambetrugstüte aufging
    let ende = null;
    let schnittX = NaN;
    S.step(0.05, uhr);
    // (wie das Menü geht, sagt das Studio nur beim ersten Mal, danach fragt Mini Adam den Chat)
    g.markt.erklaert = !!tempo;
    druck(S);
    const { wahl } = g.markt.run;
    nimm(g);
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
      if (R?.offen) offen = R.offen;
      // mitten in der Szene will OMI etwas sagen: Das wartet
      if (R?.phase === 'gabe' && !omi) {
        omi = { von: null };
        speech.say('Navi-Ziel geändert.', 'board', { stale: Infinity, onStart: () => (omi.von = q.t) });
      }
      if (dunkel !== null && !R && ende === null) ende = q.t;
    });
    ok(reihe.join() === `einparken,aus,wahl,rede,gabe,zeigen,${inhalt ? 'auspacken,' : ''}ein,ausparken`, `${wo}: ${reihe}`);
    // Nur die Zeit am Stand, ohne die beiden auf volle Bilder gerundeten Fahrten.
    // Dazu kommt, bis der Chat abgestimmt hat und es entschieden ist.
    const abstimmung = beginn.rede - beginn.aus - KAUF.aus;
    ok(Math.abs(abstimmung - (KAUF.totale + WAHL.vorlauf + WAHL.takt * (wahl.stimmen.length - 1) + WAHL.ergebnis + WAHL.zeigt)) < 0.2, `${wo}: ${abstimmung.toFixed(1)} s am Menü`);
    const dauerS = beginn.ausparken - beginn.aus - abstimmung;
    if (!tempo && !vorher) dauer = dauerS;
    ok(dunkel - t0 < 0.8 && dauerS <= bisS + mehr + 1e-9 && dauerS >= 8, `${wo}: ${dauerS?.toFixed(1)} s`);
    // Untertitel: jeder Satz einmal, der Reihe nach, mit dem Namen, und keiner beginnt, bevor der davor gesagt ist
    const gefragt = log.adam[0]?.t < beginn.rede;
    if (gefragt) ok(tempo && wahl.frage && log.adam[0].text === wahl.frage && log.adam[0].t >= beginn.wahl, wo + ': Frage beim Aussuchen überlappt oder passt nicht');
    const erklaert = log.studio.filter((x) => x.text === KAUF_TEXT.menue);
    ok(erklaert.length === Number(wahl.stimmen.length > 0 && !tempo) && erklaert.every((x) => x.ab >= beginn.wahl && x.ab < beginn.rede), `${wo}: Das Studio erklärt das Menü ${erklaert.length} mal`);
    const soll = [...(gefragt ? [['adam', wahl.frage]] : []), ...szene.rede, ['adam', szene.dazu], ...(inhalt ? [['adam', inhalt.satz]] : [])];
    ok(log.adam.map((x) => x.text).join('|') === soll.map(([, t]) => t).join('|') && log.adam.every((x, i) => x.name === { adam: 'Mini Adam', stand: verkauft }[soll[i][0]]), `${wo}: ${log.adam.map((x) => `${x.name}: ${x.text}`)}`);
    ok(log.adam.every((x, i) => !i || x.t >= log.adam[i - 1].t + log.adam[i - 1].dur - 0.06), `${wo}: Zwei Untertitel überlappen sich`);
    ok(!omi || (omi.von !== null && omi.von >= ende - 0.06), `${wo}: OMI spricht in die Szene hinein (${omi?.von?.toFixed(1)} von ${ende?.toFixed(1)} s)`);
    // gebucht: einmal, der Preis von damals, in dem Augenblick, in dem das Geld auf dem Tresen liegt
    const [kaeufe, drin] = [/Mitleidskauf /, /Drin: /].map((was) => log.toast.filter((x) => x.key === 'mitleid' && was.test(x.text)));
    const preis = 100 - g.money;
    ok(kaeufe.length === 1 && log.muenzen === 0 && log.zahlungen === 1 && g.gags.mitleid.n === 1 && Math.abs(g.breakdown['Mitleidskäufe'] + preis) < 1e-9 && (e.preis ? Math.abs(preis - e.preis) < 1e-9 : preis >= billig && preis <= teuer), `${wo}: ${kaeufe.length} Käufe, ${preis} € (${e.preis ?? `${billig}–${teuer}`})`);
    const davor = szene.rede.length + Number(gefragt);
    ok(kauf > log.adam[davor - 1].t + 0.5 && kauf < log.adam[davor].t, `${wo}: gebucht bei ${kauf?.toFixed(1)} s`);
    const zeile = log.chat.find((x) => x.text === (szene.c ?? e.c));
    ok(zeile && zeile.t > kauf + 1 && zeile.t < ende + 2 && log.chat.every((x) => x.t < ende + 3), `${wo}: Der Chat schreibt ${zeile ? `${(zeile.t - kauf).toFixed(1)} s nach dem Kauf` : 'nichts zum Kauf'}`);
    // Die Scambetrugstüte: Erst ruft der Chat, sie soll aufgehen. Dann springt sie auf, der Rand nennt, was drin war, Mini Adam
    // sagt etwas dazu, und danach schreibt auch der Chat etwas zu genau diesem Ding, nicht vorher
    const sagt = (liste) => log.chat.filter((x) => liste.some((q) => q.t === x.text || q.c === x.text)).map((x) => x.t);
    const [ruft, staunt] = [sagt(SCAM_DAVOR), sagt([...SCAMTUETE, ...SCAM_DANACH])];
    if (inhalt) {
      const satz = log.adam.at(-1);
      ok(drin.length === 1 && drin[0].text === `🛍️ Drin: ${inhalt.t}` && Math.abs(drin[0].t - offen) < 0.06 && offen >= beginn.auspacken + AUSPACKEN.wackelt - 0.06 && satz.t > offen && satz.t < offen + KAUF.stumm + 1, `${wo}: Am Rand steht ${drin.map((x) => x.text)}, offen ist sie nach ${(offen - beginn.auspacken).toFixed(1)} s`);
      ok(ruft.length === AUSPACKEN.rufe.length && ruft.every((t) => t > beginn.zeigen && t < offen), `${wo}: Vor dem Auspacken ruft der Chat ${ruft.map((t) => (t - offen).toFixed(1))} s danach`);
      ok(staunt.length === AUSPACKEN.staunt.length && staunt.every((t) => t > offen + 0.8 && t < ende) && log.chat.some((x) => x.t === staunt[0] && x.text === inhalt.c), `${wo}: Nach dem Auspacken schreibt der Chat ${log.chat.filter((x) => staunt.includes(x.t)).map((x) => `${(x.t - offen).toFixed(1)} s ${x.text}`)}`);
    } else ok(!drin.length && !ruft.length && !staunt.length, `${wo}: Es wird etwas ausgepackt`);
    ok(new Set(log.chat.map((x) => x.text)).size === log.chat.length && !log.chat.some((x) => doppelt(x.text, soll.map(([, t]) => t))), `${wo}: Der Chat wiederholt etwas: ${log.chat.map((x) => x.text)}`);
    // der Wagen: eingeparkt, gehalten, wieder frei; und er kauft hier nicht noch einmal
    ok(schnittX === BUCHT.x && log.welt.filter((x) => x[0] === 'hold').length === 1 && log.welt.filter((x) => x === 'release').length === 1 && log.welt.indexOf('sayHeld') === log.welt.length - 1, `${wo}: ${JSON.stringify(log.welt.map((x) => (Array.isArray(x) ? x[0] : x)))}, x = ${schnittX}`);
    ok(!log.toast.some((x) => x.key === 'marktkauf' && x.t > ende), `${wo}: Nach dem Einkauf lädt der Rand noch einmal ein`);
    speech.stopAll();
  });
  return dauer;
}


// --- Das Bild -----------------------------------------------------------------------------------------------------------
const camera = new PerspectiveCamera(60, 1, 0.05, 4000);
const wagen = { adam: { root: { visible: true } }, cabinLight: { userData: {}, target: { userData: {} } } };
const ton = [];
const kontext = {
  camera, setFov, view: 'cockpit', UP_AXIS: new Vector3(0, 1, 0), carMatrix: new Matrix4().makeTranslation(BUCHT.x, 0, 0), updateCarMatrix() {}, tesla: wagen,
  simT: 0, worldT: 0, drone: { init: true }, fxState: { fade: 0 }, audio: { kgAussteigen: () => ton.push('aus'), kgEinsteigen: () => ton.push('ein') }, cockpit: { placeCamera() {} }, placeDrone() {}, game: null, xxl: null,
};
setSceneContext(kontext);
const FENSTER = [['im Fenster', 1920, 1080], ['ab 1280', 1280, 720], ['ab 1366', 1366, 768], ['auf dem Handy', 390, 844], ['auf dem Handy quer', 844, 390]];
const RICHTUNGEN = Array.from({ length: 32 }, (_, i) => [Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16)]);
const AM_TRESEN = [...FENSTER, ['klein hochkant', 320, 568], ['kurz hochkant', 375, 553], ['kleines Tablet', 481, 553], ['langes Handy', 390, 920], ['Tablet', 768, 1024], ['hohes Tablet', 820, 1180], ['mittel hochkant', 375, 812], ['schmal hochkant', 320, 750], ['Notebook', 1600, 900]];
const BODEN = /^(pavement|plaza|lawn)/;
const v = new Vector3();
/** Wer an der ersten Hütte oder im Laden verkauft (plan.items). */
const wirtIn = (plan) => {
  const [h] = plan.markt.huetten;
  return plan.items.find((it) => /^(adventwirt|markt)_/.test(it.name) && Math.abs(it.x - h.x) < 1 && Math.abs(it.z - h.z) < 1);
};
/**
 * Beginnt die Szene in der Bucht von sec (Wagen bei s), mit dem Einkauf was (inhalt: in der Scambetrugstüte) und den Menschen
 * leben (kit/leben.js).
 */
export function beginne(ok, sec, plan, s, { was = null, inhalt = null, leben = null, auswahl = null } = {}) {
  const S = spiel([sec], () => plan);
  const M = S.g.markt;
  S.trip.s = s;
  S.g.player.x = 9;
  if (was) M.angebot = () => [was];
  if (Array.isArray(auswahl)) {
    // genau diese Waren, von links nach rechts
    M.angebot = () => auswahl;
    M.wahl.plane = (dinge, damals, ziehe, { preis, ding }) => M.wahl.menue(auswahl, 0, '', M.wahl.abstimmung(auswahl, 0), preis, ding);
  } else if (auswahl) {
    // Große Waren reichen bis ans Menü. Kleine liegen leicht zu eng nebeneinander.
    const [angebot, szenen] = [M.angebot.bind(M), M.laden(sec) === MARKT ? MARKT_SZENE : LADEN_SZENE];
    const breite = (e) => MASS[szenen[e.t].ding][1];
    const richtung = auswahl === 'breit' ? 1 : -1;
    M.angebot = (q) => angebot(q).sort((a, b) => richtung * (breite(b) - breite(a))).slice(0, 3);
    M.wahl.rnd = () => 0.1;
  }
  if (inhalt) M.tuete.drin = () => inhalt;
  S.step(0.1);
  druck(S);
  nimm(S.g);
  S.step(M.run.fahrt.ein);
  const gruppe = new Group();
  gruppe.position.z = S.trip.s - sec.s0;
  gruppe.updateMatrixWorld(true);
  // die Menschen des Orts (kit/leben.js): Zuerst jemand anders, dann, wer hier verkauft
  const w = wirtIn(plan);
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
}
/** Punkt p der Welt im Bild: x und y von −1 bis 1, hinter der Kamera null. */
const imBild = (p) => {
  v.copy(p).project(camera);
  return v.z < 1 ? [v.x, v.y] : null;
};
/** Die acht Ecken der Hülle von o (Welt), um seine eigenen Achsen gelegt. */
const eckenVon = (o) => {
  const box = new Box3();
  o.updateWorldMatrix(true, true);
  const heim = new Matrix4().copy(o.matrixWorld).invert();
  o.traverse((q) => {
    if (!q.geometry) return;
    if (!q.geometry.boundingBox) q.geometry.computeBoundingBox();
    box.union(q.geometry.boundingBox.clone().applyMatrix4(new Matrix4().multiplyMatrices(heim, q.matrixWorld)));
  });
  return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(o.matrixWorld));
};
/** Die Mitte seines Kopfs (Welt), h Meter über dem Hals. */
export const kopf = (h = 0.1) => mkRun.adam.head.localToWorld(new Vector3(0, h, 0));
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
/** Dreiecke der Hütte h und ihre Hüllen für die vielen Sichtlinien beim Aussuchen. */
function huetteVon(h) {
  if (!HUETTEN.has(h.name)) {
    const teile = flaechen(city.street.geo(h.name)).map(({ p }) => ({ p, box: new Box3().setFromPoints(p.map((q) => new Vector3(...q))) }));
    HUETTEN.set(h.name, teile);
  }
  return HUETTEN.get(h.name);
}
/** Grundfläche der Fangruppe, die bei p steht. */
const fanBox = (p) => {
  const [x0, x1, z0, z1] = city.fanExt();
  return { cx: p.x + (x0 + x1) / 2, cz: p.z + (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, ang: 0 };
};

/** Vorn und hinten in der Bucht von sec: Dort steht der Wagen, wenn die Szene beginnt. */
export const PLAETZE = (sec) => [buchtOf(sec).s0 + 7.6, buchtOf(sec).s1 - 9];

/**
 * Sieht jede Kamera der Szene, wen sie zeigen soll, im Fenster wie auf dem Handy, und steht niemand davor? Redet Mini Adam mit
 * den Zuschauern, schaut er in die Kamera, redet er mit den Leuten am Stand, sind beide im Bild und sehen sich an. plaetze:
 * wo der Wagen steht.
 */
export function bilderAm(ok, sec, plan, plaetze = PLAETZE(sec)) {
  const ort = places[sec.place].name + (sec.start ? ' (Startort)' : '');
  const huette = plan.markt.huetten[0];
  const wirt = wirtIn(plan);
  // (das Schild hängt über den Dächern)
  const steht = plan.items.filter((it) => it !== wirt && !BODEN.test(it.name) && !it.name.startsWith('xmasSchild') && !(it.x === huette.x && it.z === huette.z) && it.fp.h > STREET.top + 0.3);
  for (const s of plaetze) for (const auswahl of ['breit', 'schmal', null]) {
    const { S, M, gruppe, bild } = beginne(ok, sec, plan, s, { auswahl });
    const fall = auswahl ?? 'ausgelost';
    const zumWirt = new Vector3(wirt.x, STREET.top + 0.13 + 1.42, wirt.z).applyMatrix4(gruppe.matrixWorld);
    const verkauft = gruppe.leben.userData.leute[1];
    /** Steht zwischen der Kamera (auge, Ort) und p (Welt) etwas im Weg? */
    const davor = (auge, p) => {
      const z = p.clone().applyMatrix4(new Matrix4().copy(gruppe.matrixWorld).invert());
      const fans = gruppe.fans?.visible && segHitsBox(auge.x, auge.z, z.x, z.z, fanBox(gruppe.fans.position), 0.05) ? ['Fangruppe'] : [];
      return fans.concat(steht.filter((it) => it.fp.h > Math.min(auge.y, z.y) && segHitsBox(auge.x, auge.z, z.x, z.z, it.fp.thin ?? it.fp, 0.05)).map((it) => it.name));
    };
    const zeige = (name, treffer, fenster = FENSTER) => {
      for (const [wo, B, H] of fenster) {
        globalThis.window = { innerWidth: B, innerHeight: H };
        const { inside, auge } = bild();
        const im = steht.filter((it) => it.fp.h > auge.y && Math.hypot(it.x - auge.x, it.z - auge.z) < 0.45).map((it) => it.name);
        ok(!inside && !im.length && auge.y > STREET.top + 1, `${ort}, ${name}: Die Kamera steckt in ${im}`);
        treffer(wo, auge, H > B);
      }
    };
    S.step(KAUF.aus - 0.3);
    if (auswahl === 'breit') zeige('Totale', (wo, auge) => {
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
      // Nur Dreiecke, deren Hülle bis zur Sichtlinie reichen kann, brauchen den genauen Schnitt.
      const start = new Vector3(...von);
      const weg = new Box3().setFromPoints([start, start.clone().add(r)]).expandByScalar(1e-6);
      const nah = huetteVon(huette).filter((t) => weg.intersectsBox(t.box));
      return strahl(nah, von, r.clone().normalize().toArray()) < r.length();
    };
    {
      // Das Menü steht am Rand. Daneben, in der Mitte dessen, was es frei lässt: Mini Adams Augen und jede Ware zur Wahl, davor
      // und darin nichts von der Hütte, und er sieht dorthin, wo die markierte liegt
      const w = M.run.wahl;
      const imFreien = (wo, auge) => {
        const { innerWidth: B, innerHeight: H } = globalThis.window;
        const F = tafelFrei(B, H);
        const [x0, x1, y0, y1] = [(2 * F.left) / B - 1, (2 * F.right) / B - 1, 1 - (2 * F.bottom) / H, 1 - (2 * F.top) / H];
        const frei = (p, rand = 0) => p && p[0] > x0 - rand && p[0] < x1 + rand && p[1] > y0 - rand && p[1] < y1 + rand;
        const mitte = (o) => new Box3().setFromObject(o).getCenter(new Vector3());
        const orte = mkRun.auslage.map((q) => imBild(mitte(q.ding)));
        ok(gesicht().slice(0, 2).every((p) => frei(imBild(p))) && !davor(auge, kopf()).length && !gesicht().some((p) => ware(auge, p)), `${ort}, er sucht aus ${wo} (${fall}): Seine Augen liegen bei ${gesicht().slice(0, 2).map(imBild)}, frei ist ${[x0, x1, y0, y1].map((q) => q.toFixed(2))}, davor ${davor(auge, kopf())}`);
        // (links endet das Info-Feld über ihnen, rechts reicht das Menü bis dorthin; die Ecken liegen etwas außerhalb der Ware)
        const ecken = mkRun.auslage.map((q) => eckenVon(q.ding).map(imBild));
        const seiten = ecken.flat().map((p) => p[0]);
        const tafel = tafelMasse(B, H);
        // Auch am Ende der Kamerafahrt und beim Drehen der markierten Ware darf nichts ins Menü oder aus dem Bild ragen.
        // Bei schrägen Dingen (Schokobananen, Schild) reichen die Ecken der Hülle weiter. Nur dann jeden Punkt messen.
        const passt = (punkte) => {
          if (tafel.platz !== 'streifen') return punkte.every(([u, v]) => (1 + u) * B / 2 < tafel.left && v > -1);
          const radius = B <= 480 ? 22 : 27;
          const links = B <= 480 ? 12 : 18;
          const x = links + radius;
          const y = tafel.top - 8 - radius;
          if (!punkte.every(([, v]) => (1 - v) * H / 2 < tafel.top)) return false;
          // Pause ist rund. Trennt eine Tangente alle Punkte von ihr, bleiben auch die Dreiecke frei.
          return RICHTUNGEN.some(([dx, dy]) => punkte.every(([u, v]) => ((1 + u) * B / 2 - x) * dx + ((1 - v) * H / 2 - y) * dy > radius));
        };
        for (const [k, h] of ecken.entries()) {
          let sichtbar = passt(h);
          if (!sichtbar) {
            const punkt = new Vector3();
            const punkte = [];
            mkRun.auslage[k].ding.traverseVisible((teil) => {
              const pos = teil.geometry?.attributes.position;
              if (!pos) return;
              for (let j = 0; j < pos.count; j++) punkte.push(imBild(punkt.fromBufferAttribute(pos, j).applyMatrix4(teil.matrixWorld)));
            });
            sichtbar = passt(punkte);
          }
          ok(sichtbar, `${ort}, er sucht aus ${wo} (${fall}): „${w.dinge[k].name}“ ragt über den freien Rand`);
        }
        ok(orte.every((p) => frei(p, 0.06)) && Math.min(...seiten) > x0 - 0.15 && Math.max(...seiten) < x1 + 0.06 && orte.every((p, k) => !k || p[0] > orte[k - 1][0] + 0.05), `${ort}, er sucht aus ${wo} (${fall}): Die Waren (${w.dinge.map((d) => d.name)}) liegen bei ${orte.map((p) => p?.map((q) => q.toFixed(2)))}, von ${Math.min(...seiten).toFixed(2)} bis ${Math.max(...seiten).toFixed(2)}, frei ist ${[x0, x1, y0, y1].map((q) => q.toFixed(2))}`);
        const verdeckt = mkRun.auslage.findIndex((q) => ware(auge, mitte(q.ding)));
        ok(verdeckt < 0, `${ort}, er sucht aus ${wo} (${fall}): Vor „${w.dinge[verdeckt]?.name}“ liegt etwas von der Hütte`);
      };
      for (let k = 0; k < 40 && !M.tafel(); k++) S.step(0.05);
      ok(M.run.phase === 'wahl' && !M.run.what, `${ort}: Am Tresen kommt kein Menü (${M.run.phase})`);
      zeige('Das erste Bild mit Menü', imFreien, AM_TRESEN);
      ok(mkRun.auslage.length === w.dinge.length, `${ort}: Am Tresen liegen ${mkRun.auslage.length} von ${w.dinge.length} Waren`);
      const mitten = mkRun.auslage.map((a) => a.x - mkRun.sp * a.mx);
      ok(mitten.every((x, i) => !i || Math.abs(x - mitten[i - 1]) >= 0.2 - 1e-8), `${ort}: Die Waren liegen zu eng bei ${mitten}`);
      for (const [i, a] of mkRun.auslage.entries()) {
        Object.assign(w, { zeiger: i, fest: false });
        // Kurz vor den beiden Umkehrpunkten der Drehung, nach 1,15 und 2,6 s mit derselben Markierung.
        for (let k = 0; k < 53; k++) {
          S.step(0.05);
          if (k === 23) zeige('Die Auswahl', imFreien, AM_TRESEN);
          bild();
        }
        zeige('Die Auswahl am Ende', imFreien, AM_TRESEN);
        ok(vorbei(a.ding.getWorldPosition(new Vector3())) < 4, `${ort}, er sucht aus: Sein Blick geht ${vorbei(a.ding.getWorldPosition(new Vector3())).toFixed(0)}° an „${w.dinge[i].name}“ vorbei`);
        const huelle = new Box3().setFromObject(a.ding);
        ok(Math.abs(huelle.min.y - STREET.top - MK_STAND.tresen) < 0.004, `${ort}: „${w.dinge[i].name}“ steht ${(huelle.min.y - STREET.top - MK_STAND.tresen).toFixed(3)} m über dem Tresen`);
      }
      entschieden(M);
    }
    // Die übrigen Einstellungen wie bisher einmal pro Parkplatz mit der breitesten Auswahl.
    if (auswahl !== 'breit') {
      M.finish();
      mkTick();
      continue;
    }
    // Mini Adam spricht zu den Zuschauern: in die Kamera, sie steht zwischen ihm und den Leuten am Stand
    M.phase('rede');
    M.run.satz.los(9);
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
    // Karte, Statuslicht und Gesicht müssen beim Abbuchen auch hochkant im Bild bleiben.
    M.phase('gabe');
    S.step(KAUF.zahlt);
    zeige('Kartenzahlung', (wo) => {
      for (const o of [mkRun.karte, mkRun.licht]) {
        const pos = imBild(o.getWorldPosition(new Vector3()));
        ok(o.visible && pos && Math.max(...pos.map(Math.abs)) < 0.9, `${ort}, ${wo}: ${o === mkRun.licht ? 'Licht' : 'Karte'} bei ${pos}`);
      }
      const a = imBild(kopf());
      ok(a && Math.abs(a[0]) < 0.4 && Math.abs(a[1]) < 0.8, `${ort}, ${wo}: Kopf beim Zahlen bei ${a}`);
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


/**
 * Die ganze Szene, Bild für Bild: Das Mitbringsel ding zum Einkauf was liegt auf dem Tresen, bis es bezahlt ist und ihm
 * jemand reicht. Dann hält Mini Adam es in beiden Händen. inhalt (SCAMTUETE): Dann ist es die Scambetrugstüte. Bis sie aufspringt, ist nichts davon zu sehen, danach hält er
 * es in beiden Händen und mitten im Bild, und die leere Tüte liegt auf dem Boden.
 */
export function bildFuerBild(ok, sec, plan, was, ding, inhalt = null) {
  const wo = `„${was.t}“${inhalt ? ` mit „${inhalt.t}“` : ''}`;
  const { S, M, bild } = beginne(ok, sec, plan, buchtOf(sec).s0 + 12, { was, inhalt });
  const finger = mkRun.karte.getObjectByName('Kartengriff');
  ok(finger?.material === mkRun.adam.armR.userData.skin.material && finger.geometry.hasAttribute('plushFuzz'),
    wo + ' Griff und Arm brauchen dasselbe vorgewärmte Stoffmaterial');
  const stern = was.t === 'einen kleinen Stern';
  const griff = [];
  ton.length = 0;
  const gesehen = { karte: 0, bezahlt: 0, liegt: 0, ding: 0, aussen: 0, innen: 0, dunkel: false };
  let weg = 0;
  let davor = null; // wo das Mitbringsel im Bild davor war (Welt)
  /** So weit ist die Hand, die am weitesten weg ist, von der Mitte des Dings, das er zeigt. */
  const handWeg = (o) => {
    const mitte = o.getWorldPosition(new Vector3());
    return Math.max(...[mkRun.adam.armL, mkRun.adam.armR].map((arm) => arm.userData.hand.getWorldPosition(new Vector3()).distanceTo(mitte)));
  };
  /** Das Mitbringsel kommt nach dem Schnitt auf den Tresen, und genau das bekommt er nachher in die Hände. */
  let da = null;
  const kommt = () => {
    if (da) return void ok(!mkRun.ding || mkRun.ding === da, `${wo}: Das Mitbringsel wird in der Szene noch einmal gebaut`);
    da = mkRun.auslage[0].ding;
    ok(mkRun.auslage.length === 1, `${wo}: Auf dem Tresen liegen ${mkRun.auslage.length} Dinge`);
    if (stern) {
      // Drei Fotos des Besitzers: ein dicker Stern, nur vorn schwarzer Druck, kein Band.
      const gold = da.getObjectByName('glanz')?.geometry;
      const druck = da.getObjectByName('matt')?.geometry;
      gold?.computeBoundingBox();
      druck?.computeBoundingBox();
      const groesse = gold?.boundingBox.getSize(new Vector3());
      ok(groesse && groesse.z > 0.4 * groesse.x && groesse.z < 0.55 * groesse.x, 'Stressstern: Die beiden gewölbten Hälften fehlen');
      ok(druck && druck.boundingBox.min.z > 0.035 && druck.boundingBox.min.x < -0.04 && druck.boundingBox.max.x > 0.04, 'Stressstern: das Lächeln gehört auf die Vorderseite');
    }
  };
  let ausgepackt = 0;
  for (let i = 0; i < 1200 && M.run; i++) {
    S.step(0.05);
    mkTick();
    if (!M.run) break;
    const { inside } = bild();
    gesehen[inside ? 'innen' : 'aussen']++;
    ok(wagen.adam.root.visible === inside && mkRun.rahmen.visible === !inside, `„${was.t}“: Mini Adam ist zweimal oder gar nicht da`);
    if (inside) continue;
    kommt();
    // (gleich nach dem Schnitt, im Dunkeln, zeichnet die Grafikkarte alles einmal mit, damit es später nicht ruckelt)
    if (M.run.phase === 'aus' || M.run.phase === 'wahl') {
      const dunkel = M.run.phase === 'aus' && kontext.fxState.fade > 0.8;
      ok(da.visible && da.parent === mkRun.rahmen && !mkRun.ding, `${wo}: Vor der Wahl liegt es nicht auf dem Tresen`);
      ok(mkRun.karte.visible === dunkel && (!inhalt || mkRun.inhalt.visible === dunkel), `${wo}: Karte oder Inhalt bei ${kontext.fxState.fade.toFixed(2)} Dunkelheit ${mkRun.karte.visible ? 'da' : 'nicht da'}`);
      gesehen.dunkel = gesehen.dunkel || dunkel;
      continue;
    }
    gesehen.karte += mkRun.karte?.visible ? 1 : 0;
    if (M.run.phase === 'gabe') {
      const { karte, leser, licht, rahmen, adam } = mkRun;
      ok(leser?.visible && leser.parent === rahmen && karte?.parent === adam.armR.userData.hand && !mkRun.geld, `${wo}: Karte oder Gerät fehlt oder er gibt die Karte ab`);
      if (mkRun.ding.parent === adam.body) {
        // im Bogen über das Lesegerät, und nie durch den Tresen
        const [a, b] = [mkRun.ding, leser].map((o) => new Box3().setFromPoints(eckenVon(o).map((v) => leser.worldToLocal(v))));
        const drueber = a.max.x > b.min.x && a.min.x < b.max.x && a.max.z > b.min.z && a.min.z < b.max.z;
        ok(a.min.y > (drueber ? 0.052 : -0.002) && !karte.visible, `${wo}: Ware ${drueber ? 'über dem Lesegerät' : 'über dem Tresen'} bei ${a.min.y.toFixed(3)} m oder Karte noch draußen`);
      }
      if (karte?.visible && leser) {
        const lokal = (o) => rahmen.worldToLocal(o.getWorldPosition(new Vector3()));
        const a = lokal(karte);
        const b = lokal(leser);
        ok(Math.abs(b.y - MK_STAND.tresen) < 1e-5 && a.y > b.y + 0.05, `${wo}: Gerät oder Karte im Tresen`);
        ok((licht.material.color.g > licht.material.color.r) === !!M.run.bezahlt, `${wo}: Licht und Buchung passen nicht zusammen`);
        if (M.run.bezahlt) {
          if (!gesehen.bezahlt) ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.055 && a.y < b.y + 0.1, `${wo}: Karte bei Zahlung zu weit vom Leser`);
          gesehen.bezahlt++;
        }
      }
    } else ok(!mkRun.karte?.visible, `${wo}: Er hält die Karte noch beim Zeigen`);
    // Was er kauft, bleibt nach der Wahl liegen, bis es bezahlt ist und ihm jemand reicht: Es ist nie weg und springt nicht
    const gereicht = mkRun.ding.parent === mkRun.adam.body;
    gesehen[gereicht ? 'ding' : 'liegt']++;
    ok(mkRun.ding.visible, `${wo}: Das Mitbringsel ist weg (${M.run.phase})`);
    ok(gereicht ? M.run.bezahlt : mkRun.ding.parent === mkRun.rahmen && ['rede', 'gabe'].includes(M.run.phase), `${wo}: Das Mitbringsel ist ${gereicht ? 'vor dem Bezahlen bei ihm' : `beim ${M.run.phase} noch auf dem Tresen`}`);
    const jetzt = mkRun.ding.getWorldPosition(new Vector3());
    if (davor && ['rede', 'gabe'].includes(M.run.phase)) ok(jetzt.distanceTo(davor) < (gereicht ? 0.2 : 0.03), `${wo}: Das Mitbringsel springt ${(jetzt.distanceTo(davor) * 100).toFixed(0)} cm weit (${M.run.phase})`);
    davor = jetzt;
    if (inhalt) {
      const offen = M.run.offen ? S.g.t - M.run.offen : 0;
      ok(mkRun.inhalt.visible === offen > 0, `${wo}: ${offen.toFixed(2)} s nach dem Aufspringen ist es ${mkRun.inhalt.visible ? 'da' : 'nicht da'}`);
      if (offen > 1) {
        ausgepackt++;
        const { halb, tief } = haltVon(inhalt.ding);
        const am = handWeg(mkRun.inhalt);
        ok(am < Math.hypot(halb, tief) + 0.05, `${wo}: Eine Hand ist ${(am * 100).toFixed(0)} cm davon weg`);
        const tuete = mkRun.ding.getWorldPosition(new Vector3()).y - mkRun.adam.root.getWorldPosition(new Vector3()).y;
        ok(mkRun.ding.visible && Math.abs(tuete + MK_STAND.hoch) < 0.05, `${wo}: Die leere Tüte liegt nicht auf dem Boden, sondern ${(tuete * 100).toFixed(0)} cm neben seinen Füßen`);
        // einmal in jedem Fenster: Es ist ganz im Bild
        if (ausgepackt === 6) {
          const ecken = eckenVon(mkRun.inhalt);
          for (const [fenster, B, H] of FENSTER) {
            globalThis.window = { innerWidth: B, innerHeight: H };
            bild();
            const xy = ecken.map(imBild);
            ok(xy.every((q) => q && Math.abs(q[0]) < 1 && Math.abs(q[1]) < 0.9), `${wo}, ${fenster}: nicht ganz im Bild (${xy.map((q) => q?.map((k) => k.toFixed(2))).join(' | ')})`);
          }
          globalThis.window = { innerWidth: 1920, innerHeight: 1080 };
        }
      }
    }
    if (M.run.phase !== 'zeigen') continue;
    const { x, y, z } = mkRun.ding.scale;
    if (stern) {
      const hand = (arm) => arm.userData.hand.getWorldPosition(new Vector3());
      griff.push({ x, abstand: hand(mkRun.adam.armL).distanceTo(hand(mkRun.adam.armR)) });
      ok(Math.abs(x * y * z - 1) < 1e-6, 'Der Stressstern ändert beim Drücken sein Volumen');
    } else ok(x === 1 && y === 1 && z === 1, `„${was.t}“: Nur den Stressstern drücken`);
    weg = Math.max(weg, handWeg(mkRun.ding));
  }
  const { halb, tief } = haltVon(ding);
  if (stern) {
    const eng = griff.find((p) => p.x < 0.83);
    ok(griff[0]?.x === 1 && eng && griff.at(-1).x === 1, 'Stressstern erst zeigen, drücken und wieder loslassen');
    ok(eng && eng.abstand < griff[0].abstand - 0.01 && eng.abstand < griff.at(-1).abstand - 0.01, 'Beim Drücken müssen beide Hände mitgehen');
  }
  ok(!M.run && !mkRun.on && gesehen.dunkel && gesehen.karte > 8 && gesehen.bezahlt > 3 && gesehen.liegt > 60 && gesehen.ding > 20 && gesehen.innen > 8 && (!inhalt || ausgepackt > 20), `${wo}: ${JSON.stringify(gesehen)}, ausgepackt ${ausgepackt}`);
  ok(weg < Math.hypot(halb, tief) + 0.05, `„${was.t}“: Eine Hand ist ${(weg * 100).toFixed(0)} cm vom Mitbringsel weg`);
  ok(ton.join() === 'aus,ein', `„${was.t}“: Türen ${ton}`);
}

/** Alle Reihenfolgen der Liste. */
const reihenfolgen = (liste) => (liste.length < 2 ? [liste] : liste.flatMap((e, i) => reihenfolgen(liste.toSpliced(i, 1)).map((rest) => [e, ...rest])));
/** So tief (m) stecken zwei Dinge ineinander, höchstens geschätzt: Die Hüllen überschneiden sich, und beide haben darin Punkte. */
function stecktIn(a, b) {
  const punkte = (o) => {
    const alle = [];
    o.updateWorldMatrix(true, true);
    o.traverseVisible((q) => {
      const pos = q.geometry?.attributes.position;
      for (let i = 0; i < (pos?.count ?? 0); i++) alle.push(new Vector3().fromBufferAttribute(pos, i).applyMatrix4(q.matrixWorld));
    });
    return alle;
  };
  const [ha, hb] = [a, b].map((o) => new Box3().setFromPoints(eckenVon(o)));
  if (!ha.intersectsBox(hb)) return 0;
  const [pa, pb] = [punkte(a), punkte(b)];
  const kern = new Box3().setFromPoints(pa).intersect(new Box3().setFromPoints(pb));
  if (kern.isEmpty() || ![pa, pb].every((liste) => liste.some((p) => kern.containsPoint(p)))) return 0;
  return Math.min(...kern.getSize(new Vector3()).toArray());
}
/**
 * waren (EINKAEUFE) liegen nebeneinander da, in jeder Reihenfolge, und er kauft jede davon einmal: Von der Wahl bis zum Zeigen
 * bleiben die anderen, wo sie sind, und was er gereicht bekommt, geht über sie hinweg oder an ihnen vorbei.
 */
export function nachbarnBleiben(ok, ort, sec, plan, waren) {
  for (const auswahl of reihenfolgen(waren)) {
    for (const [i, { t }] of auswahl.entries()) {
      const { M, S, bild } = beginne(ok, sec, plan, buchtOf(sec).s0 + 12, { auswahl });
      for (let k = 0; k < 200 && !M.tafel(); k++) {
        S.step(0.05);
        bild();
      }
      Object.assign(M.run.wahl, { zeiger: i, fest: true });
      entschieden(M);
      const wo = `${ort}, ${auswahl.map((e) => `„${e.t}“`).join(', ')}, er kauft „${t}“`;
      const andere = mkRun.auslage.filter((_, k) => k !== i).map(({ ding }) => ding);
      const orte = () => andere.map((o) => o.getWorldPosition(new Vector3()));
      let liegen = null;
      let geprueft = 0;
      for (let k = 0; k < 1200 && M.run && M.run.phase !== 'zeigen'; k++) {
        S.step(0.05);
        mkTick();
        bild();
        if (!['rede', 'gabe'].includes(M.run.phase)) continue;
        liegen ??= orte();
        ok(andere.every((o) => o.visible && o.parent === mkRun.rahmen) && orte().every((p, q) => p.distanceTo(liegen[q]) < 1e-6), `${wo}: Die anderen Waren bleiben nicht liegen (${M.run.phase})`);
        if (mkRun.ding.parent === mkRun.rahmen) continue;
        geprueft++;
        for (const o of andere) {
          const tief = stecktIn(mkRun.ding, o);
          ok(tief < 0.01, `${wo}: Beim Reichen stoßen die Waren ${(tief * 100).toFixed(1)} cm ineinander (${(S.g.t - M.run.phaseT).toFixed(2)} s)`);
        }
      }
      ok(geprueft > 5 && M.run?.phase === 'zeigen', `${wo}: ${geprueft} Bilder beim Reichen geprüft (${M.run?.phase})`);
      M.finish();
      mkTick();
    }
  }
}
/** Die n breitesten der Waren waren (EINKAEUFE), so wie sie auf dem Tresen liegen. */
export const breiteste = (waren, szenen, n = 3) => waren.toSorted((a, b) => MASS[szenen[b.t].ding][1] - MASS[szenen[a.t].ding][1]).slice(0, n);
