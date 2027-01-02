// Prüfstand Himmel zuletzt (world/sky.js SKY_ORDER, SKY_STATE; 23.12.2026): node tools/himmel-test.mjs
// Der Himmel kommt nach der deckenden Welt und nur dorthin, wo sie nichts hat. Bis dahin kam er zuerst und leerte mitten im
// Bild die Tiefe, das kostete auf dem Laptop des Eigentümers 0,6 bis 1,4 ms je Bild. Damit das Bild dabei stimmt, muss
// einiges zusammenpassen, und nichts davon fällt beim Lesen einer einzelnen Stelle auf:
// 1. Jedes Teil des Himmels liegt auf der fernen Ebene (z = w), prüft die Tiefe, schreibt keine und leert keine.
// 2. Es zeichnet nur auf freien Bildpunkten der Schablone und belegt sie, die Kuppel als Letzte. Die Umgebungskarte kennt
//    keine Schablone.
// 3. Untereinander kommen die Teile von vorn nach hinten: Wer zuerst kommt, behält den Bildpunkt. Ein kleiner Rasterer
//    vergleicht das rundum mit der echten Tiefe, vor flachem Land und vor den Alpen, aus dem Cockpit und von oben.
// 4. Die Welt hält sich daran, gemessen an der ganzen XXL-Welt ohne Grafik (lib/xxlwelt.mjs) an der Autobahn und im Ort:
//    Alles Deckende kommt vor dem Himmel, prüft und schreibt Tiefe (sonst malte der Himmel darüber). Was mit Versatz nach
//    hinten liegt und an der fernen Ebene klemmen kann, sagt es der Schablone (ground.js BACK). Der Fangboden darf auch
//    auf den Himmel.
// 5. Beide Schattenkarten beginnen mit einem Aufruf, der Tiefe ohne Vergleich schreibt (farshadow.js, 28.12.2026).
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';
import { bildVon, rechner, vorab } from './lib/glsl.mjs';
import { scheinRenderer } from './lib/scheingl.mjs';
import { skyline } from '../src/map/skyline.js';
import { installDebug } from '../src/world/xxl/debug.js';
import { STENCIL_BACK } from '../src/world/xxl/ground.js';
import { Sky } from '../src/world/sky.js';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const RAD = Math.PI / 180;

const W = makeWorld();
// Tauwetter bei Torfhaus. Echter Shader, echte Maserung. Felder an beiden Straßenarten
// bekommen denselben Schnee wie das Bankett, erst nach der Farbe der Feldfrüchte.
{
  const { ground, mats } = W.xxl;
  let menge, weg, bild;
  for (const mat of [ground.mat, mats.field, W.scenery.mats.field]) {
    const { vertexShader, fragmentShader } = THREE.ShaderLib.lambert;
    const sh = { uniforms: {}, vertexShader, fragmentShader };
    mat.onBeforeCompile(sh, {});
    const auftrag = sh.fragmentShader.indexOf('mix(diffuseColor.rgb, cwWeiss, cwSchneeflecken())');
    const farbe = sh.fragmentShader.indexOf(mat === ground.mat ? 'uBoden * diffuseColor.rgb' : '#include <color_fragment>');
    ok(farbe >= 0 && auftrag > farbe, 'Schnee deckt Boden und Feldfrüchte gleichermaßen zu');
    if (mat === ground.mat) {
      menge = rechner(sh.fragmentShader, 'cwSchneeflecken');
      weg = sh.uniforms.uSchneeWeg;
      bild = bildVon(sh.uniforms.uCloudTex.value);
    }
    ok(weg && sh.uniforms.uSchneeWeg === weg, 'Feld und Bankett ziehen gemeinsam am Wagen vorbei');
  }

  const decke = (d, x, z) => menge({ vCwSchnee: d, vCwGerade: [x, 0, z], uCloudTex: bild, uSchneeWeg: weg.value });
  const anteile = [0, 0.29, 0.57, 0.91, 1];
  for (const d of anteile) {
    ok(decke(d, 1, -175) === d, 'In der Ferne nur der mittlere Schneeanteil');
    let weiss = 0, frei = 0, summe = 0, n = 0;
    for (let x = -32; x <= 32; x++) for (let z = -32; z <= 32; z++) {
      const a = decke(d, x, z);
      n++;
      summe += a;
      if (a > 0.95) weiss++;
      if (a < 0.05) frei++;
    }
    ok(Math.abs(summe / n - d) < (d === 0 || d === 1 ? 1e-8 : 0.1), 'Schneeanteil am Boden bei ' + d);
    if (d === 0.29 || d === 0.57) ok(weiss > n / 10 && frei > n / 5, 'Weiße und grüne Flecken bei ' + d);
  }

  // Kachelgrenze nach einem Meter. Auf beiden Seiten ist der Abstand zum
  // Wagen gleich, auch die Glättung. Eine feste Stelle darf nicht mitwandern.
  ground.update(127, 0);
  const vorher = Array.from({ length: 65 }, (_, i) => decke(0.57, i - 32, -1));
  ok(Math.max(...vorher) - Math.min(...vorher) > 0.5, 'Die Stichprobe enthält eine Schneekante');
  ground.update(129, 0);
  ok(vorher.every((a, i) => Math.abs(a - decke(0.57, i - 32, 1)) < 1e-8), 'Flecken haften beim Fahren am Boden');
  ground.update(0, 0);
}

