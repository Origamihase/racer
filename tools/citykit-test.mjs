// Prüft den Ortsplan des Stadt-Baukastens ohne Grafik: node tools/citykit-test.mjs [Orte-Modul] [Zahl der Keime]
// Für jeden Ort der Karte, in allen vier Ortsgrößen, mit und ohne Ziel und mit vielen Zufallskeimen:
// mindestens ein Brunnen, auf einem Platz an der Straße, vom Fahrersitz aus frei zu sehen, mit Laterne daneben,
// nichts auf der Fahrbahn, keine Häuser übereinander, die beiden Sonderbrunnen nur in Augsburg und Nürnberg.
// Dazu der Zielbrunnen in allen Größen (Kamera für die Nahaufnahme 2–4 m vor dem Brunnen, freie Sicht) und der
// Lageplan fürs Navi (layout.js townLayout) gegen den Plan und, für einige Orte, gegen die gebauten Meshes; dazu die
// Rastanlage (Schleife, Heldenbucht, Säule, Kamera, Tür) gegen ihre gebauten Meshes, jeder Baustein gegen seine
// Angaben (Ursprung, Breite, Tiefe, Höhe) und das Gelände der Wahrzeichen auf offene Ränder. Das Auto mit Surfbrett
// (carVanSurf) parkt nur in Küstenorten (Steckbrief x 'kueste'; Michael 12.12.: nicht in Hanau oder Petersberg, aber
// an jeder Küste, auch in Miami).
//
// In Teilen (Code-Audit 10, Befund P6, 18.12.2026: in der CI bis 796 s bei einer Grenze von 900 s, in der Rüttel-Probe
// auf langsameren Rechnern nach 900 s abgebrochen; die Ortspläne aller 427 Orte waren 93 % davon): Die Ortspläne laufen
// in tools/citykit-orte1-test.mjs bis citykit-orte4-test.mjs, je ein Viertel der Orte (CITYKIT_TEIL=orteK/4), dieser
// Prüfstand prüft alles andere. CITYKIT_TEIL=alle node tools/citykit-test.mjs prüft alles in einem Lauf.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { ineinander } from './lib/grundriss.mjs';

// Minimaler DOM-Ersatz: die Baukästen malen ihre Schilder auf Canvas (hier ohne Bild)
const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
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
const L = await import('../src/world/kit/layout.js');
const { ENTWUERFE } = await import('../src/world/kit/brunnen-namen.js');
const BP = await import('../src/world/kit/brunnenpass.js');
// der Name sagt den Brunnen: mit Figur oder als echter Brunnen nach dem Pass (Bergmannsbrunnen, Gerechtigkeitsbrunnen),
// sonst nach der Art (Gänseliesel → Figur, Markt → Säule, Löwe → Löwen …)
const nameFits = (place, kind) => {
  const pass = BP.passOf(place);
  const name = L.fountainName(place);
  if (!pass.name) return !pass.fig && L.kindOfName(name) === kind;
  const [fig, art, titel] = ENTWUERFE[place.key] ?? [];
  return name === pass.name && (pass.real || (name === titel && fig === pass.fig && 'fountain' + art === kind));
};
const L_ = L;
const dataPath = process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : new URL('../src/map/data.js', import.meta.url).href;
// Die Kartendaten (src/map/data.js) kommen mit dem Karten-Paket; ohne sie den Pfad als erstes Argument angeben
const { PLACES } = await import(dataPath).catch((e) => {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  console.log(`Kartendaten fehlen (${dataPath}): node tools/citykit-test.mjs <Pfad zu data.js> [Zahl der Keime]`);
  process.exit(1);
});
const SEEDS = Number(process.argv[3] ?? 12);
// welcher Teil (siehe oben): '' alles außer den Ortsplänen, 'orteK/N' nur die Ortspläne der Orte i mit i % N = K − 1
// (und sonst nichts), 'alle' alles
const TEIL = process.env.CITYKIT_TEIL || '';
const orteTeil = /^orte(\d+)\/(\d+)$/.exec(TEIL);
if (TEIL && TEIL !== 'alle' && !(orteTeil && +orteTeil[1] >= 1 && +orteTeil[1] <= +orteTeil[2])) {
  console.log(`CITYKIT_TEIL „${TEIL}“ gibt es nicht: alle, orteK/N oder nichts`);
  process.exit(1);
}
const ORTE = TEIL === 'alle' ? PLACES : orteTeil ? PLACES.filter((_, i) => i % +orteTeil[2] === +orteTeil[1] - 1) : [];
const city = createCityKit(W);

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
// Achsparallele Hülle eines Grundrisses (alle Drehungen im Ort sind Vielfache von 90°, außer Kleinkram)
const box = (fp) => {
  const c = Math.abs(Math.cos(fp.ang));
  const s = Math.abs(Math.sin(fp.ang));
  const hx = fp.hw * c + fp.hd * s;
  const hz = fp.hw * s + fp.hd * c;
  return [fp.cx - hx, fp.cx + hx, fp.cz - hz, fp.cz + hz];
};
const overlap = (a, b, pad = 0) => a[0] < b[1] - pad && b[0] < a[1] - pad && a[2] < b[3] - pad && b[2] < a[3] - pad;
const GROUND = new Set(['pavement', 'plaza', 'lawn']);
// Laternen, Bäume, Ampeln und Schilder dürfen mit Arm oder Krone überstehen: für die Fahrbahn zählt ihr Fuß
const OVER = new Set(['lamp', 'tree', 'signal', 'sign']);
const baseBox = (it) => (OVER.has(city.info(it.name).kind) ? [it.x - 0.3, it.x + 0.3, it.z - 0.3, it.z + 0.3] : box(it.fp));
const isHouse = (name) => ['village', 'shop', 'town', 'city', 'region', 'landmark'].includes(city.info(name).kind) && !city.info(name).centre;

const SIZES = ['dorf', 'klein', 'stadt', 'gross'];
const near = (a, b, e = 0.011) => Math.abs(a - b) <= e;

/**
 * Lageplan fürs Navi gegen den Plan: Straße von 0 bis len, Gehwege lückenlos genau bis zu den Straßenenden, Plätze =
 * Hülle ihres Pflasters, Stecknadel = Mitte des Hauptbrunnens auf dem Hauptplatz, jedes Haus und Wahrzeichen dabei.
 */
function checkLayout(plan, where) {
  const L = plan.layout;
  ok(L && L.streets.length === 1, `${where}: Lageplan fehlt`);
  if (!L) return;
  const st = L.streets[0];
  ok(near(st.pts[0][1], 0) && near(st.pts[st.pts.length - 1][1], -plan.len), `${where}: Straße endet nicht bei 0 und ${-plan.len}`);
  ok(near(st.width, L_.STREET.curbR - L_.STREET.curbL), `${where}: Straßenbreite ${st.width}`);
  for (const w of L.walks) {
    const tiles = plan.items.filter((it) => it.name.startsWith('pavement') && Math.sign(it.x - st.pts[0][0]) === w.side).map((it) => [it.fp.cz - it.fp.hw, it.fp.cz + it.fp.hw]).sort((a, b) => a[0] - b[0]);
    ok(tiles.length && near(tiles[0][0], -plan.len) && near(tiles[tiles.length - 1][1], 0), `${where}: Gehweg ${w.side} reicht nicht genau von 0 bis ${-plan.len}`);
    ok(tiles.every((t, i) => i === 0 || near(t[0], tiles[i - 1][1])), `${where}: Lücke im Gehweg ${w.side}`);
    ok(near(w.z0, -plan.len) && near(w.z1, 0), `${where}: Lageplan-Gehweg ${w.side} ${w.z0} … ${w.z1}`);
  }
  plan.squares.forEach((q, i) => {
    const s = L.squares[i];
    const tiles = plan.items.filter((it) => it.name.startsWith('plaza') && it.x > s.x0 && it.x < s.x1 && it.z > s.z0 && it.z < s.z1);
    const hull = [Math.min(...tiles.map((t) => t.x - 4)), Math.max(...tiles.map((t) => t.x + 4)), Math.min(...tiles.map((t) => t.z - 4)), Math.max(...tiles.map((t) => t.z + 4))];
    ok(tiles.length && near(hull[0], s.x0) && near(hull[1], s.x1) && near(hull[2], s.z0) && near(hull[3], s.z1), `${where}: Platz ${i} im Lageplan ${[s.x0, s.x1, s.z0, s.z1]} statt Pflaster ${hull}`);
  });
  const main = plan.items.find((it) => it.fountain === 0);
  const sq = L.squares[L.goal.square];
  ok(main && near(L.goal.x, main.x) && near(L.goal.z, main.z), `${where}: Stecknadel nicht auf dem Hauptbrunnen`);
  ok(sq && L.goal.x > sq.x0 && L.goal.x < sq.x1 && L.goal.z > sq.z0 && L.goal.z < sq.z1, `${where}: Stecknadel nicht auf dem Zielplatz`);
  const houses = plan.items.filter((it) => { const i = city.info(it.name); return ['village', 'shop', 'town', 'city', 'region'].includes(i.kind) && !i.centre && i.h > 2; });
  ok(houses.length === L.buildings.length, `${where}: ${L.buildings.length} Häuser im Lageplan, ${houses.length} im Plan`);
  ok(plan.items.filter((it) => city.info(it.name).kind === 'landmark').length === L.landmarks.length, `${where}: Wahrzeichen fehlen im Lageplan`);
}
const stats = { surf: { seebad: 0, falsch: 0, orte: new Set() }, plans: 0, fountains: 0, kinds: {}, perSize: {}, sight: { min: Infinity, sum: 0, n: 0 }, specials: {} };
const t0 = Date.now();
for (const [key, name, lat, lon, cc, n, pop] of ORTE) {
  const place = { key, name, lat, lon, cc, n, pop };
  for (const size of SIZES) {
    for (let k = 0; k < SEEDS; k++) {
      const goal = k % 3 === 0 ? undefined : k % 3 === 1 ? Math.round(L.TOWN_LEN[size] * 0.6) : Math.round(L.TOWN_LEN[size] * 0.7);
      const seed = L.hashKey(key) + k * 7919;
      const plan = city.planTown(place, { size, seed, goal });
      const where = `${key} ${size} Keim ${k}`;
      stats.plans++;
      const surf = plan.items.filter((it) => it.name === 'carVanSurf').length;
      if (L.profileOf(place).kueste) {
        stats.surf.seebad += surf;
        if (surf) stats.surf.orte.add(name);
      } else stats.surf.falsch += surf;
      stats.perSize[size] = (stats.perSize[size] ?? 0) + plan.fountains.length;
      ok(plan.fountains.length >= 1, `${where}: kein Brunnen`);
      const main = plan.fountains[0];
      if (!main) continue;
      const sq = plan.squares[0];
      // Hauptbrunnen auf dem Platz, Platz direkt hinter dem Gehweg an der Straße
      ok(sq && sq.side === 1 && sq.d0 === L.STREET.pave, `${where}: Hauptplatz liegt nicht an der Straße`);
      ok(sq && -main.z > sq.u0 && -main.z < sq.u1 && main.x - main.r >= L.STREET.curbR + sq.d0 - 0.01 && main.x + main.r <= L.STREET.curbR + sq.d1 + 0.01, `${where}: Hauptbrunnen nicht auf dem Platz`);
      if (goal !== undefined) ok(main.goal && Math.abs(main.u - goal) <= 40, `${where}: Ziel nicht am Brunnen (u ${main.u}, Ziel ${goal})`);
      const special = key === 'Augsburg' ? 'ursprung' : key === 'Nürnberg' ? 'endgegner' : null;
      ok((main.special ?? null) === special, `${where}: Sonderbrunnen ${main.special} statt ${special}`);
      ok(plan.fountains.slice(1).every((f) => !f.special), `${where}: Sonderbrunnen doppelt`);
      if (special) stats.specials[special] = (stats.specials[special] ?? 0) + 1;
      for (const f of plan.fountains) {
        stats.fountains++;
        stats.kinds[f.kind] = (stats.kinds[f.kind] ?? 0) + 1;
        ok(f.u > 0 && f.u < plan.len, `${where}: Brunnen ${f.kind} außerhalb des Ortes`);
        ok(f.x > L.STREET.curbR + L.STREET.pave || f.x < L.STREET.curbL - L.STREET.pave, `${where}: Brunnen ${f.kind} auf Straße oder Gehweg`);
        const blockers = L.sightBlockers(plan, f);
        ok(blockers.length === 0, `${where}: Sicht auf ${f.kind} verstellt von ${blockers.map((i) => plan.items[i].name).join(', ')}`);
        const lamp = plan.items.some((it) => it.name.startsWith('lamp') && Math.hypot(it.x - f.x, it.z - f.z) <= f.r + 6);
        ok(lamp, `${where}: keine Laterne am Brunnen ${f.kind}`);
        ok(f.cam && f.cam.pos[1] > 1 && f.cam.pos[1] < 1.6, `${where}: Kamera der Nahaufnahme fehlt`);
        // Im Becken steht nichts
        const fb = box(plan.items.find((it) => it.fountain === f.id).fp);
        for (const it of plan.items) {
          if (it.fountain === f.id || GROUND.has(it.name.split(':')[0])) continue;
          ok(!overlap(fb, box(it.fp), 0.05), `${where}: ${it.name} steht im Brunnen ${f.kind}`);
        }
        if (f === main) {
          const d = L.sightDistance(plan, f);
          stats.sight.min = Math.min(stats.sight.min, d);
          stats.sight.sum += d;
          stats.sight.n++;
        }
      }
      // Nichts auf der Fahrbahn; Häuser nicht übereinander und nicht auf Plätzen
      const houses = [];
      for (const it of plan.items) {
        const b = baseBox(it);
        ok(b[1] <= L.STREET.curbL + 0.01 || b[0] >= L.STREET.curbR - 0.01, `${where}: ${it.name} ragt auf die Fahrbahn`);
        if (isHouse(it.name)) houses.push([it, box(it.fp)]);
      }
      for (let i = 0; i < houses.length; i++) {
        for (let j = i + 1; j < houses.length; j++) ok(!(overlap(houses[i][1], houses[j][1], 0.05) && ineinander(houses[i][0].fp, houses[j][0].fp)), `${where}: ${houses[i][0].name} und ${houses[j][0].name} überlappen`);
        for (const q of plan.squares) {
          const side = q.side;
          const qb = side > 0 ? [L.STREET.curbR + q.d0, L.STREET.curbR + q.d1, -q.u1, -q.u0] : [L.STREET.curbL - q.d1, L.STREET.curbL - q.d0, -q.u1, -q.u0];
          ok(!overlap(houses[i][1], qb, 0.05), `${where}: ${houses[i][0].name} steht auf dem Platz`);
        }
      }
      checkLayout(plan, where);
      // Gleicher Keim, gleicher Ort
      if (k === 1) ok(JSON.stringify(city.planTown(place, { size, seed, goal })) === JSON.stringify(plan), `${where}: Plan nicht reproduzierbar`);
    }
  }
}

