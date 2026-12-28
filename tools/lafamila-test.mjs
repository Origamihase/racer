// Prüft die Großfamilie in Gifhorn und ihren Hausmeister (src/data-lafamila.js, src/game/lafamila.js, src/world/xxl/lafamila.js):
// node tools/lafamila-test.mjs
// - Vorrat: Jede Zeile hat ihren Beleg im Wissensarchiv, ist nach dem Füllen fertig und passt in den Chat. Der echte Name
//   der Kette steht in keinem Text des Spiels.
// - Ort: Der Hausmeister steht nur in Gifhorn, am Bordstein kurz hinter der Mitte des Brunnenplatzes, frei von allem, was
//   dort sonst steht. Fürs Selfie tritt er vor, ist mit der winkenden Hand ganz im Bild und steht danach wieder da wie
//   vorher. Der Verkehr würfelt davon unberührt.
// - Ablauf bei jedem Tempo: Er ruft genau einmal je Durchfahrt, wenn der Wagen bei ihm ist, danach sind die Frequenzen weg,
//   und erst wenn sie wieder da sind, reden OMI und Chat darüber, er winkt, und das Selfie erscheint. Der Lautsprecher ruft
//   nur, wenn bis dahin noch Zeit ist. Redet gerade jemand, wartet er; kommt er nicht mehr dran, passiert nichts.
// - Ist Gifhorn das Ziel, hat er das letzte Wort der Folge BrunnenTV, und sie hat keine Rubrik, die OMIs Satz bräuchte. Wer
//   bald darauf wiederkommt, dem winkt er nur.
// - Fünf Sterne: Hupen neben ihm zählt einmal je Stream, woanders nicht.
// - In den anderen Orten fragt der Chat ab und zu nach der Großfamilie: nie in Gifhorn, selten, und jedes Gespräch passt zum Ort.
// - Unterwegs erkennt der Chat den Lkw der Großfamilie und den Transporter des Hausmeisters, jeden einmal je Stream: wenn er
//   lesbar vor Mini Adam fährt, nicht dahinter, nicht zu weit weg und nicht verdeckt.
// - Beim Transporter warnt der Chat vor dem Hupen, wenn die Hupe gerade niemand anderem gilt. Hupt Mini Adam trotzdem, ruft
//   der Hausmeister, und die Frequenzen sind weg, höchstens alle 15 Minuten; genauso, wenn einer aus dem Chat per
//   Fernsteuerung hupt. Hupt niemand, ist der Chat erleichtert. Der große Auftritt in Gifhorn bleibt davon unberührt.
// - Im echten Spiel (stream-sim): Nach seinem Funkloch meldet sich nicht der Streaming-Server, nach jedem anderen schon.
// - Der Chat will nach Gifhorn, bis dort eine Folge im Album steht (game/navi.js vorliebe): In seiner Umgebung ist es so
//   lange eines der häufigsten Gebote, aber nie die Mehrheit. Von weiter weg bietet es niemand, und danach zählt es wie jeder Ort.
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { quellenFehler } from './lib/quellen.mjs';
import { dateien, zeichenketten } from './lib/quelltexte.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen, distKm } = await import('../src/map/graph.js');
const { MODELLSTADT } = await import('../src/world/kit/ortsprofil.js');
const { AKTIONEN, VOICES } = await import('../src/data.js');
const { SPEDITIONEN, TRANSPORTER } = await import('../src/data-aufschriften.js');
const { LAFAMILA_TEXT, SPRECHER } = await import('../src/data-lafamila.js');
const { FAMILA, LaFamila } = await import('../src/game/lafamila.js');
const { LAFAMILA, laFamilaOf, buildLaFamila } = await import('../src/world/xxl/lafamila.js');
const { squareOf, buchtOf, limitsFor } = await import('../src/world/xxl/plan.js');
const { MARKT: MARKTZEIT } = await import('../src/world/xxl/marktbucht.js');
const { PROFILES } = await import('../src/game/trip.js');
const { TESLA } = await import('../src/models/tesla.js');
const { mitSelfie } = await import('../src/main/selfie.js');
const { TV } = await import('../src/world/xxl/brunnentv.js');
const { estimateSpeech } = await import('../src/speech.js');
const { VMAX_KMH } = await import('../src/game/player.js');
const { Traffic } = await import('../src/world/traffic.js');
const { fmtCent, fmtNum } = await import('../src/util.js');
const { makeStream } = await import('./stream-sim.mjs');
const { renderAbspann } = await import('./lib/abspann.mjs');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};
const GIFHORN = places.find((p) => p.key === 'Gifhorn');
const T = LAFAMILA_TEXT;

// --- 1. Vorrat ------------------------------------------------------------------------------------------------------
const alle = [
  ...T.ausruf.flatMap((a) => [{ t: a.t, q: a.q, art: 'ausruf', rede: true }, ...a.chat.map((t) => ({ t, q: a.q, art: 'echo' }))]),
  ...['wer', 'da', 'danach', 'winkt', 'sterne', 'gehupt', 'gerettet'].flatMap((art) => T[art].map((l) => ({ ...l, art }))),
  { ...T.ruf, art: 'ruf', rede: true },
  ...T.omi.map((l) => ({ ...l, art: 'omi', rede: true })),
  { ...T.james, art: 'james', felder: ['name', 'betrag'] },
  { t: T.selfie.zeile, q: T.selfie.q, art: 'selfie' },
  ...T.selfie.chat.map((l) => ({ ...l, art: 'selfiechat' })),
  ...T.frage.flatMap((f, i) => f.z.map((t, j) => ({ t, q: f.q, art: 'frage', felder: ['ort', 'km'], f, i, j }))),
  ...Object.values(T.wagen).flatMap((liste) => liste.flatMap((f) => f.z.map((t) => ({ t, q: f.q, art: 'wagen' })))),
];
ok(new Set(alle.map((l) => l.t)).size === alle.length, 'eine Zeile steht doppelt im Vorrat');
const LANG = places.reduce((a, p) => (p.name.length > a.length ? p.name : a), '');
for (const l of alle) {
  for (const f of quellenFehler(l.q)) ok(false, `„${l.t}“: ${f}`);
  for (const [, f] of l.t.matchAll(/\{(\w+)\}/g)) ok((l.felder ?? []).includes(f), `„${l.t}“: {${f}} füllt hier niemand`);
  ok((l.t.match(/„/g) ?? []).length === (l.t.match(/“/g) ?? []).length && !/["']/.test(l.t), `„${l.t}“: Anführungszeichen`);
  const voll = l.t.replace('{ort}', LANG).replace('{km}', '1.234').replace('{name}', 'x'.repeat(16)).replace('{betrag}', '5,00 €');
  ok(voll.length <= 92, `„${voll}“ hat ${voll.length} Zeichen, das passt nicht in den Chat`);
  // (was gesprochen wird, trägt keine Zeichen, die niemand sprechen kann)
  if (l.rede) ok(!/[^\p{Script=Latin}\d\s.,:!?–-]/u.test(l.t), `„${l.t}“ lässt sich nicht sprechen`);
}
for (const f of T.frage) {
  ok(f.z.length >= 2 && f.z.length <= 3, `„${f.z[0]}“: ${f.z.length} Zeilen`);
  for (const k of [f.nur, f.ausser]) ok(!k || places.some((p) => p.key === k), `den Ort ${k} gibt es nicht`);
}
ok(VOICES.hausmeister && VOICES.kassandra, 'eine Stimme fehlt');
for (const t of [T.tipp, T.warnung]) for (const [, f] of t.matchAll(/\{(\w+)\}/g)) ok(f === 'taste', `„${t}“: {${f}} füllt hier niemand`);

// Der echte Name der Kette steht in keinem Text, auch nicht der alte Parodiename: Der Markt heißt überall „Die Großfamilie“
// (der Eigentümer, 28.12.2026: „Wir sollten hier auch nicht den originalen Namen verwenden“)
let genannt = 0;
for (const f of dateien('src')) {
  for (const { text, zeile } of zeichenketten(readFileSync(new URL('../' + f, import.meta.url), 'utf8'))) {
    // (Kennungen – 'laFamila', './lafamila.js' – liest niemand)
    ok(!/(?<![\w/])(La[ -])?famil(?:a|ia)(?!\w|\.js)/i.test(text), `${f}:${zeile}: „${text}“ – im Spiel heißt der Markt „Die Großfamilie“`);
    if (/Großfamilie/.test(text)) genannt++;
  }
}
ok(genannt >= 15, `nur ${genannt} Nennungen gefunden, die Suche sieht nicht richtig hin`);

// --- 2. Der Ort ------------------------------------------------------------------------------------------------------
const K = createCityKit(W);
// Anders als die Hundebucht waren die älteren Markierungen noch flache Klötze 12 mm über
// dem Asphalt. Die drei Teile der Nadel lagen sogar im Abstand von nur 2 bzw. 4 mm übereinander.
{
  const markt = K.compose([{ g: K.kitOf('laFamila').geo('laFamila'), x: 0, y: 0, z: 0, ry: 0 }]);
  const linien = new Set(), streifen = new Set(), nadel = new Set();
  for (const m of markt.children) {
    const { position: pos, normal } = m.geometry.attributes;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i) - K.STREET.top;
      if (z > -6 || z < -12.1 || h < 0.001 || h > 0.06) continue;
      // Nur waagerechte Oberseiten, damit die Räder der Einkaufswagen nicht mitzählen.
      if (normal.getY(i) < 0.999) continue;
      const art = x > 3 && x < 8 ? streifen : x > 0.3 && x < 2 ? nadel : linien;
      art.add(Math.round((art === nadel ? h : art === streifen ? z : x) * 1000));
      ok(h >= 0.03 && m.material.polygonOffset && m.material.polygonOffsetUnits < 0, 'Bodenmarkierung ohne Abstand und Tiefenversatz bei ' + [x, h, z]);
    }
  }
  ok(linien.size === 24 && streifen.size === 12, 'Die Großfamilie braucht zwölf Buchtenlinien und sechs Zebrastreifen');
  ok(nadel.size === 1, 'Die Nadel muss aus aneinanderliegenden Flächen auf einer Höhe bestehen');
  K.release(markt);
}


