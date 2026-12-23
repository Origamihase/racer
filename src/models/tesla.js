// Schwarzer Tesla Model 3 Long Range AWD (stilisiert, ohne Markenlogos) mit Mini Adam am Steuer.
// Wird für den Kameraschwenk beim Start, die Drohnenkamera und den Titelbildschirm gebraucht.
import * as THREE from 'three';
import { buildTeslaCabin } from './teslaCabin.js';
import { L, ACHSE, ACHSE_Y, uToZ, kamm, form, haus, normale, treffer } from './teslaForm.js';
import { Netz, lerp, raender, bleche, scheiben, seite, senkrecht, laengs, LAMPE_V, LAMPE_H, R_OBEN, R_LAMPE } from './teslaAussen.js';
import { teile, SPIEGEL, PORT, portUmriss } from './teslaTeile.js';
import { umfeld, fahre, nachthimmel, dach, stoffMaterial, lichtMaterial, lackMaterial, glasMaterial, fensterMaterial, BLINK_HZ } from './teslaStoff.js';
import { bodyPoint } from './teslaShape.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../curve.js';
import { ohneWurf } from '../util.js';
import { plateTexture, liveLogoTexture, contactShadowTexture } from '../textures.js';
import { buildMiniAdam } from './miniAdam.js';
import { WINDSHIELD, WIPERS } from '../cockpit/cockpit.js';
import { buildCarWipers } from '../cockpit/wipers.js';

export const TESLA = {
  length: L,
  width: 1.85,
  height: 1.443,
  wheelR: ACHSE_Y,
  frontAxleZ: uToZ(ACHSE[0]),
  rearAxleZ: uToZ(ACHSE[1]),
  trackHalf: 0.79,
  plate: 'F-LV 333',
};

/** Höhe von Blech oder Glas an der Stelle (u, x), für Dinge, die darauf liegen oder stehen. */
const obenY = (u, x) => senkrecht(form, u, Math.abs(x)).y;

/**
 * Bodenschatten o unter der Karosserie: Sie nickt, wankt und hebt sich (setChassis), er bleibt flach 2 cm über der
 * Straße. (22.12.2026: Er nickte mit. Beim Beschleunigen steckte sein hinteres Ende im Asphalt und war dort gerade
 * abgeschnitten.)
 */
export function bodenlage(o, pitch, roll, heave) {
  o.quaternion.setFromEuler(neigung.set(pitch, 0, roll, 'YXZ')).invert().multiply(FLACH);
  o.position.y = 0.02 - heave;
}
const FLACH = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const neigung = new THREE.Euler();

/**
 * Der Wagen entsteht, ohne aus der Zufallsfolge des Spiels zu ziehen (ohneWurf). Danach werden so viele Zahlen gezogen, wie
 * der Aufbau bis zum Umbau der Außenhaut (Dezember 2026) für die Kennungen von three.js zog: So bleibt alles, was danach
 * würfelt, Zahl für Zahl wie vorher, egal, aus wie vielen Netzen der Wagen besteht (tools/PRUEFEN.md „Zufall“).
 */
const WUERFE = 1808;
export function buildTesla() {
  const wagen = ohneWurf(baue);
  for (let i = 0; i < WUERFE; i++) Math.random();
  return wagen;
}

