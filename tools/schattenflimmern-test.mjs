// Flimmernde Schatten beim Fahren, ohne Grafik geprüft (Testfahrt des Eigentümers vom 23.12.2026: „Bei einer Testfahrt
// sehe ich wieder jede Menge flimmernder Schatten“). Das Raster der Schattenkarten lag da schon fest auf der Welt
// (schattenraster-test). Übrig waren drei Ursachen, zu jeder gehört hier ein Teil:
// 1. Ferne: Ein Bildpunkt fragte die Karte nur an einer Stelle, obwohl er 100 m voraus fast 40 Texel überdeckt. Ob er
//    Schatten traf, fiel in jedem Bild anders aus. Jetzt trifft der Filter (curve.js, cwShadow) die Fläche des Bildpunkts.
// 2. Fahrende Wagen: Ihr Schatten rückt in jedem Bild anders gegen das Raster, seine Kante springt dabei um bis zu
//    einen halben Texel. Der Filter ist so breit, dass man es kaum sieht.
// 3. Striche: Die Pfosten der Leitplanke warfen Schatten, die Planke nicht. Alle 2 m huschte ein dunkler Strich vorbei.
//    In der ganzen Welt darf sich neben der Straße kein schmaler Schatten so dicht wiederholen.
// Den Filter rechnet tools/lib/glsl.mjs aus dem Text des Shaders. Gegenproben: der Filter bis zum 22.12.2026, und Pfosten,
// die wieder Schatten werfen. Im Bild misst dasselbe tools/flimmer-probe.mjs.
//   node tools/schattenflimmern-test.mjs
import { rechner } from './lib/glsl.mjs';
import { neuerHimmel } from './lib/himmel.mjs';
import { makeWorld, ziele, THREE } from './lib/xxlwelt.mjs';