Sky.prototype.updateEnv = () => {};
const sky = new Sky({ getRenderTarget: () => null, setRenderTarget() {}, compile() {}, domElement: { addEventListener() {} } }, W.scene);

// Auch am Horizont schneit es. Fenster und Masten bleiben frei, und die
// laufende Überblendung der Geländeformen verändert die Schneemenge nicht.
{
  const { aHang, color } = sky.detGeo.attributes;
  let dach = 0, baum = 0, fenster = 0, frei = 0;
  for (let i = 0; i < color.count; i++) {
    if (color.getX(i) > 3) fenster++;
    if (aHang.getX(i) === 0) frei++;
    else if (aHang.getZ(i) > 0.9) dach++;
    else baum++;
    ok(aHang.getY(i) === 0 && aHang.getX(i) >= 0 && aHang.getX(i) <= 1, 'Schneedecke der Dörfer');
    if (color.getX(i) > 3) ok(!aHang.getX(i), 'Fenster unterm Schnee');
  }
  ok(dach && baum && fenster && frei > fenster, 'Dächer, Baumkronen, Fenster und schneefreie Wände');
  const vorher = color.array.slice();
  for (const wert of [1, 0.37, 0]) {
    sky.schneedecke(wert);
    ok(sky.hillBlendMat.uniforms.uDecke.value === wert, 'Schneemenge am Horizont');
    ok(color.array.every((x, i) => x === vorher[i]), 'Schnee verändert die Grundfarbe');
  }

  // Bis zum 2.1.2027 standen vor den Dörfern am Horizont auch im Januar runde grüne Bäume, der Wald daneben war kahl. Den echten
  // Vertex-Shader rechnen: Nur die Bäume werden braun, und im Sommer und unter Schnee bleibt alles wie vorher.
  const { position } = sky.detGeo.attributes;
  const main = rechner('vec4 gl_Position;\n' + vorab('#define HILL_BLEND\n' + sky.hillBlendMat.vertexShader), 'main');
  const ecke = (i, kahl, schnee) => {
    const U = {
      uWald: [kahl, 0], uDecke: schnee, uMix: 1, uSonne: [1, 0], cameraPosition: [0, 0, 0], modelMatrix: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]],
      position: [position.getX(i), position.getY(i), position.getZ(i)], color: [color.getX(i), color.getY(i), color.getZ(i)],
      aHaze: 0.1, aHang: [aHang.getX(i), aHang.getY(i), aHang.getZ(i), aHang.getW(i)], aLand: [0, 0, 0, 0], skyBack: () => 0, skyProject: (w) => w,
      aY0: 0, aCol0: [0, 0, 0], aHaze0: 0, aLand0: [0, 0, 0, 0],
    };
    main(U);
    return U.vColor;
  };
  let kahle = 0;
  for (let i = 0; i < color.count; i++) {
    const istBaum = aHang.getX(i) > 0 && aHang.getZ(i) <= 0.9;
    const [sommer, winter, weiss, beides] = [ecke(i, 0, 0), ecke(i, 1, 0), ecke(i, 0, 1), ecke(i, 1, 1)];
    ok(sommer.every((v, k) => Math.abs(v - color.array[3 * i + k]) < 1e-6), 'Ferne Dörfer im Sommer wie gebaut');
    if (!istBaum) ok(winter.every((v, k) => v === sommer[k]) && beides.every((v, k) => v === weiss[k]), 'Haus, Fenster oder Windrad ändert sich mit dem Laub');
    else {
      kahle++;
      ok(sommer[1] > 1.3 * sommer[0] && winter[0] > 1.1 * winter[1] && winter[1] > winter[2], `Baum am fernen Dorf: im Sommer ${sommer.map((v) => v.toFixed(2))}, kahl ${winter.map((v) => v.toFixed(2))}`);
      ok(beides.every((v, k) => v >= 0.48 * weiss[k]), 'Schnee auf dem kahlen Baum am fernen Dorf');
    }
  }
  ok(kahle === baum && kahle > 500, `${kahle} Ecken ferner Bäume`);
}

