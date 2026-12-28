// Die Erlebnisse an der Parklücke (data-erlebnisse.js; der Eigentümer, 28.12.2026: „Wenn aber eine Stadt eine besondere Erinnerung
// bietet, soll dieses Erlebnis eingebaut werden.“). Geprüft wird jedes auf dieselbe Weise:
//
//   1. Texte: Jeder Satz und jede Zeile im Chat hat eine Stelle in einem Video, lässt sich vorlesen und passt in den Untertitel. Wer
//      spricht, hat eine Stimme und einen Namen. „…“ steht nur um etwas, das wirklich gefallen ist, keine Zeile kommt zweimal.
//   2. Ablauf: Jeder Besuch mit jeder Entscheidung und jeder Art von Stimme. Jeder Satz fällt einmal und der Reihe nach, der Chat
//      schreibt nach dem Satz, auf den er sich bezieht, bezahlt wird, was dort steht, und nichts erinnert an einen Mitleidskauf.
//      Ohne Geld geht es nicht los, und endet der Stream mittendrin, ist auch die Musik aus.
//   3. Bild: Wer spricht, ist zu sehen, im Fenster wie auf dem Handy, und nichts steht davor. Was jemand in der Hand hält oder
//      worum es geht, auch, und beim Aussuchen verdeckt die Tafel am Rand ihn nicht.
// Ed Debbie’s in Chicago prüft eddebevics-test genauer, hier zählen davon nur die Texte.
// node tools/erlebnisse-test.mjs [Schlüssel]   (ohne: alle)
import { LAGEN, abschnitt, city, druck, mitUhr, neben, spiel, vorlesbar } from './lib/parkluecke.mjs';

const THREE = await import('three');
const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf } = await import('../src/world/xxl/plan.js');
const { ERLEBNISSE, ERLEBNIS_ORTE, KULISSE, OHNE_MITLEIDSKAUF } = await import('../src/data-erlebnisse.js');
const { LADEN_ORTE } = await import('../src/data-platzladen.js');
const { TAKT, hoechstens } = await import('../src/game/erlebnis.js');
const { KAUF, KAUF_TEXT } = await import('../src/game/marktkauf.js');
const { FINES, VOICES } = await import('../src/data.js');
const { ORTE_CHAT } = await import('../src/data-orte-chat.js').then((d) => ({ ORTE_CHAT: JSON.stringify(d) }));
const { Speech } = await import('../src/speech.js');
const { waehle } = await import('../src/game/kaufwahl.js');
const { gradAmOrt } = await import('../src/world/temperatur.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { tafelFrei } = await import('../src/ui/sicht.js');
const { m } = await import('../src/scenes/context.js');
const { mkBegin, mkPlace, mkStop } = await import('../src/scenes/marktkauf.js');
const { SZENEN } = await import('../src/scenes/erlebnis.js');
const { ERLEBNIS_BAU } = await import('../src/world/xxl/erlebnisse.js');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    if (fehler <= 60) console.log('FEHLER: ' + msg);
  }
};
const nur = process.argv[2];
const ALLE = Object.entries(ERLEBNISSE).filter(([key]) => !nur || key === nur);

