// Die SkylineTV-LIVE-Stadt in Bewegung: die Hochbahn, die mit dem Wagen durch die Stadt fährt, und Mini Adam im echten
// Maßstab 1:87 als Modellbauer hinter den Häusern (Lageplan und Quellen: modellstadt-plan.js), dazu die Schrift aller
// Tafeln als ein einziges Netz. city.js buildTown ruft modellstadtLeben auf, wenn der Plan eine Modellstadt ist.
// Alles entsteht in ohneWurf (util.js): Die Zufallsfolge des Spiels bleibt, wie sie ohne die Aufwertung wäre.
import * as THREE from 'three';
import { compose, fleckNormalen, PAL } from './citycore.js';
import { CURVE_FUSS, CURVE_KOERPER, sunUniforms } from '../../curve.js';
import { buildMiniAdam } from '../../models/miniAdam.js';
import { inHuelle, ohneWurf } from '../../util.js';
import { FAR_LAYER } from '../farshadow.js';
import { BAHN, RIESE, bahnWeg } from './modellstadt-plan.js';
import { armVorrat, feineArme } from './modellstadt-arm.js';
import { schildSchrift } from './modellstadt-bauten.js';
import { SEE } from './modellstadt-szenen.js';
import { FARM_LEBEN } from './modellstadt-serverfarm.js';
import { schriftMaterial, schriftAspekt, schriftUV } from './modellstadt-schrift.js';
import { EICHHORN, tierNetz } from './tiere.js';

const WAGEN = [
  { name: 'msZugKopf', l: 12 }, { name: 'msZugWagen', l: 12 }, { name: 'msZugWagen', l: 12 },
  { name: 'msZugFlach', l: 10, papp: true }, { name: 'msZugSchluss', l: 12, rueck: true },
];
const LUFT = 0.7; // zwischen zwei Wagen
const ZUGLAENGE = WAGEN.reduce((a, w) => a + w.l + LUFT, -LUFT);
// Fahrplan der Hochbahn: ab: so viele Sekunden vor dem Ort ist der Wagen, wenn der Zug losfährt, mindestens aber abM Meter;
// vor: so weit vor dem Wagen fährt seine Spitze, spiel: um so viel gewinnt und verliert er dabei; v0, v1: langsamste und
// schnellste Fahrt (m/s), einem noch schnelleren Wagen fährt er mit so viel mehr davon wie eile; reise: solange der Wagen
// steht, vor dem Ort und hinter ihm (dort treibt ihn ein schneller Wagen); rast: Pause im Schattenbahnhof (s)
const FAHRPLAN = { ab: 5.8, abM: 80, vor: 46, spiel: 8, v0: 7, v1: 31, eile: 5, reise: 13, rast: 7 };

/**
 * Netz aus den Schriftfeldern gesetzter Stücke: teile = [{ schrift: [{ key, x, y, z, ry, w, h?, r? }], x, y, z, ry }] in
 * den Koordinaten des Elternobjekts. r: Das Feld liegt nicht flach, sondern um einen Zylinder vom Halbmesser r, dessen
 * Achse durch (x, z) geht (Etikett). null, wenn es nichts zu schreiben gibt.
 */
