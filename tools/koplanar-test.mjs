// Gleich hohe Flächen (Z-Fighting). Michaels Testfahrt am 16.12.2026: „Der rote Teppich vor dem Kino flimmert“. Der
// Teppich lag mit seiner Oberkante genau auf Gehweghöhe (STREET.top, 0,12 m): Teppich (Netz des Orts) und Gehweg (Netz
// des Straßenbaus) waren gleich tief, welcher gewann, entschied die Rundung, und die ändert sich mit jedem Meter der
// Fahrt. Jetzt liegt er 1 cm darüber. Geprüft wird die ganze Klasse, ohne Grafikkarte:
//  1. In den Lageplänen aller Orte (wie im Spiel, xxl/towns.js): keine nach oben weisende Fläche eines Bausteins (nah
//     und fern) bis auf TOL genau auf Gehweghöhe über dem Gehweg (zwischen Bordstein und Häuserflucht) und keine genau
//     auf Fahrbahnhöhe über der Fahrbahn. Gegenprobe: der alte Teppich fiele auf.
//  2. Die weichen Bodenflecken (citycore.js FLECK) liegen in einer Höhe, die keine Fläche eines Bausteins teilt, weder
//     über seinem Fuß noch auf Gehweghöhe über dem Fuß eines Hauses. Sie lagen 2 cm hoch, genau wie Türstufen, der
//     Vorplatz des Bahnhofs und die Sockel der Ladesäulen: Wer darüber ging, dessen Fleck flimmerte (gefunden mit der
//     Bildprüfung, die jedes Netz in eigener Farbe zeichnet und um 1 mm hin und her schiebt).
//  3. In jedem Ort liegt unter dem Rand von Platz und Rasen der Gehweg weiter, ein Stück tiefer (roadkit.js LIPPE), und
//     seine helle Außenkante steht dahinter. Beide stoßen an verschieden geteilten Kanten aneinander, in der Kurve
//     klaffen dort Haarrisse: Durch sie blitzte die Außenkante, als Punktlinie quer über den Brunnenplatz.
//  4. Keine zwei Kacheln von Platz und Rasen eines Orts liegen übereinander, und keine auf dem Gehweg.
//  5. Der Grundriss eines Bausteins, mit dem der Ortsplan rechnet, liegt unter ihm. Der von Platz und Rasen lag 4 m daneben.
//  6. Was hinter der Häuserflucht auf der Höhe des Gehwegs steht, hat Pflaster oder Rasen unter sich. Vor jedem Brunnenplatz
//     schwebten ein Beet und eine Bank 14 cm über dem blanken Boden, zwischen den Häusern Bäume und Hecken.
//  7. Keine Wand endet genau in der schrägen Dachfläche über ihr. Dort entscheidet die Rundung, was vorn liegt, und die Kante
//     scheint durch das Dach: An den Giebeln und Traufen der Hinterhäuser standen helle Punktreihen (23.12.2026).
//  8. Der Teppich vor dem Kino endet vor der Baumscheibe eines Straßenbaums.
//   node tools/koplanar-test.mjs
const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, FLECK } = await import('../src/world/kit/citycore.js');
const { STREET, footprint } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buildPiece } = await import('../src/world/xxl/roadkit.js');
const { squareOf } = await import('../src/world/xxl/plan.js');
const { dieWagen } = await import('./lib/stehwagen.mjs');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.error('FEHLER: ' + msg);
  }
}
const t0 = Date.now();
const city = createCityKit(W);
const TOL = 0.002; // so nah beieinander gelten zwei Flächen als gleich hoch
const MIN_AREA = 1e-4; // 1 cm²

/**
 * Flache, nach oben weisende Dreiecke einer Geometrie: { y (Höhe), lo, hi (tiefste und höchste Ecke), x, z (Schwerpunkt),
 * a (Fläche) } je Millimeter der Höhe.
 */
