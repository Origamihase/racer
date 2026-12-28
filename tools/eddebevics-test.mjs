// Ed Debbie’s in Chicago (der Eigentümer, 28.12.2026: „In Chicago muss der Parkplatz für Ed Debevic’s sein. … Es wird kein
// Mitleidskauf, sonder ein Besuch der besonderen Art.“ und „Die Unfreundlichkeit ist Absicht :)“). Geprüft:
//
//   1. Texte: Jeder Satz hat seine Stelle im Video vom 17.07.2024, lässt sich vorlesen und passt in den Untertitel. Zitiert der
//      Chat etwas in „…“, dann einen Satz, der in dem Besuch auch fällt.
//   2. Ort: Nur in Chicago steht das Lokal an der Lücke, als Durchfahrt wie als Startort, mit seinem Schild davor. Von jedem Halt
//      aus kommt der Wagen hinein und wieder hinaus. (Auf Schnitte und freie Fenster prüft es platzladen-orte-test.)
//   3. Ablauf: Drei verschiedene Besuche nacheinander, jeder Satz einmal und der Reihe nach, mit jeder Art von Stimme. Bezahlt wird
//      einmal, das Trinkgeld sucht der Spieler aus, wer nichts nimmt, gibt keins. Nichts erinnert an einen Mitleidskauf. Ohne
//      Geld geht es nicht los, und endet der Stream mittendrin, ist auch die Musik aus.
//   4. Bild: Wer spricht, ist zu sehen, im Fenster wie auf dem Handy, und nichts steht davor. Was auf den Tisch kommt, liegt im
//      Bild, und beim Trinkgeld verdeckt die Rechnung am Rand keinen der beiden.
// node tools/eddebevics-test.mjs
import { pruefeAugen } from './lib/augenhoehe.mjs';
import { HALTE, LAGEN, abschnitt, city, druck, mitUhr, neben, rangiert, spiel, vorlesbar } from './lib/parkluecke.mjs';

const THREE = await import('three');
const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { edDebevicsRaten, PERSONAL } = await import('../src/world/xxl/eddebevics.js');
const { FACH, figurNetz } = await import('../src/world/kit/figur.js');
const { ED } = await import('../src/world/kit/eddebevics.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { ladenOf } = await import('../src/world/kit/ladenwahl.js');
const { buchtOf } = await import('../src/world/xxl/plan.js');
const { ED_AKTE, ED_BESUCHE, ED_DEBBIES, ED_OHNE, ED_RECHNUNG, ED_STUDIO, ED_TEXT, ED_TRINKGELD } = await import('../src/data-eddebevics.js');
const { TAKT, hoechstens } = await import('../src/game/erlebnis.js');
const [ED_HOECHSTENS, ED_POSTEN] = [hoechstens(ED_DEBBIES), ED_DEBBIES.posten];
const { KAUF, KAUF_TEXT } = await import('../src/game/marktkauf.js');
const { FINES, VOICES } = await import('../src/data.js');
const { ORTE_CHAT } = await import('../src/data-orte-chat.js').then((d) => ({ ORTE_CHAT: JSON.stringify(d) }));
const { Speech } = await import('../src/speech.js');
const { fmtEuro } = await import('../src/util.js');
const { waehle } = await import('../src/game/kaufwahl.js');
const { EreignissePart } = await import('../src/game/parts/ereignisse.js');
const { tafelFrei, zwischenFeldern } = await import('../src/ui/sicht.js');
const { m } = await import('../src/scenes/context.js');
const { mkBegin, mkPlace, mkStop, mkLicht } = await import('../src/scenes/marktkauf.js');
const { ED_SHOTS } = await import('../src/scenes/eddebevics.js');
const { ED_DINGE } = await import('../src/models/eddebevics.js');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    if (fehler <= 60) console.log('FEHLER: ' + msg);
  }
};