// --- 1. Texte --------------------------------------------------------------------------------------------------------
// Ein Video (oder das Wiki) mit der Stelle darin; aus diesen beiden darf nichts ins Spiel
const belegt = (q) => /^([\w-]{11}\?t=\d{1,5}|wiki:\S+)( |$)/.test(q ?? '') || q?.startsWith('https://');
const TABU = /fssRLdvwYOA|qbkuRuKslQg/;
ok(Object.keys(ERLEBNIS_ORTE).every((k) => places.some((p) => p.key === k) && ERLEBNISSE[ERLEBNIS_ORTE[k]] && !LADEN_ORTE[k]) && Object.keys(ERLEBNISSE).every((e) => Object.values(ERLEBNIS_ORTE).includes(e)), `Orte: ${JSON.stringify(ERLEBNIS_ORTE)}`);
ok([...Object.keys(KULISSE), ...OHNE_MITLEIDSKAUF].every((k) => ERLEBNIS_ORTE[k]), 'Kulisse oder Verzicht in einem Ort ohne Erlebnis');
for (const [key, E] of ALLE) {
  const shots = SZENEN[key].shots;
  const zeilen = [];
  const teile = [...Object.entries(E.akte), ...Object.entries(E.wahlen).flatMap(([n, w]) => [...w.dinge, w.ohne].map((d, i) => [`${n} ${i + 1}`, { schritte: d.danach, chat: d.chat }]))];
  // (was in „…“ steht, ist zitiert: aus der Szene oder aus dem Video, das dabei steht. Aus der Szene darf es gekürzt sein)
  for (const [name, { schritte, chat }] of teile) {
    const wo = `${key}, ${name}`;
    for (const s of schritte) {
      ok(shots[s.bild], `${wo}: Die Einstellung ${s.bild} gibt es nicht`);
      ok(s.t ? VOICES[s.w] && (s.w === 'adam' || E.leute[s.w]) && vorlesbar(s.t) && belegt(s.q) && !TABU.test(s.q) : s.dauer > 0, `${wo}: „${s.t}“ (${s.t?.length} Zeichen, ${s.w}, ${s.q}) lässt sich nicht vorlesen oder hat keinen Beleg`);
      ok(s.zu === undefined || (s.zu === 'chat' && s.w === 'adam'), `${wo}: „${s.t}“ sagt ${s.w} zu ${s.zu}`);
      ok(!s.zahlt || (s.zahlt.euro && s.zahlt.t.length <= 62), `${wo}: ${JSON.stringify(s.zahlt)}`);
    }
    ok(schritte.filter((s) => s.chat).length === 1 && chat.length >= 1 && chat.length <= TAKT.chat.length, `${wo}: ${chat.length} Zeilen im Chat, sie beginnen bei ${schritte.filter((s) => s.chat).length} Schritten`);
    for (const c of chat) {
      zeilen.push(c.t);
      ok(c.t.length <= 92 && belegt(c.q) && !TABU.test(c.q), `${wo}: Der Chat schreibt „${c.t}“ (${c.t.length} Zeichen, ${c.q})`);
      ok(!ORTE_CHAT.includes(JSON.stringify(c.t).slice(1, -1)), `${wo}: „${c.t}“ steht schon beim Ortsgedächtnis`);
    }
  }
  const doppelt = zeilen.filter((t, i) => zeilen.indexOf(t) !== i);
  ok(key === 'edDebevics' || !doppelt.length, `${key}: zweimal im Chat: ${doppelt}`);
  const namen = Object.keys(E.akte);
  ok(E.besuche.length >= 2 && namen.every((n) => E.besuche.some((b) => b.includes(n))), `${key}: Besuche ${JSON.stringify(E.besuche)}`);
  ok(E.besuche.every((b, i) => b.filter((n) => typeof n === 'string' && !E.besuche[(i + 1) % E.besuche.length].includes(n)).length >= 2), `${key}: Zwei Besuche hintereinander sind sich zu ähnlich`);
  ok(hoechstens(E) === 0 || (FINES.includes(E.posten) && E.arm?.length <= 62), `${key}: bis ${hoechstens(E)} €, Abrechnung ${E.posten}`);
  for (const [n, w] of Object.entries(E.wahlen)) {
    ok(w.dinge.length >= 2 && w.dinge.length <= 3 && w.ohne && w.kopf && w.wo && w.frage.length <= 32 && (key === 'edDebevics' || (w.nichts && w.dinge.every((d) => d.was.length <= 28))), `${key}: Die Tafel ${n}: ${w.frage}, ${w.dinge.map((d) => d.was)}`);
  }
  for (const t of E.studio) ok(t.length <= 95 && /Parklücke/.test(t) && !/Mitleid/.test(t), `${key}, Sprachstudio: „${t}“ (${t.length} Zeichen)`);
}