function obenflaechen(geos) {
  const map = new Map();
  for (const geo of geos) {
    if (!geo || !geo.attributes || !geo.attributes.position) continue;
    const P = geo.attributes.position.array;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : P.length / 3;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = (idx ? idx[t] : t) * 3;
      const b = (idx ? idx[t + 1] : t + 1) * 3;
      const c = (idx ? idx[t + 2] : t + 2) * 3;
      const ux = P[b] - P[a];
      const uy = P[b + 1] - P[a + 1];
      const uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a];
      const vy = P[c + 1] - P[a + 1];
      const vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 2 * MIN_AREA || ny < 0.999 * len) continue;
      const y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3;
      const k = Math.round(y * 1000);
      let list = map.get(k);
      if (!list) map.set(k, (list = []));
      const lo = Math.min(P[a + 1], P[b + 1], P[c + 1]);
      const hi = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      list.push({ y, lo, hi, x: (P[a] + P[b] + P[c]) / 3, z: (P[a + 2] + P[b + 2] + P[c + 2]) / 3, a: len / 2 });
    }
  }
  return map;
}
const cache = new Map();
function flaechenVon(name, far) {
  const key = name + '|' + (far ? 1 : 0);
  let m = cache.get(key);
  if (m) return m;
  // (ein Baustein ohne make baut sich selbst, build: ohne Geometrie hier)
  const g = city.kitOf(name).geo(name, far);
  m = g ? obenflaechen([g.tint, g.fixed, g.roof, g.gloss, g.water, g.light]) : new Map();
  cache.set(key, m);
  return m;
}
/** Flächen der Karte m, die ganz in lokaler Höhe h (± tol) liegen (eine leicht schräge, die h nur kreuzt, zählt nicht). */
function inHoehe(m, h, tol) {
  const out = [];
  const k0 = Math.round((h - tol) * 1000);
  const k1 = Math.round((h + tol) * 1000);
  for (let k = k0; k <= k1; k++) for (const f of m.get(k) || []) if (f.lo >= h - tol && f.hi <= h + tol) out.push(f);
  return out;
}

