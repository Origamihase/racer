// Das Knöllchen am Wischer (Testfahrt 17.12.2026, Screenshot „Clippingfehler“): Der Zettel stand frei auf der Scheibe,
// gewellt bis 13 mm vom Glas, und blieb liegen, wenn der Wischer lief oder im Schauer stehen blieb. Der Arm lag dann
// halb vor, halb hinter dem Papier und stach durch die Schrift. Seitdem liegt er unter dem geparkten Fahrerwischer
// (das Blatt quert seinen unteren Rand), flach auf dem Glas unter der Gummilippe, und fliegt weg, sobald der Wischer
// losläuft. Geprüft an der wahren Geometrie von Zettel und Wischer:
//   – das geparkte Blatt quert den Zettel (er wird gehalten, er schwebt nicht frei),
//   – wo Blatt und Zettel übereinanderliegen, ist der Zettel näher am Glas als jeder Teil des Wischers,
//   – liegt der Zettel, steht der Fahrerwischer in Parkstellung; läuft er los, fliegt der Zettel und ist bald fort,
//   – steht der Wischer, wenn das Knöllchen kommt, erscheint kein Zettel (nichts klemmt).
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
  // Knöllchen, während der Wischer steht: kein Zettel
  const st = neu();
  Cockpit.prototype.setTicket.call(st, true);
  tick(st, DT, [auf, auf]);
  ok(!st.ticket.visible && !st.ticketState, `Wischer steht bei ${auf.toFixed(2)} rad: Zettel erscheint trotzdem`);
}
// abnehmen (nach 30 s, neuer Stream) wirkt sofort, auch mitten im Flug
const ck = neu();
Cockpit.prototype.setTicket.call(ck, true);
tick(ck, DT, park);
tick(ck, DT, [1, 1]);
Cockpit.prototype.setTicket.call(ck, false);
tick(ck, DT, [1, 1]);
ok(!ck.ticket.visible && !ck.ticketState, 'Abnehmen wirkt nicht');

if (fails) {
  console.error(`knoellchen-test: ${fails} von ${checks} Prüfungen FEHLER`);
  process.exit(1);
}
console.log(`knoellchen-test: ${checks} Prüfungen in Ordnung (Blatt hinter dem Zettel in ${ueber} Blicken, davon ${quer} auf der Klemmlinie)`);
