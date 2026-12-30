// Prüft die Regenschirme der Menschen in den Orten (kit/leben.js schirme, kit/haltung.js schirmen): node tools/schirm-test.mjs
//
// 23.12.2026, beim Durchsehen im Regen gefunden: Köpfe stachen durch den Schirm des Nachbarn (in Fulda 226-mal zu vier Zeiten),
// zwei Schirme steckten ineinander, und der Budenwirt spannte seinen in der Hütte auf.
//
// 1. In ganzen Orten bei Regen, einer davon mit Weihnachtsmarkt: Durch keinen offenen Schirm sticht ein Kopf (auch nicht der
//    eigene), keine zwei stecken ineinander, und keiner steckt in einer Markise, einem Stamm, einer Laterne oder einer Bude.
//    Gemessen an den Dreiecken selbst. Auch kein Kopf steckt in einer Markise oder im Kopf eines anderen, auch nicht in Paris und
//    Kapstadt, wo Codex zwei enge Begegnungen fand, und bei Familien zu dritt auf ihrer ganzen Runde (30.12.2026).
// 2. Eine ganze Runde auf jeder Bahn, mit Schirm: Unter jeder Markise ist er zu, dahinter wieder offen. Zugeklappt schleift er
//    nicht am Boden.
// 3. Wer einen hat: Zwei, die nebeneinander gehen, teilen sich einen, und er steht über beiden. Kinder, Wirte, Polizei und wer
//    sitzt, haben keinen, von den anderen genug.
// 4. Ein ganzer Schauer, vom ersten Tropfen bis wieder trocken: Beim Auf- und Zuklappen geht der Schirm durch keinen Kopf und
//    springt nicht. Nicht alle spannen im selben Augenblick auf, und wenn es trocken ist, hat ihn keiner mehr in der Hand.
// 5. Schirm und Handy gehören in dieselbe Hand: Wer beides hat, steckt das Handy ein, bevor der Schirm erscheint, und holt es
//    wieder heraus, wenn er weg ist (30.12.2026: Bei 41 Leuten in vier Orten ging der Stiel durch das Handy).
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { figurNetz, GELENK, FACH } = await import('../src/world/kit/figur.js');
const { besetze, stellung, stelleAuf, lebt } = await import('../src/world/kit/leben.js');
const HA = await import('../src/world/kit/haltung.js');
const { leuteIn } = await import('./lib/figuren.mjs');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
const cm = (m) => `${(m * 100).toFixed(1)} cm`;

const city = createCityKit(W);
const h = HA.neueHaltung();
const o = {};
const B = HA.neueGelenke();

// --- Wer wo steht, als Dreiecke in der Welt -----------------------------------------------------------------------------
const teile = new Map();
/** Dreiecke des Schirmdachs und Ecken des Kopfs (samt Haar und Hut) eines Aussehens, am Gelenk. */
function formVon(look) {
  if (teile.has(look)) return teile.get(look);
  const f = { dach: [], ecken: [], kopf: [] };
  for (const t of figurNetz(look, 0).teile) {
    const p = (e) => [t.p[e * 3], t.p[e * 3 + 1], t.p[e * 3 + 2]];
    for (let e = 0; e < t.i.length; e += 3) if (t.f[t.i[e]] === FACH.schirm) f.dach.push([p(t.i[e]), p(t.i[e + 1]), p(t.i[e + 2])]);
    for (let e = 0; e < t.n; e++) if (t.f[e] === FACH.schirm) f.ecken.push(p(e));
    for (const [g, von, bis] of t.zuege) if (g === GELENK.kopf) for (let e = von; e < bis; e++) f.kopf.push(p(e));
  }
  teile.set(look, f);
  return f;
}
/**
 * w bei Regen (0 … 1) zur Zeit t: Ort, Kopf und, wenn er einen in der Hand hat, sein Schirm { mitte, ecken, flaechen } in der
 * Welt (x, y, z).
 */