const sektion = (p, s0, o = {}) => ({ kind: 'stadt', place: p.i, s0, s1: s0 + townLen(p.pop), spotS: s0 + townLen(p.pop) * 0.6, ...o });
const S0 = sektion(GIFHORN, 0);
// … und der Ort, in dem die Fahrt beginnt: Der Wagen steht mitten darin, bei 0 (game/trip.js)
const START = sektion(GIFHORN, -300, { start: true, s1: 200, spotS: 0 });
const plan = townPlan(K, S0);
{
  const L = laFamilaOf(S0);
  const platz = plan.squares.find((q) => q.kind === 'main');
  ok(L && Math.abs(L.mitte - (platz.u0 + platz.u1) / 2) < 1 && Math.abs(squareOf(S0).s - L.mitte) < 1e-6, 'Großfamilie: Die Mitte ist nicht die des Brunnenplatzes');
  ok(L.u > plan.goal && L.u < plan.goal + 25 && L.s === L.u, `der Hausmeister steht bei u ${L.u}, der Wagen hält bei ${plan.goal}`);
  ok(plan.items.some((it) => it.name === 'laFamila'), 'in Gifhorn steht keine Großfamilie');
  for (const p of places) if (p !== GIFHORN) ok(laFamilaOf(sektion(p, 0)) === null, `${p.name}: ein zweiter Hausmeister`);
  ok(laFamilaOf(null) === null && laFamilaOf({ kind: 'land' }) === null, 'Die Großfamilie auf der Landstraße');
  // Hausmeister, Verbotsschild und Pylon stehen frei von allem, was dort steht, auch vom Laden an der Parkbucht
  // (data-platzladen.js) und vom kleinsten Weihnachtsmarkt Deutschlands (data-weihnachtsmarkt.js), auf der Durchfahrt und
  // dort, wo die Fahrt in Gifhorn beginnt
  for (const [wo, sec] of [['Durchfahrt', S0], ['Startort', START]]) {
    const { mitte } = laFamilaOf(sec);
    const [sonst, advent] = ['', 'winter'].map((markt) => townPlan(K, sec, markt));
    ok(advent.items.some((it) => it.name === 'xmasSchildGifhorn'), `${wo}: Im Advent steht in Gifhorn kein Weihnachtsmarkt, die Prüfung sieht ihn nicht`);
    ok(sonst.items.some((it) => /^platz/.test(it.name)), `${wo}: An der Parkbucht in Gifhorn steht kein Laden, die Prüfung sieht ihn nicht`);
    const q = sonst.squares.find((sq) => sq.kind === 'main');
    ok(Math.abs(mitte - (q.u0 + q.u1) / 2) < 1 && sonst.items.some((it) => it.name === 'laFamila' && Math.abs(-it.z - mitte) < 10), `${wo}: Der Platz liegt bei u ${(q.u0 + q.u1) / 2}, der Hausmeister rechnet mit ${mitte}`);
    for (const [zeit, ort] of [['', sonst], ['winter', advent]]) {
      MARKTZEIT.zeit = zeit;
      const { x: xm, u: um } = laFamilaOf(sec);
      for (const [wer, x, u, hw, hd] of [['Hausmeister', xm, um, 0.45, 0.45], ['Verbotsschild', LAFAMILA.schild.x, mitte + LAFAMILA.schild.nach, 0.55, 0.2], ['Pylon', LAFAMILA.pylon.x, mitte - LAFAMILA.pylon.vor, 3.25, 0.5]]) {
        for (const it of ort.items) {
          const f = it.fp;
          if (!f || /^(plaza|lawn)/.test(it.name) || /_(walk|stand|sit|wave|cheer|film)/.test(it.name)) continue;
          const [c, s] = [Math.abs(Math.cos(f.ang)), Math.abs(Math.sin(f.ang))];
          const [bx, bz] = [f.hw * c + f.hd * s, f.hw * s + f.hd * c];
          ok(Math.abs(f.cx - x) >= hw + bx || Math.abs(-f.cz - u) >= hd + bz, `${wo}${zeit && ' im Advent'}: ${wer} steckt in ${it.name} (x ${f.cx.toFixed(1)}, u ${(-f.cz).toFixed(1)})`);
        }
      }
      // … und von Mini Adams Wagen, wo immer er dort hinkommt (plan.js limitsFor), auch in der Parkbucht
      // (Codex, 22.12.2026: Der Hausmeister stand mitten in ihrer Einfahrt). Gebaut steht er, wo laFamilaOf es sagt.
      ok(buchtOf(sec), `${wo}${zeit && ' im Advent'}: keine Parkbucht, die Prüfung sieht nicht richtig hin`);
      const da = buildLaFamila(K, laFamilaOf(sec)).group.children.find((o) => o.name.startsWith('Hausmeister')).position;
      ok(Math.abs(da.x - xm) < 1e-6 && Math.abs(da.z + um) < 1e-6, `${wo}: Gebaut steht der Hausmeister bei x ${da.x}, u ${-da.z}`);
      const trip = { s: 0, x: 9, section: sec, cur: { sections: [sec] }, profile: () => ({ ...PROFILES.stadt, kind: 'stadt', sec, closing: 0 }) };
      for (const [wer, x, u, r] of [['Hausmeister', da.x, -da.z, 0.35], ['Verbotsschild', LAFAMILA.schild.x, mitte + LAFAMILA.schild.nach, 0.06]]) {
        let luft = Infinity;
        for (let d = -TESLA.length / 2 - r; d <= TESLA.length / 2 + r; d += 0.1) {
          trip.s = sec.s0 + u + d;
          luft = Math.min(luft, x - r - (limitsFor(trip, {}).right + TESLA.width / 2));
        }
        ok(luft >= 0.2, `${wo}${zeit && ' im Advent'}: Zwischen dem Wagen und ${wer} bleiben ${luft.toFixed(2)} m`);
      }
    }
    MARKTZEIT.zeit = '';
  }
  // (beim Bau und beim Selfie, für das Mini Adam ein zweites Mal gebaut wird, zieht nichts eine Zahl aus dem Zufall des
  // Spiels: Sonst führe der Verkehr danach anders)
  const kamera = new PerspectiveCamera(48, 4 / 3);
  const wurf = Math.random;
  let gezogen = 0;
  Math.random = () => (gezogen++, wurf());
  const F = buildLaFamila(K, L);
  ok(gezogen === 0, `vor der Großfamilie zieht der Bau ${gezogen} Zahlen aus Math.random`);
  gezogen = 0;
  const teile = F.group.children.length;
  let drauf = 0;
  mitSelfie(kamera, F, () => (drauf = F.group.children.length));
  ok(gezogen === 0, `das Selfie zieht ${gezogen} Zahlen aus Math.random`);
  ok(drauf === teile + 1 && F.group.children.length === teile, `Selfie: Mini Adam steht ${drauf - teile}-mal davor, danach noch ${F.group.children.length - teile}-mal`);
  Math.random = wurf;
  F.update(1, L.u - 20);
  F.hausmeister('wild');
  for (let i = 0; i < 60; i++) F.update(1 + i / 30, L.u - 20);
  const mann = F.group.children.find((c) => c.name.startsWith('Hausmeister'));
  // (er ist je Form ein Netz, zu sehen ist eins: kit/leben.js einzelnerRaten)
  const koerper = () => mann.children.find((c) => c.visible && c.name.startsWith('Menschen'));
  const stand = () => JSON.stringify([mann.position.toArray(), mann.rotation.y, F.haltung, koerper().name, ...koerper().geometry.attributes.position.array], (k, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 + 0 : x));
  const vorher = stand();
  let foto = null;
  F.posiert([18, -8], [15, -7], () => (foto = { x: mann.position.x, u: -mann.position.z, ry: mann.rotation.y, haltung: F.haltung }));
  ok(foto && foto.x === 18 && Math.abs(foto.u - (L.mitte - 8)) < 1e-6 && foto.haltung === 'nett', `Selfie: Er steht bei ${JSON.stringify(foto)}`);
  // (sein Gesicht zeigt nach +z, gedreht um ry: zur Kamera heißt hier nach −x und zu größerem u)
  ok(foto && Math.sin(foto.ry) < -0.9, 'Selfie: Er schaut nicht in die Kamera');
  ok(stand() === vorher, 'nach dem Selfie steht er anders da als vorher');
  // … und auf dem echten Selfie (main/selfie.js) ist er vom Gürtel bis zur winkenden Hand ganz im Bild, die Hand über dem Kopf
  let rand = null;
  mitSelfie(kamera, F, () => {
    const adam = F.group.children.at(-1);
    const mikro = adam.getObjectByName('mic');
    ok(mikro.visible && mikro.parent === adam.getObjectByName('armR').skeleton.bones[2], 'Selfie ohne Mikrofon in der Hand');
    mikro.updateWorldMatrix(true, false);
    const schaum = new Vector3(0, 0.122, 0).applyMatrix4(mikro.matrixWorld);
    const blick = kamera.position.clone().sub(schaum).normalize();
    ok(new Vector3(0, 0, 1).transformDirection(mikro.matrixWorld).dot(blick) > 0.8, 'LIVE ist beim Selfie am Rand abgeschnitten');
    const hand = mikro.parent.getWorldPosition(new Vector3());
    ok(schaum.y > hand.y + 0.08 && schaum.distanceTo(adam.getObjectByName('headMesh').getWorldPosition(new Vector3())) > 0.24, 'Mikrofon kippt oder trifft den Kopf');
    for (const p of [hand, schaum]) {
      p.project(kamera);
      ok(Math.abs(p.x) < 0.92 && Math.abs(p.y) < 0.92 && Math.abs(p.z) < 1, 'Mikrofon oder Faust abgeschnitten');
    }
    const P = koerper().geometry.attributes.position;
    mann.updateWorldMatrix(true, false);
    const bild = Array.from({ length: P.count }, (_, e) => new Vector3().fromBufferAttribute(P, e)).filter((q) => q.y > 1).map((q) => ({ hoch: q.y, ...q.applyMatrix4(mann.matrixWorld).project(kamera) }));
    rand = { quer: Math.max(...bild.map((q) => Math.abs(q.x))), oben: Math.max(...bild.map((q) => q.y)), hoch: Math.max(...bild.map((q) => q.hoch)) };
  });
  ok(rand.quer < 0.97 && rand.oben < 0.97, `Selfie: Der Hausmeister reicht bis ${(rand.quer * 100).toFixed(0)} % zum Rand und ${(rand.oben * 100).toFixed(0)} % nach oben, seine Hand ist abgeschnitten`);
  ok(rand.hoch > 1.75, `Selfie: Er winkt nicht (höchster Punkt ${rand.hoch.toFixed(2)} m)`);
  let geworfen = false;
  try {
    F.posiert([18, -8], [15, -7], () => {
      throw new Error('Grafik weg');
    });
  } catch {
    geworfen = true;
  }
  ok(geworfen && stand() === vorher, 'geht beim Selfie etwas schief, bleibt er vor dem Markt stehen');
}

