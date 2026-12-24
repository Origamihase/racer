// Das Knöllchen am Wischer (Testfahrt 17.12.2026, Screenshot „Clippingfehler“): Der Zettel stand frei auf der Scheibe,
// gewellt bis 13 mm vom Glas, und blieb liegen, wenn der Wischer lief oder im Schauer stehen blieb. Der Arm lag dann
// halb vor, halb hinter dem Papier und stach durch die Schrift. Seitdem liegt er unter dem geparkten Fahrerwischer
// (das Blatt quert seinen unteren Rand), flach auf dem Glas unter der Gummilippe, und fliegt weg, sobald der Wischer
// losläuft. Geprüft an der wahren Geometrie von Zettel und Wischer:
//   – das geparkte Blatt quert den Zettel (er wird gehalten, er schwebt nicht frei),
//   – wo Blatt und Zettel übereinanderliegen, ist der Zettel näher am Glas als jeder Teil des Wischers,
//   – liegt der Zettel, steht der Fahrerwischer in Parkstellung; läuft er los, fliegt der Zettel und ist bald fort,
//   – läuft der Wischer, wenn das Knöllchen kommt, wartet der Zettel, bis er parkt, und erst dann kommen Toast,
//     Verwarngeld und Chat (Audit 10 W3: vorher entfiel der Zettel, angesagt und gebucht wurde trotzdem).
import * as THREE from 'three';

// buildTicket malt auf eine Leinwand: ohne Browser genügt eine, die alles schluckt
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const { Cockpit, EYE, TICKET, buildTicket, parkBlade, WINDSHIELD: W, WIPERS } = await import('../src/cockpit/cockpit.js');
const { buildWipers } = await import('../src/cockpit/wipers.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 25) console.error('✗ ' + msg);
  }
}

// Scheibenkoordinaten eines Punkts: x quer, u die Scheibe hinauf, n vom Glas nach außen
const inGlas = (p) => {
  const d = p.clone().sub(W.base);
  return { x: p.x, u: d.dot(W.U), n: d.dot(W.N) };
};

const ticket = buildTicket();
ticket.updateMatrixWorld(true);
const rest = ticket.userData.rest;
ok(rest && rest.p.equals(ticket.position), 'Ruhelage fehlt');

// der Umriss des Zettels in Scheibenkoordinaten (gedreht um TICKET.neigung)
const c = inGlas(ticket.position);
const cs = Math.cos(TICKET.neigung);
const sn = Math.sin(TICKET.neigung);
const lokal = (g) => {
  const dx = g.x - c.x;
  const du = g.u - c.u;
  return { a: dx * cs + du * sn, b: -dx * sn + du * cs }; // a längs der Unterkante, b hinauf
};

// die Lage des Papiers (n) an den Ecken des Netzes
const pos = ticket.geometry.attributes.position;
const ecken = [];
for (let i = 0; i < pos.count; i++) {
  const g = inGlas(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(ticket.matrixWorld));
  ecken.push({ ...lokal(g), n: g.n });
}
ok(Math.min(...ecken.map((e) => e.n)) > 0, 'Der Zettel liegt im Glas');
// unten, wo das Blatt ihn hält, flach am Glas
const unten = ecken.filter((e) => e.b < -TICKET.h / 2 + TICKET.klemm + 0.03);
ok(unten.length && Math.max(...unten.map((e) => e.n)) <= TICKET.auf + 1e-6, `Unten nicht flach: bis ${Math.max(...unten.map((e) => e.n)).toFixed(4)} m vom Glas`);

