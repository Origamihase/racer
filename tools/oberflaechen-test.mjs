// Prüfstand Oberflächen („Grafik weiter verbessern“, Teil 2, 22.12.2026) ohne Grafik: node tools/oberflaechen-test.mjs
//
// Was am Bild der Straße, der Bäume, des Wassers und der Wagen stimmen muss, unabhängig davon, wie schön es ist. Die
// Zahlen kommen aus den fertigen Shadern der echten Materialien (onBeforeCompile gelaufen), aus den echten Texturen und
// Geometrien, nicht aus einer Abschrift:
//   1. Asphalt: keine Flecken aus der Nähe; das feine Korn macht ihn weder heller noch dunkler und hat keine Naht.
//   2. Struktur auf Laub und Wänden: auf keiner Fläche zu Streifen gezogen, egal, wohin sie schaut.
//   3. Fluss: Jede Welle ist ausgelaufen, bevor sie kürzer wird als zwei Bildpunkte (dort bliebe nur Flimmern).
//   4. Bodenschatten: reicht bei jedem Wagen sichtbar über ihn hinaus; der des Tesla liegt flach auf der Straße, auch wenn
//      die Karosserie nickt, wankt und sich hebt; was seinen Schlagschatten schließt, steckt unsichtbar in ihm. Wo die
//      Sonne keinen Schatten wirft (Wolken, Nacht, niedrige Grafikstufe), ist er bei allen kräftiger.
//   5. Kurven sind rund: Zwischen zwei Stützstellen weicht der Rand der Fahrbahn höchstens 5 cm vom Bogen ab.
//   6. Lack: Jedes parkende Auto ist nah und fern überall dort lackiert, wo es seine Farbe trägt, sonst nichts in den Orten.
import { readFileSync } from 'node:fs';
import { THREE, makeWorld } from './lib/xxlwelt.mjs'; // (samt Zeichenflächen mit Bilddaten)
import { rechner } from './lib/glsl.mjs';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const pct = (x) => `${(x * 100).toFixed(1)} %`;

const { sunUniforms, W, weich, weichheit } = await import('../src/curve.js');
const { asphaltBase, ROAD } = await import('../src/textures.js');

/** Der fertige Fragment-Shader eines Materials, so wie der Renderer ihn bekäme. */
function fragment(m) {
  const lib = THREE.ShaderLib[m.isMeshStandardMaterial ? 'physical' : 'lambert'];
  const sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  m.onBeforeCompile(sh, null);
  return sh.fragmentShader;
}

// --- Die Welt mit echten Straßen und Flüssen (für 1., 3. und 5.) -------------------------------------------------------
const welt = makeWorld({ traffic: false, gegen: false });
welt.start();
const materialien = new Set();
welt.scene.traverse((o) => [o.material].flat().forEach((m) => m && materialien.add(m)));

// --- 1. Asphalt --------------------------------------------------------------------------------------------------------
{
  const N = 1024;
  let bild = null;
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k === 'getImageData') return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
      if (k === 'putImageData') return (b) => (bild = b);
      return () => {};
    },
    set: () => true,
  });
  asphaltBase(ctx, N, N);
  // Mittel über Felder von 8 cm: So groß sind die Flecken, die man vor dem Wagen sieht
  const bx = Math.round((0.08 * N) / ROAD.width);
  const by = Math.round((0.08 * N) / ROAD.texLength);
  const flecken = (hell) => {
    const mittel = [];
    for (let y = 0; y + by <= N; y += by) {
      for (let x = 0; x + bx <= N; x += bx) {
        let s = 0;
        for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) s += hell(((y + j) * N + x + i) * 4);
        mittel.push(s / (bx * by));
      }
    }
    const m = mittel.reduce((a, b) => a + b, 0) / mittel.length;
    return Math.sqrt(mittel.reduce((a, b) => a + (b - m) ** 2, 0) / mittel.length) / m;
  };
  const d = bild.data;
  const f = flecken((i) => (d[i] + d[i + 1] + d[i + 2]) / 3);
  console.log(`1. Asphalt: Felder von 8 cm streuen um ${pct(f)}`);
  ok(f < 0.03, `Asphalt: Felder von 8 cm streuen um ${pct(f)} der Helligkeit – vor dem Wagen liegen Flecken`);
  // Gegenprobe: dieselbe Rechnung mit einem Fleckenmuster von 5 % schlägt an
  ok(flecken((i) => 94 * (1 + 0.05 * Math.sign(Math.sin((((i / 4) % N) / N) * ROAD.width * 12)))) > 0.03, 'Asphalt: die Rechnung erkennt Flecken nicht');
}