const chicago = places.find((p) => p.key === 'Chicago');
const [FAHRT, START] = [abschnitt(chicago, false), abschnitt(chicago, true)];
const PLAN = new Map([FAHRT, START].map((sec) => [sec, townPlan(city, sec)]));
const ENDEN = [...ED_TRINKGELD, ED_OHNE];

// --- 1. Texte --------------------------------------------------------------------------------------------------------
{
  const namen = Object.keys(ED_AKTE);
  const belegt = (q) => /^MZrSvK8ITH8\?t=\d{1,4}$/.test(q) && Number(q.split('=')[1]) < 1260;
  const zeilen = [];
  for (const [name, teile] of [...namen.map((n) => [n, ED_AKTE[n]]), ...ENDEN.map((e) => [`${e.euro} € Trinkgeld`, { schritte: e.danach, chat: e.chat }])]) {
    for (const s of teile.schritte) {
      ok(ED_SHOTS[s.bild], `${name}: Die Einstellung ${s.bild} gibt es nicht`);
      ok(s.t ? VOICES[s.w] && ['adam', 'kellnerin'].includes(s.w) && vorlesbar(s.t) && belegt(s.q) : s.dauer > 0, `${name}: „${s.t}“ (${s.w}, ${s.q}) lässt sich nicht vorlesen oder hat keinen Beleg`);
      ok(s.zu === undefined || (s.zu === 'chat' && s.w === 'adam'), `${name}: „${s.t}“ sagt ${s.w} zu ${s.zu}`);
    }
    ok(teile.schritte.filter((s) => s.chat).length === 1 && teile.chat.length >= 2 && teile.chat.length <= TAKT.chat.length, `${name}: ${teile.chat.length} Zeilen im Chat, sie beginnen bei ${teile.schritte.filter((s) => s.chat).length} Schritten`);
    for (const c of teile.chat) {
      zeilen.push(c.t);
      ok(c.t.length <= 92 && (belegt(c.q) || c.q.startsWith('https://')), `${name}: Der Chat schreibt „${c.t}“ (${c.t.length} Zeichen, ${c.q})`);
      for (const [, zitat] of c.t.matchAll(/„([^“]+)“/g)) ok(teile.schritte.some((s) => s.t?.includes(zitat)), `${name}: „${zitat}“ sagt dort niemand`);
      ok(!ORTE_CHAT.includes(JSON.stringify(c.t).slice(1, -1)), `${name}: „${c.t}“ steht schon beim Ortsgedächtnis von Chicago`);
    }
  }
  const doppelt = zeilen.filter((t, i) => zeilen.indexOf(t) !== i);
  ok(doppelt.length === 1 && doppelt[0] === ED_OHNE.chat[1].t, `Zweimal im Chat: ${doppelt}`);
  // (ihr Spitzname steht im Video auf einer Tasse: Hier heißt sie nur „Kellnerin“)
  ok(!/bambi/i.test(JSON.stringify([ED_AKTE, ENDEN, ED_STUDIO, ED_TEXT])), 'Ihr Spitzname gehört nicht ins Spiel');
  ok(ED_BESUCHE.length === 3 && namen.every((n) => ED_BESUCHE.some((b) => b.includes(n))) && ED_BESUCHE.every((b) => b.at(-1) === 'rechnung' && b.includes('hut') && b.includes('musik') && b.includes('burger') && new Set(b).size === b.length), `Besuche: ${JSON.stringify(ED_BESUCHE)}`);
  ok(ED_BESUCHE.every((b, i) => b.filter((n) => !ED_BESUCHE[(i + 1) % 3].includes(n)).length >= 2), 'Zwei Besuche hintereinander sind sich zu ähnlich');
  // „Je unfreundlicher, desto besser“: Das Trinkgeld steigt damit, wie schlimm sie war
  ok(ED_TRINKGELD.every((t, i) => !i || t.euro > ED_TRINKGELD[i - 1].euro) && ED_HOECHSTENS === ED_RECHNUNG + ED_TRINKGELD.at(-1).euro && FINES.includes(ED_POSTEN), `Trinkgeld ${ED_TRINKGELD.map((t) => t.euro)}, Abrechnung ${ED_POSTEN}`);
  for (const t of ED_STUDIO) ok(t.length <= 95 && t.includes('Ed Debbie’s') && !/Mitleid/.test(t), `Sprachstudio: „${t}“`);
}