function nass(w, t, regen = 1) {
  stellung(w, t, null, regen, h, o);
  stelleAuf(w, h, o, t, B);
  const an = (g) => {
    const m = g * 12;
    return (p) => [0, 1, 2].map((i) => w.gross * (B[m + i * 3] * p[0] + B[m + i * 3 + 1] * p[1] + B[m + i * 3 + 2] * p[2] + B[m + 9 + i]) + [o.x, w.y, -o.u][i]);
  };
  const f = formVon(w.look);
  const aus = { w, x: o.x, z: -o.u, eng: o.eng, kopf: f.kopf.map(an(GELENK.kopf)), schirm: null };
  if (w.look.schirm && h[HA.H.schirm] > 0) {
    const s = an(GELENK.dach);
    const ecken = f.ecken.map(s);
    aus.schirm = { mitte: s([0, 0, 0]), ecken, flaechen: f.dach.map((q) => q.map(s)), breit: h[HA.H.breit], gross: h[HA.H.schirm] };
  }
  return aus;
}
/** Wo die Strecke a b das Dreieck trifft (0 … 1) oder −1. */
function trifft(a, b, [p, q, r]) {
  const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const e2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const P = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * P[0] + e1[1] * P[1] + e1[2] * P[2];
  if (Math.abs(det) < 1e-12) return -1;
  const s = [a[0] - p[0], a[1] - p[1], a[2] - p[2]];
  const u = (s[0] * P[0] + s[1] * P[1] + s[2] * P[2]) / det;
  if (u < 0 || u > 1) return -1;
  const Q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = (d[0] * Q[0] + d[1] * Q[1] + d[2] * Q[2]) / det;
  if (v < 0 || u + v > 1) return -1;
  const t = (e2[0] * Q[0] + e2[1] * Q[1] + e2[2] * Q[2]) / det;
  return t >= 0 && t <= 1 ? t : -1;
}
/** So weit reicht das, was sich von mitte bis zu den ecken spannt, durch eins der Dreiecke. */
function tief(mitte, ecken, flaechen) {
  let m = 0;
  for (const T of flaechen) {
    for (const e of ecken) {
      const q = trifft(mitte, e, T);
      if (q >= 0) m = Math.max(m, (1 - q) * Math.hypot(e[0] - mitte[0], e[1] - mitte[1], e[2] - mitte[2]));
    }
  }
  return m;
}
/** So hoch schaut der Kopf über die Fläche des Schirms. */
function durch(kopf, schirm) {
  let m = 0;
  for (const [a, b, c] of schirm.flaechen) {
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
    if (Math.abs(d) < 1e-9) continue;
    for (const p of kopf) {
      const u = ((p[0] - a[0]) * (c[2] - a[2]) - (p[2] - a[2]) * (c[0] - a[0])) / d;
      const v = ((b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0])) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) m = Math.max(m, p[1] - (a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])));
    }
  }
  return m;
}
const mitte = (k) => [0, 1, 2].map((i) => k.reduce((s, p) => s + p[i], 0) / k.length);
/** So tief steckt ein zugeklappter Schirm im Kopf (über ihm ist er da nicht mehr). */
const drin = (kopf, schirm) => tief(mitte(kopf), kopf, schirm.flaechen);

/** So weit reichen zwei Köpfe ineinander, waagerecht in Richtung des anderen gemessen (negativ: Luft dazwischen). */
function anstoss(a, b) {
  const [p, q] = [mitte(a), mitte(b)];
  const [dx, dz] = [q[0] - p[0], q[2] - p[2]];
  const d = Math.hypot(dx, dz) || 1e-6;
  const [unten, oben] = [Math.max(p[1], q[1]) - 0.12, Math.min(p[1], q[1]) + 0.12];
  const weit = (kopf, m, s) => {
    let w = -Infinity;
    for (const k of kopf) {
      const [x, z] = [(k[0] - m[0]) * s, (k[2] - m[2]) * s];
      if (k[1] > unten && k[1] < oben && Math.abs(x * dz - z * dx) < 0.1 * d) w = Math.max(w, (x * dx + z * dz) / d);
    }
    return w;
  };
  return weit(a, p, 1) + weit(b, q, -1) - d;
}

