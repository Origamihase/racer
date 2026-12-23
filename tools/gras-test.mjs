// Prüfstand Gras und Wiesenblumen am Straßenrand („Grafik weiter verbessern“, 22.12.2026, Teil 6).
//   node tools/gras-test.mjs
// Vorher lag die Wiese als glatte Fläche bis an den Asphalt, und die Bäume steckten in ihr wie in einem Brett. Jetzt wachsen
// dort Büschel und Blumen (world/gras.js), geplant nur rund um den Wagen (world/xxl/saum.js). Geprüft ohne Grafikkarte:
//  1. Die Form: Alles steht mit dem Fuß auf dem Boden, und die einfache Form der Ferne sieht aus wie die nahe.
//  2. Farbe und Ferne, gerechnet mit dem Text des Shaders: am Fuß die Farbe der Wiese darunter, ab FERN steht nichts mehr.
//  3. Die Durchgänge: kein Schatten, nichts im Seitenfenster, im Rückspiegel nur die einfache Form, im Hauptbild alles,
//     was zu sehen wäre, wohin die Kamera auch blickt (und kaum mehr).
//  4. In der Welt: Unter jedem Büschel liegt Wiese. An jeder Straße wächst etwas, um die Bäume am Rand auch, im Ort nichts.
//  5. Beim Fahren taucht nichts auf und verschwindet nichts, höchstens ein Beet je Bild, und hinten wird aufgeräumt.
//  6. Sonst bleibt alles, wie es war: keine Zahl aus der Zufallsfolge des Spiels, und wie der Wagen herkam, ist egal.
import { makeWorld, ziele, THREE } from './lib/xxlwelt.mjs';
import { rechner } from './lib/glsl.mjs';

const { NAH, FERN, FORMEN, grasGeo, blumenGeo, grasMaterial } = await import('../src/world/gras.js');
const { Saum, BEET, VOR, HINTER } = await import('../src/world/xxl/saum.js');
const { WIND_TAKT_Z } = await import('../src/world/wind.js');
const { PROP, STRIDE } = await import('../src/world/xxl/forest.js');
const { J } = await import('../src/game/trip.js');
const { SEG } = await import('../src/world/scenery.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const liste = (l, n = 4) => `${l.length}: ${l.slice(0, n).join(' · ')}`;

// --- 1. Die Form --------------------------------------------------------------------------------------------------------
const formen = [['Gras', grasGeo()], ['Blumen', blumenGeo()]];
for (const [name, g] of formen) {
  const [nah, weit, fern] = g.userData.formen;
  ok(nah && weit && !fern, `${name}: Es gibt nicht genau eine nahe und eine einfache Form`);
  const maß = [nah, weit].map((f) => {
    const P = g.attributes.position;
    const e = { x: 0, y: 0, unten: Infinity, fuß: 0, flaeche: 0, n: f.count / 3 };
    const v = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = f.start; i < f.start + f.count; i += 3) {
      for (let k = 0; k < 3; k++) {
        v[k].fromBufferAttribute(P, g.index.getX(i + k));
        e.x = Math.max(e.x, Math.hypot(v[k].x, v[k].z));
        e.y = Math.max(e.y, v[k].y);
        e.unten = Math.min(e.unten, v[k].y);
        if (v[k].y < 1e-4) e.fuß++;
      }
      // so viel ist davon zu sehen, gemittelt über acht Blicke von der Seite
      for (let w = 0; w < 8; w++) {
        const [a, b] = [Math.cos((w * Math.PI) / 8), Math.sin((w * Math.PI) / 8)];
        const q = v.map((p) => p.x * a + p.z * b);
        e.flaeche += Math.abs((q[1] - q[0]) * (v[2].y - v[0].y) - (q[2] - q[0]) * (v[1].y - v[0].y)) / 16;
      }
    }
    return e;
  });
  for (const [k, e] of maß.entries()) ok(Math.abs(e.unten) < 1e-4 && e.fuß >= 6, `${name}, Form ${k}: steht nicht auf dem Boden (unterster Punkt ${e.unten.toFixed(3)} m, ${e.fuß} Ecken am Boden)`);
  const [a, b] = maß;
  ok(Math.abs(a.y - b.y) < a.y * 0.12 && Math.abs(a.x - b.x) < a.x * 0.35, `${name}: Die einfache Form ist anders groß (hoch ${a.y.toFixed(2)} und ${b.y.toFixed(2)} m, breit ${a.x.toFixed(2)} und ${b.x.toFixed(2)} m): Der Wechsel spränge`);
  ok(b.flaeche > a.flaeche * 0.6 && b.flaeche < a.flaeche * 1.5, `${name}: Die einfache Form deckt ${(b.flaeche / a.flaeche).toFixed(2)} mal so viel wie die nahe: Der Wechsel wäre zu sehen`);
  ok(b.n < a.n * 0.4, `${name}: Die einfache Form spart zu wenig (${b.n} statt ${a.n} Dreiecke)`);
  const N = g.attributes.normal;
  let schief = 0;
  for (let i = 0; i < N.count; i++) if (N.getY(i) < 0.999) schief++;
  ok(!schief, `${name}: ${schief} Normalen zeigen nicht nach oben: Der Halm wäre anders beleuchtet als die Wiese`);
}