// --- 1. Lagepläne: nichts genau auf dem Gehweg, nichts genau auf der Fahrbahn ----------------------------------------
// Gehweg: vom Bordstein bis zur Häuserflucht (STREET.pave) auf Höhe STREET.top, Fahrbahn dazwischen auf Höhe 0 (je ein
// Netz des Straßenbaus, roadkit.js); die Kanten selbst zählen nicht (dort stoßen Flächen nur aneinander)
const GEHWEG = [
  [STREET.curbR + 0.02, STREET.curbR + STREET.pave - 0.02],
  [STREET.curbL - STREET.pave + 0.02, STREET.curbL - 0.02],
];
const FAHRBAHN = [STREET.curbL + 0.05, STREET.curbR - 0.05];
const inBand = (x, [a, b]) => x > a && x < b;
/** Fehler eines Plan-Stücks it (name, x, y, z, ry, s) mit den Flächen m: [{ wo, x, z, a }]. */
function pruefeStueck(it, m) {
  const s = it.s ?? 1;
  const cs = Math.cos(it.ry ?? 0);
  const sn = Math.sin(it.ry ?? 0);
  const y = it.y ?? 0;
  const out = [];
  for (const [wo, H, baender] of [['Gehweg', STREET.top, GEHWEG], ['Fahrbahn', 0, [FAHRBAHN]]]) {
    let a = 0;
    let at = null;
    for (const f of inHoehe(m, (H - y) / s, TOL / s)) {
      const x = it.x + (f.x * cs + f.z * sn) * s;
      if (!baender.some((b) => inBand(x, b))) continue;
      a += f.a * s * s;
      at ||= [x, it.z + (-f.x * sn + f.z * cs) * s];
    }
    if (a > MIN_AREA) out.push({ wo, a, at });
  }
  return out;
}
{
  // Gegenprobe: der alte Teppich (Oberkante 0,12 m) vor einem Haus der rechten Seite fällt auf, der neue nicht
  const teppich = (h) => {
    const b = new Bau({ lod: 0 });
    b.F.box(0, 0, 1.2, 5, h, 2.4, 0xc03030, { skip: 'b', k: 0.9 });
    return obenflaechen([b.done({ name: 'teppich' }).fixed]);
  };
  const vorHaus = { x: STREET.curbR + STREET.pave, y: 0, z: -40, ry: -Math.PI / 2 };
  const alt = pruefeStueck(vorHaus, teppich(STREET.top));
  ok(alt.length === 1 && alt[0].wo === 'Gehweg' && Math.abs(alt[0].a - 12) < 0.01, `Gegenprobe: der alte Teppich (0,12 m) fällt nicht auf (${JSON.stringify(alt)})`);
  ok(pruefeStueck(vorHaus, teppich(0.13)).length === 0, 'Gegenprobe: der Teppich 1 cm über dem Gehweg fällt auf');
  ok(pruefeStueck({ ...vorHaus, x: -1.1, ry: Math.PI / 2 }, teppich(STREET.top)).length === 1, 'Gegenprobe: der alte Teppich links fällt nicht auf');
}
// --- 3. und 4. Bodenkacheln: Naht am Gehweg, keine zwei übereinander (je Ort in der Schleife unten) --------------------
const STOFF = { strip: { name: 'strip', isMaterial: true }, walk: { name: 'walk', isMaterial: true } };
const MATS = new Proxy({ pave: () => STOFF }, { get: (t, k) => (t[k] ??= { name: String(k), isMaterial: true }) });
const KACHEL = 4; // halbe Kantenlänge einer Bodenkachel (kit/street.js plaza, lawn), Ursprung in ihrer Mitte
const istKachel = (it) => /^(plaza|lawn)/.test(it.name ?? '');
const boden = { orte: 0, kacheln: 0, gassen: 0, proben: 0, naht: [], paare: [], stehen: 0, schwebt: [], kinos: 0, teppich: [] };
// Der rote Teppich vor dem Kino und die Baumscheibe eines Straßenbaums (1,6 m breit) liegen beide 1 cm über dem Gehweg. In Rovaniemi und Arona
// reichte der Teppich 25 cm weit auf die Scheibe und flimmerte dort (gefunden am 31.12.2026)
const SCHEIBE = 0.8;
const TEPPICH = (() => {
  const P = city.kitOf('cinema').geo('cinema', false).fixed.attributes.position.array;
  let z = 0;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - STREET.top - 0.01) < 1e-4) z = Math.max(z, P[i + 2]);
  return z;
})();
/** Höhe der obersten Fläche der Dreiecke liste (Ecken [x, Höhe, s]) bei (x, s), NaN: dort ist keine. */
function hoehe(liste, x, s) {
  let h = NaN;
  for (const [p, q, r] of liste) {
    const n = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
    if (Math.abs(n) < 1e-9) continue;
    const u = ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (s - p[2])) / n;
    const v = ((q[0] - p[0]) * (s - p[2]) - (x - p[0]) * (q[2] - p[2])) / n;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const y = p[1] + u * (q[1] - p[1]) + v * (r[1] - p[1]);
    h = Number.isNaN(h) ? y : Math.max(h, y);
  }
  return h;
}
/**
 * Kacheln von Platz und Rasen rund um den Brunnenplatz gegen den gebauten Gehweg: Keine liegt auf ihm. Stößt eine an
 * ihn, reicht er unter ihren Rand, und seine Außenkante steht dahinter.
 */