// --- 2. Ablauf -------------------------------------------------------------------------------------------------------
const NEUE = ALLE.filter(([key]) => key !== 'edDebevics');
const ortVon = (key) => places.find((p) => ERLEBNIS_ORTE[p.key] === key);
/** Was in einem Besuch der Reihe nach geschieht: nimmt – je Entscheidung die Nummer, null: keine. */
function drehbuch(E, n, nimmt) {
  const teile = [];
  for (const x of E.besuche[n % E.besuche.length]) {
    if (typeof x === 'string') teile.push(E.akte[x]);
    else {
      const w = E.wahlen[x.wahl];
      const d = nimmt === null ? w.ohne : w.dinge[nimmt];
      teile.push({ schritte: d.danach, chat: d.chat });
    }
  }
  return teile;
}
const dauern = new Map();
function besuch(key, E, [lage, tempo, stumm, vorher], n, nimmt, start) {
  const wo = `${key}, Besuch ${n + 1}, ${lage}, Entscheidung ${nimmt === null ? 'keine' : nimmt + 1}`;
  const sec = abschnitt(ortVon(key), start);
  const plan = townPlan(city, sec);
  mitUhr(({ lauf, stimme }) => {
    if (tempo) stimme(tempo, stumm);
    const speech = new Speech();
    const S = spiel([sec], () => plan, { speech, money: 100 });
    const { g, log, trip } = S;
    const toene = [];
    g.audio = new Proxy(g.audio, { get: (t, k) => (k in t ? t[k] : (...a) => toene.push([k, ...a])) });
    g.save.erlebnisse = { [key]: n };
    const b = buchtOf(sec);
    trip.s = (b.s0 + b.s1) / 2 + 3;
    g.player.x = 9;
    S.step(0.05, (q) => lauf(q.t));
    ok(log.toast.some((x) => x.text.includes(E.name)) && !log.toast.some((x) => /Mitleid/.test(x.text)), `${wo}: Am Rand steht ${log.toast.map((x) => x.text)}`);
    if (vorher) speech.say(vorher, 'kassandra', {});
    ok(druck(S) === 'einparken' && g.markt.run?.besuch === E, `${wo}: Die Aktionstaste beginnt kein Erlebnis`);
    const beginn = {};
    let tafel = 0;
    S.step(260, (q) => {
      lauf(q.t);
      const R = q.markt.run;
      if (!R) {
        beginn.weg ??= q.t;
        return;
      }
      beginn[R.phase] ??= R.phaseT;
      ok(!!q.markt.tafel() === (R.phase === 'wahl'), `${wo}: Die Tafel am Rand steht in ${R.phase} ${q.markt.tafel() ? 'da' : 'nicht da'}`);
      if (R.phase === 'wahl' && !R.gibt) {
        tafel++;
        if (nimmt !== null && q.t - R.phaseT > 2) waehle(R.wahl, { ding: nimmt });
      }
    });
    speech.stopAll();
    ok(beginn.weg && !g.markt.besuch.drin && tafel > 0 === E.besuche[n % E.besuche.length].some((x) => x.wahl), `${wo}: Der Besuch endet nicht, Tafel ${tafel}`);
    const D = drehbuch(E, n, nimmt);
    const soll = D.flatMap((a) => a.schritte).filter((s) => s.t);
    ok(log.adam.map((x) => x.text).join('|') === soll.map((s) => s.t).join('|') && log.adam.every((x, i) => x.name === (soll[i].w === 'adam' ? 'Mini Adam' : E.leute[soll[i].w])), `${wo}: ${log.adam.map((x) => `${x.name}: ${x.text}`).join(' | ')}`);
    ok(log.adam.every((x, i) => !i || x.t >= log.adam[i - 1].t + log.adam[i - 1].dur - KAUF.pause - 0.06), `${wo}: Zwei Sätze überlappen sich`);
    const chat = D.flatMap((a) => a.chat.map((c) => c.t));
    ok(chat.every((t) => log.chat.filter((x) => x.text === t).length === 1) && log.chat.length === chat.length, `${wo}: Es fehlt ${chat.filter((t) => !log.chat.some((x) => x.text === t))}, zu viel ist ${log.chat.filter((x) => !chat.includes(x.text)).map((x) => x.text)}`);
    ok(!log.studio.some((x) => x.text === KAUF_TEXT.menue), `${wo}: Das Studio erklärt das Menü des Mitleidskaufs`);
    for (const akt of D) {
      const anlass = akt.schritte.find((s) => s.chat);
      if (!anlass?.t) continue;
      const ab = log.adam.find((x) => x.text === anlass.t)?.t;
      akt.chat.forEach(({ t }, k) => {
        const zeit = log.chat.find((x) => x.text === t)?.t;
        ok(zeit >= ab + TAKT.chat[k] - 1e-6 && zeit <= ab + TAKT.chat[k] + 0.051, `${wo}: Reaktion auf „${anlass.t}“ um ${zeit?.toFixed(2)}, erwartet ${(ab + TAKT.chat[k]).toFixed(2)} s`);
      });
    }
    // die Kasse: genau das, was am Rand steht, in einer Zeile der Abrechnung
    const kauf = D.flatMap((a) => a.schritte).filter((s) => s.zahlt).map((s) => s.zahlt);
    const summe = kauf.reduce((x, z) => x + z.euro, 0);
    ok(Math.abs(100 - g.money - summe) < 1e-9 && (g.breakdown[E.posten] ?? 0) === (summe ? -summe : 0) && !g.breakdown.Mitleidskäufe && !g.gags.mitleid.n && g.save.erlebnisse[key] === n + 1, `${wo}: ${100 - g.money} € statt ${summe}, Abrechnung ${JSON.stringify(g.breakdown)}, ${g.save.erlebnisse[key]} Besuche`);
    ok(log.toast.filter((x) => x.key === 'mitleid').map((x) => x.text).join('|') === kauf.map((z) => z.t).join('|'), `${wo}: Am Rand steht ${log.toast.filter((x) => x.key === 'mitleid').map((x) => x.text)}`);
    // Musik und Geräusche: Was er einschaltet, ist danach aus
    const tonSoll = D.flatMap((a) => a.schritte).filter((s) => s.ton).map((s) => s.ton.join());
    ok(toene.map((x) => x.join()).filter((x) => tonSoll.includes(x)).length >= tonSoll.length && toene.at(-1)?.[0] === 'stopMusik', `${wo}: Töne ${toene.join(' | ')}`);
    ok(log.welt.filter((x) => x[0] === 'hold').length === 1 && log.welt.filter((x) => x === 'release').length === 1 && g.player.gear === 'D', `${wo}: Der Wagen steht danach noch`);
    ok(!log.toast.some((x) => x.key === 'marktkauf' && x.t > beginn.weg), `${wo}: Nach dem Besuch lädt der Rand noch einmal ein`);
    dauern.set(`${key} ${lage}`, Math.max(dauern.get(`${key} ${lage}`) ?? 0, beginn.ein - beginn.aus));
  });
}
for (const [key, E] of NEUE) {
  for (const [i, lage] of LAGEN.entries()) {
    for (let n = 0; n < E.besuche.length; n++) {
      const viele = Math.max(...Object.values(E.wahlen).map((w) => w.dinge.length));
      for (let k = 0; k <= viele; k++) if (!i || (k + n + i) % 3 === 0) besuch(key, E, lage, n, k === viele ? null : k, !!(n % 2));
    }
  }
  const sec = abschnitt(ortVon(key), false);
  const plan = townPlan(city, sec);
  const b = buchtOf(sec);
  const mitte = (b.s0 + b.s1) / 2;
  if (hoechstens(E)) {
    const S = neben(sec, plan, mitte, 9, { money: hoechstens(E) - 1 });
    S.step(0.3);
    ok(!S.g.markt.bereit && S.log.toast.some((x) => x.text === E.arm) && druck(S) !== 'einparken' && !S.g.markt.run, `${key}, mit ${hoechstens(E) - 1} €: ${S.log.toast.map((x) => x.text)}`);
  }
  // Der Stream endet mittendrin: Musik aus, der Wagen steht wieder auf der Straße
  const S = neben(sec, plan, mitte, 9, {});
  const toene = [];
  S.g.audio = new Proxy(S.g.audio, { get: (t, k) => (k in t ? t[k] : () => toene.push(k)) });
  S.step(0.1);
  druck(S);
  const laut = new Set(Object.values(E.akte).flatMap((a) => a.schritte).filter((s) => s.ton && s.ton[0] !== 'stopMusik').map((s) => s.ton[0]));
  for (let k = 0; k < 4000 && !laut.has(toene.at(-1)); k++) S.step(0.05);
  ok(S.g.markt.besuch.drin, `${key}: Kein Ton in diesem Besuch: ${toene}`);
  S.g.markt.cutShort();
  ok(toene.at(-1) === 'stopMusik' && S.g.player.x === 9, `${key}, Abbruch: ${toene}, x ${S.g.player.x}`);
}
for (const [wer, s] of dauern) ok(s > 35 && s < (/geschätzte/.test(wer) ? 95 : 130), `${wer}: ${s.toFixed(0)} s`);