// --- 3. Ein Spiel, gerade so viel davon, wie der Hausmeister braucht -------------------------------------------------
const echt = Math.random;
const gesperrt = () => {
  throw new Error('Math.random');
};
Math.random = gesperrt;
/** g.log: was wann kam, [{ t, d (m bis zum Hausmeister), art, … }]. */
function spiel(saat = 1, t = 0) {
  const g = {
    t, tv: null, charging: null, automat: null, halt: null, funkloch: 0, voiceUntil: 0, dsHold: 0, clock: 14 * 60, T: { funkloch: 30 }, player: { s: 0, speed: 0 },
    navi: { target: null, stopping: false }, later_: [], log: [], tvt: 0, hornKey: () => 'Leertaste', audio: { marktGong() {}, rauschen() {} },
  };
  const merke = (art, o) => g.log.push({ t: g.t, d: g.lage ? g.lage.s - g.player.s : NaN, v: g.player.speed, funk: g.funkloch > 0, haltung: g.haltung, art, ...o });
  g.later = (d, fn) => g.later_.push({ at: g.t + d, fn });
  g.laterGeld = (d, euro, fn) => g.later_.push({ at: g.t + d, fn });
  g.donate = (name, euro, zweck, { line }) => merke('geld', { name, euro, zweck, text: line });
  g.ui = {
    chat: (c) => merke('chat', c),
    toast: (text, kind, key) => merke('tipp', { text, key }),
    dropKey: (key) => merke('tippweg', { key }),
    noticeBusy: () => !!g.rand,
    megafon: (text, dur, buyer, label) => {
      const l = { t: dur };
      merke('untertitel', { text, dur, label, line: l });
      return l;
    },
    selfie: (sec, fertig) => {
      merke('selfie', { sec });
      if (!g.keinFoto) g.later(0.1, () => fertig('data:foto'));
    },
    foto: (url, titel, zeile, ort) => merke('foto', { url, titel, zeile, ort }),
  };
  // eine Sprachausgabe mit Warteschlange auf der Spieluhr (speech.js: einer nach dem anderen, wer zu lange wartet, verfällt)
  g.speech = {
    queue: [], busy: false, jetzt: null,
    say(text, voice, o = {}) {
      this.queue.push({ text, voice, o, seit: g.t });
      this.tick();
      return estimateSpeech(text, VOICES[voice]?.rate);
    },
    tick() {
      if (this.jetzt && g.t >= this.jetzt.ende) this.jetzt = null;
      for (const q of this.queue.filter((x) => g.t - x.seit > (x.o.stale ?? 6))) {
        this.queue.splice(this.queue.indexOf(q), 1);
        q.o.onDrop?.();
      }
      // (in einer Folge spricht nur, was zu ihr gehört: speech.js episode)
      for (let i; !this.jetzt && (i = this.queue.findIndex((x) => !g.tv || x.o.episode)) >= 0; ) {
        const [q] = this.queue.splice(i, 1);
        const d = estimateSpeech(q.text, VOICES[q.voice]?.rate);
        this.jetzt = { ...q, ende: g.t + (q.o.gong?.sec ?? 0) + d };
        const los = () => {
          merke('rede', { voice: q.voice, text: q.text, sek: d });
          q.o.onStart?.(d);
        };
        if (q.o.gong) g.later(q.o.gong.sec, los);
        else los();
      }
      this.busy = !!this.jetzt;
    },
  };
  g.say = (text, mood, o) => g.speech.say(text, 'omi', o);
  g.bildWeg = (sek, o) => {
    merke('weg', { sek, ...o });
    g.funkloch = sek;
    g.danach = o.danach;
  };
  g.world = {
    trip: () => ({ cur: g.cur }),
    hausmeister: (sec, haltung) => {
      ok(sec === g.sec, 'ein Hausmeister in einem fremden Ort');
      g.haltung = haltung;
      merke('haltung', { name: haltung });
    },
  };
  g.famila = new LaFamila(g);
  g.famila.reset(saat);
  g.hin = (p = GIFHORN, vor = 300, o = {}) => {
    const s0 = g.player.s + vor;
    g.sec = sektion(p, s0, o);
    g.lage = laFamilaOf(g.sec);
    g.haltung = 'ruhe';
    g.cur = { sections: [{ kind: 'land', s0: s0 - 5000, s1: s0 }, g.sec, { kind: 'land', s0: g.sec.s1, s1: g.sec.s1 + 9000 }] };
  };
  g.tick = (kmh, dt = 1 / 20) => {
    g.t += dt;
    g.player.speed = kmh / 3.6;
    g.player.s += g.player.speed * dt;
    g.speech.tick();
    const dran = g.later_.filter((q) => q.at <= g.t);
    g.later_ = g.later_.filter((q) => q.at > g.t);
    for (const q of dran.sort((a, b) => a.at - b.at)) q.fn();
    if (g.funkloch > 0 && (g.funkloch -= dt) <= 0) g.danach?.();
    g.tvt = g.tv ? g.tvt + dt : 0; // so lange läuft die Folge schon
    g.famila.update();
  };
  /** Einmal ganz durch den Ort; kmh: das Tempo oder (g) => Tempo; mitte(g) vor jedem Bild. */
  g.fahrt = (kmh, mitte = () => {}, p = GIFHORN, vor = 300) => {
    g.hin(p, vor);
    while (g.player.s < g.sec.s1 + 400) {
      mitte(g);
      g.tick(typeof kmh === 'function' ? kmh(g) : kmh);
    }
    return g;
  };
  return g;
}
const von = (g, art) => g.log.filter((e) => e.art === art);
const pool = (art) => alle.filter((l) => l.art === art).map((l) => l.t);
const reden = (g, voice) => von(g, 'rede').filter((e) => e.voice === voice);

/** Prüft einen ganzen Auftritt: g.log einer Durchfahrt. ausgerufen: Es war Zeit für den Lautsprecher. */
function pruefeAuftritt(g, wo, ausgerufen) {
  const ruf = reden(g, 'hausmeister');
  const weg = von(g, 'weg');
  ok(ruf.length === 1 && ruf[0].text === T.ruf.t, `${wo}: Er ruft ${ruf.length}-mal`);
  ok(weg.length === 1, `${wo}: Die Frequenzen sind ${weg.length}-mal weg`);
  if (ruf.length !== 1 || weg.length !== 1) return;
  const [r, w] = [ruf[0], weg[0]];
  // er steht da, wenn er ruft: höchstens gut drei Sekunden voraus, und nur ein Stück hinter dem Wagen, wenn noch jemand sprach
  ok(r.d <= Math.max(FAMILA.ruf.weit, r.v * FAMILA.ruf.sek) + 1 && r.d >= -FAMILA.ruf.vorbei - r.v * 0.1, `${wo}: Er ruft ${r.d.toFixed(0)} m vor dem Wagen`);
  ok(r.haltung === 'wild', `${wo}: Beim Rufen steht er da wie „${r.haltung}“`);
  ok(w.t >= r.t + r.sek - 0.3, `${wo}: Die Frequenzen sind weg, ehe er fertig ist`);
  ok(w.sek === FAMILA.weg && w.text === T.anzeige && w.stumm === true, `${wo}: Das Funkloch ist ein anderes: ${JSON.stringify(w)}`);
  ok(g.T.funkloch >= FAMILA.funkloch, `${wo}: Gleich danach kommt noch ein Funkloch`);
  const unter = von(g, 'untertitel').filter((e) => e.label === SPRECHER.mann);
  ok(unter.length === 1 && unter[0].text === T.ruf.t, `${wo}: Was er ruft, steht nicht da`);
  // solange alles weg ist, sagt niemand etwas
  for (const e of g.log) if (e.funk) ok(['haltung', 'selfie'].includes(e.art) || (e.art === 'tippweg'), `${wo}: Im Funkloch kommt ${e.art} „${e.text}“`);
  const da = von(g, 'chat').filter((e) => pool('da').includes(e.text));
  ok(da.length === 1 && da[0].t > r.t && da[0].t < w.t, `${wo}: ${da.length}-mal erkennt ihn jemand`);
  // danach: OMI, drei Zeilen von dreien, er winkt, das Selfie
  const zurueck = w.t + w.sek;
  const omi = reden(g, 'omi');
  ok(omi.length === 1 && pool('omi').includes(omi[0].text) && omi[0].t >= zurueck - 0.1 && omi[0].t < zurueck + 9, `${wo}: OMI sagt ${omi.map((e) => e.text)}`);
  const danach = von(g, 'chat').filter((e) => pool('danach').includes(e.text));
  ok(danach.length === 3 && new Set(danach.map((e) => e.name)).size === 3 && new Set(danach.map((e) => e.text)).size === 3, `${wo}: ${danach.length} Zeilen danach`);
  ok(danach.every((e) => e.t > zurueck && e.haltung === 'nett'), `${wo}: Der Chat redet darüber, ehe es vorbei ist`);
  const sel = von(g, 'selfie');
  const foto = von(g, 'foto');
  ok(sel.length === 1 && sel[0].funk && sel[0].sec === g.sec, `${wo}: Das Selfie entsteht nicht im Rauschen`);
  ok(foto.length === 1 && foto[0].t > zurueck && foto[0].url === 'data:foto' && foto[0].titel === T.selfie.titel && foto[0].ort === 'Gifhorn', `${wo}: ${foto.length} Fotos`);
  const dazu = von(g, 'chat').filter((e) => pool('selfiechat').includes(e.text));
  ok(dazu.length === 1 && dazu[0].t > foto[0]?.t, `${wo}: Zum Selfie sagt der Chat ${dazu.length} Zeilen`);
  // der Lautsprecher, wenn noch Zeit ist: ein Name, zwei Zeilen, und er ist fertig, ehe der Hausmeister ruft
  const laut = reden(g, 'kassandra');
  ok(laut.length === (ausgerufen ? 1 : 0), `${wo}: Der Lautsprecher ruft ${laut.length}-mal`);
  if (laut.length) {
    const A = T.ausruf.find((a) => a.t === laut[0].text);
    ok(!!A && r.t >= laut[0].t + laut[0].sek - 0.1, `${wo}: Der Hausmeister fällt dem Lautsprecher ins Wort`);
    const c = von(g, 'chat').filter((e) => e.t < r.t + 0.3 && !pool('da').includes(e.text));
    ok(c.length === 2 && A.chat.includes(c[0].text) && pool('wer').includes(c[1].text) && c[0].name !== c[1].name, `${wo}: Zum Lautsprecher sagt der Chat ${c.map((e) => e.text)}`);
  }
  // Durchsagen und Studio warten so lange, danach nicht mehr
  ok(g.dsHold <= zurueck + 0.2, `${wo}: Die Durchsagen warten noch ${(g.dsHold - zurueck).toFixed(1)} s länger`);
  for (const e of g.log) ok(!/[{}]|undefined|NaN/.test(e.text ?? ''), `${wo}: unfertig „${e.text}“`);
  for (const e of von(g, 'chat')) ok(e.gag === true && e.name, `${wo}: „${e.text}“ von ${e.name}`);
}