// --- 2. Ort ----------------------------------------------------------------------------------------------------------
ok(places.filter((p) => ladenOf(p) === 'edDebevics').map((p) => p.key).join() === 'Chicago', 'Das Lokal steht nicht nur in Chicago');
for (const [sec, plan] of PLAN) {
  const wo = sec.start ? 'Startort' : 'Durchfahrt';
  const [h] = plan.markt.huetten;
  ok(plan.markt.laden === 'edDebevics' && h?.name === 'platzEdDebevics' && plan.items.filter((it) => it.name === 'platzParkenEd').length === 1 && !plan.items.some((it) => it.name === 'platzParken'), `${wo}: ${h?.name}, Schilder ${plan.items.filter((it) => /^platzParken/.test(it.name)).map((it) => it.name)}`);
  // sein Fenster an der Ecke ist neben der Parklücke: Von Mini Adams Platz aus sieht man den Wagen
  const tisch = [-(h.z + 2.42), h.x + ED.tische[0]];
  const b = plan.markt.bucht;
  ok(tisch[0] > b.u0 - 1 && tisch[0] < b.u1 + 1 && tisch[1] - STREET.curbR < 8, `${wo}: Sein Tisch steht bei ${tisch[0].toFixed(1)} m, die Lücke von ${b.u0.toFixed(1)} bis ${b.u1.toFixed(1)} m, ${(tisch[1] - STREET.curbR).toFixed(1)} m vom Bordstein`);
}
{
  const enge = { hinein: Infinity, hinaus: Infinity };
  rangiert(ok, 'Chicago', FAHRT, PLAN.get(FAHRT), HALTE(buchtOf(FAHRT)), enge);
}

