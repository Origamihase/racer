// Aus dem Korb des Ballons sieht man eine Landschaft und keine Kulisse (#631; der Eigentümer, 29.12.2026: „Ich glaube, dass bei der
// Heißluftballonfahrt wieder der ungute Kulisseneffekt kommt“): Hinter der Häuserzeile von Warstein lag nur leere Wiese, dahinter ein weißer
// Streifen und davor gemalte Hügel. Geprüft wird das Umland (src/world/xxl/umland-plan.js, umland.js) für mehrere Fahrten und Jahreszeiten:
//
//   1. Rundum zu: In jeder Richtung, in die eine Kamera im Korb schaut, steigt das Land bis über die Augenhöhe. Bodennebel, leere Wiese und
//      der Fuß der gemalten Hügel sind nirgends zu sehen. Und das Netz hat kein Loch.
//   2. Ein Ort: Häuser, Kirche, Gärten. Kein Haus steht in einem anderen, in einem Haus der Hauptstraße oder auf einer Straße.
//   3. Alles steht auf dem Boden, und am Weg der Straße bleibt es flach: Dort steht der Wald der Strecke.
//   4. Es kommt in kleinen Teilen, bleibt unter der Zahl an Bäumen, die gemessen flüssig ist, und ist nur beim Besuch zu sehen.
//   5. Jahreszeiten: Im Winter sind die Kühe im Stall und die Buchen kahl.
//   6. Die Häuser direkt unter dem Korb (umland-hof.js, #637; der Eigentümer, 29.12.2026, auf den Vorschlag, ihnen Fenster, Terrassen und
//      Gärten zu geben: „Das klingt gut“): Jede Wand, die man sieht, hat Fenster. In den Gärten steht nichts in etwas anderem, nichts schwebt,
//      kein Balken sticht durch ein Dach, und Wäsche, Planschbecken, Schneemann und Lichterbaum gibt es nur zu ihrer Zeit.
// node tools/umland-test.mjs
import { flaechen, flimmern, gesetzt } from './lib/ebenen.mjs';
import { abschnitt, city } from './lib/parkluecke.mjs';

const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { eckpunkte, lueckeZu } = await import('../src/world/xxl/dorf.js');
const { AUGE, KIRCHE, LAND, ORT, hoehe, umlandPlan } = await import('../src/world/xxl/umland-plan.js');
const { umlandRaten } = await import('../src/world/xxl/umland.js');
const { DINGE, hofRaten } = await import('../src/world/xxl/umland-hof.js');
const { hinterRaster } = await import('../src/world/kit/haus-bau.js');
const { HINTERHAEUSER } = await import('../src/world/kit/town.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { BALLON_SHOTS, OBEN } = await import('../src/scenes/ballon.js');
const { PropSet } = await import('../src/world/xxl/forest.js');
const { ballonRaten } = await import('../src/world/xxl/ballon.js');
const { Group, Vector3 } = await import('three');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (c) return;
  fehler++;
  if (fehler <= 40) console.log('FEHLER: ' + msg);
};

// --- 1. Rundum zu --------------------------------------------------------------------------------------------------------------------------
const imKorb = Object.values(BALLON_SHOTS).filter((s) => s.bei);
ok(imKorb.length > 5, 'keine Bilder aus dem Korb');
const hoechstes = OBEN + Math.max(...imKorb.map((s) => s.pos[1])) + 0.6; // (samt Boden des Korbs)
ok(AUGE.y >= hoechstes, `Die Kamera ist ${hoechstes.toFixed(1)} m hoch, gerechnet ist mit ${AUGE.y}`);
for (const s of imKorb) ok(s.look[2] < s.pos[2] && Math.abs(s.look[0] - s.pos[0]) < s.pos[2] - s.look[2], 'Eine Kamera im Korb schaut nicht in Fahrtrichtung: Hinter dem Korb ist nichts gebaut');
/** Höchster Punkt des Lands in der Richtung w (Grad, 0: die Straße entlang), als Winkel über der Waagrechten. */
function kamm(w) {
  const [a, b] = [Math.sin((w * Math.PI) / 180), Math.cos((w * Math.PI) / 180)];
  let hoch = -90;
  for (let d = 20; ; d += 5) {
    const [x, u] = [AUGE.x + d * a, AUGE.u + d * b];
    if (Math.abs(x) > LAND.aussen - 16 || u > LAND.u1 - 16 || u < LAND.u0) return hoch;
    hoch = Math.max(hoch, (Math.atan2(hoehe(x, u) - AUGE.y, d) * 180) / Math.PI);
  }
}
for (let w = -90; w <= 90; w += 1) ok(kamm(w) > 0, `Bei ${w}° sieht man über das Land hinaus (${kamm(w).toFixed(1)}°)`);

