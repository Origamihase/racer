// Der Laden an der Parklücke (der Besitzer am 24.12.2026: „Das ganze Jahr über für Geschäfte (aus dem Wissensarchiv). Dort
// können Mitleidskäufe gemacht werden.“, „Scambetrugstüten passen auch zu einem Mitleidskauf“ und „Zu der Scambetrugstüte
// gehört aber auch das Unboxing“). Womit geprüft wird: tools/lib/parkluecke.mjs, wie beim Weihnachtsmarkt
// (tools/marktkauf-test.mjs). Ob der Laden in jedem Ort richtig steht: tools/platzladen-orte-test.mjs.
//
//   1. Texte: Zu jedem Einkauf aus den 13 Läden gibt es die Szene, mit Mitbringsel und Sätzen, die man vorlesen kann, und zu
//      jedem Ding aus der Scambetrugstüte einen Satz. Jedes Mitbringsel der drei Listen ist gebaut und keines umsonst.
//   2. Ablauf: jeder Einkauf mit der echten Sprachausgabe, das Auspacken mit jedem Ding, das in der Tüte sein kann. Die Szene
//      bleibt kurz, und gebucht wird genau einmal. Die Weihnachtskugel ist nur im Advent in der Tüte.
//   3. Das Bild: Das Zeichen auf dem Dach ist in der ersten Einstellung ganz zu sehen, bei jedem Laden in jeder Bauweise. Zu
//      jedem Einkauf hält Mini Adam das Mitbringsel in den Händen, nach dem Auspacken das, was in der Tüte war. Wer hinter
//      dem Tresen steht, sieht ihn an.
//   4. Das Sprachstudio sagt einen Laden immer an, wo Adam selbst etwas gekauft hat, sonst höchstens alle LAUT.pause
//      Sekunden einen, und es nennt den richtigen. Wer dort langsam wird, sieht die Lücke am Rand trotzdem.
import { LAGEN, abschnitt, beginne, bildFuerBild, breiteste, city, einkauf, entschieden, kopf, mitUhr, musterTaugen, nachbarnBleiben, saetzeTaugen, spiel, vorlesbar } from './lib/parkluecke.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { leuteIn } from './lib/figuren.mjs';

const THREE = await import('three');
const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf } = await import('../src/world/xxl/plan.js');
const { Marktkauf, KAUF, LAUT, PARK, STIMME, doppelt } = await import('../src/game/marktkauf.js');
const { MARKT } = await import('../src/game/gags.js');
const { GAGS, VOICES } = await import('../src/data.js');
const { EINKAEUFE, LAEDEN, SCAMTUETE, SCAM_DANACH, SCAM_DAVOR } = await import('../src/data-funde.js');
const { LADEN_ARTEN, LADEN_ORTE, LADEN_STUDIO, LADEN_SZENE, ladenDinge } = await import('../src/data-platzladen.js');
const { MARKT_ORTE, MARKT_SZENE } = await import('../src/data-weihnachtsmarkt.js');
const { ARTEN, TAFEL } = await import('../src/world/kit/platzladen-waren.js');
const { LETTERN } = await import('../src/world/kit/ladenlettern.js');
const { zeilenbreite } = await import('../src/world/kit/leuchtschrift.js');
const { buildMitbringsel, MITBRINGSEL } = await import('../src/models/mitbringsel.js');
const { MK_SHOTS, mkRun, mkTick } = await import('../src/scenes/marktkauf.js');
const { estimateSpeech, Speech } = await import('../src/speech.js');
const { SPIEGEL } = await import('../src/world/spiegel.js');
const { stelleTag } = await import('../src/game/festzeit.js');

// Ein Tag, an dem kein Fest ist: Dann hängt an den Läden nichts davon, und in der Scambetrugstüte ist keine Weihnachtskugel
stelleTag(Date.UTC(2026, 8, 10, 12));
globalThis.window = { innerWidth: 1920, innerHeight: 1080 };

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    console.log('FEHLER: ' + msg);
  }
};