function pruefeNaht(sec, plan, wo) {
  const sq = squareOf(sec);
  const von = Math.max(sec.s0 + 8, sq.s0 - 40);
  const bis = Math.min(sec.s1 - 8, sq.s1 + 40);
  const oben = []; // Dreiecke des Gehwegs: Ecken [x, Höhe, s]
  const kanten = []; // Außenkanten: { x, s0, s1 }
  buildPiece(MATS, sec, null, null, von, bis, false).traverse((o) => {
    if (!o.isMesh || (o.material !== STOFF.walk && o.material !== MATS.solid)) return;
    const P = o.geometry.attributes.position.array;
    const I = o.geometry.index.array;
    for (let t = 0; t < I.length; t += 3) {
      const d = [0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], von - P[I[t + k] * 3 + 2]]);
      const x = d.map((e) => e[0]);
      if (o.material === STOFF.walk) oben.push(d);
      else if (Math.max(...x) - Math.min(...x) < 1e-4) kanten.push({ x: x[0], s0: Math.min(...d.map((e) => e[2])), s1: Math.max(...d.map((e) => e[2])) });
    }
  });
  let hier = 0;
  for (const it of plan.items) {
    if (!istKachel(it)) continue;
    const s = sec.s0 - it.z;
    if (s - KACHEL < von || s + KACHEL > bis) continue;
    const nah = oben.filter((d) => [[0, it.x], [2, s]].every(([k, m]) => Math.min(...d.map((e) => e[k])) < m + KACHEL + 0.1 && Math.max(...d.map((e) => e[k])) > m - KACHEL - 0.1));
    if (!nah.length) continue;
    const name = `${wo}, ${it.name} bei x ${it.x.toFixed(1)}, ${(s - sec.s0).toFixed(0)} m`;
    let drauf = 0;
    for (let a = 0.5 - KACHEL; a < KACHEL; a++) for (let b = 0.5 - KACHEL; b < KACHEL; b++) if (Math.abs(hoehe(nah, it.x + a, s + b) - STREET.top) < TOL / 2) drauf++;
    if (drauf) boden.naht.push(`${name}: auf ${drauf} von 64 m² liegt der Gehweg gleich hoch`);
    // am Gehweg liegt sie, wenn er auf ihrer Straßenseite bis an sie heranreicht (sonst ist die Höhe NaN)
    const side = Math.sign(it.x - (STREET.curbL + STREET.curbR) / 2);
    const rand = it.x - side * KACHEL;
    if (!(Math.abs(hoehe(nah, rand - side * 0.01, s) - STREET.top) < TOL / 2)) continue;
    hier++;
    for (let u = 0.5 - KACHEL; u < KACHEL; u++) {
      for (const d of [0.01, 0.03, 0.06]) {
        boden.proben++;
        const tiefer = STREET.top - hoehe(nah, rand + side * d, s + u);
        if (!(tiefer > TOL / 2 && tiefer < 0.03)) boden.naht.push(`${name}, ${(d * 100).toFixed(0)} cm hinter dem Rand: ${Number.isNaN(tiefer) ? 'kein Gehweg' : `Gehweg ${(tiefer * 1000).toFixed(1)} mm tiefer`}`);
      }
      if (kanten.some((k) => Math.abs(k.x - rand) < 0.05 && k.s0 < s + u && k.s1 > s + u)) boden.naht.push(`${name}: die Außenkante des Gehwegs steht in der Fuge`);
    }
  }
  boden.kacheln += hier;
  if (hier) boden.orte++;
}
/** Der Bodenbelag eines Orts: Kacheln, Gassen und der Weg hinter dem Ladepark, je das Rechteck entlang der Straße um ihren Grundriss (layout.js footprint). */
function belagVon(plan) {
  return plan.items.filter((it) => istKachel(it) || it.name === 'gasse' || it.name === 'gartenPfad').map(({ name, fp }) => {
    const [c, s] = [Math.abs(Math.cos(fp.ang)), Math.abs(Math.sin(fp.ang))];
    return { name, x: fp.cx, z: fp.cz, hx: fp.hw * c + fp.hd * s, hz: fp.hw * s + fp.hd * c };
  });
}
/**
 * Zwei Kacheln eines Orts, die sich überlappen, liegen gleich hoch: Dort flimmert es. Ebenso die Gassen der
 * Querstraßen-Stummel, ihre Gehwege liegen auf derselben Höhe.
 */