// --- Was dort steht: die Dreiecke der Bausteine in Kopfhöhe -------------------------------------------------------------
const koerper = new Map();
/** Dreiecke des Bausteins, die zwischen 1,4 und 2,4 m Höhe liegen, je [Dreieck, x0, x1, z0, z1] (eigene Achsen). */
function koerperVon(name) {
  if (koerper.has(name)) return koerper.get(name);
  const out = [];
  for (const g of Object.values(city.kitOf(name).geo(name) ?? {})) {
    const p = g?.attributes?.position?.array;
    if (!p) continue;
    const idx = g.index?.array;
    for (let i = 0; i < (idx?.length ?? p.length / 3); i += 3) {
      const T = [0, 1, 2].map((k) => {
        const e = (idx ? idx[i + k] : i + k) * 3;
        return [p[e], p[e + 1], p[e + 2]];
      });
      const [x, y, z] = [0, 1, 2].map((k) => T.map((q) => q[k]));
      if (Math.max(...y) > 1.4 && Math.min(...y) < 2.4) out.push([T, Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]);
    }
  }
  koerper.set(name, out);
  return out;
}
/** Alles, was in einem Plan steht, außer Menschen und Boden: suche(mitte, ecken, R) → { m (so tief steckt es darin), name }. */
function welt(plan) {
  const feld = new Map();
  for (const it of plan.items) {
    if (!it.fp || it.external || it.tiefe || it.name === 'dog' || lebt(city.info(it.name)) || /^(pavement|plaza|lawn)/.test(it.name)) continue;
    const R = Math.hypot(it.fp.hw, it.fp.hd) + 1.5;
    for (let k = Math.floor((-it.fp.cz - R) / 5); k <= Math.floor((-it.fp.cz + R) / 5); k++) feld.set(k, [...(feld.get(k) ?? []), it]);
  }
  return (mitte, ecken, R) => {
    let [m, name] = [0, ''];
    for (const it of feld.get(Math.floor(-mitte[2] / 5)) ?? []) {
      const [c, s] = [Math.cos(it.ry ?? 0), Math.sin(it.ry ?? 0)];
      const lokal = (p) => [(p[0] - it.x) * c - (p[2] - it.z) * s, p[1] - it.y, (p[0] - it.x) * s + (p[2] - it.z) * c];
      const a = lokal(mitte);
      const nah = koerperVon(it.name).filter(([, x0, x1, z0, z1]) => x0 < a[0] + R && x1 > a[0] - R && z0 < a[2] + R && z1 > a[2] - R);
      if (!nah.length) continue;
      const t = tief(a, ecken.map(lokal), nah.map((q) => q[0]));
      if (t > m) [m, name] = [t, it.name];
    }
    return { m, name };
  };
}
const wo = (a) => `x ${a.x.toFixed(1)}, u ${(-a.z).toFixed(1)}`;

