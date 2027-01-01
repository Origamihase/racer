// Sparsam zeichnen (src/world/sparsam.js, 22.12.2026): Leere Netze bereitet three.js gar nicht erst vor, und ein Material
// an verschiedenen Arten von Netzen sucht nicht bei jedem Wechsel sein Programm neu. Geprüft am echten WebGLRenderer von
// three.js mit einer Grafikkarte zum Schein (lib/scheingl.mjs): Was three.js je Bild tut, hängt nicht vom Rechner ab.
import * as THREE from 'three';
import { installSparsam, art, leereWarten } from '../src/world/sparsam.js';
import { scheinRenderer } from './lib/scheingl.mjs';

let checks = 0;
let failed = 0;
const ok = (wahr, text) => {
  checks++;
  if (wahr) return;
  failed++;
  console.error('✘ ' + text);
};

// --- Die Netze: jede Art, die im Spiel vorkommt, alle mit demselben Material -------------------------------------------
const dreieck = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  return g;
};
const morph = (mat, ziele) => {
  const g = dreieck();
  const leer = () => Array.from({ length: ziele }, () => new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  g.morphAttributes.position = leer();
  g.morphAttributes.normal = leer();
  g.morphTargetsRelative = true;
  return new THREE.Mesh(g, mat);
};
const NETZE = {
  einfach: (mat) => new THREE.Mesh(dreieck(), mat),
  instanzen: (mat) => new THREE.InstancedMesh(dreieck(), mat, 2),
  'instanzen mit farbe': (mat) => {
    const m = new THREE.InstancedMesh(dreieck(), mat, 2);
    m.setColorAt(0, new THREE.Color(1, 0, 0));
    return m;
  },
  knochen: (mat) => {
    const g = dreieck();
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(12), 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    const m = new THREE.SkinnedMesh(g, mat);
    const b = new THREE.Bone();
    m.add(b);
    m.bind(new THREE.Skeleton([b]));
    return m;
  },
  'zwei morph-ziele': (mat) => morph(mat, 2),
  'drei morph-ziele': (mat) => morph(mat, 3),
  'morph ohne normalen': (mat) => {
    const g = dreieck();
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(new Float32Array(9), 3)];
    return new THREE.Mesh(g, mat);
  },
};

/** Eine Szene mit jeder Art Netz (zweimal, damit die Arten wechseln), Sonne mit Schatten; mats: ein Material je Durchlauf. */
function aufbau(sparsam, mats) {
  const { renderer, gl } = scheinRenderer();
  renderer.shadowMap.enabled = true;
  // was bei three.js ankommt
  const an = { aufrufe: 0, leer: 0 };
  const three = renderer.renderBufferDirect;
  renderer.renderBufferDirect = (c, s, g, m, o, gr) => {
    an.aufrufe++;
    if (o.isInstancedMesh && o.count === 0) an.leer++;
    an.tiefe?.(m, o);
    three(c, s, g, m, o, gr);
  };
  if (sparsam) installSparsam(renderer);
  const szene = new THREE.Scene();
  const sonne = new THREE.DirectionalLight(0xffffff, 1);
  sonne.position.set(0, 0, 10);
  sonne.castShadow = true;
  szene.add(sonne);
  const netze = [];
  for (const mat of mats) {
    for (const [name, bau] of Object.entries(NETZE)) {
      const m = bau(mat);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      szene.add(m);
      netze.push(m);
    }
  }
  const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  kamera.position.z = 5;
  const bild = () => renderer.render(szene, kamera);
  return { renderer, gl, an, szene, netze, kamera, bild };
}

/** Wie oft sucht three.js in fn() ein Programm? Es fragt dabei jedes Mal den Schlüssel des Materials ab. */
function suchen(mats, fn) {
  let n = 0;
  const vorher = THREE.Material.prototype.customProgramCacheKey;
  THREE.Material.prototype.customProgramCacheKey = function () {
    n++;
    return vorher.call(this);
  };
  try {
    fn();
  } finally {
    THREE.Material.prototype.customProgramCacheKey = vorher;
  }
  return n;
}

const stoff = () => new THREE.MeshLambertMaterial({ color: 0x88aa66 });