// --- 3. Ablauf -------------------------------------------------------------------------------------------------------
/** Ein ganzer Besuch: nimmt – welches Trinkgeld (Nummer) der Spieler nimmt, null: keins. Gibt zurück, wie lange er drin ist. */
function besuch([lage, tempo, stumm, vorher], { sec = FAHRT, n = 0, nimmt = null } = {}) {
  const wo = `Besuch ${n + 1}, ${lage}, Trinkgeld ${nimmt === null ? 'keins' : ED_TRINKGELD[nimmt].euro}`;
  let drin = NaN;
  mitUhr(({ lauf, stimme }) => {
    if (tempo) stimme(tempo, stumm);
    const speech = new Speech();
    const S = spiel([sec], () => PLAN.get(sec), { speech, money: 100 });
    const { g, log, trip } = S;
    const musik = [];
    Object.assign(g.audio, { diner: (laut) => musik.push(laut), stopMusik: () => musik.push('aus') });
    g.save.erlebnisse = { edDebevics: n };
    const b = buchtOf(sec);
    trip.s = (b.s0 + b.s1) / 2 + 3;
    g.player.x = 9;
    S.step(0.05, (q) => lauf(q.t));
    ok(g.markt.hintText?.includes?.('Mitleid') !== true && log.toast.some((x) => x.text.includes(ED_TEXT.name)) && !log.toast.some((x) => /Mitleid/.test(x.text)), `${wo}: Am Rand steht ${log.toast.map((x) => x.text)}`);
    if (vorher) speech.say(vorher, 'kassandra', {});
    ok(druck(S) === 'einparken' && g.markt.run?.besuch, `${wo}: Die Aktionstaste beginnt keinen Besuch`);
    const beginn = {};
    const reihe = [];
    let tafel = 0;
    let omi = null;
    let radio = 0;
    S.step(200, (q) => {
      lauf(q.t);
      const R = q.markt.run;
      if (!R) {
        beginn.weg ??= q.t;
        return;
      }
      if (reihe.at(-1) !== R.phase) {
        reihe.push(R.phase);
        beginn[R.phase] = R.phaseT;
      }
      ok(!!q.markt.tafel() === (R.phase === 'wahl'), `${wo}: Die Rechnung am Rand steht in ${R.phase} ${q.markt.tafel() ? 'da' : 'nicht da'}`);
      if (R.phase === 'wahl' && !R.gibt) {
        const T = q.markt.tafel();
        tafel++;
        ok(T.art === 'rechnung' && T.rechnung === ED_RECHNUNG && T.favorit === null && T.stand === null && T.dinge.length === ED_TRINKGELD.length && T.zeiger === null, `${wo}: ${JSON.stringify(T)}`);
        if (nimmt !== null && q.t - R.phaseT > 2) waehle(R.wahl, { ding: nimmt });
      }
      if (q.markt.besuch.drin) radio++;
      // mitten in der Szene will OMI etwas sagen: Das wartet
      if (R.akt === 'burger' && !omi) {
        omi = { von: null };
        speech.say('Navi-Ziel geändert.', 'board', { stale: Infinity, onStart: () => (omi.von = q.t) });
      }
    });
    speech.stopAll();
    ok(reihe.join() === 'einparken,aus,besuch,wahl,zahlt,danach,ein,ausparken', `${wo}: ${reihe}`);
    drin = beginn.ein - beginn.aus;
    ok(tafel > 0 && radio > 0 && !g.markt.besuch.drin, `${wo}: Tafel ${tafel}, drin ${radio}`);
    const ende = nimmt === null ? ED_OHNE : ED_TRINKGELD[nimmt];
    if (nimmt === null) ok(Math.abs(beginn.zahlt - beginn.wahl - TAKT.bedenkzeit - TAKT.zeigt) < 0.2, `${wo}: Ohne Wahl geht es nach ${(beginn.zahlt - beginn.wahl).toFixed(1)} s weiter`);
    // Untertitel: jeder Satz einmal und der Reihe nach, keiner beginnt, bevor der davor gesagt ist
    const akte = ED_BESUCHE[n % 3].map((a) => ED_AKTE[a]);
    const soll = [...akte.flatMap((a) => a.schritte), ...ende.danach].filter((s) => s.t);
    ok(log.adam.map((x) => x.text).join('|') === soll.map((s) => s.t).join('|') && log.adam.every((x, i) => x.name === { adam: 'Mini Adam', kellnerin: 'Kellnerin' }[soll[i].w]), `${wo}: ${log.adam.map((x) => `${x.name}: ${x.text}`).join(' | ')}`);
    ok(log.adam.every((x, i) => !i || x.t >= log.adam[i - 1].t + log.adam[i - 1].dur - KAUF.pause - 0.06), `${wo}: Zwei Sätze überlappen sich`);
    ok(omi?.von >= beginn.weg - 0.06, `${wo}: OMI spricht in den Besuch hinein (${omi?.von?.toFixed(1)}, er endet bei ${beginn.weg?.toFixed(1)} s)`);
    // der Chat: jede Zeile einmal, nach dem Satz, auf den sie sich bezieht, und keine über einen Mitleidskauf
    const chat = [...akte, ende].flatMap((a) => a.chat.map((c) => c.t));
    ok(chat.every((t) => log.chat.filter((x) => x.text === t).length === 1) && log.chat.length === chat.length, `${wo}: Es fehlt ${chat.filter((t) => !log.chat.some((x) => x.text === t))}, zu viel ist ${log.chat.filter((x) => !chat.includes(x.text)).map((x) => x.text)}`);
    ok(!log.studio.some((x) => x.text === KAUF_TEXT.menue), `${wo}: Das Studio erklärt das Menü des Mitleidskaufs`);
    // Die Stimme kann auch auf den vorigen Satz warten. Erst mit dem Untertitel beginnt die Zeit für die Reaktion.
    // Der Prüfstand holt die fälligen Zeilen alle 50 ms ab (spiel in lib/parkluecke.mjs).
    for (const akt of [...akte, ende]) {
      const anlass = (akt.schritte ?? akt.danach).find((s) => s.chat);
      if (!anlass?.t) continue;
      const ab = log.adam.find((x) => x.text === anlass.t)?.t;
      akt.chat.forEach(({ t }, k) => {
        const zeit = log.chat.find((x) => x.text === t)?.t;
        ok(zeit >= ab + TAKT.chat[k] - 1e-6 && zeit <= ab + TAKT.chat[k] + 0.051, `${wo}: Reaktion auf „${anlass.t}“ um ${zeit?.toFixed(2)}, erwartet ${(ab + TAKT.chat[k]).toFixed(2)} s`);
      });
    }
    // die Kasse: einmal, Rechnung und Trinkgeld zusammen
    const summe = ED_RECHNUNG + ende.euro;
    ok(Math.abs(100 - g.money - summe) < 1e-9 && g.breakdown[ED_POSTEN] === -summe && !g.breakdown.Mitleidskäufe && !g.gags.mitleid.n && log.zahlungen === 1 && g.save.erlebnisse.edDebevics === n + 1, `${wo}: ${100 - g.money} € statt ${summe}, Abrechnung ${JSON.stringify(g.breakdown)}, ${log.zahlungen} Zahlungen, ${g.save.erlebnisse.edDebevics} Besuche`);
    const bon = log.toast.filter((x) => x.key === 'mitleid');
    ok(bon.length === 1 && (ende.euro ? bon[0].text.includes(fmtEuro(ende.euro)) : bon[0].text === ED_TEXT.ohne), `${wo}: Am Rand steht danach ${bon.map((x) => x.text)}`);
    // die Musik: Sie läuft leise, wird aufgedreht, wieder leiser und bleibt im Lokal
    ok(musik.join() === '0,1,0.4,aus', `${wo}: Musik ${musik}`);
    ok(log.welt.filter((x) => x[0] === 'hold').length === 1 && log.welt.filter((x) => x === 'release').length === 1 && g.player.gear === 'D', `${wo}: ${JSON.stringify(log.welt.map((x) => (Array.isArray(x) ? x[0] : x)))}`);
    ok(!log.toast.some((x) => x.key === 'marktkauf' && x.t > beginn.weg), `${wo}: Nach dem Besuch lädt der Rand noch einmal ein`);
  });
  return drin;
}
const dauern = [];
for (const [i, lage] of LAGEN.entries()) for (const n of i ? [i % 3] : [0, 1, 2]) dauern.push([lage[0], besuch(lage, { n, nimmt: [null, 0, 1, 2][(i + n) % 4], sec: n === 1 ? START : FAHRT })]);
// (wie geschätzt gesprochen gut anderthalb Minuten samt Trinkgeld; stumm oder langsam darf es länger dauern)
for (const [lage, s] of dauern) ok(s > 60 && s < (lage === 'geschätzte Stimme' ? 105 : 140), `${lage}: ${s.toFixed(0)} s bei Ed Debbie’s`);