// --- 2. Struktur auf Laub und Wänden -------------------------------------------------------------------------------------
{
  const q = fragment(weich(W.lambert({ vertexColors: true })));
  // je Seite: zwei Achsen der Lage im Bild der Struktur, dazu die Achse, nach der sie gewichtet wird (so auf Wänden; Laub und
  // Rinde rechnet tools/laub-test.mjs)
  const seiten = [...q.matchAll(/texture2D\( uCloudTex, (cw[UVW]) \) \* cwA\.([xyz])/g)].map((m) => [new RegExp(`vec2 ${m[1]} = cwOrt\\.([xyz]{2})`).exec(q)?.[1] ?? '', m[2]]);
  const hoch = 2 ** [...q.matchAll(/cwA \*= cwA;/g)].length;
  const richtig = seiten.length === 3 && ['x', 'y', 'z'].every((a) => seiten.some(([bild, achse]) => achse === a && !bild.includes(a) && bild[0] !== bild[1]));
  ok(richtig, `Struktur: ${seiten.length} Seiten (${seiten.map((s) => s.join('→')).join(', ')}): Jede Fläche braucht das Bild, das längs ihrer eigenen Achse aufliegt`);
  // So stark ist die Struktur auf einer Fläche mit der Normalen n in die Länge gezogen, gemittelt nach den Gewichten
  const zug = (n) => {
    const w = n.map((v) => Math.abs(v) ** hoch);
    return n.reduce((s, v, i) => s + (w[i] ? w[i] / Math.max(Math.abs(v), 1e-3) : 0), 0) / (w[0] + w[1] + w[2]);
  };
  let schlimm = 0;
  let schraeg = 0;
  for (let i = 0; i < 4000; i++) {
    // (gleichmäßig über die Kugel: goldener Winkel)
    const y = 1 - (2 * (i + 0.5)) / 4000;
    const r = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const n = [r * Math.cos(a), y, r * Math.sin(a)];
    schlimm = Math.max(schlimm, zug(n));
    // Gegenprobe: ein einziges Bild, schräg von oben gelegt (so war es am 21.12.2026)
    schraeg = Math.max(schraeg, 1 / Math.max(Math.abs(n[0] * 0.37 + n[1] * 0.8 + n[2] * 0.47), 1e-3));
  }
  console.log(`2. Struktur: höchstens ${schlimm.toFixed(2)}-fach gezogen (aus einer Richtung aufgelegt: ${schraeg.toFixed(0)}-fach)`);
  ok(schlimm < 1.8, `Struktur: auf manchen Flächen ${schlimm.toFixed(1)}-fach in die Länge gezogen, das gibt Streifen`);
  ok(schraeg > 20, 'Struktur: die Rechnung erkennt eine schräge Lage nicht');
}

// --- 1b. Korn des Asphalts -------------------------------------------------------------------------------------------------
{
  const tex = sunUniforms.uCloudTex.value.image.data; // vier Kanäle: Wolken, Korn, Blätter, Zweige
  let mittel = 0;
  for (let i = 1; i < tex.length; i += 4) mittel += tex[i] / 255;
  mittel /= tex.length / 4;
  let n = 0;
  for (const m of materialien) {
    if (!m.isMeshStandardMaterial) continue;
    const q = fragment(m);
    const k = q.match(/kornUv = vMapUv \* vec2\( ([\d.]+), ([\d.]+) \);\s*float korn = ([\d.]+) \* texture2D\( uCloudTex, kornUv \)\.g \+ ([\d.]+) \* texture2D\( uCloudTex, kornUv\.yx \* ([\d.]+) [^)]*\)\.g - ([\d.]+);\s*diffuseColor\.rgb \*= 1\.0 \+ korn \* mix\( ([\d.]+)/);
    ok(k || !q.includes('kornUv'), 'Korn: Rechnung im Shader nicht erkannt (Muster in tools/oberflaechen-test.mjs anpassen)');
    if (!k) continue;
    n++;
    const [nu, nv, a, b, fein, c, stark] = k.slice(1).map(Number);
    ok([nu, nv, fein].every(Number.isInteger), `Korn ${nu} × ${nv}, darin ${fein}-fach: keine ganze Zahl je Kachel, am Rand der Kachel gibt es eine Naht`);
    const heller = (a * mittel + b * mittel - c) * stark;
    ok(Math.abs(heller) < 0.015, `Korn ${nu} × ${nv}: Es macht den Asphalt im Mittel um ${pct(heller)} ${heller > 0 ? 'heller' : 'dunkler'}`);
  }
  console.log(`1. Korn: ${n} Materialien, Struktur im Mittel ${mittel.toFixed(3)}`);
  ok(n >= 3, `Korn: nur ${n} Straßen damit gefunden (Autobahn, Straßen und ihre Überlappung)`);
}