// --- 3. Am Weg der Straße bleibt es flach -----------------------------------------------------------------------------------------------------
for (let u = LAND.u0; u < LAND.riegel; u += 7) for (let x = -LAND.waldrand; x <= LAND.waldrand; x += 4) ok(hoehe(x, u) < 0.001, `Bei (${x}, ${u}) steigt der Boden neben der Straße (${hoehe(x, u).toFixed(2)} m)`);
for (let u = LAND.u0; u < ORT.ende; u += 7) for (let x = -ORT.breit; x <= ORT.breit; x += 6) ok(hoehe(x, u) < 1, `Bei (${x}, ${u}) steht der Ort am Hang (${hoehe(x, u).toFixed(2)} m)`);

/** Höhe des gebauten Netzes senkrecht unter (x, u), null: kein Dreieck. */
function bodenVon({ attributes: { position: P }, index: { array: I } }) {
  const kasten = new Map();
  const nr = (x, u) => Math.floor(x / 20) * 1000 + Math.floor(u / 20);
  for (let i = 0; i < I.length; i += 3) {
    const e = [0, 1, 2].map((k) => [P.getX(I[i + k]), -P.getZ(I[i + k]), P.getY(I[i + k])]);
    const [xs, us] = [0, 1].map((a) => e.map((q) => q[a]));
    for (let x = Math.floor(Math.min(...xs) / 20); x <= Math.floor(Math.max(...xs) / 20); x++) for (let u = Math.floor(Math.min(...us) / 20); u <= Math.floor(Math.max(...us) / 20); u++) {
      const n = x * 1000 + u;
      if (!kasten.has(n)) kasten.set(n, []);
      kasten.get(n).push(e);
    }
  }
  return (x, u) => {
    let hoch = null;
    for (const [[x0, u0, y0], [x1, u1, y1], [x2, u2, y2]] of kasten.get(nr(x, u)) ?? []) {
      const n = (x1 - x0) * (u2 - u0) - (x2 - x0) * (u1 - u0);
      const a = ((x - x0) * (u2 - u0) - (x2 - x0) * (u - u0)) / n;
      const b = ((x1 - x0) * (u - u0) - (x - x0) * (u1 - u0)) / n;
      if (a > -1e-6 && b > -1e-6 && a + b < 1 + 1e-6) hoch = Math.max(hoch ?? -Infinity, y0 + a * (y1 - y0) + b * (y2 - y0));
    }
    return hoch;
  };
}