// Kein Geld: Der Rand sagt, warum es nicht geht, und es gibt keinen Knopf
{
  const b = buchtOf(FAHRT);
  const S = neben(FAHRT, PLAN.get(FAHRT), (b.s0 + b.s1) / 2, 9, { money: ED_HOECHSTENS - 1 });
  S.step(0.3);
  ok(!S.g.markt.bereit && S.log.toast.some((x) => x.text === ED_TEXT.arm) && druck(S) !== 'einparken' && !S.g.markt.run, `Mit ${ED_HOECHSTENS - 1} €: ${S.log.toast.map((x) => x.text)}`);
}
// Der Stream endet mitten im Lied: Musik aus, der Wagen steht wieder auf der Straße, bezahlt ist nichts
{
  const b = buchtOf(FAHRT);
  const S = neben(FAHRT, PLAN.get(FAHRT), (b.s0 + b.s1) / 2, 9, {});
  const musik = [];
  Object.assign(S.g.audio, { diner: (laut) => musik.push(laut), stopMusik: () => musik.push('aus') });
  S.step(0.1);
  druck(S);
  for (let k = 0; k < 4000 && S.g.markt.run.schritt?.tut !== 'party'; k++) S.step(0.05);
  ok(S.g.markt.besuch.drin && musik.at(-1) === 1, 'Das laute Lied kommt nicht');
  // solange er dort sitzt, erinnert sich der Chat nicht an Ed Debbie’s: Er sieht es ja gerade
  ok(EreignissePart.prototype.ortChat.call(S.g) === '', 'Der Chat erzählt von Chicago, während Mini Adam dort am Tisch sitzt');
  S.g.markt.cutShort();
  ok(musik.at(-1) === 'aus' && S.g.player.x === 9 && S.g.money === 100 && !S.g.breakdown[ED_POSTEN], `Abbruch: Musik ${musik}, x ${S.g.player.x}, ${S.g.money} €`);
}