/** Alles, was die Szene deckend oder durchsichtig zeichnet, mit seinem Platz in der Folge von three.js: [Gruppe, renderOrder]. */
function gezeichnet(wurzel) {
  const out = [];
  const lauf = (o, gruppe) => {
    // (WebGLRenderer.projectObject: die innerste Gruppe zählt, vor allem anderen)
    if (o.isGroup) gruppe = o.renderOrder;
    if ((o.isMesh || o.isLine || o.isPoints) && o.material) for (const m of [o.material].flat()) out.push({ o, m, gruppe, folge: o.renderOrder });
    for (const c of o.children) lauf(c, gruppe);
  };
  lauf(wurzel, 0);
  return out;
}
const name = (t) => `${t.o.name || t.o.parent?.name || t.o.type} (${t.m.name || t.m.type})`;
const himmel = gezeichnet(sky.root);
const teile = { rotoren: sky.rotors, details: null, ketten: null, wolken: sky.cloudMesh, kuppel: sky.dome };
for (const { o } of himmel) {
  if (o.geometry === sky.detGeo) teile.details = o;
  if (o.geometry === sky.ridgeGeo) teile.ketten = o;
}
ok(himmel.length === 5 && Object.values(teile).every(Boolean), `${himmel.length} Teile am Himmel statt 5: ${himmel.map(name).join(', ')} (ein neues Teil hier eintragen)`);

// --- 1. Ferne Ebene, Tiefe ---------------------------------------------------------------------------------------------
for (const t of himmel) {
  const { vertexShader: v, fragmentShader: f } = t.m;
  ok(!t.m.transparent && t.m.depthTest && t.m.depthFunc === THREE.LessEqualDepth && !t.m.depthWrite, `${name(t)}: deckend, mit Tiefenprüfung und ohne Tiefe zu schreiben – transparent ${t.m.transparent}, depthTest ${t.m.depthTest}, depthWrite ${t.m.depthWrite}`);
  ok(!/gl_FragDepth/.test(f), `${name(t)}: schreibt eine eigene Tiefe`);
  // die letzte Zuweisung an gl_Position: über skyProject oder mit .xyww (oder die leere Lage einer ausgeblendeten Wolke)
  const lage = [...v.matchAll(/gl_Position = ([^;]+);/g)].at(-1)?.[1] ?? '';
  ok(/skyProject\(\w+\)$|^\w+\.xyww$/.test(lage.trim()), `${name(t)}: liegt nicht auf der fernen Ebene (gl_Position = ${lage})`);
  if (/skyProject/.test(lage)) {
    const U = { projectionMatrix: [[1.2, 0, 0, 0], [0, 2.1, 0, 0], [0, 0, -1.0001, -1], [0, 0, -0.1, 0]], viewMatrix: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [3, -2, 0, 1]] };
    let p = null;
    try {
      p = rechner(v, 'skyProject')(U, [700, 90, -1650, 1]);
    } catch (e) {
      ok(false, `${name(t)}: ${e.message}`);
    }
    if (p) ok(p[2] === p[3] && Math.abs(p[3] - 1650) < 1e-9, `${name(t)}: skyProject ergibt z ${p[2]} bei w ${p[3]}`);
  }
  // was am Zeichnen hängt, leert nichts
  const leert = [];
  const zeichner = {
    getRenderTarget: () => ({ samples: 4 }),
    getContextAttributes: () => ({}),
    state: { buffers: { depth: { setMask() {} }, stencil: { setMask() {} } } },
    clear: () => leert.push('clear'),
    clearDepth: () => leert.push('clearDepth'),
    clearStencil: () => leert.push('clearStencil'),
  };
  t.o.onBeforeRender(zeichner, W.scene, new THREE.PerspectiveCamera(), t.o.geometry, t.m, null);
  t.o.onAfterRender(zeichner, W.scene, new THREE.PerspectiveCamera(), t.o.geometry, t.m, null);
  ok(!leert.length, `${name(t)}: leert mitten im Bild (${leert.join(', ')}), das ist auf Kachel-Grafikkarten teuer`);
}