const { sunUniforms, W: WELT } = await import('../src/curve.js');
const { installDebug } = await import('../src/world/xxl/debug.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// --- Der Filter des Spiels und der von vorher ---------------------------------------------------------------------------
const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
const paar = rechner(chunk, 'cwPaar');
const filter = rechner(chunk, 'cwShadow');
const texel = { cwTiefe: (karte, c) => karte(c), cwPaar: (...a) => paar(texel, ...a) };
/** Licht (0 … 1) an der Stelle c der Karte; dx, dy: so weit ist es bis zum Bildpunkt rechts und darüber. */
const NEU = (karte, c, n, dx, dy) => filter(texel, karte, c, [n, n], dx, dy);
const vorher = rechner(/* glsl */ `
float cwShadow( highp sampler2DShadow depthMap, vec3 coord, vec2 size ) {
  vec2 p = coord.xy * size - 0.5;
  vec2 f = fract( p );
  vec2 base = floor( p ) + 0.5;
  vec2 g = 0.25 + 0.5 * f;
  vec2 h = 1.0 - f;
  vec2 a = ( base - h * h / ( 3.0 - 2.0 * f ) ) / size;
  vec2 b = ( base + 1.0 + f * f / ( 1.0 + 2.0 * f ) ) / size;
  float lo = mix( texture( depthMap, vec3( a, coord.z ) ), texture( depthMap, vec3( b.x, a.y, coord.z ) ), g.x );
  float hi = mix( texture( depthMap, vec3( a.x, b.y, coord.z ) ), texture( depthMap, vec3( b, coord.z ) ), g.x );
  return mix( lo, hi, g.y );
}`, 'cwShadow');
const ALT = (karte, c, n) => vorher({ texture: (k, q) => k(q) }, karte, c, [n, n]);

// beide Karten nehmen ihn, mit der Fläche des Bildpunkts, und er hängt an nichts als der Lage in der Karte
ok(chunk.includes('shadow = cwShadow( shadowMap, shadowCoord.xyz, shadowMapSize, shX, shY )') && /shX = dFdx\( shadowCoord\.xyz \)[^]*shY = dFdy\( shadowCoord\.xyz \)/.test(chunk), 'Die feine Karte (sky.js, getShadow) nimmt cwShadow nicht mit der Fläche des Bildpunkts');
{
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  WELT.lambert({}).onBeforeCompile(sh, {});
  ok(/cwFarX = dFdx\( vCwFar \)[^]*cwFarY = dFdy\( vCwFar \)[^]*cwShadow\( uFarMap,[^;]*, cwFarX, cwFarY \)/.test(sh.fragmentShader), 'Die weite Karte (curve.js, SUN_FAR) nimmt cwShadow nicht mit der Fläche des Bildpunkts');
}
{
  // eine feste Folge von Zahlen von −1 bis 1
  let z = 0;
  const wurf = () => ((z = (z + 0.754877666) % 1) - 0.5) * 2;
  let hell = 0;
  let mitte = 0;
  for (let i = 0; i < 500; i++) {
    const weit = 10 ** (wurf() * 2); // 0,01 bis 100 Texel
    const [dx, dy] = [0, 1].map(() => [wurf(), wurf(), wurf()].map((x) => (x * weit) / 2048));
    const c = [0.5 + wurf() / 9, 0.5 + wurf() / 9, 0.5 + wurf() / 9];
    hell = Math.max(hell, Math.abs(NEU(() => 1, c, 2048, dx, dy) - 1), Math.abs(NEU(() => 0, c, 2048, dx, dy)));
    const e = [wurf(), wurf(), wurf()];
    const eben = (q) => q[0] * e[0] + q[1] * e[1] + q[2] * e[2];
    mitte = Math.max(mitte, Math.abs(NEU(eben, c, 2048, dx, dy) - eben(c)));
  }
  ok(hell < 1e-9, `Volle Sonne und voller Schatten kommen nicht heil durch den Filter (${hell})`);
  ok(mitte < 1e-9, `Der Filter liegt nicht um den Punkt, den er beschattet: Schatten rücken (${mitte})`);
}

// Der Boden (y = 0) unter einer der beiden Karten. sonne(x, z): Scheint dort die Sonne? Gibt inKarte (Stelle in der Karte, mit
// der Tiefe) und lies (die Karte: je Texel Sonne oder Schatten an seiner Mitte, dazwischen glatt wie mit LinearFilter).
const N = 2048;
const FOKUS = 540 / Math.tan(Math.PI / 6); // Bildpunkte je Meter in 1 m Abstand: 1080 Zeilen, 60° Blickwinkel
function boden(sky, cam, s, karte, sonne) {
  sky.placeShadow(cam, s, 0);
  sky.far.place(cam, sky.sunDir, sky.farU, sky.farV, sky.farUp, sky.farOff);
  for (const o of [sky.sun, sky.sun.target]) o.updateMatrixWorld(true);
  sky.sun.shadow.updateMatrices(sky.sun);
  const m = (karte === 'weit' ? sunUniforms.uFarM.value : sky.sun.shadow.matrix).elements;
  const det = m[0] * m[9] - m[8] * m[1];
  const merk = new Map();
  const hell = (i, j) => {
    const key = i * N + j;
    if (!merk.has(key)) {
      const a = (i + 0.5) / N - m[12];
      const b = (j + 0.5) / N - m[13];
      merk.set(key, sonne((a * m[9] - b * m[8]) / det, (m[0] * b - m[1] * a) / det) ? 1 : 0);
    }
    return merk.get(key);
  };
  return {
    inKarte: ([x, z]) => [m[0] * x + m[8] * z + m[12], m[1] * x + m[9] * z + m[13], m[2] * x + m[10] * z + m[14]],
    lies: ([u, v]) => {
      const i = Math.floor(u * N - 0.5);
      const j = Math.floor(v * N - 0.5);
      const a = u * N - 0.5 - i;
      const b = v * N - 0.5 - j;
      return (hell(i, j) * (1 - a) + hell(i + 1, j) * a) * (1 - b) + (hell(i, j + 1) * (1 - a) + hell(i + 1, j + 1) * a) * b;
    },
  };
}
/** Was der Filter f am Bodenpunkt p zeigt; rechts, oben: die Bodenpunkte der beiden Bildpunkte daneben. */
const zeigt = (f, { inKarte, lies }, p, rechts, oben) => {
  const c = inKarte(p);
  const [dx, dy] = [rechts, oben].map((q) => inKarte(q).map((x, k) => x - c[k]));
  return f(lies, c, N, dx, dy);
};
const kamera = (hoch, z = 0) => {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  cam.position.set(0, hoch, z);
  cam.updateMatrixWorld(true);
  return cam;
};

// --- 1. Ferne: ein Baum neben der Straße, sein Schatten liegt flach auf der Wiese ----------------------------------------
const SONNE = neuerHimmel().sunDir;
const BAUM = { quer: -14, krone: 2.8, hoch: 5.2, stamm: 0.28 };
/** Liegt der Boden dx, dz neben dem Baum in seinem Schatten? (Krone eine Kugel, Stamm ein Zylinder) */
function imSchatten(dx, dz) {
  const b = dx * SONNE.x - BAUM.hoch * SONNE.y + dz * SONNE.z;
  if (b * b - (dx * dx + BAUM.hoch ** 2 + dz * dz - BAUM.krone ** 2) > 0) return true;
  const flach = Math.hypot(SONNE.x, SONNE.z);
  const t = -(dx * SONNE.x + dz * SONNE.z) / flach;
  return t >= 0 && (t / flach) * SONNE.y <= BAUM.hoch && Math.abs(dz * SONNE.x - dx * SONNE.z) / flach < BAUM.stamm;
}
/**
 * Blick aus auge Metern Höhe auf den Schatten des Baums voraus Meter voraus, drei Bilder einer Fahrt mit 80 km/h: Wie weit
 * liegt der Filter neben dem wahren Anteil des Schattens am Bildpunkt? (Wurzel aus dem mittleren Quadrat, 0 … 1)
 */
function ferne(f, voraus, auge, karte) {
  const sky = neuerHimmel(N);
  const cam = kamera(auge);
  // Bildpunkt (rechts, unter dem Horizont) → Boden
  const p = (px, py) => [(px * auge) / py, (-auge * FOKUS) / py];
  let summe = 0;
  let punkte = 0;
  for (let bild = 0; bild < 3; bild++) {
    const weg = (bild * 80) / 3.6 / 60;
    const bz = -voraus + weg;
    const B = boden(sky, cam, 1000 + weg, karte, (x, z) => !imSchatten(x - BAUM.quer, z - bz));
    const fuss = [BAUM.quer - (SONNE.x / SONNE.y) * BAUM.hoch, bz - (SONNE.z / SONNE.y) * BAUM.hoch];
    const [z0, z1] = [Math.min(bz, fuss[1]) - 4, Math.max(bz, fuss[1]) + 4];
    for (let py = Math.floor((auge * FOKUS) / -z0); py <= (auge * FOKUS) / -z1; py++) {
      const je = (py + 0.5) / auge;
      for (let px = Math.floor((fuss[0] - 4) * je); px <= (BAUM.quer + 4) * je; px++) {
        let wahr = 0;
        for (let k = 0; k < 36; k++) {
          const [x, z] = p(px + ((k % 6) + 0.5) / 6, py + (Math.floor(k / 6) + 0.5) / 6);
          wahr += imSchatten(x - BAUM.quer, z - bz) ? 0 : 1 / 36;
        }
        const ist = zeigt(f, B, p(px + 0.5, py + 0.5), p(px + 1.5, py + 0.5), p(px + 0.5, py - 0.5));
        if (wahr > 0.999 && ist > 0.999) continue;
        summe += (ist - wahr) ** 2;
        punkte++;
      }
    }
  }
  return Math.sqrt(summe / punkte);
}
{
  const GRENZE = 0.12;
  for (const [voraus, auge, karte, was] of [[70, 3.4, 'fein', 'von oben'], [110, 3.4, 'fein', 'von oben'], [70, 1.25, 'fein', 'im Cockpit'], [200, 3.4, 'weit', 'von oben, weite Karte']]) {
    const [neu, alt] = [NEU, ALT].map((f) => ferne(f, voraus, auge, karte));
    console.log(`Baum ${voraus} m voraus, ${was}: Abweichung ${neu.toFixed(3)}, bis zum 22.12.2026 ${alt.toFixed(3)}`);
    ok(neu < GRENZE, `Der Schatten eines Baums ${voraus} m voraus (${was}) weicht um ${neu.toFixed(3)} ab, er zerreißt beim Fahren (Grenze ${GRENZE})`);
    ok(alt > GRENZE * 1.4, `Gegenprobe: Der alte Filter weicht ${voraus} m voraus (${was}) nur um ${alt.toFixed(3)} ab, der Prüfstand misst nichts`);
  }
}

// --- 2. Der Schatten eines fahrenden Wagens -------------------------------------------------------------------------------
/**
 * Der eigene Wagen (ein Kasten, 4,8 × 1,9 m, unten 0,25 und oben 1,4 m hoch) fährt mit 97 km/h, die Kamera 7 m hinter ihm: Wie stark
 * schwankt die Helligkeit auf den Kanten seines Schattens von Bild zu Bild? Gibt die Standardabweichung der unruhigsten
 * Kante zurück (0 … 0,5). kurs: Fahrtrichtung, sie dreht die Sonne und damit die Karte gegen den Wagen.
 */
function wagen(f, kurs) {
  const auge = 3.4;
  const heck = 7;
  const sky = neuerHimmel(N);
  sky.turn(kurs);
  sky.shadowAxes();
  sky.shU.copy(sky.eU);
  sky.shV.copy(sky.eV);
  sky.shadowBox();
  // der Umriss des Schattens: die konvexe Hülle der acht Ecken auf dem Boden
  const { x: sx, y: sy, z: sz } = sky.sunDir;
  const ecken = [];
  for (const x of [-0.95, 0.95]) for (const z of [0, -4.8]) for (const y of [0.25, 1.4]) ecken.push([x - (y * sx) / sy, z - (y * sz) / sy]);
  ecken.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const links = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]) > 0;
  const halb = (liste) => {
    const h = [];
    for (const p of liste) {
      while (h.length > 1 && !links(h.at(-2), h.at(-1), p)) h.pop();
      h.push(p);
    }
    return h.slice(0, -1);
  };
  const umriss = [...halb(ecken), ...halb([...ecken].reverse())];
  const seiten = umriss.map((a, i) => [a, umriss[(i + 1) % umriss.length]]);
  const sonne = (x, z) => !seiten.every(([a, b]) => links(a, b, [x, z]));
  // je Kante fünf Punkte, über 40 Bilder
  const werte = seiten.map(() => [[], [], [], [], []]);
  for (let bild = 0; bild < 40; bild++) {
    const B = boden(sky, kamera(auge, heck), 1000 + (bild * 97) / 3.6 / 60, 'fein', sonne);
    seiten.forEach(([a, b], i) => {
      for (let k = 0; k < 5; k++) {
        const t = 0.2 + 0.15 * k;
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[1] + (b[1] - a[1]) * t;
        const d = heck - z;
        werte[i][k].push(zeigt(f, B, [x, z], [x + d / FOKUS, z], [x, z - d ** 2 / (auge * FOKUS)]));
      }
    });
  }
  const mittel = (l) => l.reduce((x, y) => x + y, 0) / l.length;
  const streuung = (l) => Math.sqrt(mittel(l.map((x) => (x - mittel(l)) ** 2)));
  return Math.max(...werte.map((k) => mittel(k.map(streuung))));
}
{
  const GRENZE = 0.09;
  const [neu, alt] = [NEU, ALT].map((f) => Math.max(...Array.from({ length: 24 }, (_, i) => wagen(f, (i * Math.PI) / 12))));
  console.log(`Schattenkante des eigenen Wagens, unruhigste von 24 Richtungen: schwankt um ${neu.toFixed(3)}, bis zum 22.12.2026 um ${alt.toFixed(3)}`);
  ok(neu < GRENZE, `Die Schattenkante des eigenen Wagens schwankt von Bild zu Bild um ${neu.toFixed(3)}, sie zittert (Grenze ${GRENZE})`);
  ok(alt > GRENZE * 1.4, `Gegenprobe: Mit dem alten Filter schwankt sie nur um ${alt.toFixed(3)}, der Prüfstand misst nichts`);
}