const TOP = VMAX_KMH.at(-1) * 1.08;
const kommt = new Set();
for (let saat = 1; saat <= 120; saat++) {
  const kmh = [30, 50, 50, 70, 100, 140, 180, TOP][saat % 8];
  const g = spiel(saat, 100).fahrt(kmh);
  // (mit Vollgas ist der Wagen da, ehe der Lautsprecher fertig wäre)
  pruefeAuftritt(g, `Saat ${saat}, ${Math.round(kmh)} km/h`, kmh < 200);
  // (redet niemand sonst, steht er bis zum letzten Wort vor dem Wagen, und was Hupen bringt, steht dabei)
  const [r] = reden(g, 'hausmeister');
  ok(r.d - r.v * r.sek > 0, `Saat ${saat}, ${Math.round(kmh)} km/h: Beim letzten Wort ist der Wagen ${(r.v * r.sek - r.d).toFixed(0)} m an ihm vorbei`);
  const tipp = von(g, 'tipp');
  ok(tipp.length === 1 && tipp[0].t > r.t && tipp[0].t < r.t + r.sek, `Saat ${saat}, ${Math.round(kmh)} km/h: ${tipp.length} Hinweise aufs Hupen`);
  for (const e of g.log) if (e.text) kommt.add(e.text);
  const h = spiel(saat, 100).fahrt(kmh);
  const kurz = (x) => JSON.stringify(x.log.map((e) => [e.t, e.art, e.name, e.text]));
  ok(kurz(g) === kurz(h), `Saat ${saat}: zweimal dieselbe Fahrt, zweimal ein anderer Chat`);
}
for (const art of ['echo', 'wer', 'da', 'omi', 'danach', 'selfiechat']) for (const t of pool(art)) if (!T.ausruf[1].chat.includes(t)) ok(kommt.has(t), `„${t}“ kam nie`);

// Wechselndes Tempo, auch Stehenbleiben direkt vor ihm: Es bleibt bei genau einem Auftritt
for (let saat = 1; saat <= 60; saat++) {
  let kmh = 50;
  let gas = true;
  let steht = 0;
  const g = spiel(saat, 100).fahrt((x) => {
    if (saat % 3 === 0 && steht < 12 && x.lage.s - x.player.s < 10 + (saat % 5) * 9) return (steht += 1 / 20) && 0;
    if (kmh >= 90 + (saat % 5) * 30) gas = false;
    else if (kmh <= 25) gas = true;
    return (kmh += ((gas ? 6 : -9) * 3.6) / 20);
  });
  pruefeAuftritt(g, `Saat ${saat}, Gas und Bremse`, reden(g, 'kassandra').length > 0);
}

// Redet gerade jemand, wartet er und fällt niemandem ins Wort. Ist der Wagen danach schon weit weg, passiert nichts, sonst
// kommt er immer dran.
const dran = { ja: 0, nein: 0 };
for (let saat = 1; saat <= 80; saat++) {
  const g = spiel(saat, 100);
  const redet = 2 + (saat % 9);
  let sagt = false;
  g.fahrt(50, (x) => {
    if (sagt || x.lage.s - x.player.s > 60 + (saat % 7) * 10) return;
    sagt = true;
    x.speech.say('la '.repeat(Math.round(redet * 5)), 'board', { priority: true });
  });
  const wo = `Saat ${saat}, OMI redet ${redet} s lang`;
  const r = reden(g, 'hausmeister');
  if (r.length) pruefeAuftritt(g, wo, reden(g, 'kassandra').length > 0);
  else {
    ok(!von(g, 'weg').length && !von(g, 'foto').length && g.haltung !== 'wild', `${wo}: Er kam nicht dran, und trotzdem sind die Frequenzen weg`);
    ok(g.dsHold < g.t, `${wo}: Die Durchsagen warten für immer`);
  }
  // (so weit ist der Wagen vor ihm, wenn OMI fertig ist)
  const [o] = reden(g, 'board');
  const rest = o.d - o.v * o.sek;
  if (Math.abs(rest + FAMILA.ruf.vorbei) > o.v * 0.3) {
    const soll = rest > -FAMILA.ruf.vorbei;
    dran[soll ? 'ja' : 'nein']++;
    ok(r.length === (soll ? 1 : 0), `${wo}: Danach ist der Wagen ${rest.toFixed(0)} m vor ihm, und er ruft ${r.length}-mal`);
  }
  const alleReden = von(g, 'rede');
  for (let i = 1; i < alleReden.length; i++) ok(alleReden[i].t >= alleReden[i - 1].t + alleReden[i - 1].sek - 0.1, `${wo}: Zwei reden auf einmal`);
}
ok(dran.ja > 20 && dran.nein > 5, `Redet vorher jemand: ${dran.ja}-mal müsste er noch drankommen, ${dran.nein}-mal nicht mehr – die Fahrten prüfen nur eins davon`);

// Eine Szene kommt dazwischen, während er ruft: kein Funkloch, und er beruhigt sich
for (const szene of ['tv', 'charging', 'automat', 'halt']) {
  const g = spiel(3, 100);
  g.fahrt(50, (x) => {
    if (reden(x, 'hausmeister').length && !x[szene] && !x.vorbei) {
      x[szene] = {};
      x.vorbei = x.t + 20;
    }
    if (x[szene] && x.t > x.vorbei) x[szene] = null;
  });
  ok(reden(g, 'hausmeister').length === 1 && !von(g, 'weg').length && g.haltung === 'nett', `${szene} beginnt, während er ruft: ${von(g, 'weg').length} Funklöcher, er steht da wie „${g.haltung}“`);
}

// --- 4. Gifhorn ist das Ziel, der Startort, oder der Wagen kommt bald wieder -------------------------------------------
for (let saat = 1; saat <= 40; saat++) {
  // Ist Gifhorn das Ziel, hält der Wagen neben dem Brunnen, 14 m vor ihm. In der Folge hat er das letzte Wort (nachRuf, an
  // Stelle von OMIs Satz). Ließe ihn eine Folge nicht zu Wort kommen, käme er gleich danach
  const ohne = saat % 4 === 0;
  const wo = `Saat ${saat}, Gifhorn ist das Ziel${ohne ? ', in der Folge kommt er nicht zu Wort' : ''}`;
  const g = spiel(saat, 100);
  g.navi.target = { place: GIFHORN.i };
  g.hin();
  const halt = g.sec.s0 + plan.goal - 2;
  while (g.player.s < halt - 15) g.tick(50);
  g.navi.stopping = true;
  while (g.player.s < halt) g.tick(25);
  g.navi.stopping = false;
  g.navi.target = null;
  g.halt = {};
  for (let i = 0; i < 40; i++) g.tick(0);
  g.halt = null;
  ok(g.famila.dran(TV.nomi), `${wo}: Zu Beginn der Folge steht nicht fest, dass er das letzte Wort hat`);
  g.tv = {};
  while (g.tvt < TV.nomi) g.tick(0);
  ok(!g.log.length, `${wo}: Vor dem Ruf „Schöner Brunnen!“ kommt ${g.log[0]?.art} „${g.log[0]?.text}“`);
  if (!ohne) ok(g.famila.nachRuf() === true && g.famila.nachRuf() === false && !g.famila.dran(), `${wo}: Er will nicht oder zweimal das letzte Wort`);
  while (g.tvt < TV.end) g.tick(0);
  g.tv = null;
  const ab = g.t;
  let v = 0;
  while (g.player.s < g.sec.s1 + 300) g.tick((v = Math.min(50, v + 0.5)));
  pruefeAuftritt(g, wo, false);
  const [r] = reden(g, 'hausmeister');
  ok(ohne ? r?.t >= ab + FAMILA.nach - 0.1 : r?.t < ab && r.d > 10, `${wo}: Er ruft ${(r?.t - ab).toFixed(1)} s nach der Folge, ${r?.d.toFixed(0)} m vor dem Wagen`);
  ok(von(g, 'weg')[0]?.t > ab, `${wo}: Die Frequenzen sind mitten in der Folge weg`);
  const tipp = von(g, 'tipp');
  ok(tipp.every((e) => e.t >= ab) && (ohne || tipp.length === 1), `${wo}: ${tipp.length} Hinweise aufs Hupen, ${(tipp[0]?.t - ab).toFixed(1)} s nach der Folge`);
}
for (let saat = 1; saat <= 40; saat++) {
  // Startort (world/xxl/plan.js startPlatz): Der Wagen rollt mit 30 km/h aus dem Ladepark und fährt gleich darauf 48. Zuerst
  // redet Mini Adam: Nach der ganzen Startszene ist er fertig, wer sie überspringt, hört „Wir sind live.“ und „Partypeople!“
  // noch fast vier Sekunden lang. Dann ruft der Hausmeister, und der Wagen fährt noch auf ihn zu
  const g = spiel(saat, 0);
  g.hin(GIFHORN, START.s0, { start: true, s1: START.s1 });
  const redet = saat % 5 && 0.8 * (saat % 5) + 0.6;
  if (redet) g.speech.say('la '.repeat(Math.round(redet * 5)), 'adam', { priority: true });
  let v = 30;
  while (g.player.s < 700) g.tick((v = Math.min(48, v + 0.6)));
  const wo = `Saat ${saat}, Startort Gifhorn, Mini Adam redet ${redet} s`;
  pruefeAuftritt(g, wo, false);
  const [r] = reden(g, 'hausmeister');
  ok(r?.d > 30 && r.d - r.v * r.sek > -12, `${wo}: Er ruft ${r?.d.toFixed(0)} m vor dem Wagen und bis ${(r?.d - r?.v * r?.sek).toFixed(0)} m`);
}
{
  // gleich noch einmal, dann nach einer langen Runde
  const g = spiel(5, 100).fahrt(50);
  const [n, bis] = [g.log.length, g.famila.frei];
  g.fahrt(50);
  const neu = g.log.slice(n);
  ok(g.t < bis && !neu.some((e) => ['rede', 'weg', 'selfie'].includes(e.art)), 'er löscht die Frequenzen gleich noch einmal');
  const gruss = neu.filter((e) => e.art === 'chat');
  ok(gruss.length === 1 && pool('winkt').includes(gruss[0].text) && gruss[0].d > 0 && gruss[0].haltung === 'nett', `beim zweiten Mal: ${gruss.map((e) => e.text)}`);
  while (g.t < bis) g.tick(0, 1);
  const m = g.log.length;
  g.fahrt(50);
  const spaet = g.log.slice(m);
  ok(spaet.filter((e) => e.art === 'weg').length === 1, 'nach einer Viertelstunde bleibt er stumm');
  const namen = reden(g, 'kassandra').map((e) => e.text);
  ok(namen.length === 2 && namen[0] === T.ausruf[0].t && namen[1] === T.ausruf[1].t, `der Lautsprecher ruft ${namen}`);
  ok(g.famila.report().n === 2, `${g.famila.report().n}-mal gelöscht`);
  g.famila.reset(9);
  ok(g.famila.report().n === 0 && !g.famila.szene && !g.famila.hupeOffen(), 'ein neuer Stream beginnt mit den alten Frequenzen');
}