export function schriftNetz(core, teile) {
  const P = [];
  const N = [];
  const U = [];
  const A = [];
  const I = [];
  for (const it of teile) {
    const c = Math.cos(it.ry || 0);
    const s = Math.sin(it.ry || 0);
    for (const f of it.schrift) {
      const w = f.w / 2;
      const h = (f.h ?? f.w / schriftAspekt(f.key)) / 2;
      const [u0, v0, u1, v1] = schriftUV(f.key);
      // kleine Stücke sinken und schrumpfen als Ganzes um ihren Fuß (curve.js KOERPER), ihre Schrift mit ihnen
      const starr = Math.hypot(f.x, f.z) + w <= CURVE_KOERPER;
      const spalten = f.r ? 10 : 1;
      for (let i = 0; i <= spalten; i++) {
        const q = (i / spalten) * 2 - 1;
        const a = (f.ry || 0) + (f.r ? (q * w) / f.r : 0);
        const [fs, fc] = [Math.sin(a), Math.cos(a)];
        const x = f.x + (f.r ? fs * f.r : fc * q * w);
        const z = f.z + (f.r ? fc * f.r : -fs * q * w);
        const n = P.length / 3;
        for (const [r, v] of [[-1, v0], [1, v1]]) {
          P.push(it.x + x * c + z * s, it.y + f.y + r * h, it.z - x * s + z * c);
          N.push(fs * c + fc * s, 0, -fs * s + fc * c);
          U.push(u0 + ((q + 1) / 2) * (u1 - u0), v);
          A.push(starr ? CURVE_FUSS + it.x : 0, starr ? it.z : 0);
        }
        if (i) I.push(n - 2, n, n + 1, n - 2, n + 1, n - 1);
      }
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('cwFussA', new THREE.Float32BufferAttribute(A, 2));
  g.setIndex(I);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  g.userData.merged = true;
  const m = new THREE.Mesh(g, schriftMaterial(core));
  m.name = 'Beschriftung';
  m.receiveShadow = true;
  return m;
}

/** Die Hochbahn: eine Gruppe mit ihren Wagen, userData.update(t, carU) fährt sie. geo(name): Baustein, info: seine Angaben. */
function hochbahn(core, len, { geo, info }, padBounds) {
  const zug = new THREE.Group();
  zug.name = 'Hochbahn';
  const weg = bahnWeg(len);
  const wagen = WAGEN.map((w) => {
    const teile = [{ g: geo(w.name) }];
    if (w.papp) for (const [x, ry] of [[-3.1, 0.2], [0, -0.15], [3.1, 0.1]]) teile.push({ g: geo('papphaufen'), x, y: 1.16, z: 0, ry, s: 1.25 });
    const g = compose(core, teile);
    const schrift = info(w.name).schrift;
    const text = schrift && schriftNetz(core, [{ schrift, x: 0, y: 0, z: 0, ry: 0 }]);
    if (text) g.add(text);
    g.name = w.name;
    padBounds(g);
    zug.add(g);
    return { ...w, g };
  });
  let s = -LUFT; // Spitze des Zugs auf dem Weg
  let v = 0;
  let rast = 0;
  let vor = null;
  let vorU = -Infinity; // wo der Wagen eben war und wie schnell er fährt (m/s, geglättet)
  let tempo = 0;
  const stelle = () => {
    let q = s;
    for (const w of wagen) {
      const m = q - w.l / 2;
      const p = weg.at(m + w.l * 0.32);
      const h = weg.at(m - w.l * 0.32);
      w.g.position.set((p.x + h.x) / 2, BAHN.y, -(p.u + h.u) / 2);
      w.g.rotation.y = Math.atan2(p.u - h.u, p.x - h.x) + (w.rueck ? Math.PI : 0);
      // im Berg ist nichts zu sehen (und dort stehen die Regale des Schattenbahnhofs)
      w.g.visible = w.g.position.x < BAHN.tunnel + 11;
      q -= w.l + LUFT;
    }
  };
  zug.userData.update = (t, carU) => {
    const dt = vor === null ? 0 : Math.min(0.1, Math.max(0, t - vor));
    const u = carU ?? -Infinity;
    if (dt > 0 && Number.isFinite(u - vorU)) tempo += (Math.min(60, Math.max(0, (u - vorU) / (t - vor))) - tempo) * Math.min(1, 3 * dt);
    vor = t;
    vorU = u;
    if (s <= 0 && v === 0) {
      // wartet im ersten Schattenbahnhof, die Nase im Tunnelmund, bis der Wagen kommt
      rast -= dt;
      if (rast > 0 || u < -Math.max(FAHRPLAN.abM, FAHRPLAN.ab * tempo) || u > len - 60) return stelle();
      v = 6;
    }
    // die Stelle des Wegs neben dem Wagen: im Ort läuft die lange Gerade neben der Straße her
    const neben = weg.teile.gerade + (u - BAHN.u - BAHN.r);
    const soll = neben + FAHRPLAN.vor + FAHRPLAN.spiel * Math.sin(t * 0.23);
    const mit = u > BAHN.u && u < len - 40 && tempo > 3;
    const ziel = mit ? Math.min(Math.max(FAHRPLAN.v1, tempo + FAHRPLAN.eile), Math.max(FAHRPLAN.v0, tempo + (soll - s) * 0.45)) : Math.max(FAHRPLAN.reise, tempo);
    v += Math.max(-4 * dt, Math.min(3 * dt, ziel - v));
    s += v * dt;
    if (s - ZUGLAENGE > weg.len + 12) {
      s = -LUFT;
      v = 0;
      rast = FAHRPLAN.rast;
    }
    stelle();
  };
  /** Prüfstand: Spitze des Zugs auf Meter x des Wegs stellen. */
  zug.userData.stelleAuf = (x) => {
    s = x;
    v = FAHRPLAN.reise;
    stelle();
  };
  zug.userData.stand = () => ({ s, v });
  stelle();
  return zug;
}

/**
 * Sein Schatten auf der Wiese: Kugeln in den Maßen seiner Teile, nur für die weite Schattenkarte (farshadow.js). Seine
 * eigenen Netze kosteten dort in jedem Bild noch einmal so viel, wie ihn zu zeichnen, und die Arme ein Programm mehr.
 */
let kugel = null; // eine für alle Kugeln und jeden Besuch
function schattenriss(adam) {
  kugel ??= new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial());
  const riss = (o, mitte, halb) => {
    const m = kugel.clone();
    m.name = 'Schattenriss';
    m.position.copy(mitte);
    m.scale.copy(halb);
    m.layers.set(FAR_LAYER);
    o.add(m);
  };
  const teile = [];
  adam.root.traverse((o) => {
    if (o.isMesh && ['torso', 'headMesh', 'legL', 'legR'].includes(o.name)) teile.push(o);
  });
  for (const o of teile) {
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    riss(o, b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3()).multiplyScalar(0.5));
  }
  for (const arm of [adam.armL, adam.armR]) {
    riss(arm, new THREE.Vector3(0, -0.06, 0), new THREE.Vector3(0.055, 0.1, 0.055));
    riss(arm.userData.elbow, new THREE.Vector3(0, -0.09, 0), new THREE.Vector3(0.048, 0.13, 0.045));
  }
}