// Der 100er aus Hannover. Die Mitte jeder Scheibe trifft genau eine der 100 Zahlen auf dem Blatt.
// Die 12 liegt oben und zeigt beim Hochhalten zur Kamera.
{
  const w = buildMitbringsel('wuerfel');
  const druck = w.getObjectByName('zahlen');
  ok(druck?.material.map?.isTexture, '100er-Würfel ohne den Aufdruck der Zahlen');
  if (druck) {
    const { uv, normal } = druck.geometry.attributes;
    const werte = new Set();
    let oben = -1, zahl;
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i) * 10, y = (1 - uv.getY(i)) * 10;
      if (Math.abs(x % 1 - 0.5) + Math.abs(y % 1 - 0.5) > 0.001) continue;
      const n = Math.floor(y) * 10 + Math.floor(x) + 1;
      ok(n >= 1 && n <= 100 && !werte.has(n), '100er-Würfel, doppelte oder falsche Zahl ' + n);
      werte.add(n);
      if (normal.getY(i) > oben) {
        oben = normal.getY(i);
        zahl = n;
      }
      if (n === 12) ok(normal.getZ(i) > 0.1, '12 vom Auge weggedreht');
    }
    ok(werte.size === 100 && zahl === 12 && oben > 0.96, `100er-Würfel mit ${werte.size} Zahlen und ${zahl} oben`);
  }
  w.traverse((q) => q.geometry?.dispose());
}

/** Eine Durchfahrt durch den Ort key, mit dem Laden an der Parklücke. */
const ORT = new Map();
const ort = (key) => {
  if (!ORT.has(key)) {
    const sec = abschnitt(places.find((p) => p.key === key), false);
    ORT.set(key, { sec, plan: townPlan(city, sec) });
  }
  return ORT.get(key);
};