// --- 3. Fluss ----------------------------------------------------------------------------------------------------------------
{
  const { riverWater } = await import('../src/world/kit/river.js');
  const q = fragment(riverWater(welt.xxl.towns.kit.core));
  const strom = rechner(q, 'ckStrom');
  const wellen = [...q.matchAll(/dot\( q, vec2\( (-? ?[\d.]+), (-? ?[\d.]+) \) \)/g)].map((m) => [m[1], m[2]].map((v) => Number(v.replace(' ', ''))));
  ok(wellen.length === 4, `Fluss: ${wellen.length} Wellen im Shader gefunden (Muster anpassen)`);
  // So stark neigt die Welle [kx, ky] das Wasser, wenn ein Bildpunkt px Meter davon zeigt (aus der ganzen Neigung herausgerechnet)
  const stark = ([kx, ky], px) => {
    let [a, b] = [0, 0];
    const N = 6000;
    for (let i = 0; i < N; i++) {
      const p = [(i * 137.508) % 911, (i * 79.312) % 877];
      const w = strom({}, p, 0, px, 0, 1);
      const neigung = (w[0] * kx + w[1] * ky) / Math.hypot(kx, ky);
      a += neigung * Math.cos(kx * p[0] + ky * p[1]);
      b += neigung * Math.sin(kx * p[0] + ky * p[1]);
    }
    return (2 * Math.hypot(a, b)) / N;
  };
  const lang = wellen.map((k) => (2 * Math.PI) / Math.hypot(...k));
  wellen.forEach((k, i) => {
    const [nah, zehn, zwei] = [0.001, lang[i] / 10, lang[i] / 2].map((px) => stark(k, px));
    ok(zwei < nah * 0.1, `Fluss: Die Welle von ${lang[i].toFixed(1)} m ist nur noch zwei Bildpunkte lang und immer noch zu ${pct(zwei / nah)} da`);
    ok(nah > 0.01 && zehn > nah * 0.9, `Fluss: Die Welle von ${lang[i].toFixed(1)} m fehlt, obwohl sie zehn Bildpunkte lang ist (${pct(zehn / nah)})`);
  });
  console.log(`3. Fluss: Wellen von ${lang.map((l) => l.toFixed(1)).join(', ')} m, jede ausgelaufen, bevor sie kürzer wird als zwei Bildpunkte`);
}