const LAMPE = [2.4, 1.85, 1.2]; // so viel heller machen ihn nachts Rot, Grün und Blau seiner Arbeitslampe
/**
 * Mini Adam im Maßstab 1:87, im Gras hinter der Hochbahn: hält das nächste Haus über seine Grundplatte (msPlatte, steht
 * fest im Ort), schaut dem Wagen nach und winkt ihm. userData.update(t, carU).
 */
function modellbauer(core, { geo }) {
  const g = new THREE.Group();
  g.name = 'Modellbauer';
  const adam = buildMiniAdam({ curved: true, seed: 87 });
  const { root } = adam;
  const S = RIESE.s;
  root.scale.setScalar(S);
  root.position.set(RIESE.x, -RIESE.sitz * S, -RIESE.u);
  root.rotation.y = RIESE.ry;
  adam.setPose('stand');
  adam.mic.visible = false;
  const arme = feineArme(adam);
  schattenriss(adam);
  // nachts strahlt ihn seine Arbeitslampe an, warm und nur so hell, dass man ihn freundlich erkennt (die Augen glänzen von
  // allein); eigene Stoffe hat jeder Mini Adam, die anderen bleiben, wie sie sind
  const stoffe = new Set();
  root.traverse((o) => {
    if (o.isMesh && o.material.vertexColors) stoffe.add(o.material);
  });
  // er sitzt: die Beine nach vorn und gespreizt, dazwischen ist Platz zum Bauen
  for (const [bein, sg] of [[adam.legL, -1], [adam.legR, 1]]) {
    bein.rotation.order = 'YXZ';
    bein.rotation.set(-1.45, sg * RIESE.beine, 0);
  }
  root.traverse((o) => {
    if (!o.isMesh) return;
    // (kein Schatten: Sein Kasten reichte weit über die feine Schattenkarte des Wagens; er steht auf grossfleck. Und
    // immer gezeichnet: Die Hüllen der Netze gehören allen Mini Adams, sie kennen weder Maßstab noch gebogene Straße)
    o.castShadow = o.receiveShadow = false;
    o.frustumCulled = false;
  });
  g.add(root);
  // das nächste Haus: hängt mit dem First in seiner Hand und pendelt ein wenig
  const hausInfo = geo(RIESE.haus).info;
  const haus = new THREE.Group();
  const bau = compose(core, [{ g: geo(RIESE.haus), x: 0, y: -hausInfo.h, z: hausInfo.d / 2, tint: PAL.wall[1] }]);
  haus.add(bau);
  g.add(haus);
  const hand = new THREE.Vector3(...RIESE.hand);
  const griff = hand.clone().multiplyScalar(S).applyAxisAngle(root.up, RIESE.ry).add(root.position);
  haus.position.copy(griff);
  haus.rotation.y = RIESE.hausRy;
  for (const m of bau.children) m.frustumCulled = false;
  const greift = { side: 1, pos: hand.clone(), k: 1, palm: new THREE.Vector3(0.1, -1, 0.35).normalize() };
  const ziel = new THREE.Vector3();
  const blick = [0, 0.76, 6];
  let gewinkt = -Infinity;
  g.userData.update = (t, carU) => {
    const u = carU ?? RIESE.u - 200;
    // wo der Wagen in seinen Maßen ist (x zu seiner Linken, y vom Boden der Figur, z nach vorn)
    ziel.set(9, 1.4, -u).sub(root.position).applyAxisAngle(root.up, -RIESE.ry).divideScalar(S);
    const seite = Math.atan2(ziel.x, Math.max(0.35, ziel.z));
    const nah = u > RIESE.u - 420 && u < RIESE.u + 90;
    // er schaut dem Wagen nach, dazwischen kurz auf sein Haus
    const amHaus = !nah || Math.sin(t * 0.55) > 0.86;
    if (amHaus) [blick[0], blick[1], blick[2]] = [hand.x * 0.6, hand.y - 0.14, hand.z + 0.1];
    else [blick[0], blick[1], blick[2]] = [ziel.x, ziel.y, Math.max(0.2, ziel.z)];
    adam.lookAt(blick, 0.4);
    if (nah && u > RIESE.u - 330 && u < RIESE.u + 30 && t - gewinkt > 6.5) {
      gewinkt = t;
      adam.gesture('wave', 1, blick);
    }
    greift.pos.set(hand.x, hand.y + Math.sin(t * 0.9) * 0.006, hand.z);
    haus.position.y = griff.y + (greift.pos.y - hand.y) * S;
    haus.rotation.z = Math.sin(t * 1.1) * 0.03;
    haus.rotation.x = Math.sin(t * 0.8 + 1) * 0.022;
    adam.animate(t, { reach: greift, look: amHaus ? 0 : Math.max(-1, Math.min(1, seite)) });
    arme.update();
    const lampe = sunUniforms.uLampe.value;
    for (const m of stoffe) m.color.setRGB(1 + LAMPE[0] * lampe, 1 + LAMPE[1] * lampe, 1 + LAMPE[2] * lampe);
  };
  // was nur ihm gehört, geht mit dem Ort (citycore.js release)
  g.userData.unref = arme.dispose;
  g.userData.adam = adam;
  g.userData.haus = haus;
  g.userData.update(0, 0);
  return g;
}