// --- Programme ----------------------------------------------------------------------------------------------------------
{
  // ohne: So ist three.js von sich aus. Sucht es eines Tages nicht mehr, braucht es sparsam.js dafür nicht mehr
  const mats = [stoff(), stoff()];
  const A = aufbau(false, mats);
  for (let i = 0; i < 3; i++) A.bild();
  const ohne = suchen(mats, A.bild);
  ok(ohne >= 10, `three.js sucht ohne sparsam.js nur ${ohne} Programme je Bild: Der Prüfstand stellt den Fall nicht mehr her`);

  const mats2 = [stoff(), stoff()];
  const B = aufbau(true, mats2);
  B.bild();
  const mit = suchen(mats2, () => {
    for (let i = 0; i < 3; i++) B.bild();
  });
  ok(mit === 0, `Ein stehendes Bild sucht ${mit / 3} Programme neu (ohne sparsam.js ${ohne})`);
  ok(B.renderer.info.programs.length <= A.renderer.info.programs.length, `Mit sparsam.js entstehen ${B.renderer.info.programs.length} Programme statt ${A.renderer.info.programs.length}`);
  ok(new Set(B.renderer.info.programs.map((p) => p.cacheKey)).size === B.renderer.info.programs.length, 'Ein Programm ist doppelt übersetzt');

  // jede Art zeichnet mit dem Programm, das three.js auch allein für sie nähme
  const alle = new Set(A.renderer.info.programs.map((p) => p.cacheKey));
  for (const p of B.renderer.info.programs) ok(alle.has(p.cacheKey), `Ein Programm gibt es ohne sparsam.js nicht: ${p.cacheKey.slice(0, 80)}`);

  // jede Art unterscheidet sich von jeder anderen
  const arten = B.netze.slice(0, Object.keys(NETZE).length).map((m) => art(m, m.geometry));
  ok(new Set(arten).size === arten.length, `Zwei Arten von Netzen gelten als dieselbe: ${arten.join(', ')}`);

  // Änderungen am Material gelten für alle Arten: ein neuer Stand (needsUpdate) sucht je Art genau einmal
  const material = mats2[0];
  material.needsUpdate = true;
  const eins = suchen(mats2, B.bild);
  ok(eins === arten.length, `Nach needsUpdate suchen ${eins} von ${arten.length} Arten ihr Programm neu`);
  ok(suchen(mats2, B.bild) === 0, 'Nach needsUpdate suchen die Arten in jedem Bild weiter');
}

// --- Der Stellvertreter ist das Material ----------------------------------------------------------------------------------
{
  const mat = stoff();
  const C = aufbau(true, [mat]);
  const gesehen = new Map();
  C.an.tiefe = (m, o) => {
    if (!m.isMeshDepthMaterial) gesehen.set(o.name, m);
  };
  C.bild();
  const alle = [...gesehen.values()];
  ok(alle.length === Object.keys(NETZE).length && new Set(alle).size === alle.length, `${new Set(alle).size} Materialien für ${alle.length} Arten von Netzen`);
  ok(alle.includes(mat), 'Keine Art zeichnet mit dem Material selbst');
  ok(new Set(alle.map((m) => m.id)).size === alle.length, 'Zwei Stellvertreter haben dieselbe Nummer: three.js reichte die Werte des zweiten nicht weiter');
  mat.color.setRGB(0.1, 0.2, 0.3);
  mat.opacity = 0.5;
  mat.side = THREE.DoubleSide;
  mat.emissiveIntensity = 3;
  ok(alle.every((m) => m.color.g === 0.2 && m.opacity === 0.5 && m.side === THREE.DoubleSide && m.emissiveIntensity === 3), 'Eine spätere Änderung am Material kommt bei einer Art nicht an');
  gesehen.clear();
  C.bild();
  ok([...gesehen.values()].every((m) => alle.includes(m)), 'Jedes Bild legt neue Stellvertreter an');
}

// --- Freigeben: nichts bleibt liegen ----------------------------------------------------------------------------------------
{
  const bleibt = stoff();
  const geht = new THREE.MeshPhongMaterial({ color: 0x336699 });
  const D = aufbau(true, [bleibt, geht]);
  D.bild();
  const voll = D.renderer.info.programs.length;
  for (const m of D.netze) if (m.material === geht) D.szene.remove(m);
  geht.dispose();
  D.bild();
  const rest = D.renderer.info.programs.length;
  ok(voll - rest === Object.keys(NETZE).length, `Nach dispose() bleiben Programme liegen: ${voll} → ${rest}, frei werden sollten ${Object.keys(NETZE).length}`);
  // und danach geht das Material wieder (three.js erlaubt das)
  for (const m of D.netze) if (m.material === geht) D.szene.add(m);
  D.bild();
  ok(D.renderer.info.programs.length === voll, `Nach der Freigabe wieder benutzt: ${D.renderer.info.programs.length} statt ${voll} Programme`);
}