// was die Ortspläne gefunden haben (Surfbrett: an jeder Küste dieses Teils eins, in Miami, wenn es dazu gehört)
if (ORTE.length) {
  const avg = stats.sight.sum / Math.max(1, stats.sight.n);
  const kueste = ORTE.filter(([key, name, lat, lon, cc, n, pop]) => L.profileOf({ key, name, lat, lon, cc, n, pop }).kueste).length;
  ok(stats.surf.falsch === 0, `Surfbrett außerhalb der Küstenorte: ${stats.surf.falsch} Autos`);
  ok(!kueste || stats.surf.seebad > 0, `kein Surfbrett in den ${kueste} Küstenorten`);
  ok(!ORTE.some((row) => row[1] === 'Miami') || stats.surf.orte.has('Miami'), 'kein Surfbrett in Miami');
  console.log(`Surfbrett: ${stats.surf.seebad} Autos in ${stats.surf.orte.size} von ${kueste} Küstenorten (${[...stats.surf.orte].join(', ')}), sonst keins`);
  console.log(`Orte: ${ORTE.length} von ${PLACES.length}${orteTeil ? ` (Teil ${orteTeil[1]} von ${orteTeil[2]})` : ''} · Pläne: ${stats.plans} (je Ort 4 Größen × ${SEEDS} Keime, mit und ohne Ziel) · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log(`Brunnen gesamt: ${stats.fountains} · je Größe: ${SIZES.map((s) => `${s} ${(stats.perSize[s] / (ORTE.length * SEEDS)).toFixed(2)}`).join(', ')} je Ort`);
  console.log('Arten:', Object.entries(stats.kinds).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('Sonderbrunnen:', JSON.stringify(stats.specials));
  console.log(`Hauptbrunnen frei zu sehen ab: mindestens ${stats.sight.min} m, im Mittel ${avg.toFixed(1)} m vor dem Brunnen`);
}
if (orteTeil) {
  console.log(fails ? `${fails} FEHLER` : `Alles in Ordnung: Ortspläne Teil ${orteTeil[1]} von ${orteTeil[2]}.`);
  process.exit(fails ? 1 : 0);
}
// die Teile der Ortspläne zusammen sind jeder Ort genau einmal: Teil 1 bis N von N, je eine Datei (fehlte eine, prüfte
// niemand ein Viertel der Orte)
if (!TEIL) {
  const { readdirSync, readFileSync } = await import('node:fs');
  const hier = new URL('.', import.meta.url);
  const teile = readdirSync(hier)
    .filter((f) => /^citykit-orte\d+-test\.mjs$/.test(f))
    .map((f) => /CITYKIT_TEIL = 'orte(\d+)\/(\d+)'/.exec(readFileSync(new URL(f, hier), 'utf8')))
    .map((m) => (m ? [+m[1], +m[2]] : null));
  const N = teile.length;
  ok(N >= 2 && teile.every((t) => t && t[1] === N) && new Set(teile.map((t) => t && t[0])).size === N && teile.every((t) => t && t[0] >= 1 && t[0] <= N), `Ortspläne: die Teile citykit-orte*-test.mjs decken nicht jeden Ort genau einmal (${JSON.stringify(teile)})`);
}

// Zielbrunnen: alle Größen, viele Keime, dazu die beiden Sonderorte
const goalKinds = {};
for (const size of SIZES) {
  for (let k = 0; k < 40; k++) {
    for (const place of [undefined, 'Augsburg', 'Nürnberg']) {
      const g = city.planGoal({ size, seed: 1000 + k, place });
      const where = `Zielbrunnen ${size} Keim ${k} ${place ?? ''}`;
      goalKinds[g.kind] = (goalKinds[g.kind] ?? 0) + 1;
      const f = g.items.find((it) => it.fountain === 0);
      ok(f && g.cam, `${where}: Brunnen oder Kamera fehlt`);
      if (!f || !g.cam) continue;
      if (place === 'Augsburg') ok(g.kind === 'fountainOrigin', `${where}: nicht der Ursprung`);
      if (place === 'Nürnberg') ok(g.kind === 'fountainBoss', `${where}: nicht der Endgegner`);
      // Abstand der Kamera zum Brunnenrand (Grundriss) 0,8 … 4,5 m, Höhe um 1,2 m
      const fb = box(f.fp);
      const dx = Math.max(fb[0] - g.cam.pos[0], 0, g.cam.pos[0] - fb[1]);
      const dz = Math.max(fb[2] - g.cam.pos[2], 0, g.cam.pos[2] - fb[3]);
      const dist = Math.hypot(dx, dz);
      // Wasserspiele im Pflaster (flat): die Kamera darf auf ihrem Pflaster stehen, aber nicht in den Fontänen
      const fi = city.info(g.kind);
      const fromCentre = Math.hypot(g.cam.pos[0] - f.x, g.cam.pos[2] - f.z);
      if (fi.flat) ok(fromCentre >= 2 && fromCentre <= fi.r + 4.5, `${where}: Kamera ${fromCentre.toFixed(2)} m von der Mitte`);
      else ok(dist >= 0.5 && dist <= 4.5, `${where}: Kamera ${dist.toFixed(2)} m vom Brunnen`);
      ok(g.cam.pos[1] > 1.1 && g.cam.pos[1] < 1.5, `${where}: Kamerahöhe ${g.cam.pos[1]}`);
      // freie Sicht von der Kamera auf den Brunnen, nichts steht im Becken oder auf der Kamera
      for (const it of g.items) {
        if (it.fountain === 0 || GROUND.has(it.name.split(':')[0])) continue;
        ok(!L.segHitsBox(g.cam.pos[0], g.cam.pos[2], g.cam.look[0], g.cam.look[2], it.fp, 0.1) || it.fp.h <= 0.95, `${where}: ${it.name} verstellt die Nahaufnahme`);
        ok(!overlap(fb, box(it.fp), 0.05), `${where}: ${it.name} steht im Brunnen`);
      }
    }
  }
}

// Hauptbrunnen jedes Orts (zugleich Zielbrunnen auf der Insel des Straßenbaus): die Tabelle der Radien stimmt mit den
// Brunnen überein, die Sonderbrunnen stehen nur in ihren Städten, jeder Brunnen passt mit Bordstein auf seine Insel
for (const [kind, r] of Object.entries(L.FOUNTAIN_R)) ok(city.info(kind).r === r, `FOUNTAIN_R.${kind} ${r} ≠ info.r ${city.info(kind).r}`);
// … und ihre Namen (so heißt das Navi-Ziel: „Marktbrunnen, Würzburg“)
for (const kind of Object.keys(L.FOUNTAIN_R)) ok(L.FOUNTAIN_TITLE[kind] === city.info(kind).title, `FOUNTAIN_TITLE.${kind} „${L.FOUNTAIN_TITLE[kind]}“ ≠ info.title „${city.info(kind).title}“`);
ok(Object.keys(L.FOUNTAIN_TITLE).length === Object.keys(L.FOUNTAIN_R).length, 'FOUNTAIN_TITLE kennt andere Brunnen als FOUNTAIN_R');
ok(L.goalName({ key: 'X', name: 'Würzburg', pop: 130000 }).endsWith(', Würzburg') && L.goalName({ key: 'Augsburg', name: 'Augsburg', pop: 300000 }) === 'Der Ursprung, Augsburg', 'goalName: Brunnen, Ort');
const islands = {};
for (const row of PLACES) {
  const place = { key: row[0], name: row[1], lat: row[2], cc: row[4], n: row[5], pop: row[6] };
  const kind = L.goalKind(place);
  const ri = L.islandRadius(place);
  islands[kind] = (islands[kind] ?? 0) + 1;
  ok(L.FOUNTAIN_R[kind] > 0, `${place.name}: Hauptbrunnen ${kind} ohne Radius`);
  ok((city.info(kind).special === 'ursprung') === (place.name === 'Augsburg') && (city.info(kind).special === 'endgegner') === (place.name === 'Nürnberg'), `${place.name}: Sonderbrunnen ${kind}`);
  ok(ri >= 2.5 && ri <= L.ISLAND.max && L.FOUNTAIN_R[kind] + L.ISLAND.kerb <= ri + 1e-9, `${place.name}: ${kind} passt nicht auf die Insel (${ri} m)`);
  ok(L.goalKind(place) === kind, `${place.name}: Hauptbrunnen nicht reproduzierbar`);
  ok(nameFits(place, kind) && L.goalName(place) === `${L.fountainName(place)}, ${place.name}`, `${place.name}: Name „${L.fountainName(place)}“ passt nicht zur Art ${kind}`);
}
// Abwechslung: viele Arten, und benachbarte Orte sehen selten gleich aus (die drei nächsten Orte jedes Orts)
{
  const all = PLACES.map((row) => ({ key: row[0], name: row[1], lat: row[2], lon: row[3], pop: row[6] }));
  const kinds = all.map((p) => L.goalKind(p));
  const dist = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180));
  let same = 0;
  let pairs = 0;
  all.forEach((p, i) => {
    const nb = all.map((q, j) => [dist(p, q), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
    for (const [, j] of nb) {
      pairs++;
      if (kinds[j] === kinds[i]) same++;
    }
  });
  const used = new Set(kinds).size;
  ok(used >= 12 && same / pairs < 0.15, `Brunnen zu gleichförmig: ${used} Arten, ${(100 * same / pairs).toFixed(1)} % gleiche Nachbarn`);
  console.log(`Hauptbrunnen: ${used} Arten, ${new Set(all.map((p) => L.fountainName(p))).size} Namen; gleiche Art bei den drei nächsten Orten: ${(100 * same / pairs).toFixed(1)} %`);
}
// Jeder Ort sein eigener Brunnen (Besitzer, 27.11.2026: „Ist es möglich jeder Stadt ihren eigenen Brunnen zu geben?
// Jede Stadt sollte individuell und einzigartig werden.“): kein Paar aus Art, Figur und Stein kommt zweimal vor, die
// Figur passt zum Steckbrief (Zeche → Bergmann …), die echten Brunnen stehen, wo sie hingehören, Nachbarn meiden die
// Figur des anderen, und jeder Pass lässt sich bauen (Figur und Stein gibt es).
{
  const { places: all } = await import('../src/map/graph.js');
  const { FIGURES } = await import('../src/world/kit/brunnenfiguren.js');
  const table = BP.allPasses();
  const seen = new Map();
  const figs = new Map();
  let withFig = 0;
  for (const p of all) {
    const pass = table.get(p.key);
    ok(pass && pass === BP.passOf(p) && pass.kind === L.goalKind(p), `${p.name}: kein fester Brunnenpass`);
    if (!pass) continue;
    ok(pass.fig === null || FIGURES[pass.fig], `${p.name}: Figur ${pass.fig} fehlt`);
    ok(pass.stone in BP.STONES && BP.MATS.includes(pass.mat) && pass.crest.length === 2, `${p.name}: Pass unvollständig ${JSON.stringify(pass)}`);
    if (L.SPECIAL[p.key]) continue;
    const id = `${pass.kind}|${pass.fig}|${pass.stone}`;
    ok(!seen.has(id), `${p.name}: Brunnen gleicht dem in ${seen.get(id)} (${id})`);
    seen.set(id, p.name);
    if (pass.fig) {
      withFig++;
      figs.set(pass.fig, (figs.get(pass.fig) ?? 0) + 1);
    }
  }
  const real = (name) => table.get(all.find((p) => p.name === name).key);
  ok(real('Frankfurt am Main').fig === 'justitia' && real('Brüssel').fig === 'manneken' && real('Genf').extra === 'original' && real('Hanau').name === 'Hanauer Marktbrunnen' && real('Hanau').fig === 'sparren', 'echte Brunnen fehlen');
  ok(real('Ahlen').fig === 'ziege' && real('Ahlen').name === 'Tiere des Bergmanns', `Zechenstadt Ahlen ohne die Tiere des Bergmanns: ${real('Ahlen').fig}`);
  ok(real('Tokio').kind === 'fountainGrand' && real('Tokio').fig === 'kelch', 'Tokio: Figur passt nicht');
  ok(!all.some((p) => table.get(p.key).fig === 'manneken' && p.name !== 'Brüssel'), 'Manneken Pis gibt es nur in Brüssel');
  const top = Math.max(...figs.values());
  // (Nach einem Foto gebaut darf ein Brunnen ohne Figur sein: In Eschborn, Saarbrücken und Scharbeutz steht im Original
  // keine. Dass solche Brunnen sich trotzdem unterscheiden, misst brunnengleich-test an der Form.)
  const nachFoto = all.filter((p) => !table.get(p.key).fig && [table.get(p.key).extra, table.get(p.key).bau?.typ].includes('original')).length;
  ok(withFig >= (all.length - nachFoto) * 0.9 && figs.size >= 30 && top <= all.length * 0.12, `Figuren zu gleichförmig: ${withFig} mit Figur, ${figs.size} verschiedene, häufigste ${top}×`);
  console.log(`Ortsbrunnen: ${seen.size} verschiedene (Art|Figur|Stein) bei ${all.length} Orten, ${withFig} mit Figur aus ${figs.size} Figuren (häufigste ${top}×)`);
}
// Nebenbrunnen (Besitzer, 27.11.2026: „Mehr Abwechslung ist immer gut.“): Trinkbrunnen, Teich und Wasserspiel haben
// Spielarten mit derselben Grundfläche wie ihre Art; über die Orte kommt jede vor, Nachbarorte haben selten dieselbe.
{
  const { places: all } = await import('../src/map/graph.js');
  const NB = await import('../src/world/kit/nebenbrunnen.js');
  for (const [kind, list] of Object.entries(NB.EXTRA_VARIANTS)) {
    const base = city.info(kind);
    const seen = new Set();
    list.forEach((v, i) => {
      const name = NB.variantName(kind, i);
      const info = city.info(name);
      ok(info && info.r === base.r && info.w === base.w && info.d === base.d && info.title === v.t && NB.baseKind(name) === kind, `${name}: Grundfläche oder Titel weicht ab`);
      // die Maße ohne Bau (für den Plan in Raten) sind die nach dem Bau
      if (i) {
        const built = city.fountains.geo(name).info;
        ok(['w', 'd', 'h', 'r', 'title', 'water', 'size'].every((k) => built[k] === info[k]), `${name}: Maße ohne Bau ${JSON.stringify(info)} ≠ gebaut ${JSON.stringify(built)}`);
      }
    });
    for (const p of all) seen.add(NB.extraVariant(p.key, kind, L.profileOf(p).looks.map(([l]) => l), L.hashKey));
    ok(seen.size === list.length, `${kind}: nur ${seen.size} von ${list.length} Spielarten in den Orten`);
  }
  // im Plan steht die Spielart, die Art bleibt in plan.fountains
  const p = all.find((q) => q.name === 'Frankfurt am Main');
  const plan = city.planTown({ key: p.key, name: p.name, lat: p.lat, cc: p.cc, pop: p.pop }, { seed: 1, size: 'gross' });
  const extras = plan.fountains.filter((f) => ['fountainDrink', 'fountainPond', 'fountainJets'].includes(f.kind) && !f.goal);
  ok(extras.length > 0 && extras.every((f) => plan.items.some((it) => it.fountain === f.id && NB.baseKind(it.name) === f.kind && it.name === NB.extraVariant(p.key, f.kind, L.profileOf(p).looks.map(([l]) => l), L.hashKey))), 'Nebenbrunnen im Plan ohne ihre Spielart');
  console.log(`Nebenbrunnen: ${Object.entries(NB.EXTRA_VARIANTS).map(([k, l]) => `${k} ${l.length} Spielarten`).join(', ')}; Frankfurt: ${extras.map((f) => f.title).join(', ')}`);
}
// Der Brunnen passt zum Ort (Besitzer, 27.11.2026: „Das Spiel braucht noch mehr Arten von Brunnen“): Jede Art des
// Hauptbrunnens kommt aus den Brunnen seiner Bauweisen (layout.js STYLE_KINDS) oder dem allgemeinen Angebot seiner
// Größe. Im Ausland braucht ein typisch deutscher Brunnen eine passende Bauweise oder ein örtliches Vorbild. Jede Art der dritten
// Familie steht in mindestens einem Ort; Japan hat Bambus, die Alpen Holzbrunnen, die Platte Pilzbrunnen.
{
  const { places: all } = await import('../src/map/graph.js');
  const GERMAN = new Set(['fountainGoose', 'fountainFrog', 'fountainWell', 'fountainTrough']);
  const THIRD = ['fountainGothic', 'fountainPump', 'fountainSphere', 'fountainCascade', 'fountainObelisk', 'fountainPilz', 'fountainWood', 'fountainTempel', 'fountainWallace', 'fountainDolphin', 'fountainStar', 'fountainBamboo'];
  const count = new Map();
  const byLook = new Map();
  const namen = new Set();
  for (const p of all) {
    const name = L.fountainName(p);
    ok(!namen.has(name), `${p.name}: den Namen „${name}“ trägt schon ein anderer Hauptbrunnen`);
    namen.add(name);
    const k = L.goalKind(p);
    count.set(k, (count.get(k) ?? 0) + 1);
    const looks = L.profileOf(p).looks.map(([l]) => l);
    for (const l of looks) {
      if (!byLook.has(l)) byLook.set(l, new Set());
      byLook.get(l).add(k);
    }
    if (k === 'fountainOrigin' || k === 'fountainBoss') continue;
    const choices = L.fountainChoices(p).map(([c]) => c);
    const own = L.ownKind(p) === k || BP.REAL[p.key]?.kinds.includes(k);
    ok(own || choices.includes(k), `${p.name}: ${k} gehört weder zu seiner Bauweise noch zu seiner Größe`);
    ok(L.FOUNTAIN_R[k] <= L.islandRadius(p) - L.ISLAND.kerb + 1e-9, `${p.name}: ${k} passt nicht auf seine Insel`);
    if (p.cc !== 'DE') ok(BP.REAL[p.key]?.extra === 'ortsmodell' || !GERMAN.has(k) || looks.some((l) => L.STYLE_KINDS[l]?.includes(k)), `${p.name} (${p.cc}): deutscher Brunnen ${k} im Ausland`);
  }
  for (const k of THIRD) ok((count.get(k) ?? 0) >= 1, `Brunnenart ${k} steht in keinem Ort`);
  for (const [look, k] of [['japanese', 'fountainBamboo'], ['alpine', 'fountainWood'], ['platte', 'fountainPilz'], ['nachkrieg', 'fountainPilz'], ['med', 'fountainDolphin'], ['haussmann', 'fountainObelisk'], ['kurort', 'fountainTempel'], ['fachwerk', 'fountainGothic'], ['american', 'fountainWell']]) {
    ok(byLook.get(look)?.has(k), `Bauweise ${look}: kein ${k}`);
  }
  // Volente hat jetzt einen texanischen Hausbrunnen. Der Wallace-Brunnen bleibt
  // im amerikanischen Repertoire für freie Entwürfe und muss dort gewählt werden können.
  ok(all.some((p) => L.profileOf(p).looks.some(([l]) => l === 'american') && BP.passOf({ ...p, key: 'Entwurf ' + p.key }).kind === 'fountainWallace'), 'Bauweise american: kein Entwurf mit fountainWallace');
  ok(L.goalKind({ key: 'Tokio', name: 'Tokio', cc: 'JP', pop: 14000000, lat: 35.7, lon: 139.7 }) === 'fountainGrand', 'Tokio hat keinen Platz für den Wadakura-Brunnen');
  console.log(`Brunnen nach Bauweise: ${THIRD.map((k) => k.slice(8) + ' ' + (count.get(k) ?? 0)).join(', ')}`);
}

// Orte in der XXL-Welt (src/world/xxl/towns.js): der Straßenbau baut Fahrbahn, Bordstein, Gehweg und die Insel des
// Zielbrunnens, der Plan kennt sie. Für jeden Ort der Karte mit der Insel, wie der Straßenbau sie legt: genau ein
// Zielbrunnen, es ist der Hauptbrunnen des Orts auf der Insel (und der Lageplan zeigt dorthin), kein zweiter Brunnen
// in seiner Nähe, nichts steht auf der geweiteten Fahrbahn, Häuser weder übereinander noch auf Plätzen, freie Sicht
// auf jeden Brunnen, Licht am Zielbrunnen, keine eigenen Gehwegkacheln und Ortsschilder, der Name wie auf der Karte.
// Dazu der Ort, in dem eine Fahrt beginnt: sein Brunnenplatz liegt kurz vor dem Startpunkt. Und was das Navi vom Ort
// zeigt (naviLayout): die Stecknadel steckt im Zielbrunnen des Lageplans, der Platz liegt um ihn und reicht bis an den
// Bordstein der geweiteten Fahrbahn; am Start liegt er rechts neben der Straße um den Brunnen des Plans. Jeder Ort hat
// seine Ladesäule (xxl/charge.js chargeOf, parks.js POST): rechts an der Flucht am Ortsanfang, kein Haus und kein Platz
// auf ihr, Streifen und Gehweg davor leer, die Popcorn-Maschine oben auf der Heldensäule und der Eimer auf ihrem Poller;
// wer dort hält, setzt rückwärts in die Bucht (POST.halt = dockHalt), und die Insel des Brunnens beginnt erst hinter dem
// Park. Am Start (nur Erlensee hat dort den Supercharger) steht keine Popcorn-Maschine.
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan, islandOf, naviLayout } = await import('../src/world/xxl/towns.js');
const fans = { n: 0, ok: 0 };
function fansFree(plan, where) {
  if (!plan.squares[0]) return;
  fans.n++;
  const spot = L.fanSpot(plan, city.fanExt());
  ok(spot, `${where}: kein Platz für die Fangruppe`);
  if (!spot) return;
  const e = city.fanExt();
  const fb = [spot.x + e[0], spot.x + e[1], spot.z + e[2], spot.z + e[3]];
  const bad = plan.items.filter((it) => it.fp && it.fp.h > 0.3 && !/^(pavement|plaza)/.test(it.name) && overlap(fb, box(it.fp), 0.05));
  ok(!bad.length, `${where}: Fangruppe steht in ${bad.map((it) => it.name).join(', ')}`);
  // und sie verstellt den Brunnen nicht: von jeder Stelle der Anfahrt aus frei zu sehen (layout.js viewPoints)
  const f = plan.fountains[0];
  const fp = { cx: (fb[0] + fb[1]) / 2, cz: (fb[2] + fb[3]) / 2, hw: (fb[1] - fb[0]) / 2, hd: (fb[3] - fb[2]) / 2, ang: 0 };
  const hides = L.viewPoints(f).some(([x, z]) => L.segHitsBox(x, z, f.x, -f.u, fp, 0));
  ok(!hides, `${where}: Fangruppe verstellt den Brunnen`);
  if (!bad.length && !hides) fans.ok++;
}
const { squareOf, SIDE_VIEW } = await import('../src/world/xxl/plan.js');
const { J } = await import('../src/game/trip.js');
const { POST } = await import('../src/map/parks.js');
const CK = await import('../src/world/xxl/charge.js');
const xxl = { towns: 0, offen: 0, houses: 0, fountains: 0, side: [90, 0], posts: 0 };
for (const p of places) {
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
  const isl = islandOf(sec);
  const plan = townPlan(city, sec);
  const where = `${p.name} in der XXL-Welt`;
  xxl.towns++;
  xxl.fountains += plan.fountains.length;
  const main = plan.fountains[0];
  ok(isl && main && main.goal && main.island && main.kind === L.goalKind(p), `${where}: Zielbrunnen ist nicht der Hauptbrunnen auf der Insel`);
  if (!isl || !main) continue;
  ok(near(main.x, isl.x) && near(main.z, -isl.u) && near(main.y, isl.y) && main.r + L.ISLAND.kerb <= isl.r + 1e-9, `${where}: Zielbrunnen liegt nicht auf der Insel`);
  ok(plan.fountains.filter((f) => f.goal).length === 1 && plan.goal === isl.u, `${where}: nicht genau ein Ziel`);
  ok(plan.items.filter((it) => it.external).length === 1 && plan.items.find((it) => it.external).fountain === 0, `${where}: der Brunnen der Insel gehört dem Straßenbau`);
  // Halt am Navi-Ziel neben dem Brunnen (plan.js SIDE_VIEW): vom Auge des Fahrers liegt seine Mitte im linken
  // Seitenfenster (gut 65° gegen die Fahrtrichtung; das Fenster reicht etwa von 36° bis 109°), zwischen Wagen und
  // Insel liegt nur Fahrbahn, nichts Hohes verstellt die Sicht, und das Navi nennt ihn mit seinem Namen und dem Ort
  const sq = squareOf(sec);
  const eye = [J.L0 - SIDE_VIEW.left, -(sq.stop - SIDE_VIEW.back - sec.s0)];
  const side = (Math.atan2(eye[0] - main.x, -main.z + eye[1]) * 180) / Math.PI;
  xxl.side = [Math.min(xxl.side[0], side), Math.max(xxl.side[1], side)];
  ok(side > 55 && side < 75 && main.x + isl.r < J.L0 - 1.2, `${where}: am Halt nicht im Seitenfenster (${side.toFixed(0)}°)`);
  const halt = L.sightBlockers(plan, main, [eye]);
  ok(halt.length === 0, `${where}: am Halt verstellt ${halt.map((i) => plan.items[i].name).join(', ')} den Brunnen`);
  ok(L.goalName(p) === `${L.fountainName(p)}, ${p.name}` && nameFits(p, main.kind), `${where}: Navi-Ziel „${L.goalName(p)}“ ist nicht der Brunnen`);
  ok(plan.fountains.slice(1).every((f) => Math.abs(f.u - isl.u) >= 40 && !f.special), `${where}: zweiter Brunnen neben dem Zielbrunnen`);
  const lay = plan.layout;
  ok(lay.goal && near(lay.goal.x, isl.x) && near(lay.goal.z, -isl.u) && lay.squares[lay.goal.square].kind === 'island' && lay.squares[lay.goal.square].fountain === 0, `${where}: Lageplan zeigt nicht auf die Insel`);
  // Ortstafeln stellt der Schilderplan (signplan.js); Texte im Plan hat nur die SkylineTV-LIVE-Stadt (Straßenschilder
  // nach Zuschauern, die Tafel der entführten Figur)
  const tafeln = plan.texts.filter((t) => t.name === 'townSign' || t.name === 'townExit');
  ok(lay.name === p.name && tafeln.length === 0 && (L.isModellstadt(p) || plan.texts.length === 0), `${where}: Name oder Schilder`);
  const nl = naviLayout(sec);
  ok(nl && nl.streets.length === 0 && near(nl.fountain.s, sec.s0 - lay.goal.z) && near(nl.fountain.x, lay.goal.x), `${where}: Stecknadel des Navis nicht im Zielbrunnen`);
  ok(nl && near(nl.square.s, nl.fountain.s) && near(nl.square.x, nl.fountain.x) && near(nl.square.x - nl.square.r, isl.kerb(isl.u)) && nl.square.r > isl.r, `${where}: Platz des Navis nicht um die Insel`);
  ok(lay.walks.every((w) => w.z0 === -len && w.z1 === 0), `${where}: Gehwege des Lageplans`);
  ok(!plan.items.some((it) => it.name === 'pavement' || it.name === 'pavement4'), `${where}: Gehwegkacheln (den Gehweg baut der Straßenbau)`);
  for (const f of plan.fountains) {
    const blockers = L.sightBlockers(plan, f);
    ok(blockers.length === 0, `${where}: Sicht auf ${f.kind} verstellt von ${blockers.map((i) => plan.items[i].name).join(', ')}`);
    // (das Licht am Zielbrunnen steht um die Insel, die sich nach dem Platz des Brunnens richtet, nicht nach ihm)
    const lit = f.island ? Math.max(f.r, isl.r - L.ISLAND.kerb - L.ISLAND.ring) : f.r;
    ok(plan.items.some((it) => it.name.startsWith('lamp') && Math.hypot(it.x - f.x, it.z - f.z) <= lit + 6), `${where}: keine Laterne am Brunnen ${f.kind}`);
    const fb = box(plan.items.find((it) => it.fountain === f.id).fp);
    for (const it of plan.items) if (it.fountain !== f.id && !GROUND.has(it.name.split(':')[0])) ok(!overlap(fb, box(it.fp), 0.05), `${where}: ${it.name} steht im Brunnen ${f.kind}`);
  }
  // linke Bordsteinkante: geweitet neben der Insel, sonst wie überall
  const kerbL = (u) => (u > isl.u0 && u < isl.u1 ? isl.kerb(u) : L.STREET.curbL);
  const houses = [];
  for (const it of plan.items) {
    if (it.external) continue;
    const b = baseBox(it);
    const left = Math.min(kerbL(-b[2]), kerbL(-b[3]), kerbL(-(b[2] + b[3]) / 2));
    ok(b[1] <= left + 0.01 || b[0] >= L.STREET.curbR - 0.01, `${where}: ${it.name} ragt auf die Fahrbahn (u ${Math.round(-it.z)})`);
    if (isHouse(it.name)) houses.push([it, box(it.fp)]);
  }
  xxl.houses += houses.length;
  const flucht = isl.kerb(isl.u) - L.STREET.pave;
  const bebaut = houses.some(([it]) => it.x < L.STREET.curbL - L.STREET.pave - 0.5 && -it.z > isl.u0 && -it.z < isl.u1 && near(it.x, flucht));
  const seite = plan.platzseite;
  if (seite) {
    // Wo der Platz zum Wasser oder Garten offen ist, muss die gesamte Kante bis an den Gehweg reichen.
    ok(!bebaut && seite.key === p.key && near(seite.x, flucht) && near(seite.u - seite.halb, isl.u0) && near(seite.u + seite.halb, isl.u1),
      `${where}: Häuser vor der offenen Platzseite oder Lücke am Gehweg`);
    xxl.offen++;
  } else ok(bebaut, `${where}: keine Häuser an der zurückgesetzten Flucht`);
  for (let i = 0; i < houses.length; i++) {
    for (let j = i + 1; j < houses.length; j++) ok(!(overlap(houses[i][1], houses[j][1], 0.05) && ineinander(houses[i][0].fp, houses[j][0].fp)), `${where}: ${houses[i][0].name} und ${houses[j][0].name} überlappen`);
    for (const q of plan.squares) {
      const qb = q.side > 0 ? [L.STREET.curbR + q.d0, L.STREET.curbR + q.d1, -q.u1, -q.u0] : [L.STREET.curbL - q.d1, L.STREET.curbL - q.d0, -q.u1, -q.u0];
      ok(!overlap(houses[i][1], qb, 0.05), `${where}: ${houses[i][0].name} steht auf dem Platz`);
    }
  }
  ok(JSON.stringify(townPlan(city, sec)) === JSON.stringify(plan), `${where}: Plan nicht reproduzierbar`);
  // die Ladesäule des Orts
  {
    const C = CK.CHARGE;
    const c = CK.chargeOf(sec);
    const pi = city.info(C.kind);
    ok(c && !c.start && c.u === POST.u && plan.charge && plan.charge.u === POST.u && plan.charge.x === C.front && plan.charge.kind === C.kindStart, `${where}: keine Ladesäule bei POST.u`);
    if (c && plan.charge) {
      xxl.posts++;
      const pk = [C.front, C.front + pi.d, -(c.u + C.half), -(c.u - C.half)];
      const u0 = c.u - C.half - C.keep;
      const u1 = c.u + C.half + C.keep;
      for (const it of plan.items) {
        if (it.name === plan.charge.kind || it.external) continue;
        const b = baseBox(it);
        if (isHouse(it.name)) ok(!overlap(b, pk, 0.05), `${where}: ${it.name} steht in der Ladesäule`);
        ok(!overlap(b, [L.STREET.curbR, C.front, -u1, -u0], 0.01), `${where}: ${it.name} steht vor der Ladesäule (u ${Math.round(-it.z)})`);
      }
      for (const q of plan.squares) ok(q.side < 0 || q.u1 < u0 || q.u0 > u1, `${where}: Platz an der Ladesäule`);
      const pop = plan.items.filter((it) => it.name === 'popcorn_post');
      const top = [C.front - C.post[1], -(c.u - C.post[0])];
      ok(pop.length === 1 && Math.hypot(pop[0].x - top[0], pop[0].z - top[1]) < 0.005 && plan.items.filter((it) => it.name === 'popcorn_eimer').length === 1, `${where}: Popcorn-Maschine nicht oben auf der Heldensäule`);
      ok(near(POST.halt, CK.dockHalt(c.u), 0.005) && sq.s - sq.r - 22 > sec.s0 + u1, `${where}: Halt an der Ladesäule (${POST.halt}) oder Insel ab ${(sq.s - sq.r - 22 - sec.s0).toFixed(0)} m zu nah`);
    }
  }
  // Start der Fahrt mitten im Ort (trip.js: der Abschnitt beginnt 300 m vor dem Startpunkt)
  const first = { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(len, 500), start: true, spotS: 0 };
  const sp = townPlan(city, first);
  const sm = sp.fountains[0];
  ok(!sp.items.some((it) => it.name === 'popcorn_post'), `${where}: am Start eine Popcorn-Maschine`);
  ok(sm && sm.goal && !sm.island && sm.kind === L.goalKind(p) && sm.x > L.STREET.curbR + L.STREET.pave && sm.u > 300 + 10 && sm.u < 300 + 80, `${where}: am Start kein Brunnen kurz voraus (u ${sm && sm.u})`);
  ok(L.sightBlockers(sp, sm, [[L.STREET.eye, -300]]).length === 0, `${where}: am Start ist der Brunnen verstellt`);
  const ns = naviLayout(first, { plan: sp });
  ok(naviLayout(first) === null && ns && near(ns.fountain.s, first.s0 + sm.u) && near(ns.fountain.x, sm.x), `${where}: am Start zeigt das Navi den Brunnen woanders`);
  ok(ns && ns.square.x - ns.square.r >= L.STREET.curbR - 0.01 && Math.hypot(ns.fountain.s - ns.square.s, ns.fountain.x - ns.square.x) + sm.r <= ns.square.r + 0.01, `${where}: am Start liegt der Platz des Navis nicht um den Brunnen rechts der Straße`);
  // die Fangruppe am Brunnen steht frei: in keinem Café, keiner Laterne, keinem Kind, keiner Bank (am Start und am Ziel)
  for (const [pl, what] of [[sp, 'am Start'], [plan, 'am Ziel']]) fansFree(pl, `${where} ${what}`);
}
ok(xxl.offen === 19, `Offene Platzseiten in der XXL-Welt: ${xxl.offen} statt 18 Ufern und Herrenhausen`);
// Die Fangruppe im gebauten Ort steht genau dort, wo fanSpot sie plant (Erlensee am Start): die Leute (kit/leben.js) auf der
// Fläche, die der Plan für sie freihält, ihre Schilder in root.fans, das die Einkaufsszene ausblendet
{
  const p = places.find((q) => q.key === 'Erlensee');
  const sec = { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(townLen(p.pop), 500), start: true, spotS: 0 };
  const plan = townPlan(city, sec);
  const g = city.buildTown(plan);
  const fan = g.children.find((c) => c.name === 'Fans');
  const spot = L.fanSpot(plan, city.fanExt());
  ok(fan && spot && near(fan.position.x, spot.x, 1e-9) && near(fan.position.z, spot.z, 1e-9), 'Fangruppe in Erlensee nicht an ihrem geplanten Platz');
  if (fan) {
    const { FANS, SIGNS } = await import('../src/world/kit/people.js');
    const e = city.fanExt();
    const leute = g.leben.userData.leute.filter((w) => w.halter === fan);
    ok(fan === g.fans && leute.length === FANS.length, `Fangruppe: ${leute.length} Fans statt ${FANS.length}`);
    const draussen = leute.filter((w) => w.x - spot.x < e[0] || w.x - spot.x > e[1] || -w.u - spot.z < e[2] || -w.u - spot.z > e[3]);
    ok(!draussen.length, `Fangruppe: ${draussen.length} Fans stehen nicht auf der Fläche, die der Plan freihält`);
    const { Box3 } = await import('three');
    fan.updateMatrixWorld(true);
    const b = new Box3().setFromObject(fan);
    ok(fan.children.length > 0 && b.max.y - b.min.y > 0.4 && b.min.x > spot.x + e[0] && b.max.x < spot.x + e[1] && b.min.z > spot.z + e[2] && b.max.z < spot.z + e[3],
      `Fangruppe: Die Schilder der ${FANS.filter((f) => SIGNS[f[4]]).length} Fans hängen nicht über ihnen`);
  }
  city.release(g);
  console.log(`Fangruppe: frei an ${fans.ok} von ${fans.n} Brunnen (Erlensee bei x ${spot && spot.x.toFixed(1)}, u ${spot && (-spot.z).toFixed(1)})`);
}
// Weiche Bodenflecken (Stylized 3D, Paket B3; citycore.js compose mit flecken): unter jeder Figur, Bank, jedem Kübel
// und Parkbaum ein Fleck nach info.fleck, alle in einem Netz mehr, sitzende Figuren ohne. Material, Netz und Geometrie
// entstehen in ohneWurf (util.js): Der Bau zieht so viele Zahlen aus Math.random wie ohne Flecken, sonst führe der
// Verkehr einer Fahrt mit festem Keim anders (siehe PRUEFEN.md, „Zufall“).
{
  const names = ['bench', 'benchPark', 'flowerTub', 'flowerTubSquare', 'parkTree', 'parkTree2', 'spruce', 'dog', 'mann_walk', 'mann_sit', 'lampOld'];
  const items = names.map((name, i) => ({ g: city.kitOf(name).geo(name), x: i * 4, y: 0.2, z: -i, ry: i * 0.7, s: 1 + i * 0.05 }));
  // die Textur der Flecken ist die des Bodenschattens der Autos: Im Spiel legt sie der Tesla beim Laden an (und zieht
  // dafür wie eh und je vier Zahlen), lange vor dem ersten Ort; hier vor dem Zählen
  const { contactShadowTexture } = await import('../src/textures.js');
  contactShadowTexture();
  // ein frischer Kern (eigener Schlüssel), dessen Material der Flecken noch nicht steht: Der des Baukastens hat es seit
  // den Orten oben schon, im Spiel entsteht es beim ersten Ort mitten in der Fahrt
  const { cityCore } = await import('../src/world/kit/citycore.js');
  const kern = cityCore({ ...W });
  const random = Math.random;
  let drawn = 0;
  Math.random = () => (drawn++, random());
  // einmal vor dem Zählen gewürfelt: Die Rüttel-Probe (tools/lib/ruettel.mjs) lässt jeden neu zugewiesenen Würfel beim
  // ersten Wurf K Zahlen wegwerfen, die zählten sonst beim ersten Bau mit (dieser Würfel hat keine Saat)
  Math.random();
  drawn = 0;
  const ohne = city.compose(items, { flecken: false });
  const nOhne = drawn;
  drawn = 0;
  const mit = city.compose(items, { flecken: true });
  const nMit = drawn;
  drawn = 0;
  const kernFleck = kern.fleck;
  const nMat = drawn;
  Math.random = random;
  ok(nMat === 0 && kernFleck && kernFleck !== city.core.fleck && kernFleck.map === contactShadowTexture(), `Bodenflecken: das Material zieht beim Entstehen ${nMat} Zahlen aus Math.random`);
  const fl = mit.children.find((c) => c.name === 'Bodenflecken');
  const mitFleck = items.filter((it) => it.g.info.fleck);
  ok(items.length === names.length && mitFleck.length === names.length - 2, `Bodenflecken: ${mitFleck.length} von ${items.length} Bausteinen mit Fleck (gewollt alle außer der Sitzenden und der Laterne)`);
  ok(nMit === nOhne, `Bodenflecken: der Bau zieht ${nMit} statt ${nOhne} Zahlen aus Math.random`);
  ok(fl && mit.children.length === ohne.children.length + 1 && fl.geometry.index.count === 6 * mitFleck.length && fl.material.depthWrite === false && fl.renderOrder === -1
    && mit.userData.tris === ohne.userData.tris + 2 * mitFleck.length, 'Bodenflecken: ein Netz mehr, zwei Dreiecke je Fleck, durchsichtig ohne Tiefe, vor allem anderen Durchsichtigen');
  // mit Normalen und derselben Textur wie der Bodenschatten der Autos: dasselbe Programm (ohne Normalen übersetzte
  // three.js ein eigenes, Welt-Probe 133 statt 132 beim Laden)
  ok(fl && fl.geometry.attributes.normal && fl.geometry.attributes.normal.count === fl.geometry.attributes.position.count && fl.material.map === contactShadowTexture(),
    'Bodenflecken: ohne Normalen oder mit anderer Textur als der Bodenschatten der Autos (eigenes Shader-Programm)');
  if (fl) {
    // jeder Fleck FLECK.y (2,5 cm) über dem Fuß seines Bausteins, so groß wie info.fleck und mit dem Baustein gedreht und skaliert:
    // Seine vier Ecken (± Breite / 2, ± Tiefe / 2) als Baustein durch composeGeo gelegt landen genau dort
    const { composeGeo, FLECK } = await import('../src/world/kit/citycore.js');
    const { BufferGeometry, Float32BufferAttribute } = await import('three');
    const P = fl.geometry.attributes.position.array;
    let bad = 0;
    mitFleck.forEach((it, k) => {
      const [w, d] = it.g.info.fleck;
      const ecken = new BufferGeometry();
      ecken.setAttribute('position', new Float32BufferAttribute([-w / 2, 0, -d / 2, w / 2, 0, -d / 2, w / 2, 0, d / 2, -w / 2, 0, d / 2], 3));
      ecken.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      ecken.setAttribute('color', new Float32BufferAttribute(new Array(12).fill(1), 3));
      const soll = composeGeo([{ g: { tint: ecken, info: {} }, x: it.x, y: it.y, z: it.z, ry: it.ry, s: it.s }]).matte.attributes.position.array;
      for (let j = 0; j < 4; j++) {
        const o = (k * 4 + j) * 3;
        if (!near(P[o], soll[j * 3], 1e-5) || !near(P[o + 2], soll[j * 3 + 2], 1e-5) || !near(P[o + 1], it.y + FLECK.y, 1e-6)) bad++;
      }
    });
    ok(bad === 0, `Bodenflecken: ${bad} Ecken nicht 2 cm über dem Fuß ihres Bausteins oder nicht mit ihm gedreht und skaliert wie in composeGeo`);
  }
  // bei Regen kräftiger (setWater, wie der Bodenschatten der Autos)
  const { FLECK } = await import('../src/world/kit/citycore.js');
  const mat = city.core.fleck;
  city.core.setWater(0, 1);
  const regen = mat.opacity;
  city.core.setWater(0, 0);
  ok(near(regen, FLECK.regen, 1e-9) && near(mat.opacity, FLECK.klar, 1e-9) && FLECK.regen > FLECK.klar, `Bodenflecken: Deckung ${mat.opacity} trocken, ${regen} im Regen (gewollt ${FLECK.klar} und ${FLECK.regen})`);
  city.release(ohne);
  city.release(mit);
  console.log(`Bodenflecken: ${mitFleck.length} Flecken in einem Netz, der Bau zieht ${nMit} Zahlen aus Math.random (ohne Flecken ${nOhne})`);
}

// Schatten der Hülle (citycore.js composeRaten, 23.12.2026): Halme und Blümchen im Rasen (Part.ohneSchatten) werfen keinen
// Schatten, denn man sähe ihn nicht. Im verschmolzenen Stück stehen sie am Ende des Index, und beide Schattenkarten der
// Sonne zeichnen nur, was davor steht. Im Bild fehlt nichts.
{
  const { BufferGeometry, BufferAttribute, PerspectiveCamera } = await import('three');
  const { FarShadow } = await import('../src/world/farshadow.js');
  const names = ['bench', 'lawn:r', 'lampOld', 'lawn:r1', 'flowerBed', 'lawn:2', 'lawn', 'spruce'];
  const lage = (g, i) => ({ g, x: i * 9, y: 0.2, z: -i * 3, ry: i * 0.8, tint: 0x3f8fd0 });
  const items = names.map((n, i) => lage(city.kitOf(n).geo(n), i));
  const MATT = ['tint', 'fixed', 'roof'];
  // dieselben Bausteine: nur ihre Hülle, und alles, aber ohne den Vermerk, was Kleinteil ist
  const anders = (bis) => items.map((it) => {
    const g = { ...it.g };
    for (const k of Object.keys(g)) {
      if (!g[k]?.attributes) continue;
      const alt = g[k];
      const n = bis && MATT.includes(k) ? alt.userData.huelle ?? alt.attributes.position.count : alt.attributes.position.count;
      g[k] = new BufferGeometry();
      for (const [name, a] of Object.entries(alt.attributes)) g[k].setAttribute(name, new BufferAttribute(a.array.slice(0, n * a.itemSize), a.itemSize));
      g[k].userData = { ...alt.userData, huelle: undefined, teil: undefined };
    }
    return { ...it, g };
  });
  const baue = (list) => {
    const group = city.compose(list, { flecken: false });
    return { group, matt: group.children.find((m) => m.castShadow) };
  };
  const [ganz, nurHuelle, ungeteilt] = [items, anders(true), anders(false)].map(baue);
  const dreiecke = ({ matt: { geometry: g } }, bis = g.index.count) => {
    const [P, I] = [g.attributes.position.array, g.index.array];
    return Array.from({ length: bis / 3 }, (_, t) => [0, 1, 2].map((k) => [0, 1, 2].map((a) => P[I[t * 3 + k] * 3 + a].toFixed(3)).join()).join('|'));
  };
  const g = ganz.matt.geometry;
  const { huelle } = g.userData;
  const klein = items.reduce((n, { g: q }) => n + MATT.reduce((m, k) => m + (q[k]?.userData.huelle === undefined ? 0 : q[k].attributes.position.count - q[k].userData.huelle), 0), 0);
  ok(klein > 2000 && huelle === g.index.count - klein && ganz.group.children.filter((m) => m.castShadow).length === 1, `Schatten der Hülle: ${huelle / 3} von ${g.index.count / 3} Dreiecken davor, ${klein / 3} Kleinteile`);
  ok(dreiecke(ganz, huelle).join() === dreiecke(nurHuelle).join() && nurHuelle.matt.geometry.userData.huelle === undefined, 'Schatten der Hülle: Vorn im Index steht nicht genau die Hülle der Bausteine');
  ok(dreiecke(ganz).sort().join() === dreiecke(ungeteilt).sort().join() && ganz.group.userData.tris === ungeteilt.group.userData.tris, 'Schatten der Hülle: Im Bild fehlt ein Dreieck, oder eins steht doppelt da');
  // Karte der Sonne (onBeforeShadow), weite Karte (die Szene mit der Kamera aus farshadow.js), jedes andere Bild
  const bild = new PerspectiveCamera();
  const weit = new FarShadow().camera;
  const m = ganz.matt;
  const bis = [];
  for (const [vor, nach, kamera] of [['onBeforeShadow', 'onAfterShadow', bild], ['onBeforeRender', 'onAfterRender', weit], ['onBeforeRender', 'onAfterRender', bild]]) {
    m[vor](null, vor === 'onBeforeShadow' ? m : null, kamera);
    bis.push(Math.min(g.index.count, g.drawRange.count));
    m[nach](null, null, kamera);
    ok(g.drawRange.start === 0 && g.drawRange.count === Infinity, `Schatten der Hülle: Nach ${vor} bleibt ${g.drawRange.count} stehen, das nächste Bild zeichnet nicht alles`);
  }
  ok(bis.join() === [huelle, huelle, g.index.count].join(), `Schatten der Hülle: Karte der Sonne, weite Karte und Bild zeichnen bis ${bis.join(', ')} (gewollt ${huelle}, ${huelle}, ${g.index.count})`);
  for (const q of [ganz, nurHuelle, ungeteilt]) city.release(q.group);
  console.log(`Schatten der Hülle: ${huelle / 3} von ${g.index.count / 3} Dreiecken aus ${names.length} Bausteinen, im Bild alle`);
}

// Schattierung des Stadtbaukastens (Stylized 3D, Paket B3, curve.js WEICH): Jede Ecke des matten Materials trägt cwForm,
// ihre Höhe über dem Fuß in Bandbreiten des Kontakt-AO und ihre Weichheit. Die Bandbreite ist ein Zehntel des breiten
// Verlaufs (fade) des Bausteins; ohne Band bleiben Bausteine ohne Bodenschatten (low = 1, etwa das Pflaster), Schilder
// und Ungeschattetes (flat). Organisch (weich) sind Figuren, Tiere und Laub, nicht Bänke, Häuser, Laternen, Stämme.
{
  const { weichheit, STANDBILD, NADEL, RINDE } = await import('../src/curve.js');
  const { Bau } = await import('../src/world/kit/citycore.js');
  const lies = (g) => {
    const out = [];
    for (const part of [g.tint, g.fixed, g.roof]) {
      if (!part) continue;
      const p = part.attributes.position;
      const f = part.attributes.cwForm;
      for (let i = 0; i < p.count; i++) {
        const v = f ? f.getX(i) : NaN;
        // (Weichheit in Hundertsteln aus den Tausendern, wie der Shader; die Höhe ist der Rest)
        out.push({ x: p.getX(i), y: p.getY(i), h: v - 1000 * Math.floor((v + 500) / 1000), w: weichheit(v) });
      }
    }
    return out;
  };
  const ecken = (name) => lies(city.kitOf(name).geo(name));
  // Bandbreite je Baustein (fade / 10): Häuser 2,4 m, Straßenmöbel 1,2 m, Figuren 0,9 m breiter Verlauf
  for (const [name, band] of [['bench', 0.12], ['flowerTub', 0.12], ['lampOld', 0.12], ['treeLinde', 0.12], ['townHouse1', 0.24], ['mann_stand', 0.09]]) {
    // (Ungeschattetes, h = 2 überall, etwa Augen und Mund der Menschen, hat keine)
    const e = ecken(name).filter((v) => v.h !== 2);
    const falsch = e.filter((v) => !(Math.abs(v.h - Math.min(v.y / band, 499)) < 0.01)).length;
    const fuss = e.filter((v) => Math.abs(v.y) < 1e-3 && Math.abs(v.h) < 0.01).length;
    ok(e.length > 0 && falsch === 0 && fuss > 0, `Kontakt-AO ${name}: ${falsch} von ${e.length} Ecken nicht auf Höhe / ${band} m, ${fuss} am Fuß`);
  }
  for (const name of ['pavement', 'plaza', 'signPosts']) {
    const e = ecken(name);
    ok(e.length > 0 && e.every((v) => v.h === 2 && v.w === 0), `Kontakt-AO ${name}: ${e.filter((v) => v.h !== 2).length} von ${e.length} Ecken mit Band (gewollt keins: ohne Bodenschatten oder Schild)`);
  }
  // organisch: Figuren und Tiere ganz (FIGUR, 1,01: ohne die Struktur der Rinde), Bäume in der Krone und Kübel in den Blumen
  // (oben weich, Stamm und Topf am Fuß hart), Möbel und Häuser nie
  for (const name of ['mann_stand', 'frau_walk', 'dog', 'pigeon']) {
    const e = ecken(name);
    ok(e.length > 0 && e.every((v) => near(v.w, 1.01, 1e-6)), `organisch ${name}: ${e.filter((v) => !near(v.w, 1.01, 1e-6)).length} von ${e.length} Ecken nicht weich wie eine Figur`);
  }
  const leute = Object.values(city).find((k) => k?.list && k.list().includes('mann_stand'));
  for (const name of leute.list()) for (const far of [false, true]) {
    const g = leute.geo(name, far);
    const e = g ? lies(g).filter((v) => v.w !== 0 && !near(v.w, 1.01, 1e-6)) : [];
    ok(!e.length, `${name}${far ? ' (fern)' : ''}: ${e.length} Ecken eines Menschen oder Tiers gelten als Laub, Grün daran sähe aus wie ein Busch`);
  }
  // (am Reihenhaus wächst wilder Wein: nur an den Seitenwänden und nur dort, wo es an die Gärten grenzt, an einer
  // Brandwand bis in den ersten Stock)
  for (const name of ['bench', 'lampOld', 'townHouse1']) {
    const e = ecken(name);
    const wand = city.kitOf(name).geo(name).info?.w / 2;
    const wein = (v) => name === 'townHouse1' && v.w === 1 && Math.abs(v.x) > wand - 0.35 && v.y < 5.6;
    const falsch = e.filter((v) => v.w !== 0 && !wein(v)).length;
    ok(e.length > 0 && !falsch, `organisch ${name}: ${falsch} von ${e.length} Ecken weich (gewollt hart)`);
  }
  for (const [name, fuss, krone] of [['treeLinde', RINDE, 1], ['parkTree', RINDE, 1], ['spruce', RINDE, NADEL], ['flowerTub', 0, 1]]) {
    const e = ecken(name);
    const lo = e.reduce((a, v) => (v.y < a.y ? v : a));
    const hi = e.reduce((a, v) => (v.y > a.y ? v : a));
    ok(near(lo.w, fuss, 1e-6) && near(hi.w, krone, 1e-6), `organisch ${name}: oben ${hi.w} (gewollt ${krone}), am Fuß ${lo.w} (gewollt ${fuss})`);
  }
  // Bau.organisch gilt nur für das, was darin gebaut wird; Ungeschattetes (flat) bekommt kein Band
  const b = new Bau({ fade: 1.2, low: 0.82 });
  b.organisch(() => b.F.box(0, 0, 0, 1, 1, 1, 0xffffff));
  b.F.box(2, 0, 0, 1, 1, 1, 0xffffff);
  b.F.box(4, 0, 0, 1, 1, 1, 0xffffff, { flat: true });
  b.organisch(() => b.F.box(6, 0, 0, 1, 1, 1, 0xffffff), true);
  const e = lies(b.done({}));
  const teil = (k) => e.filter((v) => Math.round(v.x / 2) === k);
  ok(teil(0).every((v) => v.w === STANDBILD && Math.abs(v.h - v.y / 0.12) < 0.01) && teil(1).every((v) => v.w === 0 && Math.abs(v.h - v.y / 0.12) < 0.01)
    && teil(2).every((v) => v.w === 0 && v.h === 2) && teil(3).every((v) => v.w === 1) && teil(0).length && teil(1).length && teil(2).length && teil(3).length,
  'Bau.organisch: nur das darin Gebaute weich (STANDBILD, eine Pflanze ganz), danach wieder hart; Band bei beiden, beim Ungeschatteten (flat) keins');
}
ok(xxl.posts === xxl.towns && xxl.posts > 400, `Ladesäulen: ${xxl.posts} in ${xxl.towns} Orten`);

// Der Ladepark in Erlensee (xxl/charge.js), am Start und auf der Durchfahrt: er steht, wo der Weg des Wagens ihn
// erwartet (Heldenbucht und Säule wie im Baustein), kein Haus und kein Platz liegt auf ihm, Streifen und Gehweg vor ihm
// sind leer, und beim Ausparken kreuzt kein Rad den Bordstein außerhalb der Einfahrt; der Wagen berührt dabei weder
// die Säule noch ein geparktes Auto und endet am Start genau dort, wo jede Fahrt losrollt.
{
  const { chargeOf, rollPose, ROLL_T, CHARGE } = await import('../src/world/xxl/charge.js');
  // Maße des Wagens (models/tesla.js TESLA; das Modell selbst braucht WebGL): Spur, halbe Breite, halbe Länge
  const CAR = { track: 0.79, half: 0.93, front: 2.345 };
  // (Erlensee: dort beginnt der erste Stream, game/starts.js; die anderen Startorte haben denselben Park)
  const p = places.find((q) => q.key === 'Erlensee');
  const len = townLen(p.pop);
  const info = city.info(CHARGE.kind);
  ok(near(info.bays[info.hero][0], CHARGE.bay[0], 1e-9) && near(info.bays[info.hero][1], CHARGE.bay[1], 1e-9) && near(info.posts[info.heroPost][0], CHARGE.post[0], 1e-9) && near(info.posts[info.heroPost][1], CHARGE.post[1], 1e-9) && info.w === 2 * CHARGE.half, 'Ladepark: Bucht oder Säule anders als im Baustein');
  const secs = [
    { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(len, 500), start: true, spotS: 0 },
    { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) },
  ];
  let checked = 0;
  for (const sec of secs) {
    const where = `Ladepark ${p.name} (${sec.start ? 'Start' : 'Durchfahrt'})`;
    const c = chargeOf(sec);
    const plan = townPlan(city, sec);
    ok(c && plan.charge && near(plan.charge.u, c.u) && plan.charge.x === CHARGE.front && plan.charge.kind === CHARGE.kindStart, `${where}: nicht geplant`);
    if (!c || !plan.charge) continue;
    const pk = [CHARGE.front, CHARGE.front + info.d, -(c.u + CHARGE.half), -(c.u - CHARGE.half)];
    const u0 = c.u - CHARGE.half - CHARGE.keep;
    const u1 = c.u + CHARGE.half + CHARGE.keep;
    for (const it of plan.items) {
      if (it.name === plan.charge.kind) continue;
      const b = baseBox(it);
      if (isHouse(it.name)) ok(!overlap(b, pk, 0.05), `${where}: ${it.name} steht im Park`);
      ok(!overlap(b, [L.STREET.curbR, CHARGE.front, -u1, -u0], 0.01), `${where}: ${it.name} steht vor dem Park (u ${Math.round(-it.z)})`);
    }
    for (const q of plan.squares) ok(q.side < 0 || q.u1 < u0 || q.u0 > u1, `${where}: Platz am Park`);
    const dw = { u0: c.drive.s0 - sec.s0, u1: c.drive.s1 - sec.s0 };
    // Säule 1 (Fuß 0,61 × 0,54 m) und die geparkten Autos im Ort
    const post = [CHARGE.front - CHARGE.post[1] - 0.27, CHARGE.front - CHARGE.post[1] + 0.27, -(c.u - CHARGE.post[0]) - 0.31, -(c.u - CHARGE.post[0]) + 0.31];
    const cars = plan.items.filter((it) => city.info(it.name).kind === 'car').map((it) => box(it.fp));
    for (let t = 0; t <= ROLL_T + 1e-9; t += 0.02) {
      const q = rollPose(c.u, t);
      const fx = Math.sin(q.yaw);
      const fu = Math.cos(q.yaw);
      // Räder: Hinterachse 1,37 m hinter der Mitte, Vorderachse 1,505 m davor; links/rechts ± Spur
      for (const [a, sd] of [[-1.37, -1], [-1.37, 1], [1.505, -1], [1.505, 1]]) {
        const x = q.x + fx * a + fu * sd * CAR.track;
        const u = q.u + fu * a - fx * sd * CAR.track;
        if (x > L.STREET.curbR - 0.2 && x < CHARGE.front) ok(u > dw.u0 && u < dw.u1, `${where}: Rad auf dem Bordstein (t ${t.toFixed(2)}, u ${u.toFixed(2)})`);
      }
      // Wagen als Rechteck (4,69 × 1,86 m): nicht in Säule 1, nicht in einem geparkten Auto
      const corners = [[-CAR.front, -1], [-CAR.front, 1], [CAR.front, -1], [CAR.front, 1]].map(([a, sd]) => [q.x + fx * a + fu * sd * CAR.half, -(q.u + fu * a - fx * sd * CAR.half)]);
      const cb = [Math.min(...corners.map((k) => k[0])), Math.max(...corners.map((k) => k[0])), Math.min(...corners.map((k) => k[1])), Math.max(...corners.map((k) => k[1]))];
      if (Math.abs(fx) > 0.999 || Math.abs(fu) > 0.999) {
        ok(!overlap(cb, post, 0.05), `${where}: Wagen in der Säule (t ${t.toFixed(2)})`);
        for (const b of cars) ok(!overlap(cb, b, 0.05), `${where}: Wagen in einem geparkten Auto (t ${t.toFixed(2)})`);
      }
      checked++;
    }
    if (sec.start) {
      const end = rollPose(c.u, ROLL_T);
      ok(near(end.u, -sec.s0, 1e-6) && near(end.x, L.STREET.lane, 1e-9) && end.yaw === 0 && near(end.v, CHARGE.vEnd, 1e-9) && end.steer === 0, `${where}: das Ausparken endet nicht am Startpunkt`);
    }
  }
  ok(checked > 500, 'Ladepark: zu wenig geprüft');
}

// Ladeparks hinter den Autobahn-Ausfahrten (src/map/parks.js; layout.js planPark über towns.js parkPlan): der Park
// steht an der Flucht mit der Mitte bei PARK.u, der Wagen hält in der Spur ein Stück hinter der freien Heldenbucht
// (PARK.halt) und setzt rückwärts hinein, vor ihr ist der Bordstein abgesenkt (charge.js chargeOf, dockHalt). Nichts steht auf Fahrbahn oder Gehweg außer
// den Laternen am Streifen, nichts vor dem Park, kein Baum im Park, im Rasthaus, in der Tafel oder in einem Tisch; die
// Heldenbucht und ihre Nachbarn bleiben frei, die Popcorn-Maschine steht oben auf der Heldensäule. Der Ort der Welt
// (towns.js Towns) baut ihn wie einen Ort, zählt ihn aber nicht zu den Orten (list).
{
  const { PARKS, PARK } = await import('../src/map/parks.js');
  const { chargeOf, CHARGE, dockHalt } = await import('../src/world/xxl/charge.js');
  const { parkPlan } = await import('../src/world/xxl/towns.js');
  const info = city.info(CHARGE.kind);
  ok(near(PARK.halt, dockHalt(PARK.u), 0.005), `Ladepark: Halt ${PARK.halt} nicht dort, wo der Wagen rückwärts in die Heldenbucht setzt`);
  const bayU = PARK.u - CHARGE.bay[0] + CHARGE.off;
  const S0 = 4000;
  let n = 0;
  for (const pk of PARKS) {
    const sec = { kind: 'park', park: pk.i, s0: S0, s1: S0 + PARK.len, spotS: S0 + PARK.halt - 2 };
    const where = pk.name;
    const plan = parkPlan(city, sec);
    const c = chargeOf(sec);
    ok(c && !c.start && c.u === PARK.u && plan.charge.u === PARK.u && plan.charge.x === CHARGE.front && plan.charge.kind === CHARGE.kindStart, `${where}: Park nicht bei PARK.u`);
    ok(c && c.drive.s0 < sec.s0 + bayU && c.drive.s1 > sec.s0 + bayU, `${where}: kein abgesenkter Bordstein vor der Heldenbucht`);
    const pkBox = [CHARGE.front, CHARGE.front + info.d, -(PARK.u + CHARGE.half), -(PARK.u - CHARGE.half)];
    const front = [L.STREET.curbL, CHARGE.front, -(PARK.u + CHARGE.half + CHARGE.keep), -(PARK.u - CHARGE.half - CHARGE.keep)];
    const solid = plan.items.filter((it) => !OVER.has(city.info(it.name).kind) && it.name !== plan.charge.kind);
    for (const it of plan.items) {
      const k = city.info(it.name).kind;
      const b = baseBox(it);
      ok(b[1] <= L.STREET.curbL - L.STREET.pave + 0.01 || b[0] >= CHARGE.front - 0.01 || (k === 'lamp' && (b[1] <= L.STREET.curbL || b[0] >= L.STREET.curbR)), `${where}: ${it.name} auf Fahrbahn oder Gehweg (x ${it.x.toFixed(1)})`);
      ok(b[2] >= -PARK.len && b[3] <= 0, `${where}: ${it.name} außerhalb des Abschnitts (u ${(-it.z).toFixed(0)})`);
      ok(!overlap(b, front, 0.01), `${where}: ${it.name} vor dem Park`);
      if (k === 'tree') {
        ok(!overlap(box(it.fp), pkBox, 0.05), `${where}: Baum im Park`);
        for (const o of solid) ok(!overlap(box(it.fp), box(o.fp), 0.05), `${where}: Baum in ${o.name}`);
      }
    }
    // Buchten: belegt 0, 6, 7; die Heldenbucht und ihre Nachbarn frei
    const cars = plan.items.filter((it) => city.info(it.name).kind === 'car').map((it) => box(it.fp));
    for (const i of [info.hero - 1, info.hero, info.hero + 1]) {
      const [bx, bz] = info.bays[i];
      const bay = [CHARGE.front - bz - 1, CHARGE.front - bz + 1, -(PARK.u - bx) - 1.2, -(PARK.u - bx) + 1.2];
      ok(!cars.some((b) => overlap(b, bay, 0.05)), `${where}: Bucht ${i} belegt`);
    }
    const pop = plan.items.filter((it) => it.name === 'popcorn_post');
    const post = [CHARGE.front - CHARGE.post[1], -(PARK.u - CHARGE.post[0])];
    ok(pop.length === 1 && Math.hypot(pop[0].x - post[0], pop[0].z - post[1]) < 0.005 && !plan.items.some((it) => it.name === 'popcorn_stand'), `${where}: Popcorn-Maschine nicht oben auf der Heldensäule`);
    const sign = plan.items.find((it) => it.name === 'autobahn_schild');
    ok(sign && sign.extras && sign.extras.title === pk.name && sign.extras.icons.includes('plug'), `${where}: Tafel ohne Namen`);
    n++;
  }
  ok(n === PARKS.length && n > 100, 'Ladepark: zu wenig geprüft');
  // geparkte Autos: die Buchse, in der das Kabel ihrer Säule steckt, sitzt genau auf dem Blech der Flanke zur Säule, hinter
  // dem Bug (bis zum 23.12.2026 stand sie 16 mm davor)
  const { parkedPorts } = await import('../src/world/kit/rest.js');
  const { dieWagen, strahl } = await import('./lib/stehwagen.mjs');
  const { gesetzt } = await import('./lib/ebenen.mjs');
  const plan0 = parkPlan(city, { kind: 'park', park: 0, s0: S0, s1: S0 + PARK.len, spotS: S0 + PARK.halt - 2 });
  const parked = plan0.items.filter((it) => city.info(it.name).kind === 'car');
  let plugs = 0;
  for (const [px, pz] of info.posts) {
    for (const port of Object.values(parkedPorts(px))) {
      const x = CHARGE.front - (pz + port[2]);
      const z = -(PARK.u - (px + port[0]));
      const car = parked.find((it) => Math.abs(it.z - z) < 1.3 && Math.abs(it.x - x) < 2);
      const ci = car && city.info(car.name);
      const s = car && Math.sign(z - car.z);
      const vor = car && strahl(gesetzt(dieWagen(ci), car), [x, car.y + port[1], z + s], [0, 0, -s]) - 1;
      ok(car && Math.abs(vor) < 0.004 && Math.abs(car.x - x) < (ci.d - 0.12) / 2 - 0.3, `Ladepark: Kabel an Säule ${px} steckt in keinem Auto (${car ? `${(vor * 1000).toFixed(1)} mm vor dem Blech` : 'keins da'})`);
      plugs++;
    }
  }
  ok(plugs === info.parked.length && parked.length === plugs, `Ladepark: ${plugs} Kabel für ${parked.length} geparkte Autos`);
  // in der Welt: geplant und gebaut wie ein Ort, aber kein Ort
  const THREE = await import('three');
  const { Towns } = await import('../src/world/xxl/towns.js');
  const root = new THREE.Group();
  const towns = new Towns(root);
  const sec = { kind: 'park', park: 0, s0: S0, s1: S0 + PARK.len, spotS: S0 + PARK.halt - 2, frame: 3 };
  towns.begin();
  towns.need(sec, null);
  towns.sweep();
  const shear = new Map([[3, { a: 0, b: 0 }]]);
  for (let i = 0; i < 10 && !towns.of(sec); i++) towns.update(S0 - 100, shear, 0, 0);
  const t = towns.of(sec);
  ok(t && t.group && !t.group.pending && t.group.visible && towns.list().length === 0, 'Ladepark in der Welt: nicht gebaut oder als Ort gezählt');
  // Stecker und Kabel der Heldensäule für den Ladestopp (chargerig.js), der Stecker im Halter
  ok(t && t.charge && t.charge.k === 1 && t.charge.group.parent === t.group, 'Ladepark in der Welt: kein Stecker an der Heldensäule');
  // Kabel und Stecker zeigen ihre Außenseite: Das Kabel war bis Audit 11 ganz verkehrt herum gebaut, man sah in es hinein
  const { verkehrt } = await import('./lib/ebenen.mjs');
  const teile = [];
  t?.charge?.group.traverse((o) => o.isMesh && teile.push(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry));
  ok(teile.length >= 5 && verkehrt(teile, 1e-6).m2 === 0, `Ladepark in der Welt: ${teile.length} Teile am Kabel, ${(verkehrt(teile, 1e-6).m2 * 1e4).toFixed(0)} cm² verkehrt herum`);
  console.log(`Ladeparks: ${n} Pläne geprüft (Park bei u ${PARK.u}, Halt bei ${PARK.halt} m, Bordstein abgesenkt, Buchten ${info.hero - 1}–${info.hero + 1} frei, ${plugs} geparkte Autos am Kabel), in der Welt ${t ? t.group.children.length : 0} Teile`);
  towns.reset();
}

// Lebenslauf eines Orts in der XXL-Welt (towns.js Towns): angelegt, sobald ein Stück seines Abschnitts gebraucht wird;
// weit voraus entsteht er Teil für Teil (erst alle Fernfassungen, die nahen erst bei der Anfahrt), nah steht er sofort
// fertig da. Im gescherten Rahmen fährt er starr mit: die eigene Spur liegt genau auf der gescherten Straße, jede Linie
// längs der Straße bleibt auf ihr, rechte Winkel bleiben rechte. Abgeräumt, wenn kein Stück mehr gebraucht wird.
const THREE = await import('three');
const { Towns } = await import('../src/world/xxl/towns.js');
{
  // ein Querschnitt für Straßenbau, Spiel und Baukasten: Bordsteinkanten und die Spur des Wagens
  const { VIS } = await import('../src/world/xxl/roadkit.js');
  const { PROFILES } = await import('../src/game/trip.js');
  ok(VIS.stadt.aL === L.STREET.curbL && VIS.stadt.aR === L.STREET.curbR, 'XXL-Ort: Bordsteinkanten des Straßenbaus sind nicht die des Baukastens');
  ok(PROFILES.stadt.lanes[0].x === L.STREET.lane, 'XXL-Ort: die Spur des Wagens im Ort ist nicht die des Baukastens');
}
{
  const root = new THREE.Group();
  const towns = new Towns(root);
  const p = places.find((q) => q.name === 'Frankfurt am Main') ?? places[0];
  const len = townLen(p.pop);
  const S0 = 5000;
  // Schilder mit Text (textMaterial): so viele hält der Baukasten, bevor der Ort entsteht
  const texts0 = towns.kit.core.textMats.size;
  const sec = { kind: 'stadt', place: p.i, s0: S0, s1: S0 + len, spotS: S0 + Math.round(len * 0.6), frame: 7 };
  towns.begin();
  towns.need(sec, null);
  towns.sweep();
  ok(towns.items.size === 1 && towns.of(sec) === null && towns.list().length === 0 && root.children.length === 0, 'XXL-Ort: schon vor dem ersten Bild geplant');
  const sh = { a: -120, b: 0.348 };
  const shear = new Map([[7, sh]]);
  let s = S0 - 1700;
  // weit voraus: Hat das Bild Zeit genug, steht das Gerüst im ersten, danach kommt je Bild ein Stück dazu. Wie der Ort in
  // Raten wächst, wenn die Zeit nicht reicht, prüft tools/ortsraten-test.mjs mit gestellter Uhr (hier hinge es an der
  // Maschine: Bis 14.12.2026 waren 400 Bilder die Grenze, dem Läufer der Rüttel-Probe reichten sie nicht)
  towns.raten.ms = Infinity;
  towns.update(s, shear, 0, 0);
  const t = towns.of(sec);
  ok(t && root.children.includes(t.group) && !t.group.visible && t.group.pendingFar > 0 && t.group.pending > t.group.pendingFar, 'XXL-Ort: nicht angelegt');
  ok(t && JSON.stringify(t.plan) === JSON.stringify(townPlan(city, sec)), 'XXL-Ort: in der Welt anders geplant als hier');
  const total = t.group.pending;
  const farN = t.group.pendingFar;
  const lods = [];
  t.group.traverse((o) => o.isLOD && lods.push(o));
  for (let i = 0; i < farN + 6; i++) towns.update(s, shear, 0, 0);
  ok(t.group.pendingFar === 0 && t.group.pending === total - farN, `XXL-Ort: in der Ferne sollen nur die Fernfassungen entstehen (Rest ${t.group.pending} von ${total})`);
  ok(lods.length > 0 && lods.every((o) => o.levels.length === 1 && o.levels[0].distance > 0), 'XXL-Ort: Fernfassungen fehlen');
  const at = (x, u) => new THREE.Vector3(x, 0, -u).applyMatrix4(t.group.matrix);
  for (const u of [0, 300, len]) {
    const q = at(L.STREET.lane, u);
    const d = S0 + u - s;
    ok(near(q.x, L.STREET.lane + sh.a + sh.b * d, 1e-6) && near(q.z, -d, 1e-6), `XXL-Ort: eigene Spur bei u ${u} nicht auf der gescherten Straße`);
  }
  for (const x of [L.STREET.curbL, L.STREET.curbR, -20, 40]) {
    // auf der gescherten Straße ist x' − a − b·d längs konstant
    const [c0, c1] = [at(x, 0), at(x, len)].map((q) => q.x - sh.a + sh.b * q.z);
    ok(near(c0, c1, 1e-6), `XXL-Ort: Linie x = ${x} verlässt die gescherte Straße`);
  }
  ok(Math.abs(at(1, 0).sub(at(0, 0)).dot(at(0, 1).sub(at(0, 0)))) < 1e-9, 'XXL-Ort: rechte Winkel bleiben in der Scherung nicht recht');
  s = S0 - 800;
  towns.update(s, shear, 0, 0);
  ok(t.group.pending === total - farN - 1, 'XXL-Ort: bei der Anfahrt entstehen die nahen Fassungen nicht');
  s = S0 - 400;
  towns.update(s, shear, 0, 0);
  ok(t.group.pending === 0 && lods.every((o) => o.levels.length === 2 && o.levels[0].distance === 0), 'XXL-Ort: nah nicht fertig gebaut');
  shear.set(7, { a: 0, b: 0 });
  towns.update(S0 + 100, shear, 0, 0);
  const q = at(3, 50);
  ok(t.group.visible && near(q.x, 3, 1e-9) && near(q.z, 50, 1e-9), 'XXL-Ort: im eigenen Rahmen nicht einfach verschoben');
  shear.clear();
  towns.update(S0 + 100, shear, 0, 0);
  ok(!t.group.visible, 'XXL-Ort: ohne Rahmen noch zu sehen');
  towns.begin();
  towns.sweep();
  ok(towns.items.size === 0 && root.children.length === 0, 'XXL-Ort: nicht abgeräumt');
  // wer mitten in einen Ort gesetzt wird (Start der Fahrt), sieht ihn im ersten Bild fertig
  towns.begin();
  towns.need(sec, null);
  towns.update(S0 + 300, new Map([[7, { a: 0, b: 0 }]]), 0, 0);
  const u = towns.of(sec);
  ok(u && u.group.visible && u.group.pending === 0, 'XXL-Ort: mitten im Ort nicht sofort fertig');
  const textsBuilt = towns.kit.core.textMats.size;
  // die Netze der Menschen (kit/leben.js) gehen mit: three.js gibt ihre Puffer nur beim dispose frei
  const netze = [];
  root.traverse((o) => o.isMesh && o.name.startsWith('Menschen ') && netze.push(o.geometry));
  let netzeFrei = 0;
  for (const g of netze) g.addEventListener('dispose', () => netzeFrei++);
  const keep0 = towns.kit.core.textKeep.size;
  const freed = [];
  for (const m of towns.kit.core.textMats.values()) m.addEventListener('dispose', () => freed.push(m));
  towns.reset();
  ok(towns.items.size === 0 && root.children.length === 0, 'XXL-Ort: nach reset nicht leer');
  // abgeräumt gehen auch seine Schilder (Ortstafel, Wegweiser …), die niemand sonst nutzt
  ok(textsBuilt > texts0 && towns.kit.core.textMats.size === texts0, `XXL-Ort: Textmaterialien vor dem Ort ${texts0}, gebaut ${textsBuilt}, abgeräumt ${towns.kit.core.textMats.size}`);
  ok(netze.length > 3 && netzeFrei === netze.length, `XXL-Ort: ${netzeFrei} von ${netze.length} Netzen der Menschen entsorgt`);
  // … aber je Seite bleibt eins ohne Leinwand, sonst warfe three.js das Programm der Tafeln weg (Neuübersetzung im
  // nächsten Ort, mitten in der Fahrt)
  const kept = [...towns.kit.core.textKeep.values()];
  ok(kept.length > 0 && kept.every((m) => !freed.includes(m) && m.map && !m.map.image), `XXL-Ort: kein Textmaterial hält das Programm (${kept.length} behalten)`);
  ok(freed.length === textsBuilt - texts0 - (kept.length - keep0), `XXL-Ort: freigegeben ${freed.length}, gebaut ${textsBuilt - texts0}, neu behalten ${kept.length - keep0}`);
  const keptBefore = kept.slice();
  towns.begin();
  towns.need(sec, null);
  towns.update(S0 + 300, new Map([[7, { a: 0, b: 0 }]]), 0, 0);
  towns.reset();
  ok([...towns.kit.core.textKeep.values()].every((m, i) => m === keptBefore[i]) && towns.kit.core.textMats.size === texts0, 'XXL-Ort: beim zweiten Ort wächst der Vorrat der behaltenen Textmaterialien');
  xxl.parts = total;
}

// Gebaute Meshes gegen den Lageplan, je Größe ein Ort (dazu Frankfurt mit Skyline): die verschmolzenen Ortsstücke reichen
// genau von 0 bis −len, die vier Ecken jedes Platzes liegen als Eckpunkte des Pflasters in Gehweghöhe im Mesh, die
// Brunnenliste der Group liegt auf den Brunnen des Lageplans.
const meshChecks = [];
for (const [key, size] of [['Gründau', 'dorf'], ['Gifhorn', 'klein'], ['Fulda', 'stadt'], ['Hannover', 'gross'], ['Frankfurt am Main', 'gross']]) {
  const row = PLACES.find((p) => p[0] === key);
  if (!row) continue;
  const [, name, lat, lon, cc, n, pop] = row;
  const plan = city.planTown({ key, name, lat, lon, cc, n, pop }, { size, goal: Math.round(L.TOWN_LEN[size] * 0.6) });
  const group = city.buildTown(plan);
  const where = `Meshes ${key} ${size}`;
  ok(group.layout === plan.layout, `${where}: group.layout fehlt`);
  let z0 = Infinity;
  let z1 = -Infinity;
  const corners = new Set();
  const v = { x: 0, y: 0, z: 0 };
  group.updateMatrixWorld(true);
  for (const lod of group.children.filter((c) => c.name.startsWith('Ortsstück'))) {
    lod.levels[0].object.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      const e = o.matrixWorld.elements;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        v.x = e[0] * x + e[4] * y + e[8] * z + e[12];
        v.y = e[1] * x + e[5] * y + e[9] * z + e[13];
        v.z = e[2] * x + e[6] * y + e[10] * z + e[14];
        z0 = Math.min(z0, v.z);
        z1 = Math.max(z1, v.z);
        if (Math.abs(v.y - city.info('plaza').h) < 0.005) corners.add(`${Math.round(v.x * 50)}|${Math.round(v.z * 50)}`);
      }
    });
  }
  const len = plan.len;
  ok(near(z0, -len, 0.05) && near(z1, 0, 0.05), `${where}: Ortsstücke reichen von ${z1.toFixed(2)} bis ${z0.toFixed(2)} statt 0 … ${-len}`);
  for (const s of plan.layout.squares) {
    for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]]) ok(corners.has(`${Math.round(x * 50)}|${Math.round(z * 50)}`), `${where}: Platzecke (${x}, ${z}) nicht im Mesh`);
  }
  const signs = group.children.filter((c) => c.name === 'townSign' || c.name === 'townExit');
  ok(signs.length === 2 && signs.every((c) => c.userData.info.text === plan.layout.name && plan.layout.name === L.signName(name)), `${where}: Ortsschild zeigt ${signs.map((c) => c.userData.info.text)} statt ${plan.layout.name}`);
  ok(group.fountains.length === plan.layout.fountains.length && group.fountains.every((f, i) => near(f.x, plan.layout.fountains[i].x) && near(f.z, plan.layout.fountains[i].z)), `${where}: Brunnenliste weicht vom Lageplan ab`);
  // Bodenflecken (Paket B3): Nur die nahe Fassung eines Ortsstücks zeichnet sie (ein Netz mehr), die ferne nie
  const stuecke = group.children.filter((c) => c.name.startsWith('Ortsstück'));
  const mitFl = (o) => o.children.some((c) => c.name === 'Bodenflecken');
  const nahFl = stuecke.filter((lod) => lod.levels[0].distance === 0 && mitFl(lod.levels[0].object)).length;
  const fernFl = stuecke.filter((lod) => lod.levels.slice(1).some((lv) => mitFl(lv.object))).length;
  ok(nahFl > 0 && fernFl === 0 && stuecke.every((lod) => lod.levels.length === 2), `${where}: Bodenflecken in ${nahFl} nahen und ${fernFl} fernen Fassungen der ${stuecke.length} Ortsstücke (gewollt nur nah)`);
  meshChecks.push(`${key} (${size}): Straße 0 … ${-len} m, ${plan.layout.squares.length} Plätze, ${plan.layout.buildings.length} Häuser`);
}

// Rastanlage: Plan, Lageplan und gebaute Meshes. Die Zufahrt liegt im Mesh genau auf x 6 … 12 und endet bei z = 0 und
// z = −len in Höhe 0 (dort schließt der Straßenbau an), nichts ragt auf die Fahrbahn oder aus dem Abschnitt, die
// Heldenbucht liegt im Ladepark und die Säule an der linken hinteren Ecke des rückwärts eingeparkten Autos, die
// Kamera der Nahaufnahme steht 2–4 m vor der Säule in 1,2 m Höhe, die Tür liegt am Gehweg vor der Raststätte.
const restChecks = [];
for (const [name, seed] of [['Kirchheim', undefined], ['Gründau', 3], ['Hannover', 11], ['Fulda', 29]]) {
  const plan = city.planRest({ name, seed });
  const where = `Rastanlage ${name}`;
  const Lr = plan.layout;
  const R = L.REST;
  ok(JSON.stringify(city.planRest({ name, seed })) === JSON.stringify(plan), `${where}: Plan nicht reproduzierbar`);
  ok(Lr.streets.length === 1 && near(Lr.streets[0].width, R.road[1] - R.road[0]), `${where}: Schleife fehlt`);
  const pts = Lr.streets[0].pts;
  ok(near(pts[0][0], R.lane) && near(pts[0][1], 0) && near(pts[pts.length - 1][1], -plan.len), `${where}: Schleife endet nicht bei 0 und ${-plan.len}`);
  // nichts auf der Zufahrt (Laternen zählen mit dem Fuß), nichts außerhalb des Abschnitts, Gebäude nicht übereinander
  const solid = [];
  for (const it of plan.items) {
    const inf = city.info(it.name);
    const b = OVER.has(inf.kind) ? [it.x - 0.3, it.x + 0.3, it.z - 0.3, it.z + 0.3] : box(it.fp);
    ok(b[1] <= R.road[0] + 0.01 || b[0] >= R.road[1] - 0.01, `${where}: ${it.name} ragt auf die Zufahrt`);
    ok(b[2] >= -plan.len - 0.01 && b[3] <= 0.01 && b[0] >= R.x0 - 0.01 && b[1] <= R.x1 + 0.01, `${where}: ${it.name} liegt außerhalb der Anlage`);
    if (inf.kind === 'rest' || inf.kind === 'car' || inf.kind === 'vehicle') solid.push([it, box(it.fp)]);
  }
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const [a, ba] = solid[i];
    const [b, bb] = solid[j];
    // Autos und Eimer stehen absichtlich im Ladepark oder unter dem Tankdach
    if ([a.name, b.name].some((n) => n === 'ladepark' || n === 'rasthof_canopy') && [a.name, b.name].some((n) => !n.startsWith('rast') && n !== 'ladepark' && n !== 'lkw_stehend')) continue;
    ok(!overlap(ba, bb, 0.05), `${where}: ${a.name} und ${b.name} überlappen`);
  }
  // Heldenbucht, Säule, Kamera
  const { stop, post, cam } = plan.park;
  const pk = Lr.park;
  ok(pk.bays.some((b) => b.id === pk.hero && b.free && near(b.x, stop.x) && near(b.z, stop.z)), `${where}: Haltepunkt nicht in der freien Heldenbucht`);
  ok(stop.x > pk.x0 && stop.x < pk.x1 && stop.z > pk.z0 && stop.z < pk.z1, `${where}: Haltepunkt außerhalb des Ladeparks`);
  // Auto 4,7 × 1,9 m, Bug nach (−sin ry, −cos ry): linke hintere Ecke
  const fx = -Math.sin(stop.ry);
  const fz = -Math.cos(stop.ry);
  const lx = -Math.cos(stop.ry);
  const lz = Math.sin(stop.ry);
  const corner = [stop.x - fx * 2.35 + lx * 0.95, stop.z - fz * 2.35 + lz * 0.95];
  const dPost = Math.hypot(post.x - corner[0], post.z - corner[1]);
  ok(dPost < 0.8, `${where}: Säule ${dPost.toFixed(2)} m von der Ladeklappe`);
  const dCam = Math.hypot(cam.pos[0] - post.x, cam.pos[2] - post.z);
  ok(dCam >= 2 && dCam <= 4 && cam.pos[1] - stop.y > 1.1 && cam.pos[1] - stop.y < 1.35, `${where}: Kamera ${dCam.toFixed(2)} m vor der Säule, ${(cam.pos[1] - stop.y).toFixed(2)} m hoch`);
  for (const it of plan.items) {
    if (it.name === 'ladepark' || it.name === 'popcorn_eimer' || it.name === 'popcorn_post' || city.info(it.name).kind === 'ground') continue;
    ok(!L.segHitsBox(cam.pos[0], cam.pos[2], post.x, post.z, it.fp, 0.1), `${where}: ${it.name} verstellt die Nahaufnahme`);
  }
  ok(Math.hypot(plan.park.popcorn[0] - post.x, plan.park.popcorn[2] - post.z) < 1.2, `${where}: Popcorn-Eimer nicht an der Säule`);
  const pm = plan.items.filter((it) => it.name === 'popcorn_post');
  ok(pm.length === 1 && Math.hypot(pm[0].x - post.x, pm[0].z - post.z) < 0.005, `${where}: Popcorn-Maschine nicht oben auf der Heldensäule`);
  // Tür am Gehweg
  const [dx, dz] = Lr.shop.door;
  ok(Lr.paved.some((p) => p.kind === 'walk' && near(p.x1, dx, 0.05) && dz > p.z0 && dz < p.z1), `${where}: Tür ${dx}, ${dz} liegt nicht am Gehweg`);
  // gebaute Meshes
  const group = city.buildRest(plan);
  group.updateMatrixWorld(true);
  const lod = group.children.find((c) => c.isLOD);
  const at = new Set();
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const lv of lod.levels) lv.object.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    const e = o.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12];
      const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
      const wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      z0 = Math.min(z0, wz);
      z1 = Math.max(z1, wz);
      at.add(`${lv.distance}|${Math.round(wx * 50)}|${Math.round(wy * 100)}|${Math.round(wz * 50)}`);
    }
  });
  for (const lv of lod.levels) {
    for (const [x, y, z] of [[R.road[0], 0, 0], [R.road[1], 0, 0], [R.road[0], 0, -plan.len], [R.road[1], 0, -plan.len], [R.road[0], R.pave, -R.ramp], [R.road[1], R.pave, -plan.len + R.ramp]]) {
      ok(at.has(`${lv.distance}|${Math.round(x * 50)}|${Math.round(y * 100)}|${Math.round(z * 50)}`), `${where}: Stufe ${lv.distance}: Zufahrt hat keinen Eckpunkt bei (${x}, ${y}, ${z})`);
    }
  }
  ok(z1 <= 0.05 && z0 >= -plan.len - 0.05, `${where}: Meshes reichen von ${z1.toFixed(2)} bis ${z0.toFixed(2)} statt 0 … ${-plan.len}`);
  ok(group.stop.pos.distanceTo({ x: stop.x, y: stop.y, z: stop.z }) < 1e-6 && near(group.post.x, post.x) && near(group.door.x, dx), `${where}: Group weicht vom Plan ab`);
  restChecks.push(`${plan.title}: ${plan.items.length} Teile, Halt (${stop.x}, ${stop.z}), Säule ${dPost.toFixed(2)} m von der Klappe, Kamera ${dCam.toFixed(2)} m`);
}

// Jeder Baustein, nah und fern: die Geometrie liegt in dem Rahmen, den info angibt. Häuser, Bodenkacheln, Wahrzeichen und
// Raststätten-Teile haben den Ursprung in der Mitte der Vorderkante (x ∈ ±w/2, z ∈ [−d, 0]), alles andere (und info.centre)
// in der Mitte der Grundfläche, Laternen am Mast (der Arm reicht nach +z über die Fahrbahn, wie der Arm info.arm eines
// Straßenschilds über den Gehweg). Erlaubt: Dachüberstand 1,3 m nach hinten (Alpenhäuser), Markisen und Vordächer bis
// 2,7 m über den Gehweg (vorn), Seitenteile 2 m, Wasser und Gräben bis 1,6 m unter dem Boden, 1 m über h. Terminals
// (Überfahrten): die Klappe der Fähre liegt bis 7 m vor bzw. hinter dem Schiff auf dem Kai, ihr Rumpf reicht bis
// info.keel ins Becken.
const FRONT = new Set(['village', 'shop', 'town', 'city', 'region', 'landmark', 'rest', 'terminal']);
let blocks = 0;
for (const kitName of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'terminal', 'modellstadt']) {
  const kit = city[kitName];
  for (const name of kit.list()) {
    const inf = kit.info(name);
    if (inf.kind === 'part' || inf.kind === 'ground') continue;
    for (const far of [false, true]) {
      const g = kit.geo(name, far);
      if (!g || (far && g === kit.geo(name))) continue;
      blocks++;
      const b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
      for (const geo of [g.tint, g.fixed, g.gloss, g.water, g.light]) {
        const p = geo && geo.attributes.position.array;
        if (!p) continue;
        for (let i = 0; i < p.length; i += 3) {
          b[0] = Math.min(b[0], p[i]);
          b[1] = Math.max(b[1], p[i]);
          b[2] = Math.min(b[2], p[i + 1]);
          b[3] = Math.max(b[3], p[i + 1]);
          b[4] = Math.min(b[4], p[i + 2]);
          b[5] = Math.max(b[5], p[i + 2]);
        }
      }
      const front = FRONT.has(inf.kind) && !inf.centre;
      const klappe = inf.kind === 'terminal' && front ? 7.2 : 0;
      const [z0, z1] = front ? [-inf.d - Math.max(1.3, klappe), Math.max(2.7, klappe)] : inf.kind === 'lamp' ? [-1.0, inf.d + 0.3] : [-inf.d / 2 - 1.3, inf.d / 2 + 1.3 + (inf.arm ?? 0)];
      const where = `${name}${far ? ' (fern)' : ''}`;
      ok(b[0] >= -inf.w / 2 - 2.0 && b[1] <= inf.w / 2 + 2.0, `${where}: x ${b[0].toFixed(2)} … ${b[1].toFixed(2)} passt nicht zu w = ${inf.w}`);
      ok(b[4] >= z0 && b[5] <= z1, `${where}: z ${b[4].toFixed(2)} … ${b[5].toFixed(2)} passt nicht zu d = ${inf.d} (${front ? 'Vorderkante' : 'Mitte'})`);
      ok(b[2] >= Math.min(-1.6, inf.keel ?? 0) - 0.01 && b[3] <= inf.h + 1.0, `${where}: y ${b[2].toFixed(2)} … ${b[3].toFixed(2)} passt nicht zu h = ${inf.h}`);
    }
  }
}

// Gelände der Wahrzeichen (Berge, Hügel, Dünen): läuft vorn und an den Seiten auf Bodenhöhe aus – von der Straße aus
// (die Stücke stehen mit der Vorderseite zu ihr) darf keine offene Schnittkante zu sehen sein. Hinten darf ein Grat enden.
const { terrainEdges } = await import('../src/world/kit/landmarks.js');
for (const e of terrainEdges) {
  const where = `${e.name}${e.lod ? ' (fern)' : ''}`;
  const open = ['front', 'left', 'right'].filter((k) => !e.closed.includes(k) && e[k] > 0.3);
  ok(!open.length, `${where}: Gelände endet offen (vorn ${e.front.toFixed(2)}, links ${e.left.toFixed(2)}, rechts ${e.right.toFixed(2)} m)`);
}

console.log('Lageplan gegen Meshes:', meshChecks.join(' · '));
console.log('Rastanlagen:', restChecks.join(' · '));
console.log(`Bausteine: ${blocks} Fassungen, Geometrie im Rahmen von info (Ursprung, w, d, h); ${terrainEdges.length} Gelände ohne offene Ränder`);
// Wahrzeichen: Ihre Maße stehen in landmark-dims.js, der Ortsplan baut sie nicht (Frankfurt sonst 40–70 ms am Stück)
{
  const { createLandmarkKit } = await import('../src/world/kit/landmarks.js');
  const fresh = createLandmarkKit(W);
  const names = fresh.list('landmark');
  const told = names.map((n) => fresh.info(n));
  ok(names.every((n) => !fresh.built(n) && !fresh.built(n, true)), `Wahrzeichen: kit.info baut (${names.filter((n) => fresh.built(n)).join(', ')})`);
  const stale = names.filter((n, i) => {
    const { tris, jets, ...built } = fresh.geo(n).info;
    return JSON.stringify(Object.entries(built).sort()) !== JSON.stringify(Object.entries(told[i]).sort());
  });
  ok(!stale.length, `Wahrzeichen: Maße in landmark-dims.js passen nicht zum Bau (${stale.join(', ')}): node tools/landmark-dims.mjs`);
  // ein Ort mit Wahrzeichen in Raten: planen und alle Fernfassungen bauen, ohne dass die nahe entsteht
  const town = createCityKit(W);
  const ffm = places.find((q) => q.name === 'Frankfurt am Main');
  const plan = town.planTown(ffm, { len: townLen(ffm.pop), goal: 200 });
  const marks = plan.items.filter((it) => town.landmarks.list('landmark').includes(it.name)).map((it) => it.name);
  const g = town.buildTown(plan, { lazy: true });
  while (g.pendingFar > 0) g.step();
  ok(marks.length > 0 && marks.every((n) => town.landmarks.built(n, true) && !town.landmarks.built(n)), `Wahrzeichen: Plan und Ferne bauen schon die nahe Fassung (${marks.filter((n) => town.landmarks.built(n)).join(', ')})`);
  while (g.step());
  ok(marks.every((n) => town.landmarks.built(n)), 'Wahrzeichen: aus der Nähe fehlt die nahe Fassung');
  // abgeräumt verlassen sie den Cache – aber erst, wenn kein anderes Stück mehr steht
  const other = town.landmarks.build(marks[0]);
  town.release(g);
  ok(town.landmarks.built(marks[0]) && marks.slice(1).every((n) => !town.landmarks.built(n) && !town.landmarks.built(n, true)), `Wahrzeichen: nach dem Abräumen noch im Cache (${marks.filter((n) => town.landmarks.built(n) || town.landmarks.built(n, true)).join(', ')})`);
  town.release(other);
  ok(!town.landmarks.built(marks[0]) && !town.landmarks.built(marks[0], true), `Wahrzeichen: ${marks[0]} bleibt nach dem letzten Stück im Cache`);
  // mit drehenden Teilen (Riesenrad, Mühle): auch die Teile gehen
  let spun = "";
  const spinner = town.landmarks.list('landmark').find((n) => town.landmarks.list('part').some((p) => p.startsWith(n + ':spin')));
  if (spinner) {
    const sg = town.landmarks.build(spinner);
    const parts = town.landmarks.list('part').filter((p) => p.startsWith(spinner + ':spin'));
    const builtParts = parts.filter((p) => town.landmarks.built(p));
    town.release(sg);
    spun = `${spinner} mit ${builtParts.length} drehenden Teilen`;
    ok(builtParts.length > 0 && parts.every((p) => !town.landmarks.built(p)), `Wahrzeichen: drehende Teile von ${spinner} bleiben im Cache`);
  }
  // … und alles, was an ihnen gebaut ist, wird auch gezeichnet: Mattes, Glas und Lampen (nah wie fern). Bis zum 23.12.2026
  // fehlte jedes zweite Netz: die Fenster der Waggons am Riesenrad und die Jalousien der Mühlenflügel
  const ecken = (g) => (g.index ? g.index.count : g.attributes.position.count);
  let gedreht = 0;
  for (const name of town.landmarks.list('landmark')) {
    const teile = [name, ...town.landmarks.list('part').filter((p) => p.startsWith(name + ':spin'))];
    if (teile.length < 2) continue;
    gedreht++;
    for (const far of [false, true]) {
      const gebaut = teile.flatMap((t) => Object.values(town.landmarks.geo(t, far))).filter((g) => g?.isBufferGeometry);
      const da = town.landmarks.build(name, { far });
      const gezeichnet = [];
      da.traverse((m) => m.isMesh && gezeichnet.push(m.geometry));
      ok(gezeichnet.length === gebaut.length && gebaut.every((g) => gezeichnet.some((h) => ecken(h) === ecken(g))),
        `Wahrzeichen: ${name} ${far ? 'fern' : 'nah'} zeichnet ${gezeichnet.length} von ${gebaut.length} gebauten Netzen`);
      town.release(da);
    }
  }
  ok(gedreht > 4, `Wahrzeichen: nur ${gedreht} mit drehenden Teilen geprüft`);
  console.log(`Wahrzeichen: ${names.length} mit Maßen ohne Bauen; Frankfurt in Raten (${marks.join(', ')}): nah erst bei der Anfahrt; abgeräumt aus dem Cache, auch ${spun}`);
}

console.log('Zielbrunnen-Arten:', Object.entries(goalKinds).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(`Orte in der XXL-Welt: ${xxl.towns} mit Insel und als Startort, ${xxl.houses} Häuser, ${xxl.fountains} Brunnen, je einer davon das Ziel auf der Insel, ${xxl.posts} Ladesäulen mit Popcorn-Maschine, am Halt im Seitenfenster bei ${xxl.side.map((d) => d.toFixed(1)).join('–')}°; Lebenslauf: ${xxl.parts} Teile in Schritten gebaut, starr im gescherten Rahmen`);
console.log('Hauptbrunnen der Orte (auf der Insel am Ziel):', Object.entries(islands).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(fails ? `${fails} FEHLER` : `Alles in Ordnung${ORTE.length ? ': jeder Ort hat mindestens einen Brunnen, frei sichtbar und beleuchtet' : ' (die Ortspläne prüfen citykit-orte1 bis -orte4)'}.`);
process.exit(fails ? 1 : 0);