// Der Angler (Hamburg 2:10:24 bis 2:10:59): „wenn du da auf diesen grünen Knopf drückst, dann wird der Angler diesen …
// Stopfen oder sowas ziehen“, das Wasser läuft ab und kommt wieder. Sekunden ab dem Knopfdruck: hebt: Stöpsel oben,
// leer: See leer, steckt … sitzt: Stöpsel wieder drin, voll: See wieder voll. Meter: Ab nah vor der Szene bis vorbei
// dahinter sieht der Fahrer zu, dann wird gedrückt, und steht er dort, ruhe Sekunden nach dem Auffüllen noch einmal;
// ab wartet vor der Szene drückt niemand mehr, damit der See bis dahin voll ist; sonst drückt jemand takt Sekunden
// nach dem Auffüllen. sicht: Weiter weg wird nichts davon gezeichnet
const ANGLER = { hebt: 1.7, ab: 0.7, leer: 5.4, steckt: 8.6, sitzt: 10, voll: 16.5, nah: 84, vorbei: 6, wartet: 400, ruhe: 5, takt: 14, sicht: 260 };
const weich = (x) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** Wo der Angler e Sekunden nach dem Knopfdruck steht: { stand: Wasser 0 … 1, zug: Stöpsel 0 im Loch … 1 an der Rute }. */
export function anglerStand(e) {
  const A = ANGLER;
  return {
    stand: e < A.leer ? 1 - weich((e - A.ab) / (A.leer - A.ab)) : weich((e - A.sitzt) / (A.voll - A.sitzt)),
    zug: e < A.steckt ? weich(e / A.hebt) : 1 - weich((e - A.steckt) / (A.sitzt - A.steckt)),
  };
}
/** Die Uhr des Knopfes: (Zeit t, Meter des Wagens bis zur Szene, dahinter negativ) → Sekunden seit dem letzten Druck. */
export function anglerUhr() {
  let ab = -Infinity;
  let gesehen = false; // schon einmal vor diesem Fahrer gedrückt
  return (t, weg) => {
    const nah = weg < ANGLER.nah && weg > -ANGLER.vorbei;
    const kommt = weg >= ANGLER.nah && weg < ANGLER.wartet;
    if (!kommt && t - ab > ANGLER.voll + (nah ? (gesehen ? ANGLER.ruhe : 0) : ANGLER.takt)) {
      ab = t;
      gesehen = nah;
    }
    return t - ab;
  };
}
/** Der See des Anglers: Wasser, Enten, Stöpsel und Schnur (modellstadt-szenen.js SEE). it: das gesetzte Stück msAngler. */
function anglersee(core, it, { geo }, padBounds) {
  const g = new THREE.Group();
  g.name = 'Anglersee';
  const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
  g.position.set(it.x + SEE.x * c + SEE.z * s, it.y + SEE.y0, it.z - SEE.x * s + SEE.z * c);
  g.rotation.y = it.ry + SEE.ry;
  const [wasser, enten, stopfen, schnur] = ['msSee', 'msEnten', 'msStopfen', 'msSchnur'].map((name) => {
    const m = compose(core, [{ g: geo(name) }], { shadows: false });
    padBounds(m);
    g.add(m);
    return m;
  });
  const [lx, lz] = SEE.loch;
  for (const m of [stopfen, schnur]) m.position.set(lx, 0, lz);
  const rute = SEE.haken + 0.35; // Spitze der Rute über dem Seeboden
  const uhr = anglerUhr();
  g.userData.update = (t, carU) => {
    const weg = carU === undefined ? 40 : -it.z - carU;
    g.visible = Math.abs(weg) < ANGLER.sicht;
    const { stand, zug } = anglerStand(uhr(t, weg));
    wasser.visible = stand > 0.01;
    wasser.scale.y = Math.max(0.01, stand);
    enten.position.y = stand * SEE.hoch + Math.sin(t * 1.7) * 0.02 * stand;
    enten.rotation.y = Math.sin(t * 0.35) * 0.06 * stand;
    stopfen.position.y = -0.25 + zug * (rute - 1.15);
    schnur.position.y = stopfen.position.y + 0.72;
    schnur.scale.y = Math.max(0.05, rute - schnur.position.y);
  };
  g.userData.update(0, -Infinity);
  return g;
}