// --- 2. Farbe und Ferne -------------------------------------------------------------------------------------------------
const W = makeWorld({ traffic: false, gegen: false });
const X = W.xxl;
const material = grasMaterial();
const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
material.onBeforeCompile(shader, null);
const [V, F] = [shader.vertexShader, shader.fragmentShader];
let sicht; // bis hierher (m) ist ein Büschel mehr als ein Strich am Boden
{
  const weg = /float grasWeg = distance\( \( modelMatrix \* instanceMatrix \* vec4\( 0\.0, 0\.0, 0\.0, 1\.0 \) \)\.xz, cameraPosition\.xz \);\s*transformed \*= ([^;]+);/.exec(V);
  ok(weg, 'Der Shader misst nicht mehr, wie weit ein Büschel vom Auge steht');
  const da = rechner(`float k( float grasWeg ) { return ${weg ? weg[1] : '1.0'}; }`, 'k');
  const kurve = Array.from({ length: 120 }, (_, i) => da({ uGrasWeg: shader.uniforms.uGrasWeg.value.toArray() }, i));
  ok(kurve.every((v, i) => (i <= NAH ? v === 1 : i >= FERN ? v === 0 : v <= kurve[i - 1])), `Büschel schrumpfen nicht glatt von ${NAH} bis ${FERN} m auf nichts (${kurve.filter((_, i) => i % 20 === 0).map((v) => v.toFixed(2)).join(' ')})`);

  sicht = kurve.findIndex((v) => v < 0.03);
  ok(FORMEN.bild[1] >= FERN, `Das Hauptbild zeichnet nur bis ${FORMEN.bild[1]} m, bis ${FERN} m wären Büschel zu sehen`);

  // Farbe des Bodens am Fuß: dieselbe Kachel an derselben Stelle wie die Wiese des Spiels
  const boden = X.ground.mesh;
  X.ground.update(1234.5, 0.6);
  const kachel = /vGras = uGroundTint \* textureLod\( uGroundMap, (vec2\(.+\)), 3\.0 \)\.rgb;/.exec(V);
  ok(kachel, 'Der Halm fragt nicht nach der Farbe des Bodens an seinem Fuß');
  const uv = kachel ? rechner(`vec2 k() { return ${kachel[1]}; }`, 'k') : () => [0, 0];
  const { position: P, uv: UV } = boden.geometry.attributes;
  const t = boden.material.map;
  let daneben = 0;
  for (let i = 0; i < P.count; i += 97) {
    if (P.getY(i) < -1) continue; // (die Böschung am Rand der Welt)
    const [u, v] = uv({ cwFuss: [P.getX(i), P.getY(i), P.getZ(i)], uGroundOff: shader.uniforms.uGroundOff.value });
    if (Math.abs(u - (UV.getX(i) * t.repeat.x + t.offset.x)) > 1e-4 || Math.abs(v - (UV.getY(i) * t.repeat.y + t.offset.y)) > 1e-4) daneben++;
  }
  ok(!daneben, `An ${daneben} Stellen nimmt der Halm die Farbe einer anderen Stelle der Wiese`);
  ok(shader.uniforms.uGroundMap?.value === t && shader.uniforms.uGroundTint?.value === boden.material.color, 'Der Halm nimmt nicht Bild und Ton der Wiese (er bliebe hell, wenn sie nass wird)');
  const farbe = /if \( ([^)]+) \) diffuseColor\.rgb \*= vGras;/.exec(F);
  const vomBoden = farbe ? rechner(`float k( float vFest ) { return ${farbe[1]} ? 1.0 : 0.0; }`, 'k') : () => -1;
  ok(farbe && [0, 1, 2, 3].map((k) => vomBoden({}, k)).join() === '1,0,0,1', 'Halme nehmen die Farbe des Bodens nicht, oder Blüten nehmen sie auch');
  ok(/#include <normal_fragment_begin>\s*normal = normalize\( vNormal \);/.test(F), 'Von hinten wäre ein Halm anders beleuchtet als von vorn');
  // unten dunkler als die Wiese, oben heller: So steht das Büschel in ihr, statt als Fleck darauf zu liegen
  const g = formen[0][1];
  const [C, Y] = [g.attributes.color, g.attributes.position];
  const hell = (oben) => { let s = 0, n = 0; for (let i = 0; i < C.count; i++) if (oben ? Y.getY(i) > 0.15 : Y.getY(i) < 1e-4) { s += (C.getX(i) + C.getY(i) + C.getZ(i)) / 3; n++; } return s / n; };
  ok(hell(false) < 0.75 && hell(true) > 1.02, `Das Büschel ist unten ${hell(false).toFixed(2)} und oben ${hell(true).toFixed(2)} mal so hell wie die Wiese`);
}