// --- 4. Bild ---------------------------------------------------------------------------------------------------------
{
  // Ihr Gesicht füllt in „Unfreundlich.“ das ganze Bild: Dort zählt niemand die Ecken ihrer Augen (Menschen auf der Straße haben zehn)
  const augen = figurNetz(PERSONAL.kellnerin, 2).teile.reduce((n, t) => n + t.i.filter((e, k) => k % 3 === 0 && t.f[e] === FACH.auge).length, 0) / 2;
  ok(augen >= 24, `Die Augen der Kellnerin sind von ganz nah eckig (je ${augen} Ecken)`);
}
{
  const FENSTER = [
    ['Fenster', 1920, 1080], ['kleines Fenster', 1280, 720], ['Handy hochkant', 390, 844], ['Handy quer', 844, 390], ['Tablet', 820, 1180],
    ['langes Handy', 390, 920], ['Handy mit Leiste', 400, 700], ['schmales Handy', 360, 800], ['kurzes Handy', 375, 553], ['sehr kurzes Handy', 320, 512], ['Quadrat', 512, 512], ['Handy quer mit Leiste', 667, 375],
    ['Fenster der Szenen-Probe', 640, 360],
    ['kleines Handy quer', 568, 320], ['Tablet quer', 1024, 768], ['breiter Bildschirm', 3840, 1080],
    ['fast ein Quadrat', 513, 512], ['mit Jobs', 570, 565], ['kleines Tablet', 700, 660],
    ['vor dem Wechsel der Feldgröße', 760, 741], ['danach', 768, 700], ['knapp quer', 800, 770],
  ];
  // Im geteilten Fenster bleibt neben der Rechnung teils gar kein Platz. Mini Adams Kopf
  // bleibt auch dann im Kamerabild, wenn die Anzeigen davor liegen.
  const TRINKGELD = [...FENSTER, ...[[321, 320], [356, 280], [430, 289], [529, 240]].map(([B, H]) => [`${B} × ${H}`, B, H, true])];
  const plan = PLAN.get(FAHRT);
  const [haus] = plan.markt.huetten;
  const gruppe = new THREE.Group();
  gruppe.position.z = buchtOf(FAHRT).s0 + 7.6 - FAHRT.s0;
  let ed;
  for (const teil = edDebevicsRaten(city, haus); !ed; ) {
    const { done, value } = teil.next();
    if (done) ed = value;
  }
  gruppe.add(ed.group);
  gruppe.updateMatrixWorld(true);
  // was im Weg stehen kann: Wände, Tische, Bänke, Theke. (Glas ist keins gebaut.)
  const raum = [];
  const fest = (geo, matrix) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.attributes.position);
    if (geo.index) g.setIndex(geo.index);
    const netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    netz.matrixWorld.copy(matrix);
    raum.push(netz);
  };
  for (const geo of Object.values(city.street.geo('platzEdDebevics'))) if (geo?.attributes) fest(geo, ed.group.matrixWorld);
  ed.group.children[0].traverse((o) => o.isMesh && fest(o.geometry, o.matrixWorld));
  const strahl = new THREE.Raycaster();
  const auge = new THREE.Vector3();
  const verdeckt = (p) => {
    auge.setFromMatrixPosition(m.camera.matrixWorld);
    const weit = auge.distanceTo(p);
    strahl.set(auge, p.clone().sub(auge).normalize());
    strahl.near = 0.02;
    strahl.far = weit - 0.16;
    return strahl.intersectObjects(raum, false).length > 0;
  };
  /** Punkt p (Welt) im Bild: Bildpunkte. */
  const imBild = (p, B, H) => {
    const q = p.clone().project(m.camera);
    return q.z < 1 ? [((q.x + 1) / 2) * B, ((1 - q.y) / 2) * H] : [NaN, NaN];
  };
  globalThis.window = {};
  let schoten = 0;
  const gesehen = new Set();
  for (const [n, nimmt] of [[0, 1], [1, 2], [2, 0], [3, null]]) {
    const S = neben(FAHRT, plan, buchtOf(FAHRT).s0 + 7.6, 9, {});
    const { g } = S;
    g.save.erlebnisse = { edDebevics: n };
    Object.assign(m, { game: Object.assign(g, { over: null }), xxl: { town: () => ({ plan, group: gruppe }), towns: { erlebnis: () => ed } } });
    m.fxState.fade = 0;
    S.step(0.1);
    druck(S);
    const R = g.markt.run;
    ok(mkBegin(R), 'Die Szene beginnt nicht');
    ok(mkLicht(0) > 1 && mkLicht(1) > 1, `Über dem Tisch hängt kein Licht: ${mkLicht(0)}, ${mkLicht(1)}`);
    const rahmen = () => ed.group.children.find((o) => o.name === 'Besuch bei Ed Debbie’s');
    const adam = () => rahmen().children[0];
    let kopfA = null;
    adam().traverse((o) => (kopfA ??= /head|kopf/i.test(o.name) ? o : null));
    let vorher = '';
    let geschaut = 0;
    for (let k = 0; k < 4000 && g.markt.run === R && R.phase !== 'ausparken'; k++) {
      S.step(0.05);
      if (g.markt.run !== R) break;
      if (R.phase === 'wahl' && !R.gibt && nimmt !== null && g.t - R.phaseT > 3) waehle(R.wahl, { ding: nimmt });
      m.worldT = g.t;
      ed.update(g.t, -haus.z, true);
      const seit = g.t - (R.phase === 'besuch' || R.phase === 'danach' ? R.seit : R.phaseT);
      const schluessel = `${R.phase}${R.i}`;
      // je Schritt zweimal hinsehen: gleich am Anfang und kurz bevor der nächste kommt (nach 1,5 s)
      const wann = schluessel !== vorher ? 0 : geschaut < 1 && seit > 0.35 ? 1 : geschaut < 2 && seit > 1.5 ? 2 : 0;
      if (schluessel !== vorher) [vorher, geschaut] = [schluessel, 0];
      if (!wann || R.phase === 'einparken') {
        window.innerWidth = 1920;
        window.innerHeight = 1080;
        mkPlace(0.05);
        continue;
      }
      geschaut = wann;
      const s = R.phase === 'besuch' || R.phase === 'danach' ? R.schritt : null;
      for (const [wo, B, H, geteilt] of R.phase === 'wahl' ? TRINKGELD : FENSTER) {
        window.innerWidth = B;
        window.innerHeight = H;
        m.camera.aspect = B / H;
        const { inside } = mkPlace(0);
        if (R.phase === 'aus' && seit < KAUF.schnitt) continue;
        if (R.phase === 'ein') continue;
        m.camera.updateMatrixWorld(true);
        gruppe.updateMatrixWorld(true);
        schoten++;
        const was = `Besuch ${n + 1}, ${R.phase} ${s ? `${R.akt} „${s.t ?? s.tut}“ (${s.bild})` : ''} nach ${seit.toFixed(1)} s, ${wo}`;
        ok(!inside, `${was}: Die Kamera sitzt im Wagen`);
        const F = R.phase === 'wahl' && !geteilt ? tafelFrei(B, H) : { left: 0, right: B, top: 0, bottom: H };
        const sie = ed.leute.kellnerin.group;
        const punkte = {
          adam: adam().localToWorld(new THREE.Vector3(0, 0.82, 0.06)),
          kellnerin: sie.localToWorld(new THREE.Vector3(0, 1.5, 0.05)),
        };
        const zeigt = (name, p, rand = 8) => {
          const [x, y] = imBild(p, B, H);
          ok(x > F.left + rand && x < F.right - rand && y > F.top + rand && y < F.bottom - rand, `${was}: ${name} ist nicht im Bild (${x.toFixed(0)}, ${y.toFixed(0)} von ${F.left.toFixed(0)}–${F.right.toFixed(0)}, ${F.top.toFixed(0)}–${F.bottom.toFixed(0)})`);
          ok(!verdeckt(p), `${was}: Vor ${name} steht etwas`);
          gesehen.add(name);
        };
        if (geteilt) {
          zeigt('adam', punkte.adam, 0);
          continue;
        }
        const totale = s?.bild === 'aussen' || R.phase === 'aus';
        const lupe = s?.tut === 'sundae' && seit > 1.3;
        if (s?.w && !totale && !lupe) zeigt(s.w, punkte[s.w]);
        if (R.phase === 'wahl') for (const w of ['adam', 'kellnerin']) zeigt(w, punkte[w]);
        if (s?.w === 'adam') pruefeAugen(ok, was, kopfA, m.camera, B, H);
        if (R.phase === 'zahlt') zeigt('adam', punkte.adam);
        // sind beide im Bild, verdecken Info-Feld und Chat keinen von ihnen
        if (['zwei', 'tisch', 'klaut'].includes(s?.bild) && !lupe && B > H) {
          const [links, rechts] = [imBild(punkte.adam, B, H)[0], imBild(punkte.kellnerin, B, H)[0]];
          const M = zwischenFeldern(B, H);
          const halb = 0.035 * (M.right - M.left);
          ok(links > M.left + halb && rechts < M.right - halb && rechts - links > 0.3 * (M.right - M.left), `${was}: Zwischen Info-Feld und Chat (${M.left.toFixed(0)}–${M.right.toFixed(0)}) stehen sie bei ${links.toFixed(0)} und ${rechts.toFixed(0)}`);
        }
        // was sie bringt, steht nach anderthalb Sekunden auf dem Tisch
        const ding = { burger: 'korb', besteck: 'besteck', sundae: 'sundae', brownie: 'brownie', rechnung: 'bon' }[s?.tut];
        if (ding && wann === 2) {
          const [d] = [rahmen().children[1 + ED_DINGE.indexOf(ding)]];
          ok(d.visible, `${was}: ${ding} steht nicht auf dem Tisch`);
          const box = new THREE.Box3().setFromObject(d);
          zeigt(ding, new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2));
          // der kleinste Eisbecher der Welt ist wirklich klein, der Brownie ist es nicht
          const hoch = box.max.y - box.min.y;
          const breit = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
          if (ding === 'sundae') ok(hoch < 0.13, `Der kleinste Eisbecher ist ${(hoch * 100).toFixed(0)} cm hoch`);
          if (ding === 'brownie') ok(breit > 0.25, `Der riesige Brownie ist nur ${(breit * 100).toFixed(0)} cm breit`);
        }
      }
    }
    mkStop();
    ok(!ed.group.children.some((o) => o.name === 'Besuch bei Ed Debbie’s'), 'Mini Adam bleibt nach dem Besuch im Lokal sitzen');
  }
  ok(schoten > 600 && gesehen.size === 7, `${schoten} Bilder, gesehen: ${[...gesehen]}`);
  console.log(`Ed Debbie’s: ${dauern.map(([lage, s]) => `${lage} ${s.toFixed(0)} s`).join(', ')}; ${schoten} Bilder angesehen`);
}

console.log(`eddebevics-test: ${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