// --- 3. Bild ---------------------------------------------------------------------------------------------------------
/**
 * Was die Prüfung von einer Szene wissen muss: festes(plan) – was im Weg stehen kann, als [Baustein, Matrix], koepfe(ort) – je Stimme
 * der Kopf (Gruppe und Punkt darin), dinge(suche) – je tut, was dabei zu sehen sein muss, dazu(ort, adam, tut, was) – was nur hier gilt.
 */
const BILD = {
  kinderauto: {
    festes: (plan) => {
      const it = plan.items.find((q) => q.name === 'laFamila');
      return [['laFamila', new THREE.Matrix4().makeRotationY(it.ry).setPosition(it.x, 0, it.z)]];
    },
    koepfe: (ort) => ({ kundin: [ort.kundin.fig, 1.42], partypeople: [ort.leute[0].fig, 1.5], partypeople2: [ort.leute[1].fig, 1.55] }),
    dinge: (suche) => ({ karte: suche('LIVE-Kreditkarte'), guthaben: suche('Guthabenkarte'), muenzen: suche('Ein Euro'), euro: suche('Ein Euro'), wahl: suche('Ein Euro'), pfand: suche('Ein Euro'), wartet: suche('Ein Euro') }),
  },
  wassermassage: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzMassage', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ mitarbeiterin: [ort.sie.fig, 1.45] }),
    dinge: (suche) => ({ karte: suche('LIVE-Kreditkarte'), empoert: suche('Zerknülltes Papier') }),
    dazu: folieDicht,
    bleibt: ['mitarbeiterin'],
  },
};
/**
 * Unter der Folie bleibt er trocken: Nichts von ihm schaut hindurch, auch wenn der Strahl sie eindrückt oder die Füße strampeln, und kein
 * Bogen fährt aus der Maschine heraus oder steht mit den Füßen in der Folie. Das Wasser bleibt oben: Jeder Strahl endet auf der Folie
 * (nicht darunter und nicht darüber, auch jeder der doppelten bei voller Stärke), und die Tropfen spritzen von ihr weg.
 */