// --- Die Welt: welche Fläche liegt wo -----------------------------------------------------------------------------------
const wiese = new Set([X.ground.mesh.material]); // Materialien, die dort, wo Gras wächst, die Wiese zeigen
W.start();
const m4 = new THREE.Matrix4();
const p3 = new THREE.Vector3();
const sichtbar = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
W.scene.traverse((o) => {
  for (const m of [].concat(o.material || [])) {
    if (!m.onBeforeCompile || wiese.has(m)) continue;
    const s = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    if (m.isMeshLambertMaterial) m.onBeforeCompile(s, null);
    if (s.uniforms.uGroundMap && !s.uniforms.uWind) wiese.add(m);
  }
});
wiese.add(X.mats.grass);
ok(wiese.size === 3, `${wiese.size} statt 3 Flächen zeigen die Wiese (Boden, Rand der Autobahn, Rand der übrigen Straßen)`);

const schluessel = (rahmen, x, s) => `${rahmen}|${Math.round(x * 20)}|${Math.round(s * 20)}`;
/** Steht das Büschel b auch in der Menge m? (auf 5 cm genau: Die Lagen stehen im Netz als float32 ab einem Bezugspunkt) */
const auch = (m, b) => {
  if (m.has(b[3])) return true;
  for (const i of [-0.05, 0, 0.05]) for (const j of [-0.05, 0, 0.05]) if (m.has(schluessel(b[6], b[5] + i, b[4] + j))) return true;
  return false;
};

/** Alle Büschel, wie sie in der Welt stehen: [x, y, z, Schlüssel, s und x im Rahmen, Rahmen, Netz]. */
function bueschel() {
  W.scene.updateMatrixWorld(true);
  const out = [];
  for (const fv of X.frames.byId.values()) {
    if (!fv.saum) continue;
    for (const m of fv.saum.netze) {
      if (!m) continue;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, m4);
        const s = -(m4.elements[14] + fv.saum.group.position.z);
        const x = m4.elements[12];
        p3.setFromMatrixPosition(m4.premultiply(m.matrixWorld));
        out.push([p3.x, p3.y, p3.z, schluessel(fv.id, x, s), s, x, fv.id, m]);
      }
    }
  }
  return out;
}

const Z = 4;
/** Alle waagrechten Flächen im Umkreis R um (cx, cz), nachzuschlagen von oben: [[Höhe, Material], …], höchste zuerst. */
function flaechen(cx, cz, R) {
  const gitter = new Map();
  W.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || !sichtbar(o)) return;
    const P = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const w = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) p3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(w, i * 3);
    const dr = o.geometry.drawRange;
    const n = Math.min(idx ? idx.count : P.count, dr.start + dr.count);
    for (let t = dr.start; t + 2 < n; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k) * 3);
      const x0 = Math.min(w[a], w[b], w[c]);
      const x1 = Math.max(w[a], w[b], w[c]);
      const z0 = Math.min(w[a + 2], w[b + 2], w[c + 2]);
      const z1 = Math.max(w[a + 2], w[b + 2], w[c + 2]);
      if (x1 < cx - R || x0 > cx + R || z1 < cz - R || z0 > cz + R) continue;
      const f = (w[b] - w[a]) * (w[c + 2] - w[a + 2]) - (w[c] - w[a]) * (w[b + 2] - w[a + 2]);
      if (Math.abs(f) < 1e-6) continue;
      const T = [w[a], w[a + 1], w[a + 2], w[b], w[b + 1], w[b + 2], w[c], w[c + 1], w[c + 2], f, o];
      for (let i = Math.floor(Math.max(x0, cx - R) / Z); i <= Math.floor(Math.min(x1, cx + R) / Z); i++) {
        for (let j = Math.floor(Math.max(z0, cz - R) / Z); j <= Math.floor(Math.min(z1, cz + R) / Z); j++) {
          const k = i * 100003 + j;
          if (!gitter.has(k)) gitter.set(k, []);
          gitter.get(k).push(T);
        }
      }
    }
  });
  return (x, z) => {
    const out = [];
    for (const T of gitter.get(Math.floor(x / Z) * 100003 + Math.floor(z / Z)) || []) {
      const w1 = ((T[3] - x) * (T[8] - z) - (T[6] - x) * (T[5] - z)) / T[9];
      const w2 = ((T[6] - x) * (T[2] - z) - (T[0] - x) * (T[8] - z)) / T[9];
      if (w1 < -1e-6 || w2 < -1e-6 || w1 + w2 > 1 + 1e-6) continue;
      out.push([w1 * T[1] + w2 * T[4] + (1 - w1 - w2) * T[7], T[10]]);
    }
    return out.sort((a, b) => b[0] - a[0]);
  };
}