// --- 3. Striche: schmale Schatten, die sich neben der Straße dicht wiederholen -------------------------------------------
const W = makeWorld({ traffic: false, gegen: false });
const sprung = {};
installDebug(sprung, W.xxl, () => W.p);
const QUER = { von: -30, bis: 30, je: 0.25 };
const LAENGS = { von: -90, bis: -10, je: 0.05 };
const sichtbar = (o) => !o || (o.visible && sichtbar(o.parent));
const pfad = (o) => (o && o.type !== 'Scene' ? `${pfad(o.parent)}/${o.name || o.type}` : '');
/**
 * Wirft, was in der Welt Schatten wirft, 10 bis 90 m voraus längs der Sonne auf den Boden und liest ihn auf Linien in Fahrtrichtung
 * ab. Eine Folge von sechs und mehr schmalen Schatten (unter 1 m) in gleichem Abstand unter 8 m huscht als Striche vorbei
 * (120 km/h: über vier je Sekunde). Gibt je Netz zurück, auf wie vielen Linien.
 */
function striche() {
  const nx = Math.round((QUER.bis - QUER.von) / QUER.je);
  const nz = Math.round((LAENGS.bis - LAENGS.von) / LAENGS.je);
  const grund = new Int16Array(nx * nz).fill(-1);
  const netze = [];
  const [kx, kz] = [SONNE.x / SONNE.y, SONNE.z / SONNE.y];
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const m = new THREE.Matrix4();
  const eine = new THREE.Matrix4();
  W.scene.traverse((o) => {
    const P = o.isMesh && o.castShadow && sichtbar(o) && o.geometry.attributes.position;
    if (!P) return;
    const g = o.geometry;
    const form = g.userData.formen?.[0] ?? { start: g.drawRange.start, count: Math.min(g.index ? g.index.count : P.count, g.drawRange.count) };
    netze.push(pfad(o));
    // (rowcull.js zeichnet Reihen, count steht dann auf 0)
    const n = o.isInstancedMesh ? Math.max(o.count, o.userData.rowTotal || 0) : 1;
    for (let i = 0; i < n; i++) {
      m.copy(o.matrixWorld);
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, eine);
        const e = m.multiply(eine).elements;
        if (e[14] < LAENGS.von - 30 || e[14] > LAENGS.bis + 30 || Math.abs(e[12]) > QUER.bis + 30) continue;
      }
      for (let t = form.start; t + 2 < form.start + form.count; t += 3) {
        v.forEach((p, k) => {
          p.fromBufferAttribute(P, g.index ? g.index.getX(t + k) : t + k).applyMatrix4(m);
          p.x -= p.y * kx;
          p.z -= p.y * kz;
        });
        const [z0, z1] = [Math.min(...v.map((p) => p.z)), Math.max(...v.map((p) => p.z))];
        if (z1 < LAENGS.von || z0 > LAENGS.bis) continue;
        const q0 = Math.max(0, Math.ceil((Math.min(...v.map((p) => p.x)) - QUER.von) / QUER.je - 0.5));
        const q1 = Math.min(nx - 1, Math.floor((Math.max(...v.map((p) => p.x)) - QUER.von) / QUER.je - 0.5));
        for (let q = q0; q <= q1; q++) {
          const x = QUER.von + (q + 0.5) * QUER.je;
          let a = Infinity;
          let b = -Infinity;
          v.forEach((p, k) => {
            const r = v[(k + 1) % 3];
            if (p.x <= x === r.x <= x) return;
            const z = p.z + ((r.z - p.z) * (x - p.x)) / (r.x - p.x);
            a = Math.min(a, z);
            b = Math.max(b, z);
          });
          if (b < a) continue;
          const i0 = Math.round((a - LAENGS.von) / LAENGS.je);
          const i1 = Math.max(i0 + 1, Math.round((b - LAENGS.von) / LAENGS.je));
          if (i1 > 0) grund.fill(netze.length - 1, q * nz + Math.max(0, i0), q * nz + Math.min(nz, i1));
        }
      }
    }
  });
  const linien = new Map();
  for (let q = 0; q < nx; q++) {
    // die Schatten auf dieser Linie: { mitte, breit, netz }
    const S = [];
    for (let r = 0; r < nz; r++) {
      const netz = grund[q * nz + r];
      if (netz < 0) continue;
      const r0 = r;
      while (r < nz && grund[q * nz + r] >= 0) r++;
      S.push({ mitte: ((r0 + r) / 2) * LAENGS.je, breit: (r - r0) * LAENGS.je, netz });
    }
    let folge = 1;
    for (let i = 1; i < S.length; i++) {
      const d = S[i].mitte - S[i - 1].mitte;
      const d0 = folge > 1 ? S[i - 1].mitte - S[i - 2].mitte : d;
      folge = S[i].breit < 1 && S[i - 1].breit < 1 && d < 8 ? (Math.abs(d - d0) < 0.2 * d0 + 0.1 ? folge + 1 : 2) : 1;
      if (folge === 6) linien.set(netze[S[i].netz], (linien.get(netze[S[i].netz]) ?? 0) + 1);
    }
  }
  return linien;
}
/** Netze mit Strichen auf mehr als zwei Linien, als Text. */
const huscht = (linien) => [...linien].filter(([, n]) => n > 2).map(([name, n]) => `${name} (${n} Linien)`).join(', ');
{
  // (Orte nicht: Dort fährt man langsam, und ein Zaun darf seine Latten zeigen)
  const HALTE = { ab: 6, land: 5, zub: 3, conn: 3, ramp: 3 };
  const next = ziele(5);
  W.start();
  for (const [art, zahl] of Object.entries(HALTE)) {
    let da = 0;
    for (let i = 0; i < zahl * 4 && da < zahl; i++) {
      if (W.xxl.trip.target < 0 || i % 2) W.xxl.trip.setTarget(next(), true);
      if (!sprung.xxl.warpTo(art, -60, 3e5)) continue;
      for (let k = 0; k < 8; k++) W.step(8, 30);
      if (W.xxl.trip.section.kind !== art) continue;
      da++;
      const wer = huscht(striche());
      ok(!wer, `${art}, s = ${Math.round(W.p.s)}: Neben der Straße wiederholen sich schmale Schatten dicht hintereinander, beim Fahren flimmern sie: ${wer}`);
    }
    ok(da === zahl, `${art}: nur ${da} von ${zahl} Stellen gefunden`);
  }
  // Gegenprobe: Pfosten der Autobahn, die wieder Schatten werfen
  sprung.xxl.warpTo('ab', -60, 3e5);
  for (let k = 0; k < 8; k++) W.step(8, 30);
  W.road.posts.castShadow = true;
  ok(huscht(striche()), 'Gegenprobe: Die Schatten der Pfosten an der Autobahn fallen nicht auf');
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
