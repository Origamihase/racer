// Prüft die Gehenden im Ort (kit/walkers.js, layout.js planWalkers, people.js walkFrames): node tools/gehende-test.mjs
// Michael 01.12.2026: „manche Passanten wirken während des Gehens eingefroren“ – Figuren in der Haltung 'walk' standen
// still mitten im Schritt. Seitdem gilt für jeden Ort der Karte:
// - keine Figur in Schritthaltung steht still im Plan (plan.items): wer geht, steht in plan.walkers, sonst steht er;
// - jeder Weg liegt auf dem Gehweg seiner Seite, im Ort, ist mindestens 4 m lang und frei: kein Hindernis des Plans
//   (Bank, Mülleimer, Stehende, Haltestelle) auf seiner Spur, kein anderer Gehender auf demselben Stück;
// - alle Bilder eines Schritts haben dieselben Ecken (sonst ließen sie sich nicht überblenden);
// - die Gehenden bewegen sich wirklich: über die Zeit an verschiedenen Orten, nie außerhalb ihres Wegs, mal stehend,
//   mal gehend, in beiden Richtungen; der Fuß am Boden steht still (Tempo passt zum Schritt);
// - die gebaute Gruppe verändert ihre Ecken mit der Zeit und hält ihre Hülle.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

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
const { STREET, aabb } = await import('../src/world/kit/layout.js');
const P = await import('../src/world/kit/people.js');
const { buildWalkers } = await import('../src/world/kit/walkers.js');
const { FLECK } = await import('../src/world/kit/citycore.js');
const dataPath = process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : new URL('../src/map/data.js', import.meta.url).href;
const { PLACES } = await import(dataPath).catch((e) => {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  console.log(`Kartendaten fehlen (${dataPath}): node tools/gehende-test.mjs <Pfad zu data.js>`);
  process.exit(1);
});

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
const city = createCityKit(W);

// --- 1. Bilder eines Schritts ---------------------------------------------------------------------------------------
for (const kind of P.WALK_KINDS) {
  const f = P.walkFrames(kind, 0x8a5a3c);
  const n = (g) => ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'].map((k) => (g[k] ? g[k].attributes.position.count : 0)).join('/');
  const ref = n(f.stand);
  ok(f.walk.length === P.WALK_FRAMES, `${kind}: ${f.walk.length} Bilder statt ${P.WALK_FRAMES}`);
  for (const [i, g] of f.walk.entries()) ok(n(g) === ref, `${kind}: Bild ${i} hat andere Ecken (${n(g)}) als der Stand (${ref})`);
  // die Füße stehen auf dem Boden: tiefste Ecke um 0 (Sohle), in jedem Bild
  for (const [i, g] of f.walk.entries()) {
    const p = g.fixed.attributes.position.array;
    let lo = Infinity;
    for (let k = 1; k < p.length; k += 3) lo = Math.min(lo, p[k]);
    ok(lo > -0.03 && lo < 0.03, `${kind}: Bild ${i} steht nicht auf dem Boden (tiefster Punkt ${lo.toFixed(3)} m)`);
  }
}

// --- 2. Pläne aller Orte --------------------------------------------------------------------------------------------
const places = PLACES.map((r) => ({ key: r[0], name: r[1], lat: r[2], lon: r[3], cc: r[4], n: r[5], pop: r[6] }));
let walkers = 0;
let towns = 0;
const ground = /^(pavement|plaza|lawn)/;
for (const place of places) {
  for (const size of [undefined, 'dorf', 'gross']) {
    const plan = city.planTown(place, size ? { size } : {});
    towns++;
    const where = `${place.name} (${plan.size})`;
    ok(Array.isArray(plan.walkers), `${where}: kein plan.walkers`);
    for (const it of plan.items) ok(!/_walk$/.test(it.name), `${where}: ${it.name} steht still im Schritt bei u ${(-it.z).toFixed(1)}`);
    const solid = plan.items.filter((it) => !ground.test(it.name) && it.fp && it.fp.h > 0.1).map((it) => ({ it, b: aabb(it.fp.thin ?? it.fp) }));
    for (const w of plan.walkers) {
      walkers++;
      const side = w.x > (STREET.curbL + STREET.curbR) / 2 ? 1 : -1;
      const d = side > 0 ? w.x - STREET.curbR : STREET.curbL - w.x;
      ok(d > STREET.strip + 0.3 && d < STREET.pave - 0.3, `${where}: ${w.kind} geht nicht auf dem Gehweg (${d.toFixed(2)} m vom Bordstein)`);
      ok(w.a >= 8 && w.b <= plan.len - 8, `${where}: Weg ${w.a.toFixed(1)}…${w.b.toFixed(1)} reicht aus dem Ort (${plan.len} m)`);
      ok(w.b - w.a >= 4, `${where}: Weg nur ${(w.b - w.a).toFixed(1)} m`);
      ok(w.u0 >= w.a && w.u0 <= w.b, `${where}: Startpunkt ${w.u0} nicht auf dem Weg`);
      const R = 0.4 + (w.kind === 'gassi' ? 0.62 : 0);
      for (const { it, b } of solid) {
        if (b[1] < w.x - R || b[0] > w.x + R) continue;
        const u0 = -b[3];
        const u1 = -b[2];
        ok(u1 < w.a - 0.4 || u0 > w.b + 0.4, `${where}: ${it.name} steht auf dem Weg von ${w.kind} (u ${u0.toFixed(1)}…${u1.toFixed(1)}, Weg ${w.a.toFixed(1)}…${w.b.toFixed(1)})`);
      }
      for (const o of plan.walkers) {
        if (o === w || Math.abs(o.x - w.x) > 2.4) continue;
        ok(o.b <= w.a || o.a >= w.b, `${where}: zwei Gehende auf demselben Stück (${w.a.toFixed(1)}…${w.b.toFixed(1)} und ${o.a.toFixed(1)}…${o.b.toFixed(1)})`);
      }
    }
  }
}
ok(walkers > towns, `nur ${walkers} Gehende in ${towns} Orten`);