// Zählen, was das Gras plant (Anfang jedes Beets) und ob es dabei würfelt (Math.random gehört dem Spiel)
let geplant = [];
let wuerfe = 0;
const gebaut = new Map(); // Abschnitt der Szenerie → für welche Autobahn er gebaut ist
const vonGestern = []; // Beete, geplant nach der Szenerie der vorigen Autobahn
const bauen = W.scenery.buildSlot;
W.scenery.buildSlot = function (platz, k) {
  gebaut.set(k, X.view?.frame);
  bauen.call(this, platz, k);
};
for (const n of ['stueck', 'autobahn']) {
  const f = Saum.prototype[n];
  Saum.prototype[n] = function (...a) {
    const beet = f.apply(this, a);
    if (!beet) return beet;
    const s = a.at(-1) * BEET;
    geplant.push(s);
    if (n === 'autobahn' && beet.zahl(0) && gebaut.get(Math.floor(s / SEG)) !== X.view.frame) vonGestern.push(`km ${(p.s / 1000).toFixed(1)}: Beet bei ${s} m`);
    return beet;
  };
}
const update = Saum.prototype.update;
Saum.prototype.update = function (...a) {
  const wurf = Math.random;
  Math.random = () => (wuerfe++, wurf());
  try {
    update.apply(this, a);
  } finally {
    Math.random = wurf;
  }
};

// --- 3. bis 6. Eine Reise -----------------------------------------------------------------------------------------------
const T = X.trip;
const naechstes = ziele(12); // (diese Reise führt an Äckern, Rampen und zwei Autobahnkreuzen vorbei)
T.setTarget(naechstes(), true);
const p = W.p;
/** Ohne Bild m Meter weiter; ist das Ziel erreicht, zum nächsten. */
function weiter(m) {
  X.advance(p, m, 20);
  if (T.visited.length && T.target < 0) T.setTarget(naechstes(), true);
}
/** Bis kurz vor die Stelle, an der der Bezugspunkt der Lagen springt: die Mitte zwischen zwei Takten des Winds. */
function zumSprung() {
  weiter((Math.ceil((p.s + 1400) / WIND_TAKT_Z - 0.5) + 0.5) * WIND_TAKT_Z - 26 - p.s);
}
/** Bis kurz vor die Stelle, an der die nächste Autobahn erscheint (und die vorige verschwindet). */
function zumWechsel() {
  weiter(1000);
  for (let i = 0; i < 40; i++) {
    const c = T.cur.sections.find((q) => q.kind === 'ab' && q.merge && q.s0 - J.show > p.s + 12);
    if (c) return weiter(c.s0 - J.show - 12 - p.s);
    weiter(400);
  }
}
const falsch = []; // Büschel, unter denen keine Wiese liegt
const hoch = []; // … oder die nicht auf ihr stehen
const kahl = []; // Straßen ohne Gras an einer Seite
const imOrt = []; // Gras im Ort
const imAcker = []; // … und in den Äckern an der Autobahn (geplant: scenery.js planFields)
const plaene = new Map();
let amAcker = 0;
const nackt = { baeume: 0, ohne: 0 };
const spaet = []; // Büschel, die an einer neuen Stelle nicht gleich da sind
const auf = []; // Büschel, die in Sichtweite auftauchen …
const ab = []; // … oder verschwinden
const viel = []; // mehr als ein Beet in einem Bild
const lager = []; // hinten nicht aufgeräumt
const krumm = []; // Bezugspunkt mitten im Takt des Winds
const durch = []; // Durchgänge, die das Falsche zeichnen
const seitlich = []; // im Blick zur Seite: gezeichnete und alle Büschel
const arten = new Set();
let gesehen = 0;
let straßen = 0;
const gegenprobe = { n: 0, anders: 0 };