// --- 5. Fünf Sterne --------------------------------------------------------------------------------------------------
for (let saat = 1; saat <= 60; saat++) {
  const kmh = [30, 50, 70, 100][saat % 4];
  const bei = [20, 5, -5, -12, -20][saat % 5]; // so weit voraus ist er, wenn Adam hupt
  const wo = `Saat ${saat}, ${kmh} km/h, Hupe ${bei} m vor ihm`;
  const g = spiel(saat, 100);
  let galt = null;
  g.fahrt(kmh, (x) => {
    if (galt !== null || x.lage.s - x.player.s > bei) return;
    const offen = x.famila.hupeOffen();
    galt = x.famila.honk();
    ok(galt === offen, `${wo}: hupeOffen sagt ${offen}, das Hupen galt ihm: ${galt}`);
    ok(!x.famila.honk() && !x.famila.hupeOffen(), `${wo}: Das zweite Hupen gilt ihm auch`);
  });
  const geld = von(g, 'geld');
  const sterne = von(g, 'chat').filter((e) => pool('sterne').includes(e.text));
  ok(galt === true, `${wo}: Das Hupen galt nicht ihm`);
  ok(geld.length === 1 && geld[0].euro === FAMILA.lohn && geld[0].zweck === T.zweck && geld[0].text.includes(fmtCent(FAMILA.lohn)) && geld[0].text.startsWith(geld[0].name), `${wo}: ${geld.length} Spenden, ${geld[0]?.text}`);
  ok(sterne.length === 2 && sterne[0].name !== sterne[1].name && sterne.every((e) => e.name !== geld[0]?.name && !e.funk) && !geld[0]?.funk, `${wo}: ${sterne.length} Bewertungen`);
  const tipp = von(g, 'tipp');
  ok(tipp.length <= 1 && tipp.every((e) => e.text.includes('(Leertaste)') && e.key === 'hausmeister'), `${wo}: ${tipp.length} Hinweise`);
  if (tipp.length) ok(von(g, 'tippweg').some((e) => e.t >= tipp[0].t), `${wo}: Nach dem Hupen steht der Hinweis noch da`);
}
{
  const g = spiel(4, 100);
  let daneben = 0;
  g.fahrt(50, (x) => {
    // (weit davor, oder wenn längst niemand mehr über ihn redet)
    const d = x.lage.s - x.player.s;
    if ((d > 60 || (d < -60 && !x.famila.laeuft)) && x.famila.honk()) daneben++;
  });
  ok(!daneben && !von(g, 'geld').length, `weit weg von ihm gilt das Hupen ${daneben}-mal ihm`);
  ok(von(g, 'tipp').length === 1, 'Was Hupen bringt, steht nie am Rand');
  const h = spiel(4, 100);
  h.rand = true;
  h.fahrt(50);
  ok(!von(h, 'tipp').length, 'der Hinweis drängt sich an den vollen Rand');
}

// --- 6. Die Frage in den anderen Orten ---------------------------------------------------------------------------------
const orte = places.filter((p) => ['Potsdam', 'Wolfsburg', 'Kapstadt', 'New York City', 'Frankfurt am Main', 'Cochem', 'Wien', 'Stuttgart', 'Weeze', 'Bacharach'].includes(p.key));
ok(orte.length === 10, `nur ${orte.length} Orte für die Frage`);
const gefragt = new Map();
for (let saat = 1; saat <= 120; saat++) {
  const g = spiel(saat);
  g.clock = 9 * 60 + ((saat * 77) % (15 * 60));
  const start = g.clock;
  const uhr = (x) => (x.clock = start + x.t / 60);
  const wo = `Saat ${saat}`;
  let fragen = 0;
  let letzte = -Infinity;
  for (let i = 0; i < 24; i++) {
    const p = i % 6 === 5 ? places.find((q) => q.key === MODELLSTADT) : orte[(saat * 3 + i * 7) % orte.length];
    const n = g.log.length;
    g.fahrt([30, 50, 70][saat % 3], uhr, p, 300);
    const neu = g.log.slice(n);
    if (neu.length) {
      fragen++;
      const f = T.frage.find((q) => neu.every((e, j) => e.text === (q.z[j] ?? '').replace('{ort}', p.name).replace('{km}', fmtNum(Math.round(distKm(GIFHORN.lat, GIFHORN.lon, p.lat, p.lon))))));
      ok(!!f && neu.length === f.z.length && neu.every((e) => e.art === 'chat'), `${wo}, ${p.name}: ${neu.map((e) => e.text).join(' | ')}`);
      ok(p.key !== MODELLSTADT, `${wo}: Frage nach der Großfamilie in der SkylineTV-LIVE-Stadt`);
      ok(f?.ausser !== p.key && (!f?.nur || f.nur === p.key), `${wo}: „${f?.z[0]}“ passt nicht nach ${p.name}`);
      ok(!f?.bis || (g.clock % 1440 < f.bis + 3 && g.clock % 1440 >= 480), `${wo}: „${f?.z[0]}“ um ${Math.floor((g.clock % 1440) / 60)} Uhr`);
      ok(new Set(neu.map((e) => e.name)).size === neu.length, `${wo}: Jemand antwortet sich selbst`);
      ok(neu[0].t - letzte >= FAMILA.frage.pause[0] - 1 && neu[0].t >= FAMILA.frage.erst[0], `${wo}: die nächste Frage nach ${(neu[0].t - letzte).toFixed(0)} s`);
      letzte = neu[0].t;
      if (f) gefragt.set(f, (gefragt.get(f) ?? 0) + 1);
    }
    for (let k = 0; k < 240; k++) g.tick(0, 1);
  }
  ok(fragen >= 1 && fragen <= Math.ceil(g.t / FAMILA.frage.pause[0]), `${wo}: ${fragen} Fragen in ${(g.t / 60).toFixed(0)} min`);
}
for (const f of T.frage) ok(gefragt.has(f), `„${f.z[0]}“ fragt nie jemand`);
// in einer Szene, im Funkloch und wenn der Chat gerade über ein Schild redet, fragt keiner
for (const [was, stelle] of [['Folge', (g) => (g.tv = {})], ['Laden', (g) => (g.charging = {})], ['Funkloch', (g) => (g.funkloch = 9)]]) {
  const g = spiel(2, 5000);
  g.fahrt(50, stelle, orte[0]);
  ok(!g.log.length, `${was}: „${g.log[0]?.text}“`);
}
{
  const g = spiel(2, 5000);
  g.hin(orte[0], 0);
  g.player.s += 60;
  g.famila.update(false);
  ok(!g.log.length && !g.later_.length, 'eine Frage nach der Großfamilie mitten im Gespräch über ein Ladenschild');
  g.famila.update(true);
  ok(g.log.length === 1 && g.later_.length, 'danach fragt auch keiner');
}
Math.random = echt;