// --- 2. Schablone ------------------------------------------------------------------------------------------------------
/** Was nach der Schablone des Materials m bei dem Wert s im Puffer geschieht: null (nichts gezeichnet) oder der neue Wert. */
function schablone(m, s) {
  if (!m.stencilWrite) return s;
  const [a, b] = [m.stencilRef & m.stencilFuncMask, s & m.stencilFuncMask];
  const besteht = { [THREE.AlwaysStencilFunc]: true, [THREE.EqualStencilFunc]: a === b, [THREE.NotEqualStencilFunc]: a !== b }[m.stencilFunc];
  if (besteht === undefined) throw new Error(`Schablone ${m.stencilFunc}`);
  if (!besteht) return null;
  const neu = { [THREE.KeepStencilOp]: s, [THREE.ReplaceStencilOp]: m.stencilRef, [THREE.InvertStencilOp]: ~s & 255 }[m.stencilZPass];
  if (neu === undefined) throw new Error(`Schablone ${m.stencilZPass}`);
  return (s & ~m.stencilWriteMask) | (neu & m.stencilWriteMask & 255);
}
for (const t of himmel) {
  const frei = schablone(t.m, 0);
  ok(frei !== null, `${name(t)}: zeichnet nicht auf freien Bildpunkten`);
  ok(schablone(t.m, STENCIL_BACK) === null, `${name(t)}: malt über den Boden, der an der fernen Ebene klemmt`);
  if (t.o === sky.dome) continue;
  // wer einen Bildpunkt nimmt, belegt ihn für alle nach ihm und lässt die Marke des Bodens stehen
  ok(frei !== 0 && !(frei & STENCIL_BACK), `${name(t)}: belegt seine Bildpunkte nicht (Schablone ${frei})`);
  for (const u of himmel) ok(schablone(u.m, frei) === null, `${name(u)}: malt über ${name(t)}`);
}
{
  // Die Umgebungskarte entsteht in einem Ziel ohne Schablone, mit einer Kopie der Kuppel (buildEnv)
  const kuppel = [];
  sky.envScene?.traverse((o) => o.material?.fragmentShader && kuppel.push(o.material));
  ok(kuppel.length === 1 && !kuppel[0].stencilWrite, `Umgebungskarte: ${kuppel.length} Kuppeln, Schablone ${kuppel.map((m) => m.stencilWrite)}`);
}

// --- 3. Von vorn nach hinten -------------------------------------------------------------------------------------------
{
  const f = ['rotoren', 'details', 'ketten', 'wolken', 'kuppel'].map((k) => teile[k].renderOrder);
  ok(f.every((x, i) => !i || x > f[i - 1]), `Folge am Himmel: Rotoren, Dörfer, Ketten, Wolken, Kuppel = ${f.join(', ')}`);
  const M = sky.cloudMesh.instanceMatrix.array;
  let vor = 0;
  let falsch = 0;
  for (let i = 0; i < sky.cloudMesh.count; i++) {
    const weit = Math.hypot(M[i * 16 + 12], M[i * 16 + 14]);
    if (weit < vor - 1e-3) falsch++;
    vor = weit;
  }
  ok(!falsch && sky.cloudMesh.count > 40, `Wolken: ${falsch} von ${sky.cloudMesh.count} stehen vor einer, die schon gezeichnet ist`);
}
/**
 * Rastert die Netze in ihrer Folge aus dem Auge auf Höhe hoch, eine Runde aus 12 Blicken, und zählt: Bildpunkte mit
 * Dörfern, Türmen und Rotoren (klein) oder Ketten (flaeche), und wie viele davon etwas zeigen, das mehr als tol Meter
 * hinter dem Nächsten liegt.
 */