function baue() {
  const root = new THREE.Group();
  root.name = 'Tesla';

  const LACK = { color: 0x060708, metalness: 0, roughness: 0.5, specularIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 };
  const ringsum = umfeld(root.position); // was sich im Wagen spiegelt (teslaStoff.js)
  const paint = lackMaterial(LACK, ringsum);
  // Tönung je Fläche über die Alpha-Werte der Vertexfarben (glassTint): Frontscheibe und vordere Seitenfenster klar
  // genug für Mini Adam, hinten dunkler, das Glasdach mit der Heckscheibe fast schwarz wie beim echten Wagen
  const GLASS_MAT = { color: 0x05080c, metalness: 0.25, roughness: 0.04, transparent: true, opacity: 1, vertexColors: true, envMapIntensity: 2.6, depthWrite: false };
  const glass = glasMaterial(GLASS_MAT, ringsum);
  const stoffMat = stoffMaterial(ringsum);
  const lichtMat = lichtMaterial(ringsum);
  const { licht, blink } = lichtMat.userData;

  // --- Außenhaut -----------------------------------------------------------
  // Eine Hälfte rechnen, die andere spiegeln (teslaForm.js, teslaAussen.js, teslaTeile.js)
  const R = raender();
  const lack = new Netz();
  bleche(R, lack);
  const T = teile(R);
  scheiben(R, T.G);
  for (const n of [lack, T.T, T.H, T.G, T.M, T.S]) n.spiegeln();
  T.T.dazu(T.K);
  const netz = (n, material) => {
    const m = new THREE.Mesh(n.geometrie(), material);
    root.add(m);
    return m;
  };
  const body = netz(lack, paint);
  const teileMesh = netz(T.T, stoffMat);
  const lichtMesh = netz(T.H, lichtMat);
  const glassMesh = netz(T.G, glass);
  glassMesh.renderOrder = 2;
  const mirrorMesh = netz(T.M, paint);
  // das Spiegelglas ist derselbe Lack in Silber (kein eigenes Programm)
  const mirrorGlassMesh = netz(T.S, lackMaterial({ ...LACK, color: 0x9fb2c4, metalness: 1, roughness: 0.05 }, ringsum));

  // Kennzeichen: vorn auf einem Halter vor dem Stoßfänger, hinten in der Mulde des Kofferraumdeckels
  const plateMat = W.std({ map: plateTexture(TESLA.plate), roughness: 0.5 });
  const plateGeo = new THREE.PlaneGeometry(0.52, 0.112);
  // vorn wie an echten Wagen leicht um den runden Bug gebogen
  const plateGeoF = new THREE.PlaneGeometry(0.52, 0.112, 12, 1);
  for (let i = 0; i < plateGeoF.attributes.position.count; i++) plateGeoF.attributes.position.setZ(i, -laengs(form, Math.abs(plateGeoF.attributes.position.getX(i)), 0.43, -1).u);
  plateGeoF.computeVertexNormals();
  const plateF = new THREE.Mesh(plateGeoF, plateMat);
  plateF.position.set(0, 0.43, uToZ(-0.011));
  plateF.rotation.y = Math.PI;
  const plateR = new THREE.Mesh(plateGeo, plateMat);
  plateR.position.set(0, 0.832, uToZ(4.609));
  root.add(plateF, plateR);

  // LIVE-Aufkleber auf dem Kofferraumdeckel (Fan-Detail)
  // folgt der Wölbung des Deckels (nicht halb versunken, nicht schwebend); Bildoberkante zeigt nach vorne
  const stickerGeo = new THREE.PlaneGeometry(0.32, 0.32, 8, 8);
  const sp = stickerGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const u = 4.38 - sp.getY(i);
    sp.setXYZ(i, x, obenY(u, x) + 0.002, uToZ(u));
  }
  stickerGeo.computeVertexNormals();
  const sticker = new THREE.Mesh(
    stickerGeo,
    W.std({
      map: liveLogoTexture({ w: 256, h: 256 }), transparent: true, roughness: 0.4, alphaTest: 0.3,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }),
  );
  root.add(sticker);

  // Räder: Reifen, Felge und Bremsscheibe in einem Netz (drehen sich)
  const radGeo = T.W.geometrie();
  const wheels = [];
  for (const z of [TESLA.frontAxleZ, TESLA.rearAxleZ]) {
    for (const s of [-1, 1]) {
      const wheel = new THREE.Group();
      // erst lenken (Hochachse), dann drehen – sonst taumelt das gelenkte Rad beim Rollen
      wheel.rotation.order = 'YXZ';
      wheel.position.set(s * TESLA.trackHalf, TESLA.wheelR, z);
      const rad = new THREE.Mesh(radGeo, stoffMat);
      if (s < 0) rad.rotation.y = Math.PI;
      wheel.add(rad);
      root.add(wheel);
      wheels.push(wheel);
    }
  }

  // --- Innenraum -------------------------------------------------------
  // Armaturenbrett mit Holzleiste, Bildschirm, Spiegel, Lenkrad, Sitze, Konsole, Mitbringsel und Stream-Technik:
  // teslaCabin.js. Der Fahrerplatz ist etwas zur Mitte gerückt (wie die Sitze): sonst ragen Mini Adams Schulter
  // und beim Winken sein Ärmel auf der Fensterseite unter dem Seitenfenster heraus aufs Türblech.
  const SEAT_X = -0.3;
  // Lenkradmitte (Achse = lokales z): an ihr richten sich Mini Adams Hände aus
  const wheelRing = new THREE.Group();
  wheelRing.position.set(SEAT_X, 0.84, uToZ(2.4));
  wheelRing.rotation.x = -0.35;
  root.add(wheelRing);
  const cabin = buildTeslaCabin({ R, wheel: wheelRing });
  root.add(cabin.group);
  // Mini Adam auf einem Kissen hinterm Steuer
  const adam = buildMiniAdam({ curved: true });
  adam.setPose('drive');
  adam.root.position.set(SEAT_X, 0.4, uToZ(2.62));
  adam.root.rotation.y = Math.PI;
  root.add(adam.root);
  adam.root.updateMatrix();
  wheelRing.updateMatrix();
  adam.setWheel(adam.root.matrix.clone().invert().multiply(wheelRing.matrix), 0.17);
  // zwei Kissen, damit Mini Adam über das Lenkrad schauen kann
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.22, 0.07, 18),
    W.phys({ color: 0xb0122b, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xff6680) }),
  );
  cushion.position.set(SEAT_X, 0.59, uToZ(2.72));
  root.add(cushion);
  const cushion2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.07, 18),
    W.phys({ color: 0x1d4fa0, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x77a8ff) }),
  );
  cushion2.position.set(SEAT_X, 0.655, uToZ(2.71));
  root.add(cushion2);

  // Innenlicht (nur beim Kameraschwenk hell, damit man Mini Adam gut sieht): ein Spot von vorne oben
  // auf ihn – eine Punktleuchte schien durchs Glas auf Motorhaube und Türen (helle Flecken im Lack)
  const cabinLight = new THREE.SpotLight(0xfff1dd, 0, 2.2, 0.62, 0.6, 1.5);
  // Sie hängt nicht am Wagen, sondern steht (über main.js) direkt in der Szene und läuft mit ihm mit: Spiegel,
  // Seitenfenster und Rückfahrkamera blenden den Wagen aus, und mit ihm wäre die Leuchte verschwunden – three.js zählte
  // dann eine Lichtquelle weniger und übersetzte für jedes Material, das danach zu sehen ist, ein zweites Programm
  // (Ruckler mitten in der Fahrt). So bleibt die Zahl der Lichter immer gleich; ausgeblendet wird sie über die Stärke.
  mitfahren(cabinLight, root, new THREE.Vector3(SEAT_X, 1.24, uToZ(2.24)));
  mitfahren(cabinLight.target, root, new THREE.Vector3(SEAT_X, 0.96, uToZ(2.66)));

  // weicher Bodenschatten (sonst schwebt der Wagen, vor allem bei Regen ohne Sonnenschatten)
  // (22.12.2026: Er reichte nur 17 cm über den Wagen hinaus und war dort schon fast weg – im Schatten der Häuser schwebte
  // der Wagen trotzdem)
  const groundMat = W.basic({ color: 0x000000, map: contactShadowTexture(), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.75), groundMat);
  ground.name = 'Bodenschatten';
  bodenlage(ground, 0, 0, 0);
  ground.renderOrder = -1;
  root.add(ground);
  // Der Boden der Karosserie liegt nur 14 cm über der Straße, das ist weniger, als die Schattenkarte sicher trennt: Hinter
  // der Stoßstange zerfiel der Schlagschatten in feine Streifen. Diese Fläche in halber Höhe steckt unsichtbar in der
  // Karosserie und wirft ihn geschlossen.
  const kern = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 4.5).rotateX(-Math.PI / 2), W.basic({ color: 0x000000, side: THREE.DoubleSide, colorWrite: false, depthWrite: false }));
  kern.name = 'Schattenkern';
  kern.position.y = 0.45;
  root.add(kern);

  // Antennenleiste hinten auf dem Glasdach: drei kurze Mobilfunkantennen (Telekom, Vodafone, O₂ gebündelt) auf
  // einer flachen Leiste mit zwei Gummifüßen. Die Stream-Kamera sitzt innen an der Frontscheibe (teslaCabin.js).
  const gear = [];
  const antU = 3.45;
  const antZ = uToZ(antU);
  const barY = obenY(antU, 0) + 0.016;
  gear.push(new THREE.BoxGeometry(0.44, 0.016, 0.05).translate(0, barY, antZ));
  for (const x of [-0.17, 0.17]) {
    const y0 = obenY(antU, x);
    const h = barY - y0;
    gear.push(new THREE.CylinderGeometry(0.02, 0.024, h, 12).translate(x, y0 + h / 2, antZ));
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.14 + i * 0.14;
    const rod = new THREE.CylinderGeometry(0.0045, 0.008, 0.1, 8);
    rod.translate(0, 0.05, 0);
    rod.rotateX(0.25); // leicht nach hinten geneigt
    rod.translate(x, barY + 0.006, antZ);
    gear.push(rod);
    const tip = new THREE.SphereGeometry(0.008, 8, 5);
    tip.translate(0, 0.1, 0);
    tip.rotateX(0.25);
    tip.translate(x, barY + 0.006, antZ);
    gear.push(tip);
  }
  root.add(new THREE.Mesh(mergeGeometries(gear), W.std({ color: 0x141516, roughness: 0.55 })));
  // rote REC-Lampe vorn an der Action-Cam (blinkt in update)
  const recLed = cabin.recLed;

  // Starlink-Schüssel (Shop)
  const starlink = new THREE.Group();
  const dishMat = W.std({ color: 0xf2f2f2, roughness: 0.5 });
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.035, 28), dishMat);
  dish.rotation.x = -0.35;
  dish.position.y = 0.16;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.16, 8), dishMat);
  mast.position.y = 0.08;
  starlink.add(dish, mast);
  starlink.position.set(0, obenY(3.05, 0), uToZ(3.05));
  starlink.visible = false;
  root.add(starlink);

  // Schatten werfen die Außenhaut, die Räder und Mini Adam. Der Innenraum liegt ganz darin, sein Schatten wäre nicht zu sehen
  // (die Scheiben füllt der Schattenkern).
  root.traverse((o) => {
    if (o.isMesh && o !== glassMesh && o !== ground) o.castShadow = true;
  });
  cabin.group.traverse((o) => {
    o.castShadow = false;
  });

  // Scheibenwischer außen auf der Frontscheibe, in derselben Stellung wie im Cockpit (setWipers). Sie werfen keinen
  // eigenen Schatten: Der läge nur auf dem Glas darunter. Außen liegt die Scheibe flacher und weiter vorn als die
  // Ebene des Cockpits, also sitzen dieselben Wischer hier auf einer eigenen Ebene.
  const scheibe = (() => {
    const base = new THREE.Vector3(0, senkrecht(haus, 1.16, 0).y, uToZ(1.16));
    const top = new THREE.Vector3(0, senkrecht(haus, 2.12, 0).y, uToZ(2.12));
    const U = top.clone().sub(base);
    const length = U.length();
    U.normalize();
    return { ...WINDSHIELD, base, top, U, N: new THREE.Vector3().crossVectors(U, WINDSHIELD.X).normalize(), length };
  })();
  const wischer = WIPERS.map((w, i) => ({ ...w, pivot: scheibe.base.clone().addScaledVector(scheibe.U, i ? 0.04 : 0.105).setX(i ? -0.05 : -0.46) }));
  const wipers = buildCarWipers(scheibe, wischer, (x, z) => senkrecht(haus, z + L / 2, Math.abs(x)).y - 0.004, W.std({ color: 0x5a5a5a, vertexColors: true, roughness: 0.55, metalness: 0.1 }));
  root.add(wipers.group);
  // in Ruhe liegen sie außen tiefer, knapp über der Haube; am oberen Anschlag stehen sie wie im Cockpit
  const ruhe = [-0.02, 0.17];
  const armwinkel = (i, a) => ruhe[i] + ((a - WIPERS[i].park) * (WIPERS[i].max - ruhe[i])) / (WIPERS[i].max - WIPERS[i].park);

  // Ladeklappe links hinten (vor der Rückleuchte, wie beim Model 3): erst auf Anfrage gebaut (port(), Startszene und
  // Ladestopp). Darunter die Ladebuchse: dunkle Öffnung, runder
  // Einsatz und ein Leuchtring, der grün leuchtet, solange geladen wird. Die Klappe schwenkt um ihre hintere Kante auf.
  let port = null;
  /** Fläche f der linken Seite: gerechnet wird rechts, dann gespiegelt. */
  function links(fn) {
    const n = new Netz();
    fn(n);
    return n.kehren().geometrie();
  }
  function buildPort() {
    // Rechteck mit runden Ecken, um d kleiner als die Öffnung; ring: von Radius r0 bis r1
    const feld = (d, lift) => links((n) => n.fleck(form, (t, a) => portUmriss(t * Math.PI * 2, a, d), 40, 3, lift));
    const ring = (r0, r1, lift) => links((n) => n.fleck(form, (t, a) => {
      const w = t * Math.PI * 2;
      const r = lerp(r0, r1, a);
      return seite(form, PORT.u + Math.cos(w) * r, PORT.y + Math.sin(w) * r);
    }, 32, 2, lift));
    const both = { side: THREE.DoubleSide };
    const g = new THREE.Group();
    // Mulde und Einsatz in grauem Kunststoff (auf dem schwarzen Lack wäre eine schwarze Öffnung nicht zu sehen); der
    // Leuchtring färbt die Mulde beim Laden leicht grün
    const socketMat = W.std({ color: 0x3a4047, emissive: 0x39d98a, emissiveIntensity: 0, roughness: 0.72, ...both });
    const socket = new THREE.Mesh(feld(0, 0.0025), socketMat);
    const inlet = new THREE.Mesh(ring(0.0002, 0.032, 0.0034), W.std({ color: 0x5b626b, roughness: 0.45, metalness: 0.3, ...both }));
    const ringMat = W.std({ color: 0x0d1a12, emissive: 0x39d98a, emissiveIntensity: 0, roughness: 0.3, toneMapped: false, ...both });
    const led = new THREE.Mesh(ring(0.034, 0.042, 0.0038), ringMat);
    g.add(socket, inlet, led);
    // Klappe im Lack des Wagens, ringsum eine feine Fuge (etwas kleiner als die Öffnung); Drehachse: ihre hintere Kante
    const flapGeo = feld(PORT.fuge, 0.0052);
    const ue = PORT.u + PORT.hu - PORT.fuge;
    const punkt = (u, y) => {
      const p = seite(form, u, y);
      return new THREE.Vector3(-p.x, p.y, uToZ(p.u));
    };
    const a = punkt(ue, PORT.y - PORT.hy);
    const b = punkt(ue, PORT.y + PORT.hy);
    const hinge = new THREE.Group();
    hinge.position.copy(a).add(b).multiplyScalar(0.5);
    flapGeo.translate(-hinge.position.x, -hinge.position.y, -hinge.position.z);
    const flap = new THREE.Mesh(flapGeo, lackMaterial({ ...LACK, ...both }, ringsum));
    flap.castShadow = true;
    // Innenseite der Klappe: hellgraue Verkleidung, 3 mm kleiner und 1,5 mm unter dem Lack (zu nur bei offener Klappe)
    const linerGeo = feld(PORT.fuge + 0.003, 0.0037);
    linerGeo.translate(-hinge.position.x, -hinge.position.y, -hinge.position.z);
    const liner = new THREE.Mesh(linerGeo, W.std({ color: 0x858b92, roughness: 0.62, ...both }));
    hinge.add(flap, liner);
    const axis = b.sub(a).normalize();
    g.add(hinge);
    root.add(g);
    // Mitte der Buchse auf der Karosserie und ihre Normale nach außen (Wagenkoordinaten): dort steckt der Stecker
    const pos = punkt(PORT.u, PORT.y);
    const normal = normale(form, PORT.u, -pos.x, PORT.y, new THREE.Vector3());
    normal.x *= -1;
    const q = new THREE.Quaternion();
    return {
      group: g, pos, normal,
      /** open: 0 zu … 1 offen (Klappe um 100° nach hinten aufgeschwenkt), glow: Leuchtring 0 … 1. */
      set(open, glow) {
        q.setFromAxisAngle(axis, open * 1.75);
        hinge.quaternion.copy(q);
        socket.visible = inlet.visible = led.visible = liner.visible = open > 0.002;
        ringMat.emissiveIntensity = 1.6 * glow;
        socketMat.emissiveIntensity = 0.12 * glow;
      },
    };
  }

  // Fahrerfenster (BrunnenTV): Alles Glas ist ein Netz, also „fährt“ die Scheibe herunter, indem ein eigenes Material
  // (erst bei der ersten Folge gebaut) ihren Teil oberhalb der Oberkante y verwirft. Welche Ecken zur Scheibe der
  // Vordertür gehören, sagt das Attribut tuer (teslaAussen.js scheiben).
  let winMat = null;
  const fenster = { value: new THREE.Vector2(0, -1) };
  let fensterSeite = 0;
  const WIN = (() => {
    const punkt = (u, y, out = new THREE.Vector3()) => {
      const p = seite(haus, u, y);
      return out.set(-p.x, p.y, uToZ(p.u));
    };
    // Oberkante der Öffnung an der A-Säule (vorn, schräg) und an der B-Säule
    const F = R.fenster;
    const oben = (u) => {
      let i = 0;
      while (i < F.length - 2 && F[i + 1].u < u) i++;
      return lerp(F[i].y, F[i + 1].y, Math.min(1, Math.max(0, (u - F[i].u) / (F[i + 1].u - F[i].u))));
    };
    const [uA, uD, uB] = [1.63, 2.12, 2.585];
    const bottom = kamm(uB) + 0.012;
    const top = oben(uB) - 0.012;
    return { a0: punkt(uA, kamm(uA) + 0.012), a1: punkt(uD, oben(uD) - 0.012), bottom, top, zB: uToZ(uB), punkt, u: [uA, uD, uB] };
  })();
  // Haken für den Schaden (src/models/damage-fx.js): was sich verformt, und wie man auf der Außenhaut Orte findet
  const damageHooks = {
    root, netze: [body, teileMesh, lichtMesh, sticker, glassMesh], plateF, plateR, mirrors: [mirrorMesh, mirrorGlassMesh], mirrorZ: uToZ(SPIEGEL.u), L,
    /** Ort (damage-fx.js LOOK) → Punkt p und Normale n in Wagenkoordinaten. */
    ort(a, b, s, p, n) {
      let q;
      if (s === 'top') q = senkrecht(form, a, Math.abs(b));
      else if (s === 'vorn' || s === 'back') q = laengs(form, Math.abs(a), b, s === 'back' ? 1 : -1);
      else q = seite(form, a, lerp(0.155, kamm(a), (b + 1) / 2));
      const v = s === 'top' ? Math.sign(b) : typeof s === 'number' ? s : Math.sign(a);
      normale(form, q.u, q.x, q.y, n);
      n.x *= v || 1;
      p.set(q.x * (v || 1), q.y, uToZ(q.u));
    },
    /** p auf der Außenhaut, wo der Strahl von p in Richtung d (hinein) sie trifft, n die Normale dort. */
    aufprall(p, d, n) {
      const t = treffer(form, p.z + L / 2, p.x, p.y, d.z, d.x, d.y, 0.5);
      p.addScaledVector(d, t);
      normale(form, p.z + L / 2, Math.abs(p.x), p.y, n);
      if (p.x < 0) n.x *= -1;
    },
    /** Fläche dicht über einer Leuchte: head (Scheinwerfer), drl (Tagfahrlicht), tail (Rückleuchte), s = 1 rechts. */
    lampe(art, s) {
      const [k0, k1, r0, r1, v0, v1] = {
        head: [LAMPE_V[0], LAMPE_V[1], 0, R_LAMPE, 0, 1], drl: [LAMPE_V[0] + 0.6, LAMPE_V[1] - 0.4, 0, R_LAMPE, 0.74, 0.94], tail: [LAMPE_H[0], LAMPE_H[1], R_OBEN, R_LAMPE, 0, 1],
      }[art];
      const n = new Netz();
      n.fleck(form, (a, b) => R.auf(lerp(k0, k1, a), r0, r1, lerp(v0, v1, b)), 22, art === 'drl' ? 2 : 6, 0.004);
      return (s < 0 ? n.kehren() : n).geometrie();
    },
    // Für die Haube, die man vom Fahrerplatz aus sieht (cockpit/damage-cabin.js): Sie hat ihre eigene Form
    bodyPoint,
  };

  let wheelAngle = 0;
  let weg = 0;
  let brake = false;
  let reverse = false;
  let blinkt = 0;
  // Rücklicht dunkelrot, Bremslicht hell: sonst sieht beides im Tonemapping gleich aus
  const ruecklicht = () => {
    licht.z = brake ? 0.95 : 0.2 + 0.2 * licht.y;
  };

  return {
    root,
    adam,
    glass,
    wheels,
    cabinLight,
    recLed,
    damageHooks,
    setStarlink(v) {
      starlink.visible = !!v;
    },
    /** Ladeklappe und -buchse (beim ersten Aufruf gebaut): { group, pos, normal, set(open, glow) }, siehe buildPort. */
    port() {
      if (!port) port = buildPort();
      return port;
    },
    /** Bodenschatten: k 0 neben dem Schatten der Sonne … 1, wo sie keinen wirft (dann kräftiger, sonst schwebt der Wagen). */
    setGroundShade(k) {
      groundMat.opacity = 0.62 + 0.23 * Math.min(1, Math.max(0, k));
    },
    /**
     * Nachts schimmert der Himmel im Lack (teslaStoff.js): k 0 am Tag … 1. dunkel: Der Mittelbildschirm zeigt seine dunklen
     * Farben, wie im Cockpit (game.darkDisplay). Er blieb von außen weiß und stand nachts als helles Blatt im Wagen.
     */
    setNacht(k, dunkel) {
      nachthimmel(ringsum, k);
      cabin.setAnzeige(dunkel);
    },
    /** Was über ihm hängt, spiegelt sich im Lack: d aus world/dach.js naechstes, s und tag wie in teslaStoff.js dach. */
    setDach(d, s, tag) {
      dach(ringsum, d, s, tag);
    },
    setVest(v) {
      adam.setVest(v);
    },
    /**
     * Seitenfenster herunter (k 0 zu … 1 ganz unten): welche 1 das des Fahrers (links), −1 das des Beifahrers (rechts;
     * BrunnenTV, wenn der Brunnen dort liegt – Besitzer 20.12.2026, scenes/tv.js). Das Glas ist symmetrisch, das
     * Beifahrerfenster ist dieselbe Öffnung gespiegelt. Mit k = 0 sind beide zu. Das Material dafür entsteht beim ersten
     * Öffnen.
     */
    setWindow(k, welche = 1) {
      if (k > 0 && !winMat) winMat = fensterMaterial(GLASS_MAT, ringsum, fenster);
      glassMesh.material = k > 0 ? winMat : glass;
      fenster.value.set(lerp(WIN.top + 0.05, WIN.bottom - 0.03, Math.min(1, Math.max(0, k))), welche < 0 ? 1 : -1);
      fensterSeite = k > 0 ? (welche < 0 ? -1 : 1) : 0;
    },
    /** Welches Fenster gerade offen ist: 1 Fahrer, −1 Beifahrer, 0 keins (setWindow; Prüfstände). */
    get fensterSeite() {
      return fensterSeite;
    },
    /**
     * Öffnung des Fahrerfensters im Rahmen des Wagens (vorn −z, links −x): a0 / a1 Punkte auf dem Glas an der A-Säule
     * unten und oben, zB die B-Säule, bottom / top Unter- und Oberkante; at(along, up, out): der Punkt auf dem Glas,
     * along (0 B-Säule … 1 A-Säule) längs und up (0 Unter- … 1 Oberkante) hoch in der Öffnung (Ladestopp: dort fliegt
     * das Popcorn hindurch).
     */
    windowOpening() {
      const at = (along, up, out) => {
        const uA = lerp(WIN.u[0], WIN.u[1], up);
        return WIN.punkt(lerp(WIN.u[2], uA, along), lerp(WIN.bottom, WIN.top, up), out);
      };
      return { a0: WIN.a0.clone(), a1: WIN.a1.clone(), zB: WIN.zB, bottom: WIN.bottom, top: WIN.top, at };
    },
    /** Megafon auf dem Beifahrersitz zeigen (false, solange Mini Adam es in der Hand hat). */
    seatMegaphone(show) {
      cabin.seatMegaphone(show);
    },
    /** Armwinkel der beiden Scheibenwischer (rad, wie windshield.angles). */
    setWipers(a0, a1) {
      wipers.set(armwinkel(0, a0), armwinkel(1, a1));
    },
    /**
     * Nicken (pitch, um x) und Wanken (roll, um z) der Karosserie, wie sie der Wurzel gegeben werden: Die Räder rücken
     * um so viel zurück, dass sie auf der Straße bleiben (kleine Winkel: Höhe x·roll − z·pitch), auch beim Hub heave
     * der Karosserie über einer Fuge.
     */
    setChassis(pitch, roll, heave = 0) {
      for (const w of wheels) w.position.y = TESLA.wheelR + w.position.z * pitch - w.position.x * roll - heave;
      bodenlage(ground, pitch, roll, heave);
    },
    /** Abblendlicht (k 0 … 1), und mit ihm wird das Rücklicht kräftiger: Nachts war es schwächer als das der anderen Wagen. */
    setLicht(k) {
      licht.y = k;
      ruecklicht();
    },
    get bremst() {
      return brake;
    },
    setBrake(b) {
      if (b === brake) return;
      brake = b;
      ruecklicht();
    },
    /** Rückfahrlicht an, solange der Rückwärtsgang drin ist (rollend oder stehend). */
    setReverse(r) {
      if (r === reverse) return;
      reverse = r;
      licht.w = r ? 1.15 : 0;
    },
    /** Blinker wie bei den Wagen im Verkehr (vehicles.js): −1 links, 1 rechts, 2 Warnblinker, 0 aus. Den Takt macht update. */
    setBlink(richtung) {
      blinkt = richtung;
      if (!richtung) blink.set(0, 0);
    },
    update(dt, speed, steer, t) {
      if (blinkt) {
        const hell = Math.sin(t * BLINK_HZ * Math.PI * 2) > 0 ? 1 : -1;
        blink.set(blinkt < 0 || blinkt === 2 ? hell : 0, blinkt > 0 ? hell : 0);
      }
      wheelAngle -= (speed * dt) / TESLA.wheelR;
      weg += speed * dt;
      fahre(ringsum, weg);
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].rotation.x = wheelAngle;
        if (i < 2) wheels[i].rotation.y = -steer * 0.35;
      }
      recLed.visible = Math.sin(t * 4) > -0.2;
    },
  };
}

/**
 * obj (nicht im Wagen eingehängt) folgt dem Wagen root an der Stelle local (in Wagenkoordinaten): seine Weltmatrix
 * wird bei jedem Durchgang aus der des Wagens gerechnet, auch wenn der Wagen gerade ausgeblendet ist.
 */
function mitfahren(obj, root, local) {
  const lokal = new THREE.Matrix4().makeTranslation(local.x, local.y, local.z);
  obj.position.copy(local);
  obj.matrixAutoUpdate = false;
  const folgen = () => {
    const w = obj.userData.woanders;
    if (w) obj.matrixWorld.makeTranslation(w.x, w.y, w.z);
    else {
      root.updateWorldMatrix(true, false);
      obj.matrixWorld.multiplyMatrices(root.matrixWorld, lokal);
    }
    obj.matrix.copy(obj.matrixWorld);
    obj.matrixWorldNeedsUpdate = false;
  };
  obj.updateMatrixWorld = folgen;
  obj.updateWorldMatrix = folgen;
}