// --- 7. Unterwegs --------------------------------------------------------------------------------------------------------
{
  // der echte Verkehr: ein Sattelzug, der die Plane der Großfamilie trägt, und der Transporter mit der Tafel des Hausmeisters
  const verkehr = new Traffic({ add() {} }, { emit() {} });
  const hole = (kind, firma, lane = 2) => {
    const c = verkehr.spawn(0, lane, { kind });
    // (gezogen wird aus einem Stapel, in dem jede Firma einmal drankommt, bevor sich eine wiederholt: Nach zwei Stapeln war
    // jede dabei. Bis 22.12.2026 waren es höchstens 80 Züge, das reichte für 40 Firmen, und 39 gibt es)
    for (let i = 0; i < 2 * Math.max(SPEDITIONEN.length, TRANSPORTER.length) && c.v.company !== firma; i++) c.v.neuBeschriften();
    ok(c.v.company === firma, `kein ${kind} trägt die Aufschrift „${firma}“`);
    return c;
  };
  const lkw = hole('lkw', 'Die Großfamilie');
  const bus = hole('transporter', 'Der Hausmeister');
  // sein Warnblinker, mitten in der Fahrt: 2 s lang, es sei denn, der Transporter warnblinkt ohnehin schon länger
  for (const schon of [0, 5]) {
    verkehr.t += 100;
    bus.warn = verkehr.t + schon;
    verkehr.warnt(bus, 2);
    const blinkt = [1.9, 2.1, 5.1].map((t) => {
      verkehr.blinker(Object.assign(bus, { blink: 0 }));
      const t0 = verkehr.t;
      verkehr.t = t0 + t;
      verkehr.blinker(bus);
      verkehr.t = t0;
      return bus.blink;
    });
    ok(blinkt.join() === (schon ? '2,2,0' : '2,0,0'), `der Warnblinker des Hausmeisters nach 1,9, 2,1 und 5,1 s: ${blinkt}${schon ? ' (er warnblinkte schon vorher)' : ''}`);
  }
  const hoch = hole('lkw', 'Leitplanken-Lutz', 3);
  ok(Object.keys(T.wagen).join() === [lkw, bus].map((c) => c.v.company).join(), `der Chat wartet auf ${Object.keys(T.wagen)}`);
  Math.random = gesperrt;
  /**
   * Wagen c mit dv m/s näher kommen lassen, das Heck von … bis Meter vor Mini Adam; davor: was sonst dort fährt, jeBild(d)
   * vor jedem Bild, dann ist er weg, und nach Sekunden vergehen. Was kam:
   */
  const naeher = (g, c, von, bis, { dv = 20, davor = [], jeBild = () => {}, nach = 5 } = {}) => {
    const n = g.log.length;
    g.traffic = { cars: [c, ...davor], shiftAt: (s) => verkehr.shiftAt(s), warnt: (wer, sek) => g.log.push({ t: g.t, art: 'blinkt', wer, sek }) };
    for (let d = von; d > bis; d -= dv / 20) {
      c.s = g.player.s + d + c.len / 2;
      jeBild(d);
      g.tick(0);
    }
    g.traffic.cars = [];
    for (let i = 0; i < nach * 20; i++) g.tick(0);
    return g.log.slice(n);
  };
  const naeherVon = (...a) => ({ log: naeher(...a) });
  const gesagt = new Set();
  for (let saat = 1; saat <= 60; saat++) {
    const g = spiel(saat, 100);
    g.player.x = [lkw.x - 3.75, lkw.x, lkw.x + 3.75][saat % 3];
    for (const c of saat % 2 ? [lkw, bus] : [bus, lkw]) {
      const firma = c.v.company;
      const wo = `Saat ${saat}, „${firma}“`;
      const t0 = g.t;
      const dv = [5, 12, 20, 30][saat % 4];
      const kam = naeher(g, c, 120, -40, { dv, nach: 12 });
      const neu = kam.filter((e) => e.art === 'chat').slice(0, 2);
      const f = T.wagen[firma].find((q) => q.z.join() === neu.map((e) => e.text).join());
      ok(f && neu.every((e) => e.gag) && new Set(neu.map((e) => e.name)).size === neu.length, `${wo}: ${neu.map((e) => `${e.name}: ${e.text}`).join(' | ')}`);
      gesagt.add(f);
      // (beim Hausmeister steht dazu am Rand die Warnung vor dem Hupen, und ist er weg, ohne dass jemand hupte, atmet einer
      // auf; zum Lkw kommt sonst nichts)
      const rest = kam.filter((e) => !neu.includes(e));
      if (c === lkw) ok(!rest.length, `${wo}: dazu noch ${rest.map((e) => e.art + ' ' + e.text)}`);
      else {
        const [warnung, weg, puh] = rest;
        ok(rest.length === 3 && warnung.art === 'tipp' && warnung.text === T.warnung.replace('{taste}', 'Leertaste') && Math.abs(warnung.t - neu[0].t) < 0.5, `${wo}: Am Rand steht ${warnung?.text}`);
        ok(weg?.art === 'tippweg' && weg.key === warnung.key && pool('gerettet').includes(puh?.text) && puh.t - warnung.t >= FAMILA.wagen.zeit - 0.1, `${wo}: Danach kommt ${rest.slice(1).map((e) => e.art + ' ' + e.text)}`);
        gesagt.add(puh?.text);
      }
      // (so weit war das Heck, als die erste Zeile dastand)
      const d = 120 - dv * ((neu[0]?.t ?? 0) - t0);
      ok(d <= FAMILA.wagen.bis && d > 20, `${wo}: Der Chat erkennt ihn ${d.toFixed(0)} m vor Mini Adam`);
      ok(!naeher(g, c, 120, -40, { dv, nach: 12 }).some((e) => e.art !== 'tippweg'), `${wo}: Der Chat erkennt ihn ein zweites Mal`);
    }
    g.famila.reset(saat + 1000);
    ok(naeher(g, lkw, 60, 0).length === 2, `Saat ${saat}: Im nächsten Stream erkennt ihn keiner mehr`);
  }
  for (const [firma, liste] of Object.entries(T.wagen)) for (const f of liste) ok(gesagt.has(f), `„${firma}“: „${f.z[0]}“ sagt nie jemand`);
  for (const t of pool('gerettet')) ok(gesagt.has(t), `„${t}“ sagt nie jemand`);
  // zu weit weg, hinter ihm oder in einer Szene: nichts; verdeckt: erst, wenn die Sicht frei ist
  const neu = (x = lkw.x) => Object.assign(spiel(5, 100), { player: { s: 0, speed: 0, x } });
  for (const [was, von, bis, stelle] of [
    ['weit weg', 200, FAMILA.wagen.bis + 1], ['hinter ihm', -1, -60], ['gleich zu Beginn', 60, 0, (g) => (g.t = 10)],
    ['in der Folge', 60, 0, (g) => (g.tv = {})], ['am Lader', 60, 0, (g) => (g.charging = {})], ['im Funkloch', 60, 0, (g) => (g.funkloch = 99)],
  ]) {
    const g = neu();
    stelle?.(g);
    const l = naeher(g, lkw, von, bis);
    ok(!l.length, `${was}: „${l[0]?.text}“`);
  }
  // Beginnt eine Szene, kaum dass er erkannt ist, steht trotzdem eine Zeile im Chat: Ein zweites Mal erkennt ihn ja keiner
  // (gefunden von Codex am 22.12.2026: Die erste Zeile kam 0,2 s nach dem Erkennen und fiel dann aus)
  for (const c of [lkw, bus]) {
    for (const nach of [0, 0.05, 0.1, 0.15, 0.2]) {
      const g = neu(c.x);
      let ab = Infinity;
      const jeBild = () => {
        if (g.famila.erkannt.size) ab = Math.min(ab, g.t + nach);
        g.halt = g.t >= ab && g.t < ab + 5;
      };
      ok(von(naeherVon(g, c, 60, 0, { jeBild }), 'chat').length, `„${c.v.company}“: Eine Szene, die ${nach} s nach dem Erkennen beginnt, verschluckt die Zeile`);
      ok(ab < Infinity, `„${c.v.company}“: nicht erkannt`);
    }
  }
  // ein anderer Lkw 12 m vor Mini Adam: auf derselben Spur verdeckt er den Transporter, auf der nächsten nicht
  for (const [spur, sieht] of [[0, 0], [3.75, 2]]) {
    const g = neu(bus.x);
    hoch.x = bus.x + spur;
    hoch.s = 12 + hoch.len / 2;
    ok(von(naeherVon(g, bus, 60, 32, { davor: [hoch] }), 'chat').length === sieht, `der Hausmeister, davor ein Lkw ${spur} m daneben: ${sieht ? 'Niemand' : 'Trotzdem'} erkennt ihn`);
  }
  // (und ein Pkw davor stört nicht: Darüber hinweg liest man ihn)
  const flach = { s: 12, x: bus.x, len: 4.5, w: 1.9, v: { height: 1.5 } };
  ok(von(naeherVon(neu(bus.x), bus, 60, 32, { davor: [flach] }), 'chat').length === 2, 'ein Pkw verdeckt den Hausmeister');
  // wäre in einem anderen Ort gerade die Frage nach der Großfamilie dran, kommt sie erst, wenn das eine Weile her ist
  {
    const g = spiel(6, 5000);
    g.hin(orte[0], 0);
    g.player.s += 60;
    g.player.x = lkw.x;
    const da = naeher(g, lkw, FAMILA.wagen.bis - 1, 0);
    ok(da.length === 2, `in ${orte[0].name} sagt der Chat zum Lkw: ${da.map((e) => e.text).join(' | ')}`);
    while (g.log.length === 2 && g.t < 5200) g.tick(0);
    const pause = g.log[2]?.t - da[0]?.t;
    ok(pause >= FAMILA.wagen.ruhe - 1 && pause < FAMILA.wagen.ruhe + 5, `nach dem Lkw fragt ${pause?.toFixed(0)} s später jemand nach der Großfamilie`);
  }
  // redet der Chat gerade über ein Ladenschild, wartet er damit
  {
    const g = neu();
    g.traffic = { cars: [lkw], shiftAt: () => 0 };
    lkw.s = 20 + lkw.len / 2;
    g.famila.update(false);
    ok(!g.log.length && !g.later_.length, 'Die Großfamilie mitten im Gespräch über ein Ladenschild');
    g.famila.update(true);
    ok(g.log.length === 1 && g.later_.length === 1, 'danach erkennt ihn auch keiner');
  }

  // --- Bloß nicht hupen! ---
  /**
   * Der Transporter kommt näher, und ist sein Heck bei Metern vor Mini Adam, hupt der (o.fern: einer aus dem Chat, per
   * Fernsteuerung). Was kam, und ob es dem Hausmeister galt:
   */
  const hupt = (g, bei, o = {}) => {
    const r = { galt: null, offen: null, szene: null, t: 0, wer: o.fern ? 'chat' : 'adam' };
    r.log = naeher(g, bus, 120, Math.min(-45, bei - 5), {
      nach: 16, ...o,
      jeBild: (d) => {
        o.jeBild?.(d);
        if (r.galt !== null || d > bei) return;
        [r.offen, r.szene, r.t, r.galt] = [g.famila.hupeOffen(), g.famila.szene, g.t, o.fern ? g.famila.stoert(true) : g.famila.honk()];
        ok(!r.galt || (!g.famila.honk() && !g.famila.stoert(true) && !g.famila.hupeOffen()), 'Zweimal hupen, und beide Male gilt es dem Hausmeister');
      },
    });
    return r;
  };
  /** Prüft, was nach dem Hupen kam: ein Satz dazu, sein Ruf (ohne: Er kam nicht zu Wort), die Frequenzen, OMI und der Chat. */
  const pruefeHupe = (g, r, wo, ohne = false) => {
    const L = { log: r.log.filter((e) => e.t >= r.t) };
    const [ruf, weg, omi] = [reden(L, 'hausmeister'), von(L, 'weg'), reden(L, 'omi')];
    const chat = von(L, 'chat').filter((e) => !T.wagen[bus.v.company].some((q) => q.z.includes(e.text)));
    ok(r.galt === true, `${wo}: Das Hupen gilt ihm nicht`);
    ok(ruf.length === (ohne ? 0 : 1) && ruf.every((e) => e.text === T.ruf.t && e.t <= r.t + FAMILA.wagen.warten + 0.1), `${wo}: Er ruft ${ruf.length}-mal`);
    ok(weg.length === 1 && weg[0].sek === FAMILA.weg && weg[0].text === T.anzeige && weg[0].stumm === true, `${wo}: Die Frequenzen sind ${weg.length}-mal weg`);
    if (!weg.length) return;
    ok(ohne || weg[0].t >= ruf[0]?.t + ruf[0]?.sek - 0.3, `${wo}: Die Frequenzen sind weg, ehe er fertig ist`);
    const zurueck = weg[0].t + weg[0].sek;
    for (const e of L.log) if (e.funk) ok(false, `${wo}: Im Funkloch kommt ${e.art} „${e.text}“`);
    const dazu = T.gehupt.find((l) => l.t === chat[0]?.text);
    ok(dazu && (!dazu.wer || dazu.wer === r.wer) && chat[0].t < r.t + 0.7, `${wo}: Zum Hupen (${r.wer}) sagt der Chat „${chat[0]?.text}“`);
    const danach = chat.slice(1);
    ok(danach.length === 3 && danach.every((e) => pool('danach').includes(e.text) && e.t > zurueck) && new Set(danach.map((e) => e.name)).size === 3, `${wo}: Danach sagt der Chat ${danach.map((e) => e.text).join(' | ')}`);
    ok(omi.length === 1 && pool('omi').includes(omi[0].text) && omi[0].t >= zurueck - 0.1 && omi[0].t < zurueck + 9, `${wo}: OMI sagt ${omi.map((e) => e.text)}`);
    // (Selfie, fünf Sterne und der winkende Hausmeister gehören nach Gifhorn)
    for (const art of ['selfie', 'foto', 'geld', 'haltung']) ok(!von(L, art).length, `${wo}: ${art} unterwegs`);
    ok(von(L, 'tippweg')[0]?.t === r.t, `${wo}: Nach dem Hupen steht die Warnung noch da`);
    const [blinkt] = von(L, 'blinkt');
    ok(blinkt?.t === r.t && blinkt.wer === bus && blinkt.t + blinkt.sek > weg[0].t, `${wo}: Sein Transporter warnblinkt nicht, bis die Frequenzen weg sind`);
    ok(!g.dsHold && g.T.funkloch >= FAMILA.funkloch, `${wo}: Durchsagen warten noch bis ${g.dsHold}, das nächste Funkloch kommt in ${g.T.funkloch} s`);
    gesagt.add(chat[0]?.text);
  };
  for (let saat = 1; saat <= 80; saat++) {
    const g = Object.assign(spiel(saat, 100), { player: { s: 0, speed: 0, x: bus.x } });
    const dv = [4, 12, 20, 40][saat % 4];
    const bei = [35, 20, 8, -10, -30][saat % 5];
    const fern = saat % 3 === 0;
    const wo = `Saat ${saat}, Hupe ${fern ? 'aus dem Chat ' : ''}${bei} m vor dem Transporter, ${dv} m/s`;
    const r = hupt(g, bei, { dv, fern });
    ok(r.offen === true && r.szene === true, `${wo}: hupeOffen sagt ${r.offen}, szene ${r.szene}`);
    pruefeHupe(g, r, wo);
    ok(g.famila.report().n === 1, `${wo}: Der Abspann zählt ${g.famila.report().n}`);
    // eine Viertelstunde lang löscht er nichts mehr, dann wieder, und der Chat erkennt ihn nicht noch einmal
    const zweite = hupt(g, bei, { dv, fern });
    ok(zweite.galt === false && zweite.offen === false && !zweite.log.length, `${wo}: Gleich danach gilt ihm das Hupen wieder`);
    g.t += FAMILA.wieder;
    const dritte = hupt(g, bei, { dv, fern });
    ok(dritte.offen === false && !dritte.log.some((e) => e.art === 'tipp'), `${wo}: Beim nächsten Mal warnt der Chat noch einmal`);
    pruefeHupe(g, dritte, `${wo}, eine Viertelstunde später`);
    ok(g.famila.report().n === 2, `${wo}: Der Abspann zählt dann ${g.famila.report().n}`);
    // im nächsten Stream ist alles wieder wie am Anfang, auch wenn der letzte mitten in der Warnung endete
    if (saat % 2) {
      g.t += FAMILA.wieder;
      naeher(g, bus, 30, 20, { nach: 0 });
    }
    g.famila.reset(saat + 500);
    g.log.length = 0;
    g.t = 100;
    const neu = hupt(g, bei, { dv, fern });
    ok(von(neu, 'tipp').length === 1 && neu.offen === true, `${wo}: Im nächsten Stream warnt der Chat nicht mehr`);
    pruefeHupe(g, neu, `${wo}, im nächsten Stream`);
  }
  for (const t of pool('gehupt')) ok(gesagt.has(t), `„${t}“ sagt nie jemand`);
  // nicht erkannt (zu weit weg), längst vorbei oder in einer Szene: Hupen gilt ihm nicht
  for (const [was, bei, stelle] of [['weit weg', 60], ['in der Folge', 10, (g) => (g.tv = {})], ['am Lader', 10, (g) => (g.charging = {})]]) {
    const g = neu(bus.x);
    const r = hupt(g, bei, { jeBild: (d) => d <= bei + 2 && stelle?.(g) });
    ok(r.galt === false && !von(r, 'weg').length, `${was}: Das Hupen gilt ihm`);
  }
  {
    const g = neu(bus.x);
    naeher(g, bus, 60, -45, { nach: FAMILA.wagen.zeit + 1 });
    ok(!g.famila.honk() && !g.famila.hupeOffen(), 'längst vorbei: Das Hupen gilt ihm noch');
  }
  // fährt Mini Adam lange hinter ihm her, wartet ein Wettangebot höchstens vorrang Sekunden; hupen kann er weiter
  {
    const g = neu(bus.x);
    let offen = 0;
    const r = { log: naeher(g, bus, 39, 10, { dv: 0.5, jeBild: () => (offen += g.famila.hupeOffen() ? 1 / 20 : 0), nach: 0 }) };
    ok(Math.abs(offen - FAMILA.wagen.vorrang) < 0.2, `hinter dem Transporter wartet ein Wettangebot ${offen.toFixed(1)} s`);
    ok(!r.log.some((e) => pool('gerettet').includes(e.text)), 'der Chat atmet auf, und der Transporter fährt noch vor ihm');
    g.traffic.cars = [bus];
    ok(g.famila.honk(), 'eine Minute hinter dem Transporter, und Hupen gilt ihm nicht mehr');
  }
  // hupt er jemand anderem (nach einer Weile nimmt die Hupe auch wieder eine Wette an), atmet danach keiner auf: „Keiner hat
  // gehupt“ stimmt dann nicht
  for (const [wann, puh] of [[-1, 1], [4, 0]]) {
    const g = neu(bus.x);
    const t0 = g.t;
    const l = naeher(g, bus, 39, -45, { dv: 5, jeBild: () => (g.lastHorn = g.t - t0 < wann ? -99 : Math.max(g.lastHorn ?? -99, t0 + wann)) });
    ok(l.filter((e) => pool('gerettet').includes(e.text)).length === puh, `gehupt ${wann} s nach der Warnung, aber jemand anderem: ${l.map((e) => e.text).join(' | ')}`);
  }
  // gilt die Hupe gerade jemand anderem, erkennt den Transporter niemand, danach schon
  for (const [was, stelle] of [['eine Wette', { wetten: { offer: {} } }], ['der Brunnen auf Reisen', { muster: { grussOffen: () => true } }], ['der Übertragungswagen', { memes: { wagenOffen: () => true } }], ['ein Brunnen am Rand', { landmark: { greeted: false } }]]) {
    const g = Object.assign(neu(bus.x), stelle);
    ok(!naeher(g, bus, 60, 0, { nach: 12 }).length, `${was} wartet auf die Hupe, und der Chat warnt davor`);
    for (const k of Object.keys(stelle)) g[k] = null;
    ok(von(naeherVon(g, bus, 60, 0, { nach: 12 }), 'tipp').length === 1, `danach (${was}) erkennt ihn auch keiner`);
  }
  // redet gerade jemand, wartet er ein wenig; dauert es zu lang, sind die Frequenzen ohne seinen Satz weg
  for (const [lang, ohne] of [[2, false], [9, true]]) {
    const g = neu(bus.x);
    let los = false;
    const r = hupt(g, 20, { jeBild: (d) => d <= 22 && !los && ((los = true), (g.speech.jetzt = { ende: g.t + lang })) });
    pruefeHupe(g, r, `beim Hupen redet noch ${lang} s lang jemand`, ohne);
  }
  // in Gifhorn steht er selbst: Dort gilt die Warnung nicht mehr, und sein Auftritt ist wie immer. Hat er gerade erst von
  // unterwegs gerufen, winkt er dort nur, eine Minute später ruft er wieder
  for (const [nach, winkt, kmh = 50] of [[null, false], [0, false], [0, false, TOP], [6, true], [70, false]]) {
    const g = spiel(7, 100);
    g.player.x = bus.x;
    const wo = `Gifhorn mit ${kmh.toFixed(0)} km/h, ${nach === null ? 'gewarnt, nicht gehupt' : `${nach} s nach dem Hupen`}`;
    g.traffic = { cars: [bus], shiftAt: () => 0 };
    bus.s = 30;
    g.famila.update();
    ok(g.famila.begegnung?.stand === 'offen', `${wo}: Der Chat erkennt den Transporter nicht`);
    if (nach !== null) {
      // (mit Vollgas: Es redet noch jemand, also ist er mit seinem Satz erst dran, wenn der Wagen schon fast am Markt ist)
      if (kmh > 50) g.speech.jetzt = { ende: g.t + 3 };
      ok(g.famila.honk(), `${wo}: Das Hupen gilt ihm nicht`);
      if (nach) while (g.famila.begegnung) g.tick(0);
      for (let i = 0; i < nach * 20; i++) g.tick(0);
    }
    const n = nach === 0 ? -1 : g.log.length;
    g.traffic.cars = nach === null ? [bus] : [];
    // (ohne Hupen fährt der Transporter die ganze Zeit vor Mini Adam her, bis in den Ort hinein)
    g.fahrt(kmh, () => (bus.s = nach === null ? g.player.s + 28 : bus.s), GIFHORN, nach === 0 ? 240 : 300);
    const L = { ...g, log: g.log.slice(n < 0 ? 0 : n) };
    if (nach === 0) {
      // (noch mitten im Satz über die Ortsgrenze: Er ruft kein zweites Mal, und ist der Wagen danach noch nicht vorbei, winkt er)
      ok(reden(L, 'hausmeister').length === 1 && von(L, 'weg').length === 1 && (kmh > 50 || g.haltung === 'nett'), `${wo}: Er ruft ${reden(L, 'hausmeister').length}-mal`);
    } else if (winkt) ok(!reden(L, 'hausmeister').length && !von(L, 'weg').length && von(L, 'chat').some((e) => pool('winkt').includes(e.text)), `${wo}: Er winkt nicht nur`);
    else {
      ok(!von(L, 'chat').some((e) => pool('gerettet').includes(e.text)), `${wo}: „${pool('gerettet')[0]}“, und gleich steht er da`);
      L.log = L.log.filter((e) => e.art !== 'tippweg' && !T.wagen[bus.v.company].some((q) => q.z.includes(e.text)));
      pruefeAuftritt(L, wo, true);
    }
  }
  // … und nach seinem Auftritt in Gifhorn erkennt ihn unterwegs eine Viertelstunde lang niemand
  {
    const g = spiel(8, 100).fahrt(50);
    g.player.x = bus.x;
    g.cur = { sections: [] };
    ok(!naeher(g, bus, 60, 0, { nach: 12 }).length, 'gerade noch in Gifhorn, und schon warnt der Chat vor seinem Transporter');
    g.t += FAMILA.wieder;
    ok(von(naeherVon(g, bus, 60, 0, { nach: 12 }), 'tipp').length === 1, 'eine Viertelstunde nach Gifhorn erkennt ihn auch keiner');
  }
  Math.random = echt;
  // Bei der Wiederholung soll die Großfamilie wieder frei sein. Zwei Lkw
  // derselben Firma lässt der Verkehr nicht gleichzeitig auf die Straße.
  verkehr.reset();
}