function folieDicht(ort, adam, tut, was) {
  const folie = ort.group.getObjectByName('Folie');
  if (!['sanft', 'stark', 'ruecken', 'fuesse', 'kitzelt', 'maeher'].includes(tut)) return;
  // (oben und unten je ein Netz: das obere zählt)
  const beide = folie.geometry.attributes.position.array;
  const array = beide.subarray(0, beide.length / 2);
  const spalten = array.filter((v, i) => i % 3 === 0 && v === array[0]).length;
  const reihen = array.length / 3 / spalten;
  const [x0, x1, z0, z1] = [array[0], array.at(-3), array[2], array.at(-1)];
  let hoch = -9;
  const p = new THREE.Vector3();
  adam.traverse((o) => {
    if (!o.isMesh || !/torso|leg/i.test(o.name)) return;
    const orte = o.geometry.attributes.position;
    for (let i = 0; i < orte.count; i += 3) {
      folie.worldToLocal(o.localToWorld(p.fromBufferAttribute(orte, i)));
      if (p.x < x0 + 0.02 || p.x > x1 || p.z < z0 || p.z > z1) continue;
      const [a, b] = [Math.round(((p.x - x0) / (x1 - x0)) * (reihen - 1)), Math.round(((p.z - z0) / (z1 - z0)) * (spalten - 1))];
      hoch = Math.max(hoch, p.y - array[(a * spalten + b) * 3 + 1]);
    }
  });
  ok(hoch > -9 && hoch < 0.004, `${was}: Mini Adam schaut ${(hoch * 100).toFixed(1)} cm durch die Folie`);
  const boegen = ort.group.children.flatMap((g) => g.children).filter((o) => o.name === 'Düsen' && o.visible);
  ok(boegen.length === (tut === 'maeher' ? 2 : 1) && boegen.every((o) => o.position.x > x0 && o.position.x < x1), `${was}: Bögen bei ${boegen.map((o) => o.position.x.toFixed(2))}`);
  // (die Füße der Bögen stehen neben ihm: Unter der Folie schaute sonst eine Ecke hervor)
  let tief = 9;
  for (const bogen of boegen) {
    bogen.getObjectByName('Bogen').traverse((o) => {
      for (let i = 0; i < (o.geometry?.attributes.position.count ?? 0); i++) {
        folie.worldToLocal(o.localToWorld(p.fromBufferAttribute(o.geometry.attributes.position, i)));
        const [a, b] = [Math.round(((p.x - x0) / (x1 - x0)) * (reihen - 1)), Math.round(((p.z - z0) / (z1 - z0)) * (spalten - 1))];
        if (p.y < 0.1 && a >= 0 && a < reihen && b >= 0 && b < spalten) tief = Math.min(tief, p.y - array[(a * spalten + b) * 3 + 1]);
      }
    });
  }
  ok(tief > 0 && tief < 9, `${was}: Ein Bogen steht ${(-tief * 100).toFixed(1)} cm unter der Folie`);
  // (zwischen den Ecken des Netzes liegt die Folie gerade: Es zählt die höchste oder die tiefste Ecke im Umkreis von weit Maschen)
  const ueber = (o, wie, weit = 0) => {
    folie.worldToLocal(o.localToWorld(p));
    const [a, b] = [((p.x - x0) / (x1 - x0)) * (reihen - 1), ((p.z - z0) / (z1 - z0)) * (spalten - 1)];
    if (a < 0 || a > reihen - 1 || b < 0 || b > spalten - 1) return null;
    const h = [];
    for (let i = Math.max(0, Math.floor(a) - weit); i <= Math.min(reihen - 1, Math.ceil(a) + weit); i++) {
      for (let k = Math.max(0, Math.floor(b) - weit); k <= Math.min(spalten - 1, Math.ceil(b) + weit); k++) h.push(array[(i * spalten + k) * 3 + 1]);
    }
    return p.y - wie(...h);
  };
  const kraeftig = boegen.some((o) => o.children.some((w) => w.name === 'Wasser stark' && w.visible));
  let enden = 0;
  let [drunter, drueber] = [9, -9];
  const tropfen = { alle: 0, tief: 0 };
  for (const bogen of boegen) {
    for (const w of bogen.children.filter((o) => /^Wasser/.test(o.name) && o.visible)) {
      for (const o of w.children) {
        if (o.name === 'Strahl') {
          enden++;
          p.set(0, 0, 0);
          drunter = Math.min(drunter, ueber(o, Math.min));
          p.set(0, 0, 0);
          drueber = Math.max(drueber, ueber(o, Math.max));
        } else if (o.name === 'Spritzer') {
          o.traverse((q) => {
            const { position, aFlow, uv } = q.geometry?.attributes ?? {};
            for (let i = 0; i < (position?.count ?? 0); i += 6) {
              for (let k = 0; k <= 1; k += 0.125) {
                const s = k * uv.getX(i);
                p.set(aFlow.getX(i) * s, 0.012 + aFlow.getY(i) * s - 4.905 * s * s, aFlow.getZ(i) * s);
                const u = ueber(q, Math.min, 1);
                tropfen.alle++;
                if (u !== null && u < -0.02) tropfen.tief++;
              }
            }
          });
        }
      }
    }
  }
  ok(enden >= (kraeftig ? 14 : 4) && drunter > -0.004 && drueber < 0.02, `${was}: ${enden} Strahlen enden ${(-drunter * 100).toFixed(1)} cm unter bis ${(drueber * 100).toFixed(1)} cm über der Folie`);
  // (fliegt einer gegen den Buckel daneben, ist er dahinter nicht zu sehen: Das darf nur selten sein)
  ok(tropfen.alle > 0 && tropfen.tief < tropfen.alle * 0.12, `${was}: ${tropfen.tief} von ${tropfen.alle} Tropfen fliegen unter die Folie`);
}
const FENSTER = [['Fenster', 1920, 1080], ['kleines Fenster', 1280, 720], ['Handy hochkant', 390, 844], ['Handy quer', 844, 390], ['Tablet', 820, 1180]];
const strahl = new THREE.Raycaster();
const auge = new THREE.Vector3();
globalThis.window = {};
let schoten = 0;
for (const [key, E] of NEUE) {
  const place = ortVon(key);
  const sec = abschnitt(place, false);
  const plan = townPlan(city, sec);
  const gruppe = new THREE.Group();
  gruppe.position.z = buchtOf(sec).s0 + 7.6 - sec.s0;
  const it = plan.markt.huetten[0];
  let ort;
  for (const teil = ERLEBNIS_BAU[key](city, plan, it, gradAmOrt(kalender(Date.UTC(2026, 9, 10, 12), 'auto', 0), place)); !ort; ) {
    const { done, value } = teil.next();
    if (done) ort = value;
  }
  gruppe.add(ort.group);
  gruppe.updateMatrixWorld(true);
  const raum = [];
  const fest = (geo, matrix) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.attributes.position);
    if (geo.index) g.setIndex(geo.index);
    const netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    netz.matrixWorld.copy(matrix);
    raum.push(netz);
  };
  const B0 = BILD[key];
  for (const [name, mat] of B0.festes(plan)) for (const geo of Object.values(city.kitOf(name).geo(name))) if (geo?.attributes) fest(geo, gruppe.matrixWorld.clone().multiply(mat));
  const verdeckt = (p) => {
    auge.setFromMatrixPosition(m.camera.matrixWorld);
    strahl.set(auge, p.clone().sub(auge).normalize());
    strahl.near = 0.02;
    strahl.far = auge.distanceTo(p) - 0.1;
    return strahl.intersectObjects(raum, false).length > 0;
  };
  const gesehen = new Set();
  const viele = Math.max(...Object.values(E.wahlen).map((w) => w.dinge.length));
  for (let lauf = 0; lauf < Math.max(E.besuche.length, viele + 1); lauf++) {
    const nimmt = lauf === viele ? null : lauf;
    const S = neben(sec, plan, buchtOf(sec).s0 + 7.6, 9, {});
    const { g } = S;
    g.save.erlebnisse = { [key]: lauf };
    g.audio = new Proxy(g.audio, { get: (t, k) => (k in t ? t[k] : () => {}) });
    Object.assign(m, { game: Object.assign(g, { over: null }), xxl: { town: () => ({ plan, group: gruppe }), towns: { erlebnis: () => ort } } });
    m.fxState.fade = 0;
    S.step(0.1);
    druck(S);
    const R = g.markt.run;
    ok(R && mkBegin(R), `${key}: Die Szene beginnt nicht`);
    const rahmen = ort.group.children.find((o) => o.name === SZENEN[key].name);
    const adam = rahmen.children.find((o) => /adam/i.test(o.name)) ?? rahmen.children[0];
    // (er liegt auch mal: Es zählt sein Kopf, nicht, wie hoch er sonst ist)
    const kopfAdam = adam.getObjectByName('head');
    const suche = (name) => () => {
      let da = null;
      ort.group.traverse((o) => {
        if (o.name === name && (!da || !da.visible)) da = o;
      });
      return da;
    };
    const dinge = B0.dinge(suche);
    const koepfe = B0.koepfe(ort);
    let vorher = '';
    let geschaut = 0;
    for (let k = 0; k < 5000 && g.markt.run === R && R.phase !== 'ausparken'; k++) {
      S.step(0.05);
      if (g.markt.run !== R) break;
      if (R.phase === 'wahl' && !R.gibt && nimmt !== null && g.t - R.phaseT > 3) waehle(R.wahl, { ding: nimmt });
      m.worldT = g.t;
      ort.update?.(g.t, 0, true);
      const erzaehlt = R.phase === 'besuch' || R.phase === 'danach';
      const seit = g.t - (erzaehlt ? R.seit : R.phaseT);
      const schluessel = `${R.phase}${R.i}.${R.k}`;
      // je Schritt zweimal hinsehen: gleich am Anfang und kurz bevor der nächste kommt (nach 1,5 s)
      const wann = schluessel !== vorher ? 0 : geschaut < 1 && seit > 0.4 ? 1 : geschaut < 2 && seit > 1.5 ? 2 : 0;
      if (schluessel !== vorher) [vorher, geschaut] = [schluessel, 0];
      if (!wann || !(erzaehlt || R.phase === 'wahl')) {
        Object.assign(window, { innerWidth: 1920, innerHeight: 1080 });
        m.camera.aspect = 16 / 9;
        mkPlace(0.05);
        continue;
      }
      geschaut = wann;
      if (B0.dazu && erzaehlt) {
        mkPlace(0);
        ort.group.updateMatrixWorld(true);
        B0.dazu(ort, adam, R.schritt.tut, `${key}, Besuch ${lauf + 1}, „${R.schritt.t ?? R.schritt.tut}“ nach ${seit.toFixed(1)} s`);
      }
      const s = erzaehlt ? R.schritt : null;
      for (const [wo, B, H] of FENSTER) {
        Object.assign(window, { innerWidth: B, innerHeight: H });
        m.camera.aspect = B / H;
        const { inside } = mkPlace(0);
        m.camera.updateMatrixWorld(true);
        gruppe.updateMatrixWorld(true);
        schoten++;
        const was = `${key}, Besuch ${lauf + 1}, ${R.phase} ${s ? `„${s.t ?? s.tut}“ (${s.bild})` : ''} nach ${seit.toFixed(1)} s, ${wo}`;
        ok(!inside, `${was}: Die Kamera sitzt im Wagen`);
        const F = R.phase === 'wahl' ? tafelFrei(B, H) : { left: 0, right: B, top: 0, bottom: H };
        const zeigt = (name, p, rand = 8) => {
          const q = p.clone().project(m.camera);
          const [x, y] = q.z < 1 ? [((q.x + 1) / 2) * B, ((1 - q.y) / 2) * H] : [NaN, NaN];
          ok(x > F.left + rand && x < F.right - rand && y > F.top + rand && y < F.bottom - rand, `${was}: ${name} ist nicht im Bild (${x.toFixed(0)}, ${y.toFixed(0)} von ${F.left.toFixed(0)}–${F.right.toFixed(0)}, ${F.top.toFixed(0)}–${F.bottom.toFixed(0)})`);
          ok(!verdeckt(p), `${was}: Vor ${name} steht etwas`);
          gesehen.add(name);
        };
        const kopf = (w) => (w === 'adam' ? kopfAdam.localToWorld(new THREE.Vector3(0, 0.2, 0.08)) : koepfe[w][0].localToWorld(new THREE.Vector3(0, koepfe[w][1], 0.08)));
        if (s?.t) {
          zeigt(s.w, kopf(s.w));
          ok(s.w === 'adam' || koepfe[s.w][0].visible, `${was}: ${s.w} ist nicht da`);
        }
        if (R.phase === 'wahl') zeigt('adam', kopf('adam'));
        const ding = dinge[s?.tut ?? R.phase];
        if (ding && wann === 2) {
          const o = ding();
          ok(o?.visible, `${was}: ${o?.name ?? 'Das Ding'} fehlt`);
          if (o) zeigt(o.name, new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), 4);
        }
      }
    }
    mkStop();
    ok(!ort.group.children.includes(rahmen) && !Object.entries(koepfe).some(([w, [o]]) => o.visible !== !!B0.bleibt?.includes(w)), `${key}: Nach dem Besuch bleibt jemand stehen`);
  }
  ok(Object.keys(E.leute).every((w) => gesehen.has(w)) && gesehen.has('adam'), `${key}: gesehen ${[...gesehen]}`);
}

console.log(`Erlebnisse: ${ALLE.map(([key]) => key).join(', ')}; ${[...dauern].map(([w, s]) => `${w} ${s.toFixed(0)} s`).join(', ')}; ${schoten} Bilder angesehen`);
console.log(`erlebnisse-test: ${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