// Ein Zeichner ohne Grafik: merkt sich, was jeder Durchgang vom Gras zeichnet
const bild = { info: { render: { frame: 0 } }, alles: [], renderBufferDirect(cam, sc, geo, mat, o, group) { this.alles.push([o, group]); } };
/** Was die Kamera cam von den Büscheln zeichnet: Schlüssel → Form (0 nah, 1 einfach). */
function zeichne(cam) {
  bild.info.render.frame++;
  cam.updateMatrixWorld(true);
  const out = new Map();
  let doppelt = 0;
  for (const fv of X.frames.byId.values()) {
    if (!fv.saum || !fv.saum.group.visible) continue;
    for (const m of fv.saum.netze) {
      if (!m || !m.count) continue;
      const alle = m.count;
      bild.alles = [];
      m.onBeforeRender(bild, W.scene, cam, m.geometry, m.material, null);
      m.onAfterRender(bild, W.scene, cam, m.geometry, m.material, null);
      ok(m.count === alle, 'Nach dem Durchgang fehlen dem Netz Instanzen');
      for (const [o, group] of bild.alles) {
        const form = m.geometry.userData.formen.findIndex((f) => f && group && f.start === group.start);
        const o0 = o.instanceMatrix.offset / 16;
        for (let i = 0; i < o.count; i++) {
          const key = `${fv.id}|${m.name}|${o0 + i}`;
          if (out.has(key)) doppelt++;
          out.set(key, [form, m, o0 + i]);
        }
      }
    }
  }
  return { out, doppelt };
}
/** Eine Kamera am Wagen, die nach rechts gedreht blickt (Grad: 0 voraus, 180 zurück), hoch Meter über der Straße. */
const kamera = (lod, grad, fov, hoch = 1.3) => {
  const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 3000);
  const w = (grad * Math.PI) / 180;
  c.position.set(p.x, hoch, 0);
  c.lookAt(p.x + Math.sin(w) * 20, 1.2, -Math.cos(w) * 20);
  if (lod) c.userData.rowLod = lod;
  return c;
};
// Hauptbild: Cockpit, Drohne, nach beiden Seiten (Brunnen, Fotos) und zurück: [Grad, Blickwinkel, Höhe]
const BLICKE = [[0, 58, 1.3], [0, 58, 9], [75, 34, 1.7], [-75, 34, 1.7], [180, 40, 3]];
function durchgaenge(wo) {
  const orte = [];
  for (const fv of X.frames.byId.values()) for (const m of fv.saum ? fv.saum.netze : []) for (let i = 0; m && i < m.count; i++) {
    m.getMatrixAt(i, m4);
    orte.push([`${fv.id}|${m.name}|${i}`, new THREE.Vector3().setFromMatrixPosition(m4.premultiply(m.matrixWorld))]);
  }
  const blick = new THREE.Frustum();
  let vorn = 0;
  for (const [grad, fov, h] of BLICKE) {
    const cam = kamera(null, grad, fov, h);
    const { out, doppelt } = zeichne(cam);
    if (doppelt) durch.push(`${wo}: ${doppelt} Büschel im Hauptbild doppelt`);
    if (!grad) vorn = Math.max(vorn, out.size);
    blick.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let fehlt = 0, grob = 0;
    for (const [key, q] of orte) {
      const d = Math.hypot(q.x - cam.position.x, q.z - cam.position.z);
      if (d > FERN || !blick.containsPoint(q)) continue;
      const g = out.get(key);
      if (!g) fehlt++;
      else if (d < FORMEN.bild[0] && g[0] !== 0) grob++;
    }
    if (fehlt || grob) durch.push(`${wo}, Blick ${grad}°: Im Hauptbild fehlen ${fehlt} Büschel, ${grob} nahe zeigen die einfache Form`);
    if (grad && grad !== 180) seitlich.push([out.size, orte.length]);
  }
  for (const lod of ['schatten', 'seite', 'weit']) {
    const n = zeichne(kamera(lod, 0, 58)).out.size;
    if (n) durch.push(`${wo}: Der Durchgang „${lod}“ zeichnet ${n} Büschel`);
  }
  const hinten = [...zeichne(kamera('spiegel', 180, 21)).out.values()];
  if (hinten.some(([form]) => form !== 1)) durch.push(`${wo}: Der Rückspiegel zeichnet die nahe Form`);
  return [vorn, hinten.length];
}