function pruefePaare(K, wo) {
  boden.gassen += K.filter((k) => k.name === 'gasse').length;
  K.forEach((a, i) => {
    for (const b of K.slice(i + 1)) {
      const x = Math.min(a.x + a.hx, b.x + b.hx) - Math.max(a.x - a.hx, b.x - b.hx);
      const z = Math.min(a.z + a.hz, b.z + b.hz) - Math.max(a.z - a.hz, b.z - b.hz);
      if (x > 0.05 && z > 0.05) boden.paare.push(`${wo}, ${a.name} und ${b.name} bei x ${a.x.toFixed(1)}, ${(-a.z).toFixed(0)} m: ${x.toFixed(1)} × ${z.toFixed(1)} m`);
    }
  });
}
/**
 * Was hinter der Häuserflucht höher steht als der Boden, steht auf Pflaster oder Rasen (Mitte des Stücks über einer Kachel)
 * oder auf dem Platz der Insel, den der Straßenbau pflastert. Der Popcorn-Eimer steht auf seiner Säule im Ladepark.
 */
function pruefeStand(plan, K, wo) {
  const inseln = plan.squares.filter((q) => q.kind === 'island');
  for (const it of plan.items) {
    if (!((it.y ?? 0) > 0.05) || it.name === 'popcorn_eimer') continue;
    const d = it.x > (STREET.curbL + STREET.curbR) / 2 ? it.x - STREET.curbR : STREET.curbL - it.x;
    if (d < STREET.pave + 0.01) continue;
    boden.stehen++;
    // Der sechs Zentimeter hohe Kiesweg trägt auch den angeleinten Hund. Ein Fuß auf
    // normaler Gehweghöhe würde über diesem Weg schweben, selbst bei passendem Grundriss.
    if (K.some((k) => Math.abs(it.x - k.x) < k.hx + 0.01 && Math.abs(it.z - k.z) < k.hz + 0.01 &&
      (k.name !== 'gartenPfad' || Math.abs(it.y - 0.06) <= TOL))) continue;
    if (it.x < STREET.curbL && inseln.some((q) => -it.z > q.u0 && -it.z < q.u1 && d < q.d1)) continue;
    boden.schwebt.push(`${wo}, ${it.name} bei x ${it.x.toFixed(1)}, ${(-it.z).toFixed(0)} m`);
  }
}

const funde = new Map();
let orte = 0;
let stuecke = 0;
for (const p of places) {
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', profile: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6), link: {} };
  const plan = townPlan(city, sec);
  orte++;
  pruefeNaht(sec, plan, p.name);
  const belag = belagVon(plan);
  pruefePaare(belag, p.name);
  pruefeStand(plan, belag, p.name);
  for (const kino of plan.items.filter((it) => it.name === 'cinema')) {
    boden.kinos++;
    const [c, si] = [Math.cos(kino.ry ?? 0), Math.sin(kino.ry ?? 0)];
    for (const it of plan.items) {
      if (!/^tree/.test(it.name ?? '') || /Wiese/.test(it.name)) continue;
      const [dx, dz] = [it.x - kino.x, it.z - kino.z];
      const [quer, vor] = [Math.abs(dx * c - dz * si), dx * si + dz * c];
      if (quer < 2.5 + SCHEIBE && vor > -SCHEIBE && vor < TEPPICH + SCHEIBE) boden.teppich.push(`${p.name}, ${it.name} ${(TEPPICH + SCHEIBE - vor).toFixed(2)} m weit`);
    }
  }
  // (dazu Hochbahn, Tafeln und Schilder der SkylineTV-LIVE-Stadt)
  for (const it of [...plan.items, ...(plan.modell?.bauten ?? [])]) {
    if (!it.name) continue;
    stuecke++;
    for (const far of [false, true]) {
      for (const f of pruefeStueck(it, flaechenVon(it.name, far))) {
        const key = `${it.name}${far ? ' (fern)' : ''} auf ${f.wo === 'Gehweg' ? 'Gehweghöhe über dem Gehweg' : 'Fahrbahnhöhe über der Fahrbahn'}`;
        const r = funde.get(key) || { n: 0, a: 0, bsp: `${p.name}, x ${f.at[0].toFixed(2)} z ${f.at[1].toFixed(1)}, ${f.a.toFixed(3)} m²` };
        r.n++;
        r.a += f.a;
        funde.set(key, r);
      }
    }
  }
}
ok(orte === places.length && orte >= 400, `nur ${orte} Lagepläne geprüft`);
for (const [key, r] of funde) ok(false, `${key}: ${r.n}× im Lageplan (${r.a.toFixed(2)} m², z. B. ${r.bsp})`);
ok(boden.orte === places.length && boden.kacheln > 2 * places.length, `Naht am Gehweg nur in ${boden.orte} Orten geprüft (${boden.kacheln} Kacheln)`);
ok(!boden.naht.length, `Naht zwischen Gehweg und Platz stimmt an ${boden.naht.length} Stellen nicht: ${boden.naht.slice(0, 3).join('; ')}`);
ok(boden.gassen > 1000, `nur ${boden.gassen} Gassenstücke geprüft`);
ok(!boden.paare.length, `Bodenkacheln liegen in ${boden.paare.length} Fällen übereinander: ${boden.paare.slice(0, 3).join('; ')}`);
ok(boden.kinos > 200 && TEPPICH > 1.5, `nur ${boden.kinos} Kinos geprüft, Teppich ${TEPPICH.toFixed(2)} m`);
ok(!boden.teppich.length, `Der Teppich vor dem Kino liegt ${boden.teppich.length}× auf einer Baumscheibe: ${boden.teppich.slice(0, 3).join('; ')}`);
ok(boden.stehen > 20 * places.length, `nur ${boden.stehen} Stücke hinter der Häuserflucht geprüft`);
ok(!boden.schwebt.length, `${boden.schwebt.length} Stücke schweben über dem blanken Boden: ${boden.schwebt.slice(0, 3).join('; ')}`);