// --- 3. Bewegung über die Zeit ------------------------------------------------------------------------------------
const plan = city.planTown(places.find((p) => p.name === 'Hanau') ?? places[0], { size: 'gross' });
// Seit Paket B3 („Stylized 3D“) gehen weiche Bodenflecken mit; ihr Netz entsteht in ohneWurf (util.js). Der Bau der
// Gehenden zieht darum so viele Zahlen aus Math.random wie vor B3 (WUERFE, gezählt mit main e86713e an derselben
// Stelle dieses Prüfstands), sonst führe der Verkehr einer Fahrt mit festem Keim anders (PRUEFEN.md, „Zufall“).
// Seit Paket B9b (breitere Einmündungen der Querstraßen mit Stummel) gehen in Hanau andere Gehende: 1208 Würfe, mit
// main 8a1dc5a für genau diese Gehenden ebenso gezählt (vorher 1076 für die alten).
const WUERFE = 1208;
// (die Textur der Flecken legt im Spiel der Tesla beim Laden an, lange vor dem ersten Ort: hier vor dem Zählen)
const { contactShadowTexture } = await import('../src/textures.js');
contactShadowTexture();
const random = Math.random;
let drawn = 0;
Math.random = () => (drawn++, random());
// einmal vor dem Zählen gewürfelt: Die Rüttel-Probe (tools/lib/ruettel.mjs) lässt jeden neu zugewiesenen Würfel beim
// ersten Wurf K Zahlen wegwerfen, die zählten sonst mit (der Würfel hier hat keine Saat, kein Wert hängt an ihm)
Math.random();
drawn = 0;
const g = buildWalkers(city.core, plan.walkers);
Math.random = random;
console.log(`Gehende von Hanau: der Bau zieht ${drawn} Zahlen aus Math.random`);
ok(drawn === WUERFE, `der Bau der Gehenden zieht ${drawn} Zahlen aus Math.random statt ${WUERFE} wie vor Paket B3`);
ok(g && g.userData.walkers.length === plan.walkers.length, 'Gruppe der Gehenden fehlt');
if (g) {
  const ws = g.userData.walkers;
  const pos = g.children[0].geometry.attributes.position;
  const before = pos.array.slice();
  // (Bodenflecken, Paket B3: ihr Netz schon vor dem Gehen, um zu sehen, ob ihre Lage neu hochgeladen wird)
  const fl = g.children.find((c) => c.name === 'Bodenflecken');
  const flStand = fl ? fl.geometry.attributes.position.version : 0;
  g.userData.update(7.3);
  let moved = 0;
  for (let i = 0; i < before.length; i++) if (Math.abs(before[i] - pos.array[i]) > 1e-4) moved++;
  ok(moved > before.length / 4, `nach 7,3 s bewegt sich kaum eine Ecke (${moved} von ${before.length})`);
  ok(pos.updateRanges.length === 1, 'Lage der Ecken wird nicht neu hochgeladen');
  // Bodenflecken (Paket B3): einer unter jedem Gehenden, einer unter seinem Hund, in einem Netz; sie gehen mit
  ok(fl && fl.geometry.index.count === 6 * ws.reduce((n, w) => n + w.fn, 0) && ws.every((w) => w.fn === (w.F.dog ? 2 : 1)) && fl.renderOrder === -1
    && fl.geometry.attributes.normal?.count === fl.geometry.attributes.position.count && fl.material === city.core.fleck,
  'Bodenflecken der Gehenden fehlen, zählen falsch oder haben keine Normalen (eigenes Shader-Programm)');
  if (fl) {
    const fp = fl.geometry.attributes.position.array;
    // Mitte des Flecks j (Ecken j * 4 … j * 4 + 3)
    const mitte = (j) => [0, 2].map((a) => [0, 1, 2, 3].reduce((m, e) => m + fp[(j * 4 + e) * 3 + a] / 4, 0));
    let off = 0;
    let hunde = 0;
    let hundWeg = 0;
    ws.forEach((w, k) => {
      const s = g.userData.stateAt(k, 7.3);
      const [cx, cz] = mitte(w.fo);
      if (Math.abs(cx - w.x) > 1e-4 || Math.abs(cz + s.u) > 1e-4 || Math.abs(fp[w.fo * 12 + 1] - (w.y + FLECK.y)) > 1e-5) off++;
      if (!w.F.dog) return;
      // der Fleck des Hundes liegt unter dem Hund: dessen Platz neben der Figur (Figur-Koordinaten), mit ihr gedreht
      hunde++;
      const [hx, , hz] = w.F.dog;
      const c = Math.cos(s.ry);
      const sn = Math.sin(s.ry);
      const [dx, dz] = mitte(w.fo + 1);
      if (Math.abs(dx - (w.x + hx * c + hz * sn)) > 1e-4 || Math.abs(dz - (-s.u - hx * sn + hz * c)) > 1e-4) hundWeg++;
    });
    ok(off === 0, `${off} von ${ws.length} Bodenflecken nach 7,3 s nicht unter ihrem Gehenden`);
    ok(hunde > 0 && hundWeg === 0, `${hundWeg} von ${hunde} Flecken der Hunde nach 7,3 s nicht unter ihrem Hund`);
    ok(fl.geometry.attributes.position.updateRanges.length === 1 && fl.geometry.attributes.position.version > flStand, 'Lage der Bodenflecken wird nicht neu hochgeladen');
  }
  const box = g.children[0].geometry.boundingBox;
  for (let i = 0; i < pos.array.length; i += 3) {
    if (pos.array[i] < box.min.x - 0.01 || pos.array[i] > box.max.x + 0.01 || pos.array[i + 2] < box.min.z - 0.01 || pos.array[i + 2] > box.max.z + 0.01) {
      ok(false, `Ecke ${i / 3} außerhalb der Hülle der Gehenden`);
      break;
    }
  }
  for (const [k, w] of ws.entries()) {
    let walk = 0;
    let stand = 0;
    let fwd = 0;
    let back = 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (let t = 0; t < w.T * 1.5; t += 0.05) {
      const s = g.userData.stateAt(k, t);
      ok(s.u >= w.a - 1e-6 && s.u <= w.b + 1e-6, `Gehender ${k} (${w.kind}) verlässt seinen Weg: u ${s.u.toFixed(2)}`);
      lo = Math.min(lo, s.u);
      hi = Math.max(hi, s.u);
      if (s.st === 0) walk++;
      if (s.st === 1) stand++;
      if (s.st === 0 && Math.abs(s.ry - Math.PI) < 1e-6) fwd++;
      if (s.st === 0 && Math.abs(s.ry) < 1e-6) back++;
      // Fuß am Boden: In der ersten Hälfte des Doppelschritts gleitet der rechte Fuß um stride/2 zurück, während die
      // Figur ebenso weit vorangeht – gemessen an zwei nahen Zeitpunkten mitten im Gehen
      if (s.st === 0 && s.g > 0.05 && s.g < 0.4) {
        const s2 = g.userData.stateAt(k, t + 0.02);
        if (s2.st === 0 && s2.g > s.g && s2.ry === s.ry) {
          const body = Math.abs(s2.u - s.u);
          const foot = ((s2.g - s.g) * w.stride);
          ok(Math.abs(body - foot) < 1e-3, `Gehender ${k} (${w.kind}): Fuß rutscht (Körper ${body.toFixed(4)} m, Fuß ${foot.toFixed(4)} m)`);
        }
      }
    }
    ok(walk > 0 && stand > 0, `Gehender ${k} (${w.kind}) geht nie oder steht nie (${walk}/${stand})`);
    ok(fwd > 0 && back > 0, `Gehender ${k} (${w.kind}) geht nur in eine Richtung`);
    ok(hi - lo > (w.b - w.a) * 0.95, `Gehender ${k} (${w.kind}) geht seinen Weg nicht ab (${lo.toFixed(1)}…${hi.toFixed(1)} von ${w.a.toFixed(1)}…${w.b.toFixed(1)})`);
    // (seit B11 mit dem Grundkörper 1 : 4,5 und längeren Schritten: Erwachsene gehen bis gut 1,3 m/s wie in echt)
    ok(w.v > 0.45 && w.v < 1.35, `Gehender ${k} (${w.kind}): Tempo ${w.v.toFixed(2)} m/s`);
  }
}

console.log(`${towns} Ortspläne, ${walkers} Gehende`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log('Gehende: alles in Ordnung');