const BREIT = 640;
const HOCH = 260;
const FERN = BREIT / 2 / Math.tan(15 * RAD);
function rund(netze, hoch, tol) {
  const z = { flaeche: 0, klein: 0, falsch: 0, falschKlein: 0 };
  const P = netze.map((o) => {
    const p = o.geometry.attributes.position;
    const inst = o.isInstancedMesh ? o.count : 1;
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    const w = new Float64Array(inst * p.count * 3);
    for (let k = 0; k < inst; k++) {
      if (o.isInstancedMesh) o.getMatrixAt(k, m);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        if (o.isInstancedMesh) v.applyMatrix4(m);
        v.toArray(w, (k * p.count + i) * 3);
      }
    }
    return { w, n: p.count, inst, I: o.geometry.index.array };
  });
  for (let blick = 0; blick < 12; blick++) {
    const [s, c] = [Math.sin(blick * 30 * RAD), Math.cos(blick * 30 * RAD)];
    const zuerst = new Float64Array(BREIT * HOCH);
    const nah = new Float64Array(BREIT * HOCH).fill(Infinity);
    const was = new Uint8Array(BREIT * HOCH);
    const wasNah = new Uint8Array(BREIT * HOCH);
    P.forEach(({ w, n, inst, I }, art) => {
      // ins Bild: x, y in Bildpunkten, Tiefe
      const B = new Float64Array(w.length);
      for (let i = 0; i < w.length; i += 3) {
        const t = w[i] * s - w[i + 2] * c;
        B[i] = BREIT / 2 + ((w[i] * c + w[i + 2] * s) / t) * FERN;
        B[i + 1] = HOCH - 20 - ((w[i + 1] - hoch) / t) * FERN;
        B[i + 2] = t;
      }
      for (let k = 0; k < inst; k++) {
        for (let d = 0; d < I.length; d += 3) {
          const [a, b, e] = [3 * (k * n + I[d]), 3 * (k * n + I[d + 1]), 3 * (k * n + I[d + 2])];
          if (B[a + 2] < 50 || B[b + 2] < 50 || B[e + 2] < 50) continue;
          // nur Vorderseiten (gegen den Uhrzeigersinn, y zeigt hier nach unten)
          const F = (B[b] - B[a]) * (B[e + 1] - B[a + 1]) - (B[e] - B[a]) * (B[b + 1] - B[a + 1]);
          if (F >= -1e-9) continue;
          const x0 = Math.max(0, Math.ceil(Math.min(B[a], B[b], B[e]) - 0.5));
          const x1 = Math.min(BREIT - 1, Math.floor(Math.max(B[a], B[b], B[e]) - 0.5));
          const y0 = Math.max(0, Math.ceil(Math.min(B[a + 1], B[b + 1], B[e + 1]) - 0.5));
          const y1 = Math.min(HOCH - 1, Math.floor(Math.max(B[a + 1], B[b + 1], B[e + 1]) - 0.5));
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const [px, py] = [x + 0.5, y + 0.5];
              const wa = ((B[b] - px) * (B[e + 1] - py) - (B[e] - px) * (B[b + 1] - py)) / F;
              const wb = ((B[e] - px) * (B[a + 1] - py) - (B[a] - px) * (B[e + 1] - py)) / F;
              const we = 1 - wa - wb;
              if (wa < 0 || wb < 0 || we < 0) continue;
              const t = 1 / (wa / B[a + 2] + wb / B[b + 2] + we / B[e + 2]);
              const i = y * BREIT + x;
              if (!zuerst[i]) {
                zuerst[i] = t;
                was[i] = art + 1;
              }
              if (t < nah[i]) {
                nah[i] = t;
                wasNah[i] = art + 1;
              }
            }
          }
        }
      }
    });
    for (let i = 0; i < zuerst.length; i++) {
      if (!zuerst[i]) continue;
      const klein = was[i] < 3 || wasNah[i] < 3;
      const schlecht = zuerst[i] - nah[i] > tol;
      z.flaeche++;
      if (klein) z.klein++;
      if (schlecht) z.falsch++;
      if (schlecht && klein) z.falschKlein++;
    }
  }
  return z;
}
const ring = (lat, lon) => skyline(lon, -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD, 180);
for (const [wo, r] of [['Hamburg', ring(53.55, 10)], ['Rhön', ring(50.5, 9.95)], ['Garmisch', ring(47.49, 11.1)], ['ohne Horizont', null]]) {
  sky.setSkyline(r, true);
  for (const hoch of [1.3, 14]) {
    const z = rund([teile.rotoren, teile.details, teile.ketten], hoch, 0.5);
    ok(z.flaeche > 1e5 && z.klein > 3000, `${wo}, Auge auf ${hoch} m: nur ${z.flaeche} Bildpunkte Ketten, ${z.klein} Dörfer und Türme (der Rasterer sieht nichts)`);
    ok(z.falschKlein <= 0.004 * z.klein && z.falsch <= 0.0004 * z.flaeche, `${wo}, Auge auf ${hoch} m: ${z.falsch} von ${z.flaeche} Bildpunkten zeigen Ferneres vor Näherem, an Dörfern, Türmen und Windrädern ${z.falschKlein} von ${z.klein}`);
    console.log(`  ${wo}, Auge auf ${hoch} m: ${z.falsch} von ${z.flaeche} Bildpunkten in falscher Folge, an Dörfern und Windrädern ${z.falschKlein} von ${z.klein}`);
  }
}