// --- 6. Die Häuser unter dem Korb ----------------------------------------------------------------------------------------------------------------
/** hof: der Plan (umland-hof.js), U: das Umland, group: was davon gebaut ist, plan: der Ort. */
function hoefe(hof, U, group, plan, monat, was, land, strassen) {
  ok(group, `${was}: Es gibt keine Höfe`);
  // (alle Ecken, sortiert nach Kästchen von 4 m)
  const kasten = new Map();
  group.updateMatrixWorld(true);
  let tief = 9;
  group.traverse((m) => {
    const P = m.geometry?.attributes.position;
    for (let i = 0; i < (P?.count ?? 0); i++) {
      const e = [P.getX(i), P.getY(i), P.getZ(i), m.material === city.core.glossy];
      const n = Math.floor(e[0] / 4) * 1000 + Math.floor(e[2] / 4);
      if (!kasten.has(n)) kasten.set(n, []);
      kasten.get(n).push(e);
      tief = Math.min(tief, e[1]);
    }
  });
  ok(tief > -0.12 && tief < 0.14, `${was}: Das Tiefste in den Höfen liegt bei ${tief.toFixed(2)} m`);
  const um = (x, z, r) => {
    const out = [];
    for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) out.push(...(kasten.get(i * 1000 + j) ?? []));
    return out;
  };
  // Jede Wand, die aus dem Korb zu sehen ist, hat Fenster, und nichts an ihr sticht durch das Dach
  const alte = plan.items.filter((it) => it.tiefe && HINTERHAEUSER[it.name] && -it.z > AUGE.u - 20 && -it.z < 500 && Math.abs(it.fp.cx) < 62);
  ok(alte.length >= 14, `${was}: nur ${alte.length} alte Häuser im Blick`);
  let waende = 0;
  for (const it of alte) {
    const p = HINTERHAEUSER[it.name];
    const { H, rh, roof, floors } = hinterRaster(p);
    const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
    for (const [name, lx, lz, nx, nz, len] of [['vorn', 0, 0, 0, 1, p.w], ['rechts', p.w / 2, -p.d / 2, 1, 0, p.d], ['links', -p.w / 2, -p.d / 2, -1, 0, p.d], ['hinten', 0, -p.d, 0, -1, p.w]]) {
      const [x, z] = [it.x + lx * c + lz * s, it.z - lx * s + lz * c];
      const [ax, az] = [nx * c + nz * s, -nx * s + nz * c];
      if (ax * (AUGE.x - x) + az * (-AUGE.u - z) <= 0) continue;
      waende++;
      // (entlang der Wand, vor ihr, hoch)
      const da = um(x, z, len / 2).map(([px, py, pz, glas]) => [(px - x) * az - (pz - z) * ax, (px - x) * ax + (pz - z) * az, py, glas]).filter(([a, v]) => Math.abs(a) < len / 2 + 0.01 && v > 0 && v < 0.3);
      const stock = (f) => da.filter(([, , y, glas]) => glas && y > 0.4 + (f * (H - 0.4)) / floors && y < 0.4 + ((f + 1) * (H - 0.4)) / floors);
      for (let f = p.tor && name === 'vorn' ? 1 : 0; f < floors; f++) {
        ok(stock(f).length > 60, `${was}: ${it.name} bei (${x.toFixed(0)}, ${(-z).toFixed(0)}) hat ${name} im ${f}. Stock eine kahle Wand (${stock(f).length} Ecken)`);
        for (const h of [-1, 1]) ok(p.tor || stock(f).some(([a]) => a * h > len * 0.12), `${was}: ${it.name} bei (${x.toFixed(0)}, ${(-z).toFixed(0)}): ${name} ist die Wand im ${f}. Stock auf einer Seite kahl`);
      }
      const giebel = roof === 'front' ? name === 'vorn' : roof === 'side' && name !== 'vorn';
      const span = roof === 'front' ? p.w / 2 : p.d / 2;
      for (const [a, v, y] of da) {
        const dach = giebel ? H + rh * (1 - Math.abs(a) / span) : H - v * (rh / span);
        ok(y < dach + 0.01, `${was}: ${it.name} bei (${x.toFixed(0)}, ${(-z).toFixed(0)}): ${name} sticht etwas ${(y - dach).toFixed(2)} m durch das Dach`);
      }
    }
  }
  ok(waende >= 28, `${was}: nur ${waende} Wände im Blick`);

  // Die Gärten
  const zahlen = {};
  for (const { was: w } of hof.sachen) zahlen[w] = (zahlen[w] ?? 0) + 1;
  ok(hof.sachen.length > 60, `${was}: nur ${hof.sachen.length} Dinge in den Gärten`);
  for (const w of ['terrasse', 'gemuese', 'holzstapel', 'gewaechshaus', 'trampolin', 'rutsche', 'sandkasten']) ok(zahlen[w], `${was}: In keinem Garten steht: ${w}`);
  const rahmen = (fp) => {
    const [c, s] = [Math.cos(fp.ang ?? 0), Math.sin(fp.ang ?? 0)];
    return { d: fp.cx, s: -fp.cz, a: [c * fp.hw, s * fp.hw], b: [-s * fp.hd, c * fp.hd] };
  };
  const fest = [...plan.items.filter((i) => i.fp?.h > 0.5).map(({ fp }) => rahmen(fp)), ...U.bauten.filter((o) => o.a[0] ** 2 + o.a[1] ** 2 < 380)];
  for (const [i, { was: w, x, u, o }] of hof.sachen.entries()) {
    const wo = `${was}: ${w} bei (${x.toFixed(1)}, ${u.toFixed(1)})`;
    ok(Math.abs(x) > 28, `${wo} steht an der Hauptstraße`);
    ok(Math.abs(hoehe(x, u)) < 0.02, `${wo} steht nicht auf ebenem Boden`);
    for (const q of fest) ok(Math.hypot(q.d - x, q.s - u) > 30 || lueckeZu(q, o) > 0.02, `${wo} steht in etwas, bei (${q.d.toFixed(1)}, ${q.s.toFixed(1)})`);
    for (const q of hof.sachen.slice(i + 1)) ok(Math.hypot(q.x - x, q.u - u) > 12 || lueckeZu(q.o, o) > 0.02, `${wo} steht in: ${q.was}`);
    // (kein Baum, kein Zaun und kein Weg darin)
    for (const [f, bx, bu] of [...U.dinge, ...U.wald]) ok(Math.hypot(bx - x, bu - u) > (f === 'hecke' || f === 'jaegerzaun' ? 0.25 : 0.5) + Math.min(...DINGE[w].mass) / 2, `${wo} steht in: ${f}`);
    for (const { L } of U.linien) for (const [lx, lu] of L) ok(Math.hypot(lx - x, lu - u) > 0.4 + Math.min(...DINGE[w].mass) / 2 || lueckeZu({ d: lx, s: lu, a: [0.1, 0], b: [0, 0.1] }, o) > 0, `${wo} steht auf einem Weg`);
  }
  // Jeder Weg zu einer Haustür beginnt am Gartenweg, auch im Bogen (Codex, 29.12.2026: Beim ersten Haus fehlten 1,60 m), und endet am Haus
  const wege = bodenVon(strassen);
  const zuwege = hof.linien.slice(1);
  for (const it of alte) if (it.x > 34 && it.x < 45 && -it.z > AUGE.u) ok(zuwege.some(({ L: [, [x1, u1]] }) => Math.abs(it.x - x1) < 0.2 && Math.abs(-it.z - u1) < 6), `${was}: Zu ${it.name} bei (${it.x.toFixed(1)}, ${(-it.z).toFixed(1)}) führt kein Weg`);
  for (const { L: [[x0, u0], [x1, u1]], breit } of zuwege) {
    for (const v of [-0.48, 0, 0.48]) ok(wege(x0 - 0.05, u0 + v * breit) !== null, `${was}: Der Weg zur Haustür bei (${x1.toFixed(1)}, ${u1.toFixed(1)}) beginnt in der Wiese`);
    ok(alte.some((it) => Math.abs(it.x - x1) < 0.2 && Math.abs(-it.z - u1) < 6), `${was}: Der Weg bei (${x1.toFixed(1)}, ${u1.toFixed(1)}) führt zu keinem Haus`);
  }

  // Jedes Ding steht auf dem Boden, der dort gebaut ist (Codex, 29.12.2026: 82 von 93 Dingen schwebten 9 cm über der Wiese, weil es hinter den
  // Höfen nur wenige Rasenstücke gibt): jedes einzeln gebaut, seine tiefsten Ecken gegen das Netz der Wiesen und die Rasenstücke des Orts
  const wiese = bodenVon(land);
  const augen = [[20, 27, -322], [21, 23, -320], [19, 15, -321], [19, 25, -325]];
  const flimmert = (netze, haus, wo) => {
    const f = flimmern([...netze.flatMap(([g, glanz]) => flaechen({ [glanz ? 'gloss' : 'fixed']: g })), ...haus], augen);
    ok(f.px < 0.5, `${wo} flimmert (${f.px.toFixed(1)} Bildpunkte, bei ${f.wo})`);
  };
  /** Baut nur das Genannte aus den Höfen: [[Netz (im Rahmen des Orts), glänzend], …]. */
  const einzeln = (teil) => {
    const raten = hofRaten(city.core, { haeuser: [], sachen: [], ...teil }, monat);
    let r = raten.next();
    while (!r.done) r = raten.next();
    r.value.group.updateMatrixWorld(true);
    const out = [];
    r.value.group.traverse((m) => m.geometry && out.push([(m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld), m.material !== city.core.matte]));
    r.value.dispose();
    return out;
  };
  const stuecke = plan.items.filter((i) => i.fp?.h > 0 && i.fp.h <= 0.3 && Math.abs(i.fp.cx) + i.fp.hw > 28).map(({ fp }) => fp);
  for (const s of hof.sachen) {
    const wo = `${was}: ${s.was} bei (${s.x.toFixed(1)}, ${s.u.toFixed(1)})`;
    const netze = einzeln({ sachen: [s] });
    const ecken = netze.flatMap(([{ attributes: { position: P } }]) => Array.from({ length: P.count }, (_, i) => new Vector3().fromBufferAttribute(P, i)));
    const unten = Math.min(...ecken.map((e) => e.y));
    ok(ecken.length > 20, `${wo} ist leer`);
    for (const e of ecken) {
      if (e.y > unten + 0.02) continue;
      const b = Math.max(wiese(e.x, -e.z) ?? -9, ...stuecke.filter((q) => Math.abs(e.x - q.cx) < q.hw && Math.abs(e.z - q.cz) < q.hd).map((q) => q.h));
      ok(e.y - b < 0.01, `${wo} schwebt ${(100 * (e.y - b)).toFixed(0)} cm über dem Boden`);
      ok(b - e.y < (s.was === 'terrasse' ? 0.3 : 0.12), `${wo} steckt ${(100 * (b - e.y)).toFixed(0)} cm im Boden`);
    }
    flimmert(netze, [], wo);
  }
  // … und an jedem Haus, samt dem Haus selbst, liegen nie zwei Farben in einer Ebene (Codex, 29.12.2026: An acht Terrassentüren lief der
  // Schwellenbalken genau in der Scheibe)
  for (const h of hof.haeuser) {
    const netze = einzeln({ haeuser: [h] });
    for (const fern of [false, true]) flimmert(netze, gesetzt(flaechen(city.town.geo(h.it.name, fern)), h.it), `${was}: ${h.it.name}${fern ? ' (fern)' : ''} bei (${h.it.x.toFixed(1)}, ${(-h.it.z).toFixed(1)})`);
  }
  ok(monat > 4 && monat < 8 ? zahlen.planschbecken : !zahlen.planschbecken, `${was}: ${zahlen.planschbecken ?? 0} Planschbecken`);
  ok(monat === 0 ? zahlen.schneemann > 1 : !zahlen.schneemann, `${was}: ${zahlen.schneemann ?? 0} Schneemänner`);
  ok(monat === 11 ? zahlen.lichterbaum > 1 : !zahlen.lichterbaum, `${was}: ${zahlen.lichterbaum ?? 0} Lichterbäume`);
}