/** Sprung des Eichhörnchens x Sekunden nach dem Absprung: Höhe 0 … 1 (zwei Hopser, dann sitzt es wieder). */
const hopser = (x) => (x < 0.84 ? Math.sin(((x % 0.42) / 0.42) * Math.PI) : 0);
/**
 * Was sich an der Server-Farm bewegt (modellstadt-serverfarm.js FARM_LEBEN): der Lüfter im Giebel, der Kochlöffel im Topf, das
 * Eichhörnchen und die Lämpchen der Schränke, Modems und des Masts. it: das gesetzte Stück msServerfarm.
 */
function serverfarm(core, it, { geo }, padBounds) {
  const g = new THREE.Group();
  g.name = 'Server-Farm';
  g.position.set(it.x, it.y, it.z);
  g.rotation.y = it.ry;
  const setze = (m, name, ort) => {
    padBounds(m);
    m.name = name;
    m.position.set(...ort);
    g.add(m);
    return m;
  };
  const teil = (name, ort = [0, 0, 0]) => setze(compose(core, [{ g: geo(name) }], { shadows: false }), name, ort);
  const luefter = teil('msSfLuefter', FARM_LEBEN.luefter);
  const loeffel = teil('msSfLoeffel', FARM_LEBEN.topf);
  // aus dem Stoff der Menschen (pluesch.js), mit eigenem Schatten auf der Trommel, aber nicht in der weiten Karte
  const tier = setze(tierNetz(core, [{ name: 'eichhorn', farben: EICHHORN }]), 'msSfHoernchen', FARM_LEBEN.hoernchen);
  tier.layers.disable(FAR_LAYER);
  const lichter = FARM_LEBEN.takte.map((_, i) => teil('msSfLicht' + i, FARM_LEBEN.lichter));
  g.userData.update = (t, carU) => {
    const weg = carU === undefined ? 40 : -it.z - carU;
    g.visible = Math.abs(weg) < FARM_LEBEN.sicht;
    if (!g.visible) return;
    luefter.rotation.set(0, -Math.PI / 2, -t * 2.6);
    loeffel.rotation.y = t * 0.8;
    loeffel.rotation.z = Math.sin(t * 1.6) * 0.03;
    // sitzt, schaut sich um und hüpft ab und zu auf der Stelle
    const u = t % 5.2;
    tier.position.y = FARM_LEBEN.hoernchen[1] + hopser(u - 3.6 > 0 ? u - 3.6 : 9) * 0.2;
    tier.rotation.y = FARM_LEBEN.blick + (u < 2.4 ? 0 : -0.75);
    FARM_LEBEN.takte.forEach(([takt, an, ab], i) => {
      lichter[i].visible = (t / takt + ab) % 1 < an;
    });
  };
  g.userData.update(0, -Infinity);
  return g;
}