// --- 4. Die Welt -------------------------------------------------------------------------------------------------------
const gesehen = new Map(); // Material → wo zuerst
const geprueft = { deckend: 0, versatz: 0, fang: 0 };
function pruefeWelt(wo) {
  const [gH, fH] = [0, Math.min(...himmel.map((t) => t.folge))];
  for (const t of himmel) ok(t.gruppe === gH, `${name(t)}: in einer Gruppe mit renderOrder ${t.gruppe}`);
  for (const t of gezeichnet(W.scene)) {
    if (himmel.some((h) => h.o === t.o)) continue;
    if (gesehen.has(t.m) && gesehen.get(t.m) === `${t.gruppe}/${t.folge}`) continue;
    gesehen.set(t.m, `${t.gruppe}/${t.folge}`);
    const m = t.m;
    if (m.transparent) {
      // der Fangboden füllt Löcher im Boden, hinter denen auch der Himmel schon gemalt hat
      if (m.stencilWrite) {
        geprueft.fang++;
        ok(himmel.every((h) => schablone(m, schablone(h.m, 0)) !== null) && schablone(m, STENCIL_BACK) === null, `${wo}, ${name(t)}: füllt die Löcher nicht, in denen schon Himmel steht, oder malt über geklemmten Boden`);
      }
      continue;
    }
    geprueft.deckend++;
    ok(t.gruppe < gH || (t.gruppe === gH && t.folge < fH), `${wo}, ${name(t)}: kommt nach dem Himmel (Gruppe ${t.gruppe}, renderOrder ${t.folge})`);
    // (ohne Farbe ist es nur für die Schattenkarte da)
    ok(!m.colorWrite || (m.depthTest && m.depthWrite), `${wo}, ${name(t)}: deckend ohne Tiefe, der Himmel malt darüber (depthTest ${m.depthTest}, depthWrite ${m.depthWrite}); durchsichtig oder mit Tiefe zeichnen`);
    if (m.polygonOffset && (m.polygonOffsetFactor > 0 || m.polygonOffsetUnits > 0)) {
      geprueft.versatz++;
      const marke = schablone(m, 0);
      ok(marke !== null && himmel.every((h) => schablone(h.m, marke) === null), `${wo}, ${name(t)}: liegt mit Versatz nach hinten und klemmt weit weg an der fernen Ebene, dort malt der Himmel darüber (...BACK aus xxl/ground.js fehlt)`);
    }
  }
}
const M = {};
installDebug(M, W.xxl, () => W.p);
W.start();
W.step(5, 30);
pruefeWelt('Start');
for (const [ziel, wohin, davor] of [['Hanau', 'spot', 200], ['Hanau', 'ab', 0], ['Innsbruck', 'spot', 200]]) {
  M.xxl.target(ziel);
  let da = M.xxl.warpTo(wohin, davor, 3e6);
  for (let i = 0; i < 30 && wohin === 'spot' && G.places[W.xxl.trip.section.place]?.name !== ziel; i++) {
    W.xxl.advance(W.p, 300);
    da = M.xxl.warpTo(wohin, davor, 3e6);
  }
  ok(da && (wohin !== 'spot' || G.places[W.xxl.trip.section.place]?.name === ziel), `${ziel}: Der Wagen kommt dort nicht an`);
  for (let k = 0; k < 3; k++) {
    W.step(60, 14);
    pruefeWelt(`${ziel} (${wohin})`);
  }
}
ok(geprueft.deckend > 60 && geprueft.versatz >= 5 && geprueft.fang >= 1, `Welt: ${geprueft.deckend} deckende Materialien, ${geprueft.versatz} mit Versatz nach hinten, ${geprueft.fang} Fangböden geprüft (zu wenige: der Prüfstand sieht die Welt nicht)`);
console.log(`  Welt: ${geprueft.deckend} deckende Materialien, ${geprueft.versatz} mit Versatz nach hinten, ${geprueft.fang} Fangböden`);