// --- 2. Bodenflecken: ihre Höhe teilt keine Fläche ------------------------------------------------------------------
let teile = 0;
const flecken = [];
for (const kn of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'modellstadt']) {
  const kit = city[kn];
  for (const name of kit.list()) {
    for (const far of [false, true]) {
      const g = kit.geo(name, far);
      if (!g || (far && !(g.info && g.info.far))) continue;
      teile++;
      const m = flaechenVon(name, far);
      for (const h of [FLECK.y, STREET.top + FLECK.y]) {
        const a = inHoehe(m, h, TOL).reduce((s, f) => s + f.a, 0);
        if (a > MIN_AREA) flecken.push(`${kn}/${name}${far ? ' (fern)' : ''}: ${a.toFixed(3)} m² in ${h.toFixed(3)} m`);
      }
    }
  }
}
ok(teile > 1500, `nur ${teile} Bausteine geprüft`);
for (const f of flecken) ok(false, `Fläche in der Höhe der Bodenflecken (FLECK.y über dem Fuß oder über dem Gehweg): ${f}`);

// --- 5. Der Grundriss, mit dem der Ortsplan rechnet (layout.js footprint), liegt unter dem Baustein --------------------
// Laternen, Bäume und Ampeln ragen gewollt heraus, und die Teile der Modellbahn (kind 'bahn') setzt ein eigener Plan
const daneben = [];
let risse = 0;
for (const kn of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest']) {
  for (const name of city[kn].list()) {
    const g = city[kn].geo(name, false);
    const info = city[kn].info(name);
    if (!g || !info?.w || ['lamp', 'tree', 'signal'].includes(info.kind)) continue;
    const [lo, hi] = [[Infinity, Infinity], [-Infinity, -Infinity]];
    // (samt den Wagen, die zu ihm gehören)
    for (const P of [...[g.tint, g.fixed, g.roof, g.gloss, g.water, g.light].map((netz) => netz?.attributes?.position?.array ?? []), dieWagen(info, 'huelle').flatMap((t) => t.p.flat())]) {
      for (let i = 0; i < P.length; i += 3) {
        for (const k of [0, 1]) {
          lo[k] = Math.min(lo[k], P[i + 2 * k]);
          hi[k] = Math.max(hi[k], P[i + 2 * k]);
        }
      }
    }
    if (lo[0] > hi[0]) continue;
    risse++;
    const f = footprint({ x: 0, z: 0, ry: 0 }, info);
    const ab = Math.hypot((lo[0] + hi[0]) / 2 - f.cx, (lo[1] + hi[1]) / 2 - f.cz);
    if (ab > 0.6 && ab > Math.min(info.w, info.d) / 4) daneben.push(`${kn}/${name}: ${ab.toFixed(1)} m`);
  }
}
ok(risse > 1200, `nur ${risse} Grundrisse geprüft`);
ok(!daneben.length, `Grundriss liegt neben dem Baustein bei ${daneben.length}: ${daneben.slice(0, 6).join(', ')}`);