// das Blatt in Parkstellung, wie im Cockpit gebaut; vom Auge des Fahrers (auch mit dem Kopf etwas zur Seite) durch
// ein Raster über dem Zettel geschaut: Trifft der Blick einen Teil des Wischers vor dem Papier, sticht er hindurch
const wipers = buildWipers(W, WIPERS);
wipers.set(WIPERS.map((w) => w.park), [0, 0]);
wipers.group.updateMatrixWorld(true);
const ray = new THREE.Raycaster();
let ueber = 0;
let quer = 0;
let davor = 0;
let schlimmst = 0;
for (const kopf of [[0, 0], [-0.06, 0], [0.06, 0], [0, 0.05], [0, -0.05]]) {
  const auge = EYE.clone().add(new THREE.Vector3(kopf[0], kopf[1], 0));
  for (let i = 0; i <= 28; i++) {
    for (let j = 0; j <= 40; j++) {
      const a = (i / 28 - 0.5) * TICKET.w * 0.98;
      const bb = (j / 40 - 0.5) * TICKET.h * 0.98;
      // Punkt im Umriss (Scheibenkoordinaten) zurück in die Welt, auf das Glas
      const x = c.x + a * cs - bb * sn;
      const u = c.u + a * sn + bb * cs;
      const ziel = W.base.clone().addScaledVector(W.U, u).addScaledVector(W.N, 0.0001);
      ziel.x = x;
      ray.set(auge, ziel.sub(auge).normalize());
      const hz = ray.intersectObject(ticket)[0];
      if (!hz) continue;
      const hw = ray.intersectObject(wipers.group, true)[0];
      if (!hw) continue;
      ueber++;
      if (Math.abs(bb + TICKET.h / 2 - TICKET.klemm) < 0.006) quer++;
      if (hw.distance <= hz.distance) {
        davor++;
        schlimmst = Math.max(schlimmst, hz.distance - hw.distance);
      }
    }
  }
}
ok(ueber > 100, `Das geparkte Blatt liegt nicht hinter dem Zettel (${ueber} Blicke): Er schwebt frei`);
ok(quer > 20, `Das Blatt quert den Zettel nicht auf der Klemmlinie (${quer} Blicke)`);
ok(davor === 0, `Ein Teil des Wischers sticht durch den Zettel: ${davor} Blicke, bis ${(schlimmst * 1000).toFixed(2)} mm davor`);
// die Rechnung des Blatts stimmt mit dem Bau überein: die Lippe auf der Klemmlinie
const b = parkBlade(TICKET.x);
ok(b.d > WIPERS[0].blade[0] && b.d < WIPERS[0].blade[1], `Die Klemmstelle liegt nicht auf dem Blatt (${b.d.toFixed(3)} m ab der Achse)`);

// --- Zustand je Bild ---------------------------------------------------------------------------------------------
const neu = () => ({ ticket: buildTicket(), ticketState: null });
const tick = (ck, dt, a) => Cockpit.prototype.ticketTick.call(ck, dt, a);
const park = [WIPERS[0].park, WIPERS[1].park];
const DT = 1 / 60;
for (let i = 1; i <= 40; i++) {
  const auf = WIPERS[0].park + ((WIPERS[0].max - WIPERS[0].park) * i) / 40;
  const ck = neu();
  Cockpit.prototype.setTicket.call(ck, true);
  tick(ck, DT, park);
  ok(ck.ticket.visible && ck.ticketState === 'liegt', 'Bei geparktem Wischer liegt kein Zettel');
  for (let k = 0; k < 30; k++) tick(ck, DT, park);
  ok(ck.ticket.visible && ck.ticket.position.equals(ck.ticket.userData.rest.p), 'Der liegende Zettel wandert');
  // der Wischer läuft los: Ab dem ersten Bild liegt der Zettel nicht mehr, nach TICKET.flug ist er fort
  tick(ck, DT, [auf, auf]);
  ok(ck.ticketState === 'fliegt', `Wischer bei ${auf.toFixed(2)} rad: Der Zettel bleibt liegen`);
  const n0 = inGlas(ck.ticket.position).n;
  ok(n0 > TICKET.auf + 0.03, `Wischer bei ${auf.toFixed(2)} rad: Der Zettel hebt nicht vom Glas ab (${n0.toFixed(3)} m)`);
  let t = DT;
  while (ck.ticket.visible && t < 5) {
    tick(ck, DT, [auf, auf]);
    t += DT;
  }
  ok(!ck.ticket.visible && !ck.ticketState && t <= TICKET.flug + 2 * DT, `Der Zettel fliegt zu lange (${t.toFixed(2)} s)`);
  // auch der Wischer zurück in Parkstellung bringt ihn nicht wieder
  tick(ck, DT, park);
  ok(!ck.ticket.visible, 'Weggeflogener Zettel kommt wieder');
  // Knöllchen, während der Wischer läuft oder oben steht: Der Zettel wartet unsichtbar und ohne Ansage, bis er parkt
  // (Audit 10 W3: vorher entfiel er, Toast und Verwarngeld kamen trotzdem), und klemmt dann im ersten geparkten Bild
  const st = neu();
  let gerufen = 0;
  ok(Cockpit.prototype.setTicket.call(st, true, () => gerufen++) === true, 'setTicket sagt nicht zu, zurückzurufen');
  for (let k = 0; k < 120; k++) tick(st, DT, [auf, auf]);
  ok(!st.ticket.visible && st.ticketState === 'neu' && gerufen === 0, `Wischer steht bei ${auf.toFixed(2)} rad: Zettel erscheint oder wird angesagt (${gerufen}×), bevor er klemmt`);
  tick(st, DT, park);
  ok(st.ticket.visible && st.ticketState === 'liegt' && gerufen === 1, `Wischer parkt nach ${auf.toFixed(2)} rad: Zettel liegt nicht oder wird nicht genau einmal angesagt (${gerufen}×)`);
  for (let k = 0; k < 30; k++) tick(st, DT, park);
  ok(gerufen === 1, `Die Ansage kommt nicht genau einmal (${gerufen}×)`);
}
// abnehmen (nach 30 s, neuer Stream) wirkt sofort, auch mitten im Flug
const ck = neu();
Cockpit.prototype.setTicket.call(ck, true);
tick(ck, DT, park);
tick(ck, DT, [1, 1]);
Cockpit.prototype.setTicket.call(ck, false);
tick(ck, DT, [1, 1]);
ok(!ck.ticket.visible && !ck.ticketState, 'Abnehmen wirkt nicht');
// … auch wenn der Zettel noch auf den Wischer wartet: dann kommt auch keine Ansage mehr
{
  const w = neu();
  let gerufen = 0;
  Cockpit.prototype.setTicket.call(w, true, () => gerufen++);
  tick(w, DT, [1, 1]);
  Cockpit.prototype.setTicket.call(w, false);
  tick(w, DT, park);
  ok(!w.ticket.visible && gerufen === 0, 'Ein abgenommenes, wartendes Knöllchen klemmt oder wird angesagt');
}