// --- 4. Bodenschatten ----------------------------------------------------------------------------------------------------------
{
  const { buildTesla } = await import('../src/models/tesla.js');
  const { Vehicle, CAR_TYPES, setVehicleGround } = await import('../src/models/vehicles.js');
  const auto = buildTesla();
  const root = auto.root || auto.group;
  root.updateMatrixWorld(true);
  const schatten = root.getObjectByName('Bodenschatten');
  const kern = root.getObjectByName('Schattenkern');
  ok(schatten && kern, 'Tesla: Bodenschatten und Schattenkern gefunden');
  // Umriss des Wagens unter 60 cm Höhe (Karosserie und Räder; die Außenspiegel stehen darüber hinaus), ohne ohne
  const v = new THREE.Vector3();
  const kasten = (o, ohne) => {
    const b = new THREE.Box3();
    o.traverse((n) => {
      if (!n.isMesh || ohne.includes(n)) return;
      const P = n.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) if (v.fromBufferAttribute(P, i).applyMatrix4(n.matrixWorld).y < 0.6) b.expandByPoint(v);
    });
    return b;
  };
  const wagen = kasten(root, [schatten, kern]);
  const ueber = (b, s) => Math.min(b.min.x - s.min.x, s.max.x - b.max.x, b.min.z - s.min.z, s.max.z - b.max.z);
  const flaeche = (o) => {
    o.geometry.computeBoundingBox();
    return new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
  };
  const rand = ueber(wagen, flaeche(schatten));
  ok(rand > 0.35, `Tesla: Der Bodenschatten reicht nur ${(rand * 100).toFixed(0)} cm über den Wagen hinaus, dort ist er schon weg – der Wagen schwebt`);
  const k = flaeche(kern);
  ok(k.min.x > wagen.min.x + 0.05 && k.max.x < wagen.max.x - 0.05 && k.min.z > wagen.min.z + 0.05 && k.max.z < wagen.max.z - 0.05 && k.min.y > 0.2 && k.max.y < 0.7, 'Tesla: Der Schattenkern ragt aus der Karosserie');
  ok(!kern.material.colorWrite && !kern.material.depthWrite, 'Tesla: Der Schattenkern ist zu sehen');
  // Lage auf der Straße: Die Wurzel nickt (x) und wankt (z), dreht mit dem Kurs (y) und hebt sich (main.js)
  let hoehe = [Infinity, -Infinity];
  const ecke = new THREE.Vector3();
  for (const pitch of [-0.05, 0, 0.05]) {
    for (const roll of [-0.05, 0, 0.05]) {
      for (const heave of [-0.03, 0, 0.05]) {
        for (const yaw of [0, 0.4]) {
          root.rotation.set(pitch, -yaw, roll, 'YXZ');
          root.position.set(1, heave, 2);
          auto.setChassis(pitch, roll, heave);
          root.updateMatrixWorld(true);
          const P = schatten.geometry.attributes.position;
          for (let i = 0; i < P.count; i++) {
            ecke.fromBufferAttribute(P, i).applyMatrix4(schatten.matrixWorld);
            hoehe = [Math.min(hoehe[0], ecke.y), Math.max(hoehe[1], ecke.y)];
          }
        }
      }
    }
  }
  ok(hoehe[0] > 0.012 && hoehe[1] < 0.03, `Tesla: Der Bodenschatten liegt ${(hoehe[0] * 100).toFixed(1)} bis ${(hoehe[1] * 100).toFixed(1)} cm über der Straße, wenn die Karosserie nickt und wankt`);
  // der Verkehr
  const raender = [];
  let verkehr = null;
  for (const kind of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
    const w = new Vehicle(kind, { plate: 'FD-BR 1', company: 0 });
    verkehr = w.ground.material;
    w.group.updateMatrixWorld(true);
    const r = ueber(kasten(w.group, [w.ground, ...(w.fern || [])]), flaeche(w.ground));
    raender.push(r);
    ok(r > 0.3, `Verkehr, ${kind}: Der Bodenschatten reicht nur ${(r * 100).toFixed(0)} cm über das Fahrzeug hinaus – es schwebt`);
  }
  // Wie kräftig er ist, rechnet main.js jedes Bild aus: hier mit der Zeile von dort und allem, was die Sonne schluckt
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const rechnung = /const schattenlos = (.+);/.exec(main)?.[1];
  ok(rechnung && main.includes('tesla.setGroundShade(schattenlos);') && main.includes('setVehicleGround(schattenlos);'), 'main.js: Die Stärke der Bodenschatten (schattenlos) nicht gefunden');
  const kraft = (wolken, nacht, shadows = true) => {
    const s = new Function('quality', 'cloud', 'phase', `return ${rechnung ?? 0};`)({ shadows }, wolken, { nacht });
    auto.setGroundShade(s);
    setVehicleGround(s);
    return [schatten.material.opacity, verkehr.opacity];
  };
  const sonne = kraft(0, 0);
  const allein = { Wolken: kraft(1, 0), Nacht: kraft(0, 1), 'niedrige Grafikstufe': kraft(0, 0, false) };
  for (const [wann, k] of Object.entries(allein)) ok(k.every((x, i) => x > sonne[i] + 0.2 && x < 0.9), `Bodenschatten: ${wann}, die Sonne wirft keinen Schatten, und die Autos schweben (Tesla ${k[0].toFixed(2)}, Verkehr ${k[1].toFixed(2)}, bei Sonne ${sonne.map((x) => x.toFixed(2)).join(' und ')})`);
  kraft(0, 0);
  console.log(`4. Bodenschatten: Tesla ${(rand * 100).toFixed(0)} cm Rand, ${(hoehe[0] * 100).toFixed(1)} bis ${(hoehe[1] * 100).toFixed(1)} cm über der Straße; Verkehr mindestens ${(Math.min(...raender) * 100).toFixed(0)} cm (${raender.length} Arten); ohne Sonne ${allein.Nacht.map((x) => x.toFixed(2)).join(' und ')} statt ${sonne.map((x) => x.toFixed(2)).join(' und ')}`);
}