/** Weiche Schatten großer Stücke auf der Wiese: [x, z, w, d] in Metern; in Feldern, damit sie sich mit dem Boden biegen. */
function grossflecken(core, flecken, y = 0.06) {
  const n = 8;
  const P = [];
  const U = [];
  const I = [];
  for (const [x, z, w, d] of flecken) {
    const o = P.length / 3;
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        P.push(x + (i / n - 0.5) * w, y, z + (j / n - 0.5) * d);
        U.push(i / n, j / n);
        if (i < n && j < n) {
          const a = o + j * (n + 1) + i;
          I.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(fleckNormalen(P.length / 3), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  g.userData.merged = true;
  const m = new THREE.Mesh(g, core.fleck);
  m.name = 'Bodenfleck groß';
  m.renderOrder = -1;
  return m;
}

/**
 * Baut, was in der SkylineTV-LIVE-Stadt zu den verschmolzenen Ortsstücken dazukommt, als Aufträge für buildTown, in Teilen
 * (xxl/raten.js): jobs[i]() → Generator, der die Group für den Ort ergibt (mit userData.update, wenn sie sich bewegt).
 * teile: alle gesetzten Stücke mit Schrift.
 */
export function* modellstadtLeben(core, plan, kit, padBounds) {
  const info = kit.info;
  const teile = [];
  for (const it of [...plan.items, ...plan.modell.bauten]) {
    // die Fahnen an den Laternen (street.js lampBanner): auf der roten Hälfte steht LIVE, vorn und hinten
    if (it.name === 'lampBanner') teile.push({ schrift: [-1, 1].map((s) => ({ key: 'live', x: s * 0.022, y: 3.39, z: -0.495, ry: (s * Math.PI) / 2, w: 0.6 })), x: it.x, y: it.y, z: it.z, ry: it.ry });
    if (!it.name.startsWith('ms')) continue;
    const schrift = it.strasse !== undefined ? schildSchrift(it.strasse) : info(it.name).schrift;
    if (schrift) teile.push({ schrift, x: it.x, y: it.y, z: it.z, ry: it.ry });
    yield;
  }
  const allein = (fn) => function* () {
    yield;
    return ohneWurf(fn);
  };
  return [
    allein(() => {
      const m = schriftNetz(core, teile);
      padBounds(m);
      return m;
    }),
    allein(() => hochbahn(core, plan.len, kit, padBounds)),
    function* () {
      yield* inHuelle(ohneWurf, armVorrat());
      yield;
      return ohneWurf(() => {
        const g = modellbauer(core, kit);
        // unter ihm: weit und matt, darauf dunkel, wo er sitzt und wo seine Schuhe stehen
        const schuhe = [-1, 1].map((sg) => {
          const a = RIESE.ry + sg * RIESE.beine;
          return [RIESE.x + Math.sin(a) * 21 + sg * 4, -RIESE.u + Math.cos(a) * 21, 21, 21];
        });
        g.add(grossflecken(core, [[RIESE.x + 6, -RIESE.u + 9, 62, 60], [RIESE.x, -RIESE.u, 34, 30], [RIESE.x + 1, -RIESE.u + 1, 27, 23], ...schuhe, ...schuhe]));
        return g;
      });
    },
    ...plan.items.filter((it) => it.name === 'msAngler').map((it) => allein(() => anglersee(core, it, kit, padBounds))),
    ...plan.items.filter((it) => it.name === 'msServerfarm').map((it) => allein(() => serverfarm(core, it, kit, padBounds))),
  ];
}