// --- 2. bis 5. Mehrere Fahrten ----------------------------------------------------------------------------------------------------------------
new PropSet(new Group()).fill([[]], 0); // (die Bäume der Strecke gibt es im Spiel dann schon)
const wo = places.findIndex((p) => p.name === 'Warstein');
const zahl = (U, ...formen) => [...U.dinge, ...U.wald].filter(([f]) => formen.includes(f)).length;
for (const [monat, tag] of [[0, 20], [4, 5], [6, 10], [9, 20], [11, 10]]) {
  const was = `${tag}.${monat + 1}.`;
  const k = kalender(Date.UTC(2027, monat, tag, 12), 'datum', monat);
  stelleTag(Date.UTC(2027, monat, tag, 12), 'datum');
  const plan = townPlan(city, abschnitt(places[wo], false), '', k);
  const raten = umlandRaten(plan, k, city.core, monat === 0 ? -3 : 12);
  let teile = 0;
  let langsam = 0;
  let wobei = 0;
  let L = null;
  while (!L) {
    const t = performance.now();
    const r = raten.next();
    const ms = performance.now() - t;
    teile++;
    if (ms > langsam) [langsam, wobei] = [ms, teile];
    if (r.done) L = r.value;
  }
  ok(teile > 100, `${was}: Das Umland kommt in nur ${teile} Teilen`);
  if (langsam > 40) console.log(`Meldung: ${was}: Der langsamste Teil (${wobei} von ${teile}) dauert ${langsam.toFixed(0)} ms`);
  const U = L.plan;
  ok(!L.group.visible, `${was}: Das Umland ist schon vor dem Besuch zu sehen`);
  L.zeige(true);
  ok(L.group.visible, `${was}: Beim Besuch fehlt das Umland`);

  // Häuser
  const haeuser = U.dinge.filter(([f]) => ['bergischhaus', 'siedlungshaus', 'fachwerkhof', 'fachwerkscheune', KIRCHE.name].includes(f));
  ok(haeuser.length >= 60, `${was}: nur ${haeuser.length} Häuser`);
  ok(haeuser.filter(([f]) => f === KIRCHE.name).length === 1, `${was}: Die Kirche fehlt`);
  for (const seite of [-1, 1]) ok(haeuser.filter(([, x]) => x * seite > 0).length >= 22, `${was}: ${seite < 0 ? 'Links' : 'Rechts'} der Straße stehen zu wenige Häuser`);
  const bauten = U.bauten.filter((o) => o.a[0] ** 2 + o.a[1] ** 2 < 380); // (ohne den freien Platz um die Kirche)
  for (const [i, a] of bauten.entries()) for (const b of bauten.slice(i + 1)) ok(lueckeZu(a, b) > 1.5, `${was}: Zwei Häuser stehen ineinander, bei (${a.d.toFixed(0)}, ${a.s.toFixed(0)})`);
  const alte = plan.items.filter((i) => i.fp?.h > 2.5 && i.fp.hw > 1.5).map(({ fp }) => {
    const [c, s] = [Math.cos(fp.ang ?? 0), Math.sin(fp.ang ?? 0)];
    return { d: fp.cx, s: -fp.cz, a: [c * fp.hw, s * fp.hw], b: [-s * fp.hd, c * fp.hd] };
  });
  ok(alte.length > 40, `${was}: Der Ort hat nur ${alte.length} Häuser`);
  for (const a of bauten) {
    for (const b of alte) ok(Math.hypot(a.d - b.d, a.s - b.s) > 40 || lueckeZu(a, b) > 0.3, `${was}: Ein Haus steht in einem der Hauptstraße, bei (${a.d.toFixed(0)}, ${a.s.toFixed(0)})`);
    for (const { L: P, breit } of U.linien) if (P.length > 2) for (const [x, u] of P) {
      const e = eckpunkte(a);
      const drin = e.every(([d0, s0], i) => {
        const [d1, s1] = e[(i + 1) % 4];
        return ((d1 - d0) * (u - s0) - (s1 - s0) * (x - d0)) * Math.sign((e[1][0] - e[0][0]) * (e[2][1] - e[0][1]) - (e[1][1] - e[0][1]) * (e[2][0] - e[0][0])) > 0;
      });
      ok(!drin && e.every(([d, s]) => Math.hypot(d - x, s - u) > breit / 2), `${was}: Ein Haus steht auf einer Straße, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
    }
  }
  // nichts auf der Hauptstraße
  for (const [f, x, u] of [...U.dinge, ...U.wald]) ok(Math.abs(x) > 34 || u > LAND.riegel, `${was}: ${f} steht an der Hauptstraße, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
  // Alles auf dem Boden, und zwar auf dem gebauten Netz, nicht auf der gerechneten Höhe: Am äußeren Rand hingen Bäume neben dem Boden in der
  // Luft (Codex, 29.12.2026), und am steilen Hang steckten andere bis zu drei Meter darin
  const boden = bodenVon(L.group.getObjectByName('Felder und Hügel').geometry);
  for (const [f, x, u, y] of [...U.dinge, ...U.wald]) {
    if (Math.abs(x) < LAND.innen + 30 && u > ORT.ende - 10 && u < LAND.riegel) continue; // (der Boden der Strecke)
    const b = boden(x, u);
    ok(b !== null, `${was}: Unter ${f} ist kein Boden, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
    ok(b === null || (y - b < 0.06 && b - y < 1.8), `${was}: ${f} steht ${(y - b).toFixed(2)} m über dem gebauten Boden, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
  }
  // Grenzen: gemessen am 29.12.2026 bis 7000 Pflanzen und Häuser, dabei höchstens 2,3 Mio. Dreiecke im Bild (Cockpit: bis 3 Mio.)
  ok(U.dinge.length + U.wald.length < 8600, `${was}: ${U.dinge.length + U.wald.length} Bäume und Häuser`);

  // Das Netz: Jede Kante, die nur zu einem Dreieck gehört, liegt am Rand des Lands oder am Rand eines Wegs
  if (monat === 9) {
    const { position } = L.group.getObjectByName('Felder und Hügel').geometry.attributes;
    const I = L.group.getObjectByName('Felder und Hügel').geometry.index.array;
    const ecke = (i) => `${position.getX(i).toFixed(2)} ${position.getZ(i).toFixed(2)}`;
    const kanten = new Map();
    const erdwege = position.count - U.linien.filter((l) => l.erde).reduce((n, l) => n + 2 * l.L.length, 0);
    for (let i = 0; i < I.length; i += 3) if (I[i] < erdwege) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) {
      const [a, b] = [I[i + p], I[i + q]];
      const key = [ecke(a), ecke(b)].sort().join('|');
      kanten.set(key, [(kanten.get(key)?.[0] ?? 0) + 1, position.getX(a), -position.getZ(a), position.getX(b), -position.getZ(b)]);
    }
    const [vorn, hinten] = [ORT.ende - ((ORT.ende - LAND.u0) % LAND.zelle), LAND.riegel];
    let rand = 0;
    for (const [n, x0, u0, x1, u1] of kanten.values()) {
      if (n > 1) continue;
      rand++;
      const amRand = (x, u) => Math.abs(x) > LAND.aussen - 16 || u < LAND.u0 + 16 || u > LAND.u1 - 16 || Math.abs(x) <= LAND.innen + 0.01 || (Math.abs(x) <= LAND.innen + 30.01 && u >= vorn - 0.01 && u <= hinten + 0.01);
      ok(amRand(x0, u0) && amRand(x1, u1), `Im Land ist ein Loch, bei (${x0.toFixed(0)}, ${u0.toFixed(0)})`);
    }
    ok(rand > 200 && kanten.size > 8000, `Das Netz hat ${kanten.size} Kanten, ${rand} davon am Rand`);
  }

  hoefe(U.hof, U, L.group.getObjectByName('Höfe und Gärten'), plan, monat, was, ...['Felder und Hügel', 'Nebenstraßen und Wege'].map((n) => L.group.getObjectByName(n).geometry));

  // Jahreszeit
  const kuehe = zahl(U, 'schwarzbunt', 'rind');
  ok(monat >= 4 && monat <= 6 ? kuehe > 5 : monat !== 0 || kuehe === 0, `${was}: ${kuehe} Kühe auf der Weide`);
  ok(monat === 0 ? zahl(U, 'bucheWinter') > 200 && !zahl(U, 'buche', 'decid') : monat !== 6 || (zahl(U, 'buche') > 200 && !zahl(U, 'bucheWinter')), `${was}: Die Buchen tragen das falsche Laub`);
  L.dispose();
}

// Vom Wagen aus bleibt Warstein, wie es war: Das Umland ist nur beim Besuch da
{
  const plan = townPlan(city, abschnitt(places[wo], false), '');
  const raten = ballonRaten(city, plan, null);
  let r = raten.next();
  while (!r.done) r = raten.next();
  const ort = r.value;
  const da = () => ort.umland.group.visible;
  ok(!da(), 'Das Umland ist vor dem Besuch zu sehen');
  ort.spielt(true);
  ok(da(), 'Beim Besuch fehlt das Umland');
  ort.ruhe();
  ok(!da(), 'Nach dem Besuch bleibt das Umland stehen');
  ort.probe();
  ok(da(), 'Im Bild im Dunkeln fehlt das Umland: Dann stockt es beim Abheben');
  // (im Rahmen des Orts: Die Kirche steht, wo der Plan sie hat, und nicht um den Korb gedreht oder verschoben)
  ort.group.updateMatrixWorld(true);
  const [x, y, z] = [0, 0, 0].map((_, i) => ort.umland.group.matrixWorld.elements[12 + i]);
  ok(Math.hypot(x, y, z) < 1e-6 && Math.abs(ort.umland.group.matrixWorld.elements[0] - 1) < 1e-6, `Das Umland liegt um (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) daneben`);
  const korb = ort.fahrt.getWorldPosition(new Vector3());
  ok(Math.hypot(korb.x - AUGE.x, -korb.z - AUGE.u) < 8, `Der Korb steigt bei (${korb.x.toFixed(0)}, ${(-korb.z).toFixed(0)}) auf, gerechnet ist mit (${AUGE.x}, ${AUGE.u})`);
  ort.dispose();
}

// Zweimal gerechnet ist zweimal dasselbe
const wieder = [0, 1].map(() => JSON.stringify(umlandPlan(null, [[60, 300, 6]])));
ok(wieder[0] === wieder[1], 'Dasselbe Umland sieht beim zweiten Mal anders aus');

console.log(fehler ? `umland-test: ${fehler} Fehler in ${geprueft} Prüfungen` : `umland-test: in Ordnung, ${geprueft} Prüfungen`);
process.exit(fehler ? 1 : 0);