// --- 5. Kurven sind rund -------------------------------------------------------------------------------------------------------
{
  const { KINDS } = await import('../src/game/course.js');
  const X = welt.xxl;
  const grob = new Map(); // Art → größter Abstand zweier Stützstellen (m)
  const lies = () => {
    for (const p of X.pieces.values()) {
      if (!KINDS[p.sec.kind]?.kmax) continue;
      p.group.traverse((o) => {
        if (!o.isMesh || (o.material !== X.mats.asphalt && o.material !== X.mats.asphaltUnder)) return;
        const P = o.geometry.attributes.position;
        const I = o.geometry.index;
        // die längste Kante längs der Straße, je Dreieck gelesen (die Reihen selbst kennt die Geometrie nicht)
        for (let i = 0; i < I.count; i += 3) {
          const z = [0, 1, 2].map((q) => P.getZ(I.getX(i + q)));
          const L = Math.max(...z) - Math.min(...z);
          if (L > (grob.get(p.sec.kind) || 0)) grob.set(p.sec.kind, L);
        }
      });
    }
  };
  lies();
  for (let i = 0; i < 40 && grob.size < 4; i++) {
    X.advance(welt.p, 4000, 40);
    lies();
  }
  const bogen = (L, kind) => (L * L * KINDS[kind].kmax) / 8;
  for (const [kind, L] of grob) ok(bogen(L, kind) <= 0.05, `Straße „${kind}“: alle ${L.toFixed(1)} m eine Stützstelle, in ihrer engsten Kurve (${(1 / KINDS[kind].kmax).toFixed(0)} m) liegt der Rand ${(bogen(L, kind) * 100).toFixed(0)} cm neben dem Bogen – man sieht Ecken`);
  ok(['land', 'zub'].every((k) => grob.has(k)), `Straßen: nur ${[...grob.keys()].join(', ')} gesehen, Landstraße und Zubringer fehlen`);
  console.log(`5. Kurven: ${[...grob].map(([k, L]) => `${k} ${(bogen(L, k) * 100).toFixed(1)} cm (alle ${L.toFixed(1)} m)`).join(', ')}`);
}

// --- 6. Lack -----------------------------------------------------------------------------------------------------------
{
  const kits = Object.values(welt.xxl.towns.kit).filter((k) => k && typeof k.list === 'function');
  const lackiert = (part) => {
    const f = part?.attributes.cwForm;
    let n = 0;
    for (let i = 0; f && i < f.count; i++) if (weichheit(f.getX(i)) < 0) n++;
    return [n, f?.count ?? 0];
  };
  const arten = new Map(); // je Art ein Baustein, von den Autos alle
  let autos = 0;
  for (const kit of kits) for (const name of kit.list()) {
    const { kind } = kit.info(name);
    if (kind !== 'car' && arten.has(kind)) continue;
    arten.set(kind, name);
    if (kind === 'car') autos++;
    for (const fern of kind === 'car' ? [false, true] : [false]) {
      const g = kit.geo(name, fern);
      if (!g) continue;
      for (const teil of ['tint', 'fixed', 'roof']) {
        const [n, alle] = lackiert(g[teil]);
        const soll = kind === 'car' && teil === 'tint' ? alle : 0;
        ok(n === soll && (soll || kind !== 'car' || teil !== 'tint'), `${name}${fern ? ' fern' : ''} (${kind}), ${teil}: ${n} von ${alle} Ecken lackiert statt ${soll}`);
      }
    }
  }
  ok(autos >= 4 && arten.size > 20, `nur ${autos} Autos und ${arten.size} Arten von Bausteinen gesehen`);
  console.log(`6. Lack: ${autos} parkende Autos nah und fern, ${arten.size - 1} andere Arten von Bausteinen ohne`);
}

console.log(fails ? `\noberflaechen-test: ${fails} Fehler (${checks} Prüfungen)` : `\noberflaechen-test: alles in Ordnung (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