// --- 1. Texte --------------------------------------------------------------------------------------------------------
const TAGESZEIT = /\b(Abend|Nacht|Mittag|Früh|Morgen)(s|brot|essen|stück)?\b|\b(heute|guten) (Abend|Morgen|Nacht)\b|\bnoch (auf|offen|geöffnet)\b|Feierabend/i;
const imLaden = EINKAEUFE.filter((e) => e.laden !== MARKT && LADEN_SZENE[e.t]);
{
  musterTaugen(ok);
  const arten = Object.keys(LADEN_ARTEN);
  ok(arten.every((art) => LAEDEN[art] && ladenDinge(art, '').length) && imLaden.every((e) => arten.includes(e.laden)) && new Set(imLaden.map((e) => e.t)).size === Object.keys(LADEN_SZENE).length,
    `${imLaden.length} Einkäufe in ${arten.length} Läden, ${Object.keys(LADEN_SZENE).length} Szenen`);
  for (const e of imLaden) {
    const szene = LADEN_SZENE[e.t];
    const saetze = [...szene.rede.map(([, text]) => text), szene.dazu];
    ok(szene.rede.length >= 1 && szene.rede.length <= 4 && szene.q, `„${e.t}“: ${szene.rede.length} Sätze vor dem Kauf, Quelle ${szene.q}`);
    saetzeTaugen(ok, e, szene);
    // Eingekauft wird zu jeder Uhrzeit (Code-Audit 11 R80-A5, 30.12.2026: „Ich hatte wirklich noch kein Abendbrot“ um elf Uhr vormittags)
    ok(!saetze.some((s) => TAGESZEIT.test(s)), `„${e.t}“: Ein Satz passt nur zu einer Tageszeit: ${saetze.filter((s) => TAGESZEIT.test(s))}`);
    ok(!doppelt(szene.c ?? e.c, saetze), `„${e.t}“: Der Chat wiederholt „${szene.c ?? e.c}“`);
    const danach = Marktkauf.prototype.danach(szene, GAGS.mitleid.laden);
    ok(danach.length >= 4 && danach.every((l) => !doppelt(l, saetze)), `„${e.t}“: Danach schreibt der Chat ${danach}`);
  }
  // Was Adam selbst gekauft hat, steht immer zur Wahl. Ortsgebundene Dinge bleiben dort.
  for (const [key, { laden, t }] of Object.entries(LADEN_ORTE)) {
    const dinge = ladenDinge(laden, key);
    ok(places.some((p) => p.key === key) && t.length && t.every((name) => dinge.some((e) => e.t === name)) && dinge.every((e) => (!e.ort || e.ort === key) && e.laden === laden && LADEN_SZENE[e.t]), `${key}: ${dinge.map((e) => e.t)} statt ${t}`);
  }
  // Was in der Scambetrugstüte sein kann
  for (const e of SCAMTUETE) ok(vorlesbar(e.satz) && !/\b(Sie|Ihnen|Ihre[mnrs]?)\b/.test(e.satz) && e.c && !doppelt(e.c, [e.satz]) && e.q, `In der Tüte „${e.t}“: „${e.satz}“`);
  const [kugel] = SCAMTUETE.filter((e) => /Weihnacht/.test(e.t));
  ok(SCAMTUETE.length === 16 && kugel?.zeit === 'advent' && SCAMTUETE.every((e) => e === kugel || !e.zeit), `${SCAMTUETE.length} Dinge für die Tüte, die Weihnachtskugel ${kugel?.zeit}`);
  // Jedes Mitbringsel ist gebaut, und keines umsonst
  const gebraucht = new Set([...Object.values(MARKT_SZENE), ...Object.values(LADEN_SZENE), ...SCAMTUETE].map((q) => q.ding));
  const gebaut = [...MITBRINGSEL];
  ok(gebaut.every((q) => gebraucht.has(q)) && [...gebraucht].every((q) => gebaut.includes(q)), `Mitbringsel ohne Einkauf: ${gebaut.filter((q) => !gebraucht.has(q))}, Einkäufe ohne Mitbringsel: ${[...gebraucht].filter((q) => !gebaut.includes(q))}`);
  // Der Schriftzug steht auf seiner Tafel (in Erlensee ragten das S und das N von „SCAMBETRUGSTÜTEN“ über ihren Rand)
  ok(Object.keys(ARTEN).filter((art) => ARTEN[art].lettern).map((art) => art.toLowerCase()).sort().join() === Object.keys(LETTERN).sort().join(), `Läden mit Buchstaben auf der Tafel: ${Object.keys(LETTERN)}`);
  for (const [art, sprachen] of Object.entries(LETTERN)) for (const [lang, [text, hoch]] of Object.entries(sprachen)) {
    const rand = (TAFEL.w - zeilenbreite(text, hoch)) / 2 - hoch * TAFEL.dick;
    ok(rand >= 0.08, `${art} (${lang}): „${text}“ hat links und rechts ${rand.toFixed(3)} m Rand auf der Tafel`);
  }
  // Das Studio: Auf jeden Laden passt jeder Satz, und wo Adam etwas gekauft hat, passt das Ding hinein
  const sagt = (vorlage, { ein }, t = '') => {
    const satz = vorlage.replace('{ein}', ein).replace('{t}', t);
    ok(satz.length <= 125 && satz.split(/(?<=[.!?]) /).every((q) => q.length <= 78) && !/["€%&()„“»«{}]|\p{Extended_Pictographic}/u.test(satz) && /Parklücke (ist noch )?frei\.$/.test(satz) && !/\bP\b/.test(satz), `Das Studio: „${satz}“ (${satz.length} Zeichen)`);
  };
  for (const vorlage of LADEN_STUDIO.vorn) for (const art of arten) sagt(vorlage, LADEN_ARTEN[art]);
  for (const vorlage of LADEN_STUDIO.hier) for (const o of Object.values(LADEN_ORTE)) if (!o.erdacht) sagt(vorlage, LADEN_ARTEN[o.laden], o.t[0]);
}

// --- 2. Ablauf ---------------------------------------------------------------------------------------------------------
const zuhause = (e) => Object.keys(LADEN_ORTE).find((key) => LADEN_ORTE[key].laden === e.laden && LADEN_ORTE[key].t.includes(e.t)) ?? Object.keys(LADEN_ORTE).find((key) => LADEN_ORTE[key].laden === e.laden);
const tuete = imLaden.find((e) => LADEN_SZENE[e.t].auspacken);
{
  const laengen = [];
  for (const lage of LAGEN) {
    for (const e of imLaden) {
      if (e === tuete) continue;
      // (hier fallen bis zu vier Sätze, bis er bezahlt, am Weihnachtsmarkt höchstens drei)
      const dauer = einkauf(ok, lage, { e, szene: LADEN_SZENE[e.t], ...ort(zuhause(e)), mehr: lage[2] ? 4 : 0.5 });
      if (dauer) laengen.push([dauer, e.t]);
    }
    for (const inhalt of SCAMTUETE) {
      const dauer = einkauf(ok, lage, { e: tuete, szene: LADEN_SZENE[tuete.t], ...ort('Hamburg'), inhalt, mehr: 11 });
      if (dauer) laengen.push([dauer, `${tuete.t} mit ${inhalt.t}`]);
    }
  }
  laengen.sort((x, y) => x[0] - y[0]);
  console.log(`Szene: ${laengen[0][0].toFixed(1)} s („${laengen[0][1]}“) bis ${laengen.at(-1)[0].toFixed(1)} s („${laengen.at(-1)[1]}“)`);
  // Was in der Tüte ist: reihum alles, die Weihnachtskugel nur im Advent
  for (const [wann, ms, kugel] of [['im September', Date.UTC(2026, 8, 10, 12), false], ['im Advent', Date.UTC(2026, 11, 10, 12), true], ['im Januar', Date.UTC(2027, 0, 20, 12), false]]) {
    stelleTag(ms);
    const drin = new Set();
    for (let i = 0; i < 40; i++) {
      const { sec, plan } = ort('Hamburg');
      const S = spiel([sec], () => plan, { seed: i + 1 });
      Object.assign(S.g.player, { x: 9 });
      S.trip.s = buchtOf(sec).s0 + 12;
      const run = S.g.markt.start({ sec, b: buchtOf(sec) });
      drin.add(run.inhalt.t);
    }
    ok(kugel ? drin.size > 8 : drin.size > 8 && ![...drin].some((t) => /Weihnacht/.test(t)), `In der Scambetrugstüte ${wann}: ${[...drin]}`);
  }
  stelleTag(Date.UTC(2026, 8, 10, 12));
  ok(SCAM_DAVOR.length > 4 && SCAM_DANACH.length > 3, 'Der Chat hat zum Auspacken nichts zu sagen');
}

// --- 3. Das Bild -------------------------------------------------------------------------------------------------------
{
  // Das Zeichen auf dem Dach (alles über 2,9 m) in der ersten Einstellung, so wie sie scenes/marktkauf.js stellt
  const namen = city.street.list('market').filter((n) => /^platz[A-Z]\w+@/.test(n));
  const s = MK_SHOTS.laden;
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 100);
  const p = new THREE.Vector3();
  const [mitte, RAD] = [THREE.MathUtils.smoothstep, Math.PI / 180];
  // (dazu der Stand der Großfamilie in Gifhorn, dort nur Kulisse)
  // (wo der Name aus Buchstaben dasteht, gibt es den Laden einmal je Sprache: world/kit/ladenlettern.js)
  const fassungen = Object.keys(ARTEN).reduce((a, art) => a + Object.keys(LETTERN[art.toLowerCase()] ?? { de: 1 }).length, 0);
  ok(namen.length === 6 * fassungen, `${namen.length} Läden mit Bauweise`);
  const hoch = new Map(namen.map((n) => [n, flaechen(city.street.geo(n)).flatMap((t) => t.p).filter((q) => q[1] > 2.9)]));
  for (const [wo, B, H] of [['im Fenster', 1920, 1080], ['auf dem Handy quer', 844, 390], ['auf dem Handy', 390, 844], ['auf dem Tablet', 1024, 768]]) {
    camera.aspect = B / H;
    camera.fov = Math.max(s.fov, (2 * Math.atan(Math.tan((s.quer * RAD) / 2) / camera.aspect)) / RAD);
    camera.updateProjectionMatrix();
    const quer = mitte(camera.aspect, 0.7, 1.4);
    camera.position.set(...s.pos);
    camera.lookAt(s.look[0] * quer, s.look[1], s.look[2]);
    camera.rotateX((1 - quer) * 0.13);
    camera.updateMatrixWorld(true);
    for (const [name, punkte] of hoch) {
      const oben = Math.max(...punkte.map((q) => p.set(...q).project(camera).y));
      ok(oben < 0.98, `${name} ${wo}: Das Zeichen auf dem Dach ragt oben aus dem Bild (${oben.toFixed(2)})`);
    }
  }
  // Jeder Einkauf und jedes Ding aus der Tüte, Bild für Bild
  for (const was of imLaden) if (was !== tuete) bildFuerBild(ok, ...Object.values(ort(zuhause(was))), was, LADEN_SZENE[was.t].ding);
  for (const inhalt of SCAMTUETE) bildFuerBild(ok, ...Object.values(ort('Hamburg')), tuete, LADEN_SZENE[tuete.t].ding, inhalt);
  // Mehrere Waren nebeneinander, in jeder Art von Laden: Die eine bekommt er gereicht, die anderen bleiben liegen (in London mit
  // Linksverkehr, da ist das Bild gespiegelt)
  for (const key of new Set([...Object.keys(LADEN_ARTEN).map((art) => Object.keys(LADEN_ORTE).find((q) => LADEN_ORTE[q].laden === art)), 'London'])) {
    SPIEGEL.on = key === 'London';
    const waren = ladenDinge(ort(key).plan.markt.laden, key);
    if (waren.length > 1) nachbarnBleiben(ok, key, ort(key).sec, ort(key).plan, breiteste(waren, LADEN_SZENE));
  }
  SPIEGEL.on = false;
  // Im Linksverkehr zeigt das Bild die Welt gespiegelt: Mini Adam und was er hält kommen zurückgespiegelt hinein
  {
    SPIEGEL.on = true;
    const { sec, plan } = ort('London');
    const { M } = beginne(ok, sec, plan, buchtOf(sec).s0 + 12);
    for (const q of ['adam', 'kiste', 'karton']) {
      const o = q === 'adam' ? mkRun.adam.root : mkRun[q];
      o.updateWorldMatrix(true, false);
      ok(o.matrixWorld.determinant() < 0, `London: ${q} steht seitenverkehrt im Bild`);
    }
    M.finish();
    mkTick();
    SPIEGEL.on = false;
  }
  // Wer hinter dem Tresen steht, mit den echten Menschen des Orts: Er sieht Mini Adam an
  for (const name of ['Köln', 'Hamburg', 'Basel', 'Erlensee']) {
    const O = leuteIn(city, name, { grad: 15, winter: '' });
    const sec = abschnitt(places.find((q) => q.name === name), false);
    const { M, gruppe, bild } = beginne(ok, sec, O.plan, buchtOf(sec).s0 + 12, { leben: O.gruppe });
    ok(mkRun.mensch, `${name}: Hinter dem Tresen steht niemand`);
    entschieden(M);
    M.phase('rede');
    bild();
    const adam = kopf().applyMatrix4(new THREE.Matrix4().copy(gruppe.matrixWorld).invert());
    const w = mkRun.mensch;
    ok(w?.kunde && Math.hypot(adam.x - w.x, adam.z + w.u) < 2.4, `${name}: Wer verkauft, bedient Mini Adam nicht (${w && Math.hypot(adam.x - w.x, adam.z + w.u).toFixed(1)} m)`);
    M.finish();
    mkTick();
    ok(!w?.kunde, `${name}: Wer verkauft, bedient ihn noch nach der Szene`);
  }
}

// --- 4. Das Sprachstudio und der Hinweis am Rand --------------------------------------------------------------------------
{
  /** Eine Reise durch die Orte keys, jeder abstand Meter nach dem vorigen, mit kmh. Gibt zurück, was am Rand und im Studio kam. */
  const reise = (keys, kmh, abstand = 2600) => {
    let s0 = 600;
    const secs = keys.map((key) => {
      const sec = { ...abschnitt(places.find((p) => p.key === key), false) };
      const len = sec.s1 - sec.s0;
      Object.assign(sec, { s0, s1: s0 + len, spotS: s0 + (sec.spotS - 1000) });
      s0 += abstand;
      return sec;
    });
    const plaene = new Map(secs.map((sec) => [sec, townPlan(city, sec)]));
    let S;
    mitUhr(({ lauf }) => {
      const speech = new Speech();
      S = spiel(secs, (sec) => plaene.get(sec), { speech });
      S.g.player.speed = kmh / 3.6;
      S.trip.s = 0;
      S.step((abstand * keys.length) / (kmh / 3.6), () => {
        lauf(S.g.t);
        S.trip.s += S.g.player.speed * 0.05;
      });
      speech.stopAll();
    });
    return { S, secs };
  };
  const laut = Object.keys(LADEN_ORTE).filter((key) => !MARKT_ORTE[key]);
  const leise = places.filter((p) => !LADEN_ORTE[p.key] && !MARKT_ORTE[p.key]).map((p) => p.key);
  // Wo Adam selbst etwas gekauft hat, sagt das Studio jeden Laden an, auch kurz hintereinander, und nennt das Ding
  for (const keys of [laut.slice(0, 2), laut.slice(2, 4), laut.slice(4, 9)]) {
    const { S, secs } = reise(keys, 90);
    const saetze = S.log.studio;
    ok(saetze.length === keys.length, `Orte mit eigenem Einkauf: ${saetze.length} Ansagen in ${keys.length} Orten`);
    saetze.forEach((z, i) => {
      const { t, erdacht, laden } = LADEN_ORTE[keys[i]];
      // (kurz hintereinander reichen die Sätze mit dem Ding nur für zwei Orte, danach nennt es den Laden)
      const nennt = [t[0], LADEN_ARTEN[laden].ein, 'schreien einige Sachen'].map((q) => z.text.includes(q));
      ok(erdacht || i > 1 ? nennt.some(Boolean) : nennt[0], `${keys[i]}: „${z.text}“ nennt nicht „${t[0]}“`);
      const b = buchtOf(secs[i]);
      ok(b.s0 - z.s <= STIMME.bis + 1 && b.s0 - z.s - z.v * estimateSpeech(z.text, VOICES.sprachstudio.rate) > 20, `${keys[i]}: „${z.text}“ beginnt ${(b.s0 - z.s).toFixed(0)} m vor der Lücke`);
    });
    ok(S.log.toast.filter((x) => x.key === 'marktkauf').length === keys.length, `Orte mit eigenem Einkauf: am Rand ${S.log.toast.map((x) => x.text)}`);
  }
  // In allen übrigen höchstens alle LAUT.pause Sekunden: Sonst spräche es in jedem Ort davon
  {
    const keys = leise.slice(40, 52);
    const { S, secs } = reise(keys, 90);
    const saetze = S.log.studio;
    const abstand = saetze.slice(1).map((z, i) => z.ab - saetze[i].ab);
    const rand = S.log.toast.filter((x) => x.key === 'marktkauf');
    ok(saetze.length >= 3 && abstand.every((q) => q >= LAUT.pause - 30) && saetze.length < keys.length, `Übrige Orte: ${saetze.length} Ansagen in ${keys.length} Orten, Abstände ${abstand.map((q) => q.toFixed(0))} s`);
    ok(rand.length === saetze.length, `Übrige Orte: ${rand.length} Hinweise am Rand zu ${saetze.length} Ansagen`);
    // und es nennt den Laden, der dort steht
    for (const z of saetze) {
      const sec = secs.find((c) => z.s >= c.s0 - 500 && z.s < c.s1);
      const { ein } = LADEN_ARTEN[townPlan(city, sec).markt.laden];
      ok(!z.text.includes(' ist ein') || z.text.includes(` ist ${ein},`) || z.text.includes(` ist ${ein}.`), `„${z.text}“, dort steht aber ${ein}`);
    }
  }
  // Wer in so einem Ort langsam wird, sieht die Lücke am Rand auch ohne Ansage
  {
    const key = leise[60];
    const sec = abschnitt(places.find((p) => p.key === key), false);
    const plan = townPlan(city, sec);
    const S = spiel([sec], () => plan);
    const b = buchtOf(sec);
    S.g.markt.lautT = 0;
    S.trip.s = b.s0 - 60;
    S.g.player.speed = PARK.langsam + 6;
    S.step(1);
    const vorher = S.log.toast.length;
    S.g.player.speed = PARK.langsam - 1;
    S.step(1);
    const [z] = S.log.toast.slice(vorher);
    ok(z?.key === 'marktkauf' && z.text.includes(LADEN_ARTEN[plan.markt.laden].name), `${key}, langsam: am Rand ${S.log.toast.map((x) => x.text)}`);
  }
  // Zur Marktzeit steht an den 33 Orten der Weihnachtsmarkt, und nur dort
  for (const key of ['Hamburg', 'Fulda']) {
    const sec = abschnitt(places.find((p) => p.key === key), false);
    ok(townPlan(city, sec, 'winter').markt.laden === undefined || townPlan(city, sec, 'winter').markt.laden === MARKT, `${key}: im Advent steht dort ${townPlan(city, sec, 'winter').markt.laden}`);
  }
}
ok(KAUF.stumm > 0, 'ohne Stimme gäbe es keine Pause');

// --- 5. Speiseeis auf beiden Kaufwegen ------------------------------------------------------------------------
{
  const { kalender } = await import('../src/world/jahreszeit.js');
  const { gradAmOrt } = await import('../src/world/temperatur.js');
  const { loadLandscape } = await import('../src/map/landscape.js');
  await loadLandscape();
  const tag = Date.UTC(2026, 11, 24, 12);
  const eis = (e) => ['einmal Himmelblau', 'ein Marzipaneis', 'zwei Kugeln Eis', 'ein Pizza-Eis'].includes(e.t);
  for (const [key, kalt, warm] of [['Darmstadt', 0, 1], ['Augsburg', 1, 46], ['Altdorf bei Nürnberg', 1, 46]]) {
    const { sec, plan } = ort(key);
    const laden = plan.markt.laden;
    for (const [wahl, keim, grenze] of [['winter', 0], ['fruehling', kalt, 14], ['fruehling', warm, 15], ['sommer', 0]]) {
      const k = kalender(tag, wahl, keim);
      const grad = Math.round(gradAmOrt(k, places[sec.place]));
      const fall = key + ' bei ' + grad + ' °C';
      if (grenze) ok(grad === grenze, fall + ' statt ' + grenze);
      const S = spiel([sec], () => plan);
      const { g, trip } = S;
      const auswahl = () => [g.markt.angebot(sec), g.gags.angebot(laden, sec.place)];
      const vorher = auswahl();
      g.kalender = k;
      for (const [i, dinge] of auswahl().entries()) {
        const erwartet = vorher[i].filter((e) => grad >= 15 || !eis(e));
        ok(vorher[i].some(eis) && dinge.length && dinge.length === erwartet.length && dinge.every((e, j) => e === erwartet[j]), fall + ' Angebot ' + i);
      }
      const b = buchtOf(sec);
      trip.s = b.s0 + 12;
      g.player.x = 9;
      const run = g.markt.start({ sec, b });
      ok(run && (grad >= 15 || !run.wahl.auswahl.some(eis)), fall + ' Eis im Kauf oder in der Abstimmung');
      // (ohne Eis bleibt der Eisdiele, was nicht schmilzt)
      if (laden === 'shopIce' && grad < 15) ok(run.wahl.auswahl.map((e) => e.t).sort().join() === 'eine Zuckerwatte,zwei leere Waffeln', fall + ' Zuckerwatte und leere Waffeln bleiben');
    }
  }
}

console.log(`${geprueft} Punkte geprüft, ${fehler} Fehler`);
if (fehler) process.exit(1);