// --- Gesagt wird, was man sieht (Memes.chargeEnd mit dem Zustand des echten Cockpits) -----------------------------
// Toast, Verwarngeld, Mini Adams Satz und Chat kommen erst, wenn der Zettel unter dem geparkten Wischer liegt, und dann
// genau einmal, mit dem Text aus KNOELLCHEN. Gegenprobe: am Stand vor W3 kamen sie bei stehendem Wischer, ohne Zettel.
{
  const { Memes } = await import('../src/game/memes.js');
  const { KNOELLCHEN } = await import('../src/data-memes.js');
  const { BUSSGELD, fillTemplate } = await import('../src/data.js');
  const { fmtEuro } = await import('../src/util.js');
  for (const wischer of ['geparkt', 'läuft']) {
    const ck = neu();
    ck.setTicket = Cockpit.prototype.setTicket;
    const log = [];
    let t = 0;
    let versuche = 0;
    const queue = [];
    const g = {
      gags: { on: true },
      cockpit: ck,
      later: (dt, fn) => queue.push({ at: t + dt, fn }),
      get t() {
        return t;
      },
      // (beim ersten Versuch ist Funkloch: Er versucht es wieder)
      adamRuf: (text, dann, warten, weg) => (versuche++ < 1 ? weg() : log.push({ t, was: 'adam', text, zettel: ck.ticket.visible })),
      ui: { toast: (text, kind, key) => log.push({ t, was: 'toast', text, key, zettel: ck.ticket.visible }) },
      fine: (betrag) => log.push({ t, was: 'fine', betrag, zettel: ck.ticket.visible }),
    };
    const m = new Memes(g);
    m.on = true;
    m.live = true;
    m.chance = () => true;
    m.say = (text) => log.push({ t, was: 'chat', text, zettel: ck.ticket.visible });
    m.chargeEnd();
    const lauf = (sek, winkel) => {
      for (let k = 0; k < sek / DT; k++) {
        t += DT;
        tick(ck, DT, winkel);
        for (const q of queue.filter((e) => e.at <= t)) {
          queue.splice(queue.indexOf(q), 1);
          q.fn();
        }
      }
    };
    const oben = [WIPERS[0].max, WIPERS[1].max];
    if (wischer === 'läuft') {
      lauf(10, oben);
      ok(log.length === 0 && !ck.ticket.visible, `Knöllchen bei laufendem Wischer: ${log.map((e) => e.was).join(', ')} ohne Zettel`);
    }
    const t0 = t;
    lauf(5, park);
    const toast = log.filter((e) => e.was === 'toast');
    const fine = log.filter((e) => e.was === 'fine');
    ok(toast.length === 1 && toast[0].text === fillTemplate(KNOELLCHEN.toast, { betrag: fmtEuro(BUSSGELD.verwarn) }) && toast[0].key === 'knoellchen', `Wischer ${wischer}: Toast fehlt oder ist falsch (${JSON.stringify(toast)})`);
    ok(fine.length === 1 && fine[0].betrag === BUSSGELD.verwarn, `Wischer ${wischer}: Verwarngeld nicht genau einmal gebucht`);
    // Mini Adam sagt, warum der Zettel da ist (Besitzer, 24.12.2026: „Das wird nicht wirklich erklärt“, „Mini Adam sollte
    // das sagen“), mit dem Betrag, der gebucht wird
    const adam = log.filter((e) => e.was === 'adam');
    ok(adam.length === 1 && /Parkschein vergessen/.test(adam[0].text) && adam[0].text.includes(`${BUSSGELD.verwarn} Euro`), `Wischer ${wischer}: Mini Adam erklärt den Zettel nicht (${JSON.stringify(adam)})`);
    ok(log.length === 4 && log.every((e) => e.zettel && e.t > t0), `Wischer ${wischer}: Ansage oder Buchung ohne sichtbaren Zettel`);
  }
}