// --- 1. Ganze Orte bei Regen, 3. Wer einen hat ----------------------------------------------------------------------------
/** Die Köpfe von a und denen, die in alle (nach z geordnet) ab j dicht bei ihm sind: Wie viele es sind. */
function koepfe(name, a, alle, j) {
  let nah = 0;
  for (; alle[j] && alle[j].z - a.z < 0.9; j++) {
    const b = alle[j];
    if (Math.hypot(b.x - a.x, b.z - a.z) > 0.9) continue;
    nah++;
    // (30.12.2026: Mit den großen Köpfen stießen Paare bis 12 cm ineinander)
    const m = anstoss(a.kopf, b.kopf);
    ok(m < 0.01, `${name}: Die Köpfe von ${a.w.art} (${a.w.tut}) und ${b.w.art} (${b.w.tut}) stecken bei ${wo(a)} ${cm(m)} ineinander`);
  }
  return nah;
}
const ORTE = [leuteIn(city, 'Fulda'), leuteIn(city, 'Berlin'), leuteIn(city, 'Speyer', { winter: 'winter', grad: 3 }), leuteIn(city, 'Erlensee')];
for (const { name, plan, ws } of ORTE) {
  const suche = welt(plan);
  let [offen, geteilt, nah] = [0, 0, 0];
  for (const t of [0, 8.3, 21.9]) {
    const alle = ws.map((w) => nass(w, t)).sort((a, b) => a.z - b.z);
    for (const [i, a] of alle.entries()) {
      const kopf = suche(mitte(a.kopf), a.kopf, 0.35);
      ok(kopf.m < 0.01, `${name}: Der Kopf von ${a.w.art} (${a.w.tut}) steckt bei ${wo(a)} ${cm(kopf.m)} in ${kopf.name}`);
      nah += koepfe(name, a, alle, i + 1);
      const s = a.schirm;
      if (!s) continue;
      offen++;
      const fest = suche(s.mitte, s.ecken, 0.6);
      ok(fest.m < 0.05, `${name}: Der Schirm von ${a.w.art} (${a.w.tut}) steckt bei ${wo(a)} ${cm(fest.m)} in ${fest.name}`);
      if (s.breit === 1) ok(s.mitte[1] - a.w.y > 1.9 && s.mitte[1] - a.w.y < 2.14, `${name}: ${a.w.art} hält den Schirm ${(s.mitte[1] - a.w.y).toFixed(2)} m hoch`);
      let darunter = 0;
      for (const seite of [-1, 1]) {
        for (let j = seite < 0 ? i : i + 1; alle[j] && Math.abs(alle[j].z - a.z) < 1.9; j += seite) {
          const b = alle[j];
          const d = Math.hypot(b.x - a.x, b.z - a.z);
          if (d > 1.9) continue;
          // (zugeklappt trägt er ihn neben sich, da zählt nur, was wirklich darin steckt, nicht, was darüber ist)
          const m = (s.breit > 0.6 ? durch : drin)(b.kopf, s);
          ok(m < 0.02, `${name}: Der Kopf von ${b.w.art} (${b.w.tut}) sticht bei ${wo(a)} ${cm(m)} durch den Schirm von ${a.w.art} (${b === a ? 'seinen eigenen' : a.w.tut})`);
          const k = mitte(b.kopf);
          if (Math.hypot(k[0] - s.mitte[0], k[2] - s.mitte[2]) < 0.45 && s.breit === 1) darunter++;
          if (b.schirm && j > i) {
            const q = tief(b.schirm.mitte, b.schirm.ecken, s.flaechen);
            ok(q < 0.08, `${name}: Die Schirme von ${a.w.art} (${a.w.tut}) und ${b.w.art} (${b.w.tut}) stecken bei ${wo(a)} ${cm(q)} ineinander`);
          }
        }
      }
      const paar = a.w.bahn && Math.abs(a.w.quer) > 0.1;
      if (s.breit === 1) ok(darunter > (paar ? 1 : 0), `${name}: Unter dem Schirm von ${a.w.art} (${a.w.tut}) bei ${wo(a)} ${darunter ? 'geht nur einer von beiden' : 'ist niemand'}`);
      if (darunter > 1) geteilt++;
    }
  }
  for (const w of ws) if (w.look.schirm) ok(!/kind|wirt|markt|polizei|musik/.test(w.art) && !/sitzt|schild|jubelt/.test(w.tut) && !w.hand, `${name}: ${w.art} (${w.tut}) hat einen Schirm dabei`);
  for (const w of ws.filter((q) => q.bahn && q.look.schirm && Math.abs(q.quer) > 0.1)) ok(!ws.some((v) => v !== w && v.bahn === w.bahn && v.s0 === w.s0 && v.look.schirm), `${name}: Zwei, die nebeneinander gehen, haben beide einen Schirm`);
  const kann = ws.filter((w) => !/kind|wirt|markt|polizei|musik/.test(w.art) && /steht|geht|winkt/.test(w.tut)).length;
  const mit = ws.filter((w) => w.look.schirm).length;
  ok(mit > kann * 0.25, `${name}: Nur ${mit} von ${kann} Erwachsenen haben einen Schirm`);
  ok(geteilt > 3 * (ws.length > 200 ? 8 : 2), `${name}: Nur ${geteilt / 3} Schirme stehen über zwei Leuten`);
  console.log(`${name}: ${mit} von ${kann} Erwachsenen mit Schirm, ${(offen / 3).toFixed(0)} aufgespannt, davon ${(geteilt / 3).toFixed(0)} über zwei Leuten; ${nah} Köpfe nah beieinander`);
}

// --- 1b. Enge Begegnungen: einem Händler am Gehweg, und wer zu dritt geht, in jeder Kurve --------------------------------
{
  const dazu = [leuteIn(city, 'Paris'), leuteIn(city, 'Kapstadt')];
  for (const [i, t] of [8.3, 17.4].entries()) {
    const alle = dazu[i].ws.map((w) => nass(w, t)).sort((a, b) => a.z - b.z);
    for (const [k, a] of alle.entries()) koepfe(dazu[i].name, a, alle, k + 1);
  }
  let [gruppen, eng] = [0, Infinity];
  for (const { name, ws } of [...ORTE, ...dazu]) {
    const zusammen = new Map();
    for (const w of ws) if (w.bahn) zusammen.set(`${w.bahn.L} ${w.s0}`, [...(zusammen.get(`${w.bahn.L} ${w.s0}`) ?? []), w]);
    for (const g of zusammen.values()) {
      if (g.length < 3) continue;
      gruppen++;
      const [a, b] = g.filter((w) => w.art !== 'kind');
      let schlimm = [-Infinity];
      for (let t = 0; t < a.bahn.L / a.bahn.v; t += 0.1) {
        const [p, q] = [a, b].map((w) => (stellung(w, t, null, 0, h, o), [o.x, o.u]));
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        eng = Math.min(eng, d);
        if (d > 0.8) continue;
        const A = nass(a, t, 0);
        const m = anstoss(A.kopf, nass(b, t, 0).kopf);
        if (m > schlimm[0]) schlimm = [m, wo(A), t];
      }
      ok(schlimm[0] < 0.01, `${name}: Zu dritt unterwegs stecken die Köpfe von ${a.art} und ${b.art} bei ${schlimm[1]} nach ${schlimm[2]?.toFixed(1)} s ${cm(schlimm[0])} ineinander`);
    }
  }
  ok(gruppen > 20, `nur ${gruppen} Gruppen zu dritt`);
  console.log(`Zu dritt: ${gruppen} Gruppen auf ihrer ganzen Runde, die beiden Großen sind sich nie näher als ${cm(eng)}`);
}