const stand = () => new Map(bueschel().map((b) => [b[3], b]));
/** Einige Bilder im Stand: Eine Straße weit neben der eigenen bekommt höchstens ein Beet je Bild. */
const beete = () => { for (let i = 0; i < 40; i++) X.saum.update(p.s, p.x); };
/** 6. Alle Beete noch einmal geplant: Stehen dort dieselben Büschel? */
function nochmal() {
  beete();
  const vorher = stand();
  X.saum.bahn.clear();
  for (const q of X.pieces.values()) q.saum.clear();
  for (const fv of X.frames.byId.values()) if (fv.saum) fv.saum.sig = '-';
  X.saum.reihe = null;
  beete();
  const nachher = stand();
  for (const [m, n] of [[vorher, nachher], [nachher, vorher]]) for (const b of m.values()) {
    if (b[4] < p.s - HINTER + BEET || b[4] > p.s + FERN) continue;
    gegenprobe.n++;
    if (!auch(n, b)) gegenprobe.anders++;
  }
}
const gezeichnet = [0, 0];
let meiste = 0;
let spruenge = 0;
let wechsel = 0;
for (let halt = 0; halt < 30; halt++) {
  // (gefahren wird, Punkt 5, wo der Bezugspunkt springt und wo die Autobahn wechselt)
  if (halt % 6 === 1) zumSprung();
  else if (halt % 6 === 4) zumWechsel();
  else weiter(1400 + (halt % 7) * 130);
  W.step(3, 30);
  W.step(3, 30);
  const sec = T.section;
  const wo = `km ${(p.s / 1000).toFixed(1)} (${sec.kind})`;
  {
    // Alles ist hier neu. Was in Sichtweite steht, ist trotzdem gleich da
    const gleich = stand();
    beete();
    for (const [key, b] of stand()) if (Math.hypot(b[0] - p.x, b[2]) < sicht && !auch(gleich, b)) spaet.push(`${wo} ${key}`);
  }
  arten.add(sec.profile);
  for (const q of X.pieces.values()) arten.add(q.sec.profile);

  // 4. Was unter den Büscheln liegt
  const R = 70;
  const unter = flaechen(p.x, 0, R + 6);
  const alle = bueschel();
  for (const [x, y, z, key] of alle) {
    if (Math.abs(x - p.x) > R || Math.abs(z) > R) continue;
    gesehen++;
    const f = unter(x, z).find((e) => e[0] < y + 0.05);
    if (f && wiese.has(f[1].material)) {
      if (Math.abs(y - f[0]) > 0.04) hoch.push(`${wo} ${key}: ${(y - f[0]).toFixed(2)} m über der Wiese`);
      continue;
    }
    // (am Rand eines Ackers darf eins stehen, mitten in ihm nicht, und dicht am Fuß eines Pfostens)
    const oben = (a, b) => unter(x + a, z + b).find((e) => e[0] < y + 0.05)?.[1];
    const acker = (o) => o && /^Äcker$/.test(o.name || o.parent?.name);
    if (acker(oben(0, 0)) && [[4, 0], [-4, 0], [0, 4], [0, -4]].some((d) => !acker(oben(...d)))) continue;
    if ([[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].filter((d) => wiese.has(oben(...d)?.material)).length >= 3) continue;
    falsch.push(`${wo} ${key} auf ${f ? f[1].name || f[1].parent?.name || f[1].material.type : 'nichts'}`);
  }

  // In den Äckern an der Autobahn wächst keins, auch nicht am Rand (genau auf der Grenze darf eins stehen: Seine Lage ist
  // eine float32-Zahl, sie stimmt nur auf Bruchteile eines Millimeters)
  const g = 1e-3;
  for (const b of alle) {
    if (b[6] !== X.view?.frame) continue;
    const k = Math.floor(b[4] / SEG);
    if (!plaene.has(k)) plaene.set(k, W.scenery.planFields(k));
    if (plaene.get(k).some((f) => b[5] > f[0] + g && b[5] < f[1] - g && b[4] > f[2] + g && b[4] < f[3] - g)) imAcker.push(`${wo} ${b[3]}`);
    else if (plaene.get(k).length) amAcker++;
  }
  plaene.clear();

  // An jeder Straße, auf der der Wagen fährt, wächst links und rechts etwas; im Ort nicht
  for (const q of X.pieces.values()) {
    if (q.sec.profile === 'stadt') { if (q.saum.size) imOrt.push(`${wo} ${q.key}`); continue; }
    if (!q.saum.size) continue;
    // um die Bäume und Büsche am Rand steht Gras
    const rahmen = alle.filter((b) => b[6] === q.frame && b[7].name === 'XXL-Gras');
    for (let i = 0; i < q.props.length; i += STRIDE) {
      if (q.props[i] !== PROP.conifer && q.props[i] !== PROP.decid) continue;
      const [x, s] = [q.props[i + 1], q.props[i + 3]];
      const side = x < q.rand.asphalt(s, -1) ? -1 : 1;
      if (s < p.s - 20 || s > p.s + 60 || s < q.a + 1 || s > q.b - 1 || Math.abs(x - q.rand.edge(s, side)) > 11) continue;
      nackt.baeume++;
      if (rahmen.filter((b) => Math.hypot(b[5] - x, b[4] - s) < 1.6 * q.props[i + 4]).length < 2) nackt.ohne++;
    }
  }
  {
    const eigen = [...X.pieces.values()].find((q) => q.path === T.cur && q.a <= p.s && q.b > p.s);
    const [kante, platz, rahmen] = eigen
      ? [(q) => eigen.rand.asphalt(p.s, q), (x, s, q) => s > eigen.a && s < eigen.b && !eigen.rand.blocked(x, s, 0.3) && (q < 0 ? x > eigen.rand.limit(s, q) : x < eigen.rand.limit(s, q)), eigen.frame]
      : [(q) => (q < 0 ? -28.5 : 10.5), (x, s) => !W.scenery.keepOut(x, s), X.view?.frame];
    for (const q of sec.profile === 'stadt' || !(eigen || sec.profile === 'ab') ? [] : [-1, 1]) {
      // (nicht auf Brücken und wo eine andere Straße liegt: dort steht auch kein Baum)
      let leer = 0;
      for (let d = 1; d < 12; d += 2) for (let s = p.s - 30; s < p.s + 70; s += 5) if (platz(kante(q) + q * d, s, q)) leer++;
      if (leer < 84) continue; // von 120
      const n = alle.filter((b) => b[6] === rahmen && b[4] > p.s - 30 && b[4] < p.s + 70 && (b[5] - kante(q)) * q > 0 && (b[5] - kante(q)) * q < 12).length;
      straßen++;
      if (n < 60) kahl.push(`${wo} ${q > 0 ? 'rechts' : 'links'} (${n} auf 100 m)`);
    }
  }

  // 3. Die Durchgänge
  if (halt % 3 === 0) durchgaenge(wo).forEach((n, i) => { gezeichnet[i] += n; });

  if (halt % 5 === 0) nochmal();

  // 5. Ein Stück fahren, mit 130 und mit 250 km/h, Bild für Bild
  if (halt % 3 === 1) {
    const v = halt % 2 ? 36 : 69;
    let alt = stand();
    const ref = X.saum.ref;
    const bahn = X.view?.frame;
    for (let i = 0; i < 40; i++) {
      geplant = [];
      W.step(v / 30, v);
      // (ein zweites nur, wenn es schon in Reichweite liegt: ein Stück Straße kam eben erst dazu)
      if (geplant.slice(1).some((s) => s >= p.s + FERN) || geplant.length > 3) viel.push(`${wo}: ${geplant.length} Beete`);
      meiste = Math.max(meiste, geplant.length);
      const neu = stand();
      for (const [key, b] of neu) if (Math.hypot(b[0] - p.x, b[2]) < sicht && !auch(alt, b)) auf.push(`${wo} ${key}, ${Math.hypot(b[0] - p.x, b[2]).toFixed(0)} m vom Wagen`);
      // (eine verlassene Straße verschwindet ganz, hinter einem Waldstück: trip.js curtains)
      const da = new Set([X.view?.frame, ...[...X.pieces.values()].map((q) => q.frame)]);
      for (const [key, b] of alt) if (b[4] > p.s - HINTER + BEET && b[4] < p.s + FERN && da.has(b[6]) && !auch(neu, b)) ab.push(`${wo} ${key}`);
      alt = neu;
      if (Math.abs(X.saum.ref / WIND_TAKT_Z - Math.round(X.saum.ref / WIND_TAKT_Z)) > 1e-9) krumm.push(wo);
      const beete = [...X.pieces.values()].reduce((n, q) => n + [...q.saum.keys()].filter((r) => (r + 1) * BEET < p.s - 900).length, 0);
      if (X.saum.bahn.size > (VOR + HINTER) / BEET + 2 || beete) lager.push(`${wo}: ${X.saum.bahn.size} Beete der Autobahn, ${beete} weit hinten`);
    }
    if (X.view && bahn && X.view.frame !== bahn) {
      wechsel++;
      nochmal();
    }
    if (X.saum.ref !== ref) {
      spruenge++;
      durchgaenge(`${wo}, nach dem Sprung`);
    }
  }
}
ok(gesehen > 20000, `Nur ${gesehen} Büschel angesehen: zu wenig für eine Aussage`);
ok(arten.has('land') && arten.has('ab') && arten.has('stadt') && (arten.has('rampe') || arten.has('verbindung')), `Die Reise kam nicht an allen Arten von Straßen vorbei (${[...arten].join(', ')})`);
ok(!falsch.length, `Büschel, unter denen keine Wiese liegt – ${liste(falsch)}`);
ok(!hoch.length, `Büschel, die nicht auf der Wiese stehen – ${liste(hoch)}`);
ok(straßen > 20 && !kahl.length, `Straßen ohne Gras am Rand (von ${straßen}) – ${liste(kahl)}`);
ok(amAcker > 1000 && !imAcker.length, `Büschel in Äckern (daneben stehen ${amAcker}) – ${liste(imAcker)}`);
ok(!vonGestern.length, `Beete nach der Szenerie der vorigen Autobahn geplant: Gras stünde in den Äckern der neuen – ${liste(vonGestern)}`);
ok(!imOrt.length, `Gras auf den Straßen im Ort – ${liste(imOrt)}`);
ok(nackt.baeume > 100 && nackt.ohne < nackt.baeume * 0.1, `${nackt.ohne} von ${nackt.baeume} Bäumen am Rand stehen ohne Gras um den Fuß`);
ok(!durch.length, `Durchgänge – ${liste(durch)}`);
ok(gezeichnet[0] > 2000 && gezeichnet[1] > 200, `Hauptbild und Rückspiegel zeichnen kaum Gras (${gezeichnet.join(' und ')} Büschel)`);
const summe = (k) => seitlich.reduce((n, e) => n + e[k], 0);
ok(summe(0) < summe(1) * 0.5, `Zur Seite geblickt zeichnet das Hauptbild ${summe(0)} von ${summe(1)} Büscheln, also auch viele, die es nicht zeigt`);
ok(!spaet.length, `Büschel in Sichtweite, die an einer neuen Stelle erst nach und nach kommen – ${liste(spaet)}`);
ok(!auf.length, `Büschel tauchen in Sichtweite auf – ${liste(auf)}`);
ok(!ab.length, `Büschel verschwinden in Sichtweite – ${liste(ab)}`);
ok(!viel.length, `Mehr als ein Beet in einem Bild – ${liste(viel)}`);
ok(!lager.length, `Hinten bleibt Gras liegen – ${liste(lager)}`);
ok(spruenge >= 5 && wechsel >= 2, `Gefahren ist die Reise über ${spruenge} Sprünge des Bezugspunkts und ${wechsel} Wechsel der Autobahn: Was dabei mit den Büscheln geschieht, blieb ungeprüft`);
ok(!krumm.length, `Der Bezugspunkt springt mitten im Takt des Winds: Die Halme zucken – ${liste(krumm)}`);
ok(gegenprobe.n > 3000 && !gegenprobe.anders, `Noch einmal geplant stehen ${gegenprobe.anders} von ${gegenprobe.n} Büscheln anders`);
ok(wuerfe === 0, `Das Gras zieht ${wuerfe} Zahlen aus der Zufallsfolge des Spiels`);

// Geht ein Rahmen in den Vorrat zurück, nimmt der nächste ihn ohne altes Gras; unter der Maske bleibt fremdes verborgen
{
  const mit = () => [...X.frames.byId.values()].filter((v) => v.saum?.netze.some((m) => m?.count));
  for (let i = 0; i < 60 && !mit().length; i++) W.step(20, 30); // (über einen Fluss hinweg)
  ok(mit().length, 'Am Ende der Reise steht nirgends Gras');
  X.setMask(true);
  ok(mit().every((v) => v.saum.group.visible === v.props.group.visible || !v.props), 'Unter der Maske ist Gras zu sehen, wo die Bäume fehlen');
  X.setMask(false);
  ok(mit().every((v) => v.saum.group.visible), 'Nach der Maske bleibt das Gras verborgen');
  const einer = mit()[0];
  X.saum.frei(einer);
  ok(einer.saum.netze.every((m) => !m || m.count === 0), 'Ein zurückgegebener Rahmen behält sein Gras');
  const g = new THREE.Group();
  const muster = X.saum.muster(g);
  ok(muster.netze.every((m) => m?.count === 1) && muster.group.position.y < -10, 'Das Muster fürs Aufwärmen zeigt nicht je ein Büschel und eine Blume: Ihr Programm entstünde erst unterwegs');
}

console.log(`Gras: ${checks} Prüfungen, ${fails} Fehler (${gesehen} Büschel auf ${(p.s / 1000).toFixed(0)} km, ${nackt.baeume} Bäume)`);

process.exit(fails ? 1 : 0);