// --- 5. Der Anfang beider Schattenkarten (farshadow.js kartenAnfang) ----------------------------------------------------
// Auf dem Laptop des Eigentümers fehlten in manchen Bildern Stücke der Karten, für ein Bild lag ein Stück Wiese in der Sonne.
// Der erste Aufruf nach dem Löschen muss Tiefe ohne Vergleich schreiben, danach stimmen sie. Der echte WebGLRenderer zeichnet
// hier die ganze Welt auf eine Grafikkarte zum Schein (lib/scheingl.mjs), und die Probe liest mit, was er verlangt.
{
  const { renderer, gl } = scheinRenderer();
  const kamera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 3200);
  const wagen = new THREE.Group();
  sky.sun.castShadow = renderer.shadowMap.enabled = true;
  sky.sun.shadow.mapSize.set(1024, 1024);
  renderer.shadowMap.autoUpdate = false;
  sky.far.setSize(2048);
  const durchgaenge = []; // je Löschen der Tiefe: [Breite des Ziels, je Aufruf „immer“ oder „vergleicht“]
  let vergleich = null;
  let schreibt = true;
  gl.depthFunc = (f) => { vergleich = f; };
  gl.depthMask = (an) => { schreibt = an; };
  gl.clear = (was) => { if (was & gl.DEPTH_BUFFER_BIT) durchgaenge.push([renderer.getRenderTarget()?.width ?? 0, []]); };
  for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) gl[f] = () => durchgaenge.at(-1)?.[1].push(vergleich === gl.ALWAYS && schreibt);
  for (let bild = 0; bild < 2; bild++) {
    durchgaenge.length = 0;
    sky.far.render(renderer, W.scene, wagen);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(W.scene, kamera);
    const [fern, nah, welt] = durchgaenge;
    ok(durchgaenge.length === 3 && fern[0] === 2048 && nah[0] === 1024, `Bild ${bild + 1}: weite Karte, Karte der Sonne, Welt erwartet, gelöscht wurde ${durchgaenge.map((d) => d[0]).join(', ')}`);
    for (const [wer, d] of [['weite Karte', fern], ['Karte der Sonne', nah]]) {
      ok(d[1].length > 5 && d[1][0] === true, `Bild ${bild + 1}, ${wer}: Der erste von ${d[1].length} Aufrufen vergleicht die Tiefe. Auf dem Adreno fehlen dann in manchen Bildern Schatten`);
      ok(d[1].slice(1).every((immer) => !immer), `Bild ${bild + 1}, ${wer}: Ein späterer Aufruf schreibt Tiefe ohne Vergleich, was dahinter liegt, wirft dann den Schatten`);
    }
    ok(welt[1].length > 20 && welt[1].every((immer) => !immer), `Bild ${bild + 1}: Der Anfang der Karten steht auch im Bild der Welt`);
  }
  // (die Karte der Sonne zeichnet nur, was auf Ebene 0 oder auf der des Anfangs liegt)
  W.scene.traverse((o) => ok(!o.isMesh || !o.castShadow || o.layers.mask & 1 || o === sky.far.anfang, `${o.name || o.type} wirft Schatten, liegt aber nicht auf Ebene 0: In der Karte der Sonne fehlt er`));
}

console.log(`himmel-test: ${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