// --- 2. Eine Runde auf jeder Bahn -----------------------------------------------------------------------------------------
{
  const { name, plan, ws } = ORTE[0];
  const suche = welt(plan);
  let [weit, zu, auf] = [0, 0, 0];
  for (const b of new Set(ws.map((w) => w.bahn).filter(Boolean))) {
    if (b.L < 60) continue;
    const w = besetze({ art: 'mann', x: 0, y: 0.12, u: 0, yaw: 0, tut: 'geht', seed: 5, bahn: b, s0: 0 }, 12, { schirm: true });
    w.dach.schwenkt = true;
    for (let s = 0; s < b.L; s += 0.6) {
      const a = nass(w, s / b.v);
      const fest = suche(a.schirm.mitte, a.schirm.ecken, 0.6);
      weit += 0.6;
      if (a.schirm.breit < 0.2) zu++;
      else if (a.schirm.breit > 0.9) auf++;
      ok(fest.m < 0.05, `${name}: Unterwegs steckt der Schirm bei ${wo(a)} ${cm(fest.m)} in ${fest.name} (${(a.schirm.breit * 100).toFixed(0)} % offen)`);
      const y = Math.min(...a.schirm.ecken.map((p) => p[1])) - w.y;
      ok(y > 0.08, `${name}: Zugeklappt kommt der Schirm bei ${wo(a)} bis auf ${cm(y)} an den Boden`);
      const m = (a.schirm.breit > 0.6 ? durch : drin)(a.kopf, a.schirm);
      ok(m < 0.02, `${name}: Der Kopf sticht bei ${wo(a)} ${cm(m)} durch den eigenen Schirm (${(a.schirm.breit * 100).toFixed(0)} % offen)`);
    }
  }
  ok(weit > 2000 && zu > 100 && auf > 1500, `${name}: Auf ${weit.toFixed(0)} m Weg war der Schirm nur ${zu}-mal zu und ${auf}-mal offen`);
  console.log(`${name}: ${weit.toFixed(0)} m Gehweg mit Schirm, ${((60 * zu) / weit).toFixed(0)} % davon unter einer Markise zugeklappt, ${((60 * auf) / weit).toFixed(0)} % ganz offen`);
}