// --- Leere Netze ------------------------------------------------------------------------------------------------------------
{
  const E = aufbau(true, [stoff()]);
  E.bild();
  E.an.aufrufe = E.an.leer = 0;
  E.bild();
  const alle = E.an.aufrufe;
  const inst = E.netze.filter((m) => m.isInstancedMesh);
  for (const m of inst) m.count = 0;
  let danach = 0;
  inst[0].onAfterRender = () => danach++;
  E.an.aufrufe = 0;
  E.bild();
  ok(E.an.leer === 0, `${E.an.leer} leere Netze kommen bei three.js an`);
  ok(E.an.aufrufe === alle - 2 * inst.length, `Mit ${inst.length} leeren Netzen ${E.an.aufrufe} statt ${alle - 2 * inst.length} Aufrufe (Schatten und Bild)`);
  ok(danach === 1, 'Der Haken nach dem Zeichnen (rowcull.js zeichnet dort die Stücke) läuft bei leeren Netzen nicht');

  // Ein Netz, dessen Zeichenbereich erst der Haken vor dem Zeichnen leert (kit/leben.js: Im Rückspiegel sind nur die
  // Menschen hinter dem Wagen, im Bild nach vorn nur die anderen), kommt in diesem Durchgang nicht an, im nächsten wieder
  for (const m of inst) m.count = 2;
  const einfach = E.netze.find((m) => m.name === 'einfach');
  const zeigt = { bild: true, schatten: true };
  einfach.onBeforeRender = () => einfach.geometry.setDrawRange(0, zeigt.bild ? 3 : 0);
  einfach.onBeforeShadow = () => einfach.geometry.setDrawRange(0, zeigt.schatten ? 3 : 0);
  for (const [bild, schatten] of [[false, true], [true, false], [false, false], [true, true]]) {
    Object.assign(zeigt, { bild, schatten });
    E.an.aufrufe = 0;
    E.bild();
    ok(E.an.aufrufe === alle - !bild - !schatten, `Zeichenbereich im Bild ${bild ? 'voll' : 'leer'}, im Schatten ${schatten ? 'voll' : 'leer'}: ${E.an.aufrufe} statt ${alle - !bild - !schatten} Aufrufe`);
  }

  // Steht ein Netz von Anfang an leer in der Szene, entsteht sein Programm trotzdem schon mit dem ersten Bild
  const F = aufbau(true, [stoff()]);
  for (const m of F.netze) if (m.isInstancedMesh) m.count = 0;
  F.bild();
  const geladen = F.renderer.info.programs.length;
  F.an.leer = 0;
  F.bild();
  ok(F.an.leer === 0, `${F.an.leer} leere Netze kommen in jedem Bild bei three.js an`);
  for (const m of F.netze) if (m.isInstancedMesh) m.count = 2;
  F.bild();
  ok(F.renderer.info.programs.length === geladen, `Füllt sich ein leeres Netz unterwegs, übersetzt die Grafikkarte ${F.renderer.info.programs.length - geladen} Programme mitten in der Fahrt`);

  // … außer solange das Aufwärmen seine Muster zeichnet (main/aufwaermen.js): Dann baute das erste Bild des Titels Programme
  // für Netze, von denen nichts zu sehen ist (1.1.2027, #539)
  const G = aufbau(true, [stoff()]);
  for (const m of G.netze) if (m.isInstancedMesh) m.count = 0;
  leereWarten(true);
  G.an.leer = 0;
  G.bild();
  const wenig = G.renderer.info.programs.length;
  ok(G.an.leer === 0 && wenig < geladen, `Beim Aufwärmen kommen ${G.an.leer} leere Netze an, ${wenig} von ${geladen} Programmen`);
  leereWarten(false);
  G.bild();
  ok(G.renderer.info.programs.length === geladen, `Nach dem Aufwärmen übersetzt ein leeres Netz sein Programm nicht mehr: ${G.renderer.info.programs.length} statt ${geladen}`);
}

// --- Schattenwerfer mit Textur -----------------------------------------------------------------------------------------------
{
  const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  const mit = new THREE.MeshLambertMaterial({ map: tex });
  const loch = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 });
  const T = aufbau(true, [mit, loch]);
  let voll = 0;
  let leer = 0;
  let falsch = 0;
  T.an.tiefe = (m, o) => {
    if (!m.isMeshDepthMaterial) return;
    if (o.material === loch) voll += m.map === tex ? 1 : 0;
    else leer += m.map === null ? 1 : 0;
    if (o.material === loch ? m.map !== tex : m.map !== null) falsch++;
  };
  T.bild();
  ok(voll > 0 && leer > 0 && !falsch, `Schatten: ${falsch} Werfer mit der falschen Textur (ausgestanzt ${voll} mit, sonst ${leer} ohne)`);
}

// --- Zufall -----------------------------------------------------------------------------------------------------------------
{
  const G = aufbau(true, [stoff(), new THREE.MeshStandardMaterial()]);
  const wurf = Math.random;
  let n = 0;
  Math.random = () => {
    n++;
    return wurf();
  };
  try {
    G.bild();
  } finally {
    Math.random = wurf;
  }
  ok(n === 0, `Das erste Bild zieht ${n} Zahlen aus der Zufallsfolge des Spiels: Der Verkehr hinge an der Zahl der Programme`);
}

console.log(`Sparsam zeichnen: ${checks} Prüfungen, ${failed} Fehler`);
process.exit(failed ? 1 : 0);