// --- 8. Im echten Spiel -------------------------------------------------------------------------------------------------
{
  const S = makeStream({ seed: 4, start: GIFHORN.node, place: GIFHORN.i, endless: true });
  const { game, log } = S;
  const mann = [];
  game.world.hausmeister = (sec, haltung) => mann.push([game.t, haltung]);
  game.famila = game.gags.famila;
  ok(S.trip.section.kind === 'stadt' && laFamilaOf(S.trip.section), 'der Stream beginnt nicht in Gifhorn');
  let stumm = 0;
  let nachFunk = null;
  for (let i = 0; i < 40 * 30 && !(nachFunk && game.t > nachFunk + 12); i++) {
    S.step(1 / 30);
    if (game.funkloch > 0) stumm += game.radioStumm ? 1 : -1000;
    else ok(!game.radioStumm, 'das Radio schweigt ohne Funkloch');
    if (stumm && !(game.funkloch > 0)) nachFunk ??= game.t;
  }
  ok(mann.some(([, h]) => h === 'wild') && mann.at(-1)?.[1] === 'nett', `im echten Spiel steht er da wie ${mann.map(([, h]) => h)}`);
  ok(stumm >= FAMILA.weg * 30 - 3 && stumm <= FAMILA.weg * 30 + 3, `im echten Spiel sind die Frequenzen ${(stumm / 30).toFixed(1)} s weg`);
  const server = (c) => c.text.startsWith('Verbindung zum Streaming-Server');
  const seit = log.chat.filter((c) => c.t >= (nachFunk ?? 0));
  ok(nachFunk && !seit.some(server), `nach dem Hausmeister meldet sich der Streaming-Server: ${seit.filter(server).map((c) => c.text)}`);
  ok(log.say.some((e) => pool('omi').includes(e.text)), 'im echten Spiel sagt OMI nichts zum Hausmeister');
  ok(game.gags.report().frequenzen.n === 1, 'der Abspann weiß nichts von den Frequenzen');
  // und das nächste Funkloch ist wieder ein gewöhnliches
  const n = log.chat.length;
  while (game.tv || game.charging || game.navi.stopping) S.step(1);
  game.bildWeg(2);
  S.step(1);
  ok(game.funkloch > 0 && !game.radioStumm, 'im gewöhnlichen Funkloch schweigt auch das Radio');
  S.step(9);
  ok(log.chat.slice(n).some(server), 'nach einem gewöhnlichen Funkloch meldet sich der Streaming-Server nicht mehr');
  // im Abspann stehen die gelöschten Frequenzen in der Statistik und das Selfie unter eigener Überschrift
  game.end('quit');
  const o = game.over;
  const zeile = (n) => renderAbspann({ ...o, gags: { ...o.gags, frequenzen: { n } } }).rows.find((r) => /Frequenz/.test(r[0]))?.[1];
  ok(zeile(1) === 'alle' && zeile(2) === 'alle, 2-mal' && zeile(0) === undefined, `im Abspann: Gelöschte Frequenzen ${[1, 2, 0].map(zeile)}`);
  const titel = (selfies) => renderAbspann(o, { selfies }).nodes.filter((n) => ['h3', 'figcaption'].includes(n.tag)).map((n) => n.textContent);
  const mit = titel([{ url: 'data:1', alt: T.selfie.titel, ort: 'Gifhorn' }]);
  ok(mit[mit.indexOf('Selfie') + 1] === 'Gifhorn' && !titel([]).includes('Selfie') && !titel(undefined).includes('Selfie'), `im Abspann fehlt das Selfie: ${mit}`);
}