// --- 4. Ein ganzer Schauer ------------------------------------------------------------------------------------------------
{
  // (der Regen steigt und fällt wie im Spiel, game/parts/spur-wetter.js: 0,12 und 0,15 je Sekunde)
  const DT = 1 / 30;
  const regen = (t) => Math.max(0, Math.min(0.12 * t, 0.6, 0.6 - 0.15 * (t - 9)));
  for (const { name, ws } of [ORTE[0], ORTE[2]]) {
    const mit = ws.filter((w) => w.look.schirm);
    // (wer in seiner Nähe steht oder mit ihm geht)
    const bei = new Map(mit.map((w) => [w, ws.filter((v) => v !== w && (w.bahn ? v.bahn === w.bahn && v.s0 === w.s0 : !v.bahn && !v.weg && Math.hypot(v.x - w.x, v.u - w.u) < 1.9))]));
    let schnell = [0, ''];
    let erste = Infinity;
    let letzte = 0;
    for (const w of mit) {
      let vor = null;
      let auf = 0;
      for (let t = 0; t < 14; t += DT) {
        const a = nass(w, 40 + t, regen(t));
        const s = a.schirm;
        if (!s) {
          vor = null;
          continue;
        }
        // (wer steht: Unter einer Markise geht er später auf)
        if (s.breit > 0.4 && !auf && !w.bahn) auf = t;
        for (const b of [a, ...bei.get(w).map((v) => nass(v, 40 + t, regen(t)))]) {
          const m = (s.breit > 0.6 ? durch : drin)(b.kopf, s);
          ok(m < 0.02, `${name}: ${t.toFixed(1)} s nach dem ersten Tropfen sticht der Kopf von ${b.w.art} ${b === a ? '' : `(${b.w.tut}) `}bei ${wo(a)} ${cm(m)} durch den Schirm von ${w.art} (${w.tut}), der ${(s.breit * 100).toFixed(0)} % offen ist`);
        }
        // (so schnell bewegt sich die Mitte des Schirms gegen den, der ihn hält; er schiebt sich aus der Hand und wieder hinein)
        if (s.gross < 1) {
          vor = null;
          continue;
        }
        const ort = [s.mitte[0] - a.x, s.mitte[1], s.mitte[2] - a.z];
        if (vor) {
          const v = Math.hypot(ort[0] - vor[0], ort[1] - vor[1], ort[2] - vor[2]) / DT;
          if (v > schnell[0]) schnell = [v, `${w.art} (${w.tut}) bei ${wo(a)}, ${t.toFixed(1)} s`];
        }
        vor = ort;
      }
      ok(!nass(w, 54, 0).schirm, `${name}: ${w.art} (${w.tut}) hat im Trockenen den Schirm in der Hand`);
      if (auf) {
        erste = Math.min(erste, auf);
        letzte = Math.max(letzte, auf);
      }
    }
    ok(schnell[0] < 5.5, `${name}: Beim Auf- und Zuklappen bewegt sich der Schirm mit ${schnell[0].toFixed(1)} m/s (${schnell[1]})`);
    ok(letzte - erste > 1, `${name}: Alle spannen im selben Augenblick auf (${(letzte - erste).toFixed(1)} s zwischen dem ersten und dem letzten)`);
    console.log(`${name}: ${mit.length} Schirme durch einen Schauer, der erste ist nach ${erste.toFixed(1)} s offen, der letzte nach ${letzte.toFixed(1)} s; höchstens ${schnell[0].toFixed(1)} m/s`);
  }
}

// --- 5. Schirm und Handy -------------------------------------------------------------------------------------------------
{
  const J = GELENK.telefon * 12;
  let leute = 0;
  for (const { name, ws } of ORTE) for (const w of ws) {
    if (!w.look.schirm || !w.look.telefon) continue;
    leute++;
    // (hin und zurück durch jede Stärke des Regens; er zieht das Handy aus dem Mantel und schiebt es wieder hinein, ohne Sprung)
    let [vor, beides, weg, sprung] = [1, 0, false, 0];
    const N = 1500;
    for (let i = 0; i <= N; i++) {
      stellung(w, 8 + i / 60, null, Math.min(i, N - i) / (N / 2), h, o);
      stelleAuf(w, h, o, 8 + i / 60, B);
      const [quer, hoch] = [0, 1].map((a) => Math.hypot(B[J + a], B[J + 3 + a], B[J + 6 + a]));
      if (h[HA.H.schirm] > 0) beides = Math.max(beides, quer, hoch);
      weg ||= hoch < 1e-6;
      sprung = Math.max(sprung, Math.abs(hoch - vor));
      vor = hoch;
      if (i === 0 || i === N) ok(Math.abs(hoch - 1) < 1e-6 && Math.abs(quer - 1) < 1e-6, `${name}: ${w.art} (${w.tut}) hat im Trockenen kein ganzes Handy in der Hand (${hoch.toFixed(2)})`);
    }
    ok(beides < 1e-6 && weg, `${name}: ${w.art} (${w.tut}, Aussehen ${w.kleid ?? w.seed}) hält Schirm und Handy in derselben Hand`);
    ok(sprung < 0.2, `${name}: ${w.art} (${w.tut}): Das Handy verschwindet auf einen Schlag (${(sprung * 100).toFixed(0)} % in einem Bild)`);
  }
  ok(leute > 20, `nur ${leute} Leute mit Schirm und Handy`);
  console.log(`${leute} Leute mit Schirm und Handy`);
}

console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `Schirme: ${checks} Prüfungen, alle grün`);
process.exit(fails ? 1 : 0);