// --- 7. Wände, die genau in der Dachfläche über ihnen enden --------------------------------------------------------------
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/**
 * Dachflächen eines Bausteins und die Länge der Wandkanten (m, ab 4 cm), die in einer von ihnen liegen, mit der Wand
 * darunter. Geht der Körper an der Kante über der Dachfläche weiter, ist sie nur sein Rand am Dach (die Stäbe auf dem
 * Tonnendach der Hallen): Dort flimmert nichts. Ebenso, wo beide dieselbe Farbe haben (die Rippen am Freiburger Turm).
 */
function kantenImDach(geos) {
  const ueber = new Map(); // Feld von 1 m² im Grundriss → Dachflächen darüber: { p: Ecken, n: Normale, geo, c: Farbe }
  const flaechen = [];
  const waende = [];
  let daecher = 0;
  for (const geo of geos) {
    const P = geo?.attributes?.position?.array;
    if (!P) continue;
    const I = geo.index?.array;
    const F = geo.attributes.color;
    for (let t = 0; t + 2 < (I ? I.length : P.length / 3); t += 3) {
      const e = [t, t + 1, t + 2].map((k) => (I ? I[k] : k));
      const p = e.map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]);
      const c = [0, 1, 2].map((k) => F.array[F.itemSize * e[0] + k]);
      const v = kreuz(minus(p[1], p[0]), minus(p[2], p[0]));
      const l = Math.hypot(...v); // doppelte Fläche
      const n = v.map((x) => x / l);
      flaechen.push(p);
      if (l > 0.004 && Math.abs(n[1]) < 0.15) waende.push({ p, geo, c });
      if (!(l > 1 && n[1] > 0.1 && n[1] < 0.98)) continue;
      daecher++;
      const [x0, x1, z0, z1] = [0, 2].flatMap((k) => [Math.min, Math.max].map((f) => Math.floor(f(p[0][k], p[1][k], p[2][k]))));
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = `${x},${z}`;
        if (!ueber.has(k)) ueber.set(k, []);
        ueber.get(k).push({ p, n, geo, c });
      }
    }
  }
  const hoehe = (d, q) => mal(d.n, minus(q, d.p[0])); // über der Dachfläche
  /** Liegt m in der Fläche d, 3 cm weg von jedem Rand? */
  const innen = (m, { p, n }) => p.every((q, i) => {
    const quer = kreuz(n, minus(p[(i + 1) % 3], q));
    return mal(quer, minus(m, q)) > 0.03 * Math.hypot(...quer);
  });
  /** Geht es an der Kante a–b über der Fläche d weiter? */
  const weiter = (a, b, d) => flaechen.some((p) => p.some((q) => hoehe(d, q) > 0.02) && [a, b].every((e) => p.some((q) => Math.hypot(...minus(q, e)) < 0.002)));
  let laenge = 0;
  for (const w of waende) {
    for (let i = 0; i < 3; i++) {
      const [a, b, c] = [w.p[i], w.p[(i + 1) % 3], w.p[(i + 2) % 3]];
      const l = Math.hypot(...minus(a, b));
      if (l < 0.04) continue;
      for (const f of [0.25, 0.5, 0.75]) {
        const m = a.map((x, k) => x + f * (b[k] - x));
        const d = (ueber.get(`${Math.floor(m[0])},${Math.floor(m[2])}`) ?? [])
          .find((e) => Math.abs(hoehe(e, a)) < 0.004 && Math.abs(hoehe(e, b)) < 0.004 && hoehe(e, c) < -0.01 && innen(m, e));
        if (d && !weiter(a, b, d) && !(d.geo === w.geo && Math.hypot(...minus(d.c, w.c)) < 0.05)) laenge += l / 3;
      }
    }
  }
  return { daecher, laenge };
}
{
  // Gegenprobe: ein Giebelhaus wie die alten Hinterhäuser fällt auf, mit 5 cm Luft unter der Dachhaut nicht. Eine schmale
  // Leiste in der Dachfläche (der Rahmen einer Gaube) zählt, in der Farbe des Dachs nicht und ein Schornstein, der darüber
  // weitergeht, auch nicht
  const ZIEGEL = 0xc0502a;
  const haus = (luft, dazu = () => {}) => {
    const b = new Bau({ lod: 0 });
    b.F.box(0, 0, -4, 9, 5 - luft, 8, 0xe8dcc0, { skip: 'ktb' });
    b.F.tri([4.5, 5 - luft, 0], [4.5, 5 - luft, -8], [4.5, 9 - luft, -4], 0xe8dcc0);
    for (const s of [1, -1]) b.F.quad([-4.8 * s, 4.5, -4 + 4.5 * s], [4.8 * s, 4.5, -4 + 4.5 * s], [4.8 * s, 9, -4], [-4.8 * s, 9, -4], ZIEGEL);
    dazu(b.F);
    return kantenImDach([b.done({ name: 'haus' }).fixed]);
  };
  const [alt, neu] = [haus(0), haus(0.05)];
  ok(alt.daecher === 4 && alt.laenge > 15, `Gegenprobe: Wände in der Dachfläche fallen nicht auf (${JSON.stringify(alt)})`);
  ok(neu.daecher === 4 && neu.laenge === 0, `Gegenprobe: Wände 5 cm unter der Dachfläche fallen auf (${JSON.stringify(neu)})`);
  const leiste = (farbe) => haus(0.05, (F) => F.quad([1, 5.95, -1], [2, 5.95, -1], [2, 6, -1], [1, 6, -1], farbe)).laenge;
  ok(Math.abs(leiste(0xffffff) - 1) < 0.01, `Gegenprobe: Eine Leiste von 1 m in der Dachfläche zählt ${leiste(0xffffff).toFixed(2)} m`);
  ok(leiste(ZIEGEL) === 0, 'Gegenprobe: Eine Leiste in der Farbe des Dachs fällt auf');
  const kamin = haus(0.05, (F) => F.box(1, 5, -1.5, 1, 1, 1, 0xffffff, { skip: 'tb' }).box(1, 6, -1.5, 1, 2, 1, 0xffffff)).laenge;
  ok(kamin === 0, `Gegenprobe: Ein Schornstein, der über dem Dach weitergeht, fällt auf (${kamin.toFixed(1)} m)`);
}
let daecher = 0;
const kanten = [];
for (const kn of ['town', 'street', 'landmarks', 'rest', 'modellstadt']) {
  for (const name of city[kn].list()) {
    for (const far of [false, true]) {
      const g = city[kn].geo(name, far);
      if (!g || (far && !g.info?.far)) continue;
      const r = kantenImDach([g.tint, g.fixed, g.roof, g.gloss]);
      daecher += r.daecher;
      if (r.laenge > 0) kanten.push(`${kn}/${name}${far ? ' (fern)' : ''} ${r.laenge.toFixed(1)} m`);
    }
  }
}
ok(daecher > 20000, `nur ${daecher} Dachflächen geprüft`);
ok(!kanten.length, `Wände enden genau in der Dachfläche bei ${kanten.length} Bausteinen: ${kanten.slice(0, 12).join(', ')}`);

console.log(`koplanar-test: ${orte} Lagepläne (${stuecke} Stücke), ${boden.kacheln} Bodenkacheln am Gehweg (${boden.proben} Proben), ${teile} Bausteine, ${risse} Grundrisse, ${checks} Prüfungen, ${fails} Fehler, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fails ? 1 : 0);