// … und mit Gifhorn als Ziel: Nach „Schöner Brunnen!“ kommt er statt OMI, die Frequenzen sind erst nach der Folge weg. Eine
// Rubrik (hier das Interview) bräuchte OMIs Satz und fällt dafür aus. War er gerade erst da, gibt es das Interview, OMI hat
// das letzte Wort, und er winkt nur
for (const schon of [false, true]) {
  const wo = `Gifhorn als Ziel${schon ? ', und er war gerade erst da' : ''}`;
  const start = places.find((p) => p.key === 'Wolfsburg');
  const S = makeStream({ seed: 1, start: start.node, place: start.i, endless: true });
  const { game, trip, log } = S;
  const N = game.navi;
  let da = null;
  const mann = [];
  game.world.hausmeister = (sec, haltung) => {
    mann.push(haltung);
    if (haltung === 'wild') da ??= laFamilaOf(sec).s - game.player.s;
  };
  for (let i = 0; i < 1500 * 30 && !(game.tv && trip.section.place === GIFHORN.i); i++) {
    if (!game.tv && !N.stopping && N.target?.place !== GIFHORN.i) N.zielSetzen(N.targets.find((t) => t?.place === GIFHORN.i));
    game.forceRubrik = trip.section.place === GIFHORN.i ? 'interview' : null;
    if (schon) game.gags.famila.frei = game.t + 60;
    S.step(1 / 30);
  }
  const an = game.t;
  const rubrik = game.tv?.rubrik?.key ?? null;
  ok(rubrik === (schon ? 'interview' : null), `${wo}: Die Folge hat die Rubrik ${rubrik}`);
  let weg = null;
  while (game.t < an + 40) {
    S.step(1 / 30);
    if (game.radioStumm) weg ??= game.t - an;
  }
  const rede = log.say.filter((e) => e.t >= an).map((e) => ({ ...e, t: e.t - an }));
  const zeit = (voice) => rede.find((e) => e.voice === voice)?.t;
  const [brunnen, ruft, omi] = [zeit('brunnen'), zeit('hausmeister'), zeit('board')];
  ok(brunnen < TV.nomi, `${wo}: „Schöner Brunnen!“ nach ${brunnen} s`);
  if (schon) {
    ok(ruft === undefined && weg === null && omi >= TV.nomi && omi < TV.end && mann.at(-1) === 'nett' && !mann.includes('wild'), `${wo}: der Hausmeister nach ${ruft} s, OMI nach ${omi} s, er steht da wie ${mann}`);
    continue;
  }
  ok(ruft >= TV.nomi && ruft < TV.end && !(omi < weg), `${wo}: der Hausmeister nach ${ruft} s, OMI nach ${omi} s`);
  ok(weg > TV.end && weg < TV.end + 5, `${wo}: Die Frequenzen sind ${weg?.toFixed(1)} s nach Beginn der Folge weg`);
  ok(da > 10 && da < 20, `${wo}: Er ruft ${da?.toFixed(0)} m vor dem Wagen`);
}

// … und unterwegs: Der Transporter fährt eine Weile vor Mini Adam. So lange kommt kein Wettangebot, und Hupen (die Taste, durch
// alles hindurch, was sonst noch auf sie wartet, oder die gekaufte Hupe aus dem Chat) löscht die Frequenzen
for (const fern of [false, true]) {
  const wo = `unterwegs${fern ? ', der Chat hupt' : ''}`;
  const cars = [];
  const S = makeStream({ seed: 6, endless: true, traffic: new Proxy({ cars }, { get: (o, k) => o[k] ?? (k === 'nearby' || k === 'update' ? () => [] : () => 0) }) });
  const { game, log } = S;
  // (aus dem Stream selbst kauft hier keiner etwas: Sonst hupte manchmal schon einer aus dem Chat, bevor es die Probe tut.
  // Rüttel-Probe, 23.12.2026, Verschiebung 6)
  game.T.trunk = Infinity;
  while (game.t < 200 || game.tv || game.charging || game.halt || game.navi.stopping || game.gags.famila.hupeVergeben()) S.step(1);
  const bus = { s: 0, x: game.player.x, len: 6, w: 2, v: { company: 'Der Hausmeister', height: 2.6 } };
  cars.push(bus);
  const n = { chat: log.chat.length, say: log.say.length, toast: log.toast.length };
  const t0 = game.t;
  let weg = null;
  let gehupt = false;
  while (game.t < t0 + 25) {
    if (game.t < t0 + 12) bus.s = game.player.s + 25;
    else cars.length = 0;
    if (game.t > t0 + 0.1 && game.t < t0 + 3.9) ok(!game.wetten.quiet() && !game.wetten.offer, `${wo}: ein Wettangebot, während der Chat vor dem Hupen warnt`);
    if (game.t >= t0 + 4 && !gehupt) {
      gehupt = true;
      if (fern) game.liveAktion(AKTIONEN.find((a) => a.id === 'hupe'), 'Brunnenfreund');
      else game.honk();
    }
    S.step(1 / 30);
    if (game.funkloch > 0) {
      weg ??= game.t - t0;
      ok(game.radioStumm, `${wo}: Die Frequenzen sind weg, und das Radio läuft weiter`);
    }
  }
  const chat = log.chat.slice(n.chat).map((e) => e.text);
  const rede = log.say.slice(n.say);
  ok(T.wagen[bus.v.company].some((q) => q.z.every((z) => chat.includes(z))) && log.toast.slice(n.toast).some((e) => e.text === T.warnung.replace('{taste}', game.hornKey())), `${wo}: Der Chat erkennt ihn nicht: ${chat.join(' | ')}`);
  ok(weg > 5 && weg < 15 && rede.filter((e) => e.voice === 'hausmeister').length === 1, `${wo}: Nach dem Hupen sind die Frequenzen nach ${weg?.toFixed(1)} s weg, er ruft ${rede.filter((e) => e.voice === 'hausmeister').length}-mal`);
  ok(T.gehupt.some((l) => l.wer !== (fern ? 'adam' : 'chat') && chat.includes(l.t)) && !chat.some((x) => x.startsWith('Verbindung zum Streaming-Server')) && rede.some((e) => pool('omi').includes(e.text)), `${wo}: Danach ${chat.join(' | ')}`);
  ok(game.gags.report().frequenzen.n === 1, `${wo}: Der Abspann weiß nichts von den Frequenzen`);
}

// --- 9. Der Chat will nach Gifhorn ----------------------------------------------------------------------------------------
{
  /** Der Anteil Gifhorns an den Geboten im Ort key (zweite Etappe); album: Orte mit einer Folge aus früheren Streams. */
  const anteil = (key, album) => {
    const p = places.find((q) => q.key === key);
    const N = makeStream({ seed: 3, start: p.node, place: p.i, album: album.map((k) => ({ p: k })) }).game.navi;
    Object.assign(N, { opening: false, etappe: 2, listKey: '' });
    const list = N.candidates();
    return (list.find((t) => t.place === GIFHORN.i)?.weight ?? 0) / list.reduce((sum, t) => sum + t.weight, 0);
  };
  for (const ort of ['Stade', 'Hamburg', 'Potsdam', 'Bremen', 'Leipzig', 'Bielefeld', 'Berlin', 'Kiel']) {
    const [vorher, danach, fremd] = [anteil(ort, []), anteil(ort, ['Gifhorn']), anteil(ort, ['Erlensee'])].map((x) => 100 * x);
    ok(vorher >= 15 && vorher <= 50, `${ort}: ${vorher.toFixed(1)} % der Gebote gelten Gifhorn, solange dort keine Folge im Album steht`);
    ok(danach > 0 && danach < vorher / 5, `${ort}: Steht Gifhorn im Album, gelten ihm noch ${danach.toFixed(1)} % der Gebote (vorher ${vorher.toFixed(1)} %)`);
    ok(fremd === vorher, `${ort}: Eine Folge aus Erlensee ändert den Anteil Gifhorns auf ${fremd.toFixed(1)} %`);
  }
  for (const ort of ['Erlensee', 'München', 'Nürnberg']) ok(anteil(ort, []) === 0, `${ort}: Gifhorn wird geboten, obwohl es zu weit weg ist`);
}

if (fails) {
  console.error(`lafamila-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`lafamila-test: ${checks} Prüfungen bestanden (${alle.length} Zeilen, ${genannt} Nennungen im Quelltext)`);