// --- Mini Adam spricht nur vom Zettel, solange er klemmt (echtes Memes.chargeEnd, StreamPart.adamRuf und ticketTick) ---
// Durchsicht von Codex, 24.12.2026: Die Frist begrenzte nur den neuen Versuch, das Warten in adamRuf lief weiter.
{
  const { Memes, KNOELLCHEN_RULE } = await import('../src/game/memes.js');
  const { StreamPart } = await import('../src/game/parts/stream.js');
  const { STALE } = await import('../src/speech.js');
  // funk: Funkloch bis, laut: bis dahin spricht jemand (voiceUntil), wischer: läuft ab, reihe: so lange steht der Satz
  // in der Sprachausgabe an; soll: wann er beginnt (null: gar nicht)
  const lagen = [
    { name: 'freie Leitung', soll: 2 },
    { name: 'besetzt bis 9', laut: 9, soll: 9 },
    { name: 'Funkloch bis 9', funk: 9, soll: 9 },
    { name: 'Funkloch bis 22, besetzt bis 45', funk: 22, laut: 45, soll: null },
    { name: 'besetzt bis 40', laut: 40, soll: null },
    { name: 'Funkloch bis 30', funk: 30, soll: null },
    { name: 'Funkloch bis 9, Wischer ab 3', funk: 9, wischer: 3, soll: null },
    { name: 'besetzt bis 9, Wischer ab 3', laut: 9, wischer: 3, soll: null },
    { name: 'wartet in der Sprachausgabe, Wischer ab 3', reihe: 4, wischer: 3, soll: null },
    { name: 'spricht schon, Wischer ab 3', wischer: 3, soll: 2 },
  ];
  for (const { name, funk = 0, laut = 0, wischer = Infinity, reihe = 0, soll } of lagen) {
    const ck = neu();
    ck.setTicket = Cockpit.prototype.setTicket;
    const queue = [];
    const begonnen = [];
    let gebucht = 0;
    let abbruch = 0;
    const g = {
      t: 0,
      gags: { on: true },
      cockpit: ck,
      voiceUntil: laut,
      get funkloch() {
        return Math.max(0, funk - this.t);
      },
      studio: { until: 0, hush() {} },
      later: (dt, fn) => queue.push({ at: g.t + dt, fn }),
      ui: { toast: () => gebucht++, adam: () => ({ t: 1 }) },
      fine: () => gebucht++,
      speech: {
        busy: false,
        queue: [],
        say(text, wer, o) {
          g.later(reihe, () => {
            if (o.wortlaut() === null || reihe > (o.stale ?? STALE.wichtig)) return void (abbruch++, o.onDrop());
            begonnen.push(g.t);
            o.onStart(5);
          });
          return 5;
        },
      },
      adamRuf: StreamPart.prototype.adamRuf,
    };
    const m = new Memes(g);
    m.on = true;
    m.live = true;
    m.chance = () => true;
    m.say = () => {};
    m.chargeEnd();
    const oben = [WIPERS[0].max, WIPERS[1].max];
    while (g.t < 80) {
      g.t += DT;
      tick(ck, DT, g.t >= wischer ? oben : park);
      for (const q of queue.filter((e) => e.at <= g.t)) {
        queue.splice(queue.indexOf(q), 1);
        q.fn();
      }
    }
    ok(gebucht === 2, `${name}: Hinweis und Verwarngeld kommen nicht genau einmal`);
    // (nach dem Funkloch oder dem anderen Satz höchstens die eine Sekunde bis zum nächsten Versuch)
    ok(soll === null ? begonnen.length === 0 : begonnen.length === 1 && begonnen[0] >= soll - 0.1 && begonnen[0] <= soll + 1.2, `${name}: Mini Adam spricht bei ${begonnen.map((x) => x.toFixed(1)).join(', ') || 'nie'}, erwartet ${soll ?? 'nie'}`);
    ok(begonnen.every((x) => x < Math.min(KNOELLCHEN_RULE.klemmt, wischer) + 0.1), `${name}: Er spricht vom Zettel, der schon weg ist`);
    if (reihe) ok(abbruch >= 1, `${name}: Der wartende Satz ist nicht verfallen`);
  }
}

if (fails) {
  console.error(`knoellchen-test: ${fails} von ${checks} Prüfungen FEHLER`);
  process.exit(1);
}
console.log(`knoellchen-test: ${checks} Prüfungen in Ordnung (Blatt hinter dem Zettel in ${ueber} Blicken, davon ${quer} auf der Klemmlinie)`);
