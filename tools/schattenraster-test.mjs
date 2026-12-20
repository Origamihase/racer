// Schattenraster der Sonne (world/sky.js placeShadow, Testfahrt Wüstenrot 13.12.2026: „schneller Wechsel zwischen
// Licht und Schatten“; Testfahrt 16.12.2026: „Die flimmernden Schatten waren an einer Landstraße besonders stark“):
// Das Raster beider Schattenkarten (der feinen der Sonne und der weiten der Landschaft, world/farshadow.js) liegt fest
// auf der Welt, auch an Steigungen und in Kurven. Sonst fallen die Treppchen an den Schattenkanten in jedem Bild
// anders, und die Kanten krisseln beim Fahren.
//
// Die Welt im Bild ist die Welt der Simulation (S, dort steht die Sonne fest), um den Kurs psi gedreht und so
// verschoben, dass der Spieler im Ursprung steht (curve.js, course.fill): Ein fester Punkt P liegt im Bild bei
// R(−psi) · (P − Lage des Spielers). Die Lage des Spielers rückt dabei je Meter s um (1 − xref · kappa) weiter: Längentreu
// ist die gezeichnete Welt an der Bezugslinie xref (curve.js), auf der Landstraße 7,25 m neben der Mitte. Hier fährt
// ein Spieler eine Folge aus Geraden, Steigungen und Kurven; für feste Punkte am Weg wird Bild für Bild gemessen, um
// wie viel ihr Texel in der Schattenkarte springt. Fest auf der Welt heißt: um ganze Texel. Erlaubt sind nur die
// Bilder, in denen sich ein Kasten nach der Kurve neu ausrichtet (SH_DREH, FAR_DREH), und das selten.
// Gegenproben: das Einrasten wie bis 13.12.2026 (nur auf das Rücken mit s), die weite Karte wie bis 16.12.2026 (dreht
// sich mit dem Kurs), die Lage des Spielers ohne die Bezugslinie und das Neuausrichten alle 4° ohne Vorlauf.
import * as THREE from 'three';

const { Sky, SH_DREH, SH_VOR, FAR_DREH } = await import('../src/world/sky.js');
const { FarShadow, FAR } = await import('../src/world/farshadow.js');
const { sunUniforms } = await import('../src/curve.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 20) console.error('FEHLER: ' + msg);
  }
};

function neuerHimmel(size = 2048, mirror = false) {
  const sky = Object.create(Sky.prototype);
  sky.sunDirMap = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
  sky.sunDir = sky.sunDirMap.clone();
  sky.psi = 0;
  sky.mirror = mirror;
  sky.root = new THREE.Group();
  sky.envRotation = new THREE.Euler();
  sky.scene = { environmentRotation: new THREE.Euler() };
  sky.sun = new THREE.DirectionalLight(0xffffff, 1);
  sky.sun.castShadow = true;
  sky.sun.shadow.mapSize.set(size, size);
  const c = sky.sun.shadow.camera;
  c.up.set(0, 0, -1);
  c.near = 10;
  c.far = 400;
  sky.eU = new THREE.Vector3();
  sky.eV = new THREE.Vector3();
  sky.turn(0);
  sky.shadowAxes();
  sky.shU = sky.eU.clone();
  sky.shV = sky.eV.clone();
  sky.farU = sky.eU.clone();
  sky.farV = sky.eV.clone();
  sky.farUp = new THREE.Vector3(0, 0, -1);
  sky.farOff = { u: 0, v: 0 };
  sky.shOdo = null;
  sky.shadowK = 0;
  sky.shadowBox();
  sky.far = new FarShadow();
  sky.far.setSize(size);
  return sky;
}

/** Das Einrasten wie bis 13.12.2026 (nur das Rücken mit s), für die Gegenprobe. */
function placeAlt(sky, camera, s) {
  const sh = sky.sun.shadow;
  sh.camera.up.set(0, 0, -1);
  sky.shadowAxes();
  const size = sh.mapSize.x;
  const k = sky.shadowBox();
  const Wd = 96 * k;
  const V = 176 * k;
  const { eU, eV } = sky;
  const x = camera.position.x * 0.5 + 0 * (Wd / 2 / eU.x - 30 * k);
  const z = camera.position.z - (V / 2 / -eV.z - 40 * k);
  const tu = Wd / size;
  const tv = V / size;
  const u = Math.round((eU.x * x) / tu) * tu;
  const sv = eV.z * s;
  const v = Math.round((eV.x * x + eV.z * z - sv) / tv) * tv + sv;
  const cx = u / eU.x;
  sky.sun.target.position.set(cx, 0, (v - eV.x * cx) / eV.z);
  sky.sun.position.copy(sky.sun.target.position).addScaledVector(sky.sunDir, 200);
}

/** Die weite Karte wie bis 16.12.2026: Achsen drehen sich mit dem Kurs, nur das Rücken mit s rastet ein. */
function placeFarAlt(sky, camera, s) {
  sky.shadowAxes();
  const far = sky.far;
  const { eU, eV, sunDir } = sky;
  const halfZ = FAR.v / 2 / -eV.z;
  const x = camera.position.x * 0.5;
  const z = camera.position.z - (halfZ - FAR.back);
  const tu = FAR.u / far.size;
  const tv = FAR.v / far.size;
  const u = Math.round((eU.x * x) / tu) * tu;
  const sv = eV.z * s;
  const v = Math.round((eV.x * x + eV.z * z - sv) / tv) * tv + sv;
  const cx = u / eU.x;
  const cz = (v - eV.x * cx) / eV.z;
  const cam = far.camera;
  cam.up.set(0, 0, -1);
  cam.position.set(cx, 0, cz).addScaledVector(sunDir, FAR.depth / 2);
  cam.updateMatrix();
  cam.lookAt(cx, 0, cz);
  cam.updateMatrix();
  cam.updateMatrixWorld(true);
  sunUniforms.uFarM.value.multiplyMatrices(BIAS, new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
}
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * Fahrt: Abschnitte { m, kappa, grade, xref } (Meter, Krümmung 1/m, Steigung, Bezugslinie m). karte: 'fein' (Sonne,
 * Punkte 10 bis 80 m voraus) oder 'weit' (Landschaft, 120 bis 480 m voraus, bis 150 m daneben). alt: 'raster' (feine
 * Karte wie bis 13.12.), 'weit' (weite wie bis 16.12.), 'bezug' (Lage des Spielers ohne Bezugslinie). Gibt die mittlere
 * und größte Wanderung (Bruchteil eines Texels) fester Punkte zurück und wie viele Bilder über 0,02 Texel lagen.
 */
function fahrt(sky, abschnitte, { karte = 'fein', alt = '', v = 14 } = {}) {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  camera.position.set(1.8, 1.2, 0);
  camera.lookAt(1.8, 1.2, -10);
  camera.updateMatrixWorld(true);
  // Spieler in S: Lage, Kurs, Höhe
  let X = 0;
  let Z = 0;
  let H = 0;
  let psi = 0.3;
  let s = 1000;
  const dt = 1 / 30;
  const V4 = new THREE.Vector4();
  const pts = [];
  const res = { n: 0, sum: 0, max: 0, ueber: 0, bilder: 0 };
  let prev = null;
  const size = sky.sun.shadow.mapSize.x;
  const texel = (P) => {
    // Punkt in S → Bild: R(−psi) · (P − Spieler)
    const dx = P[0] - X;
    const dz = P[2] - Z;
    const c = Math.cos(psi);
    const si = Math.sin(psi);
    V4.set(dx * c - dz * si, P[1] - H, dx * si + dz * c, 1).applyMatrix4(karte === 'weit' ? sunUniforms.uFarM.value : sky.sun.shadow.matrix);
    return [V4.x * size, V4.y * size];
  };
  for (const a of abschnitte) {
    const xref = a.xref || 0;
    for (let d = 0; d < a.m; d += v * dt) {
      // fahren: ein Bild weiter (Kurs ändert sich mit der Krümmung, Höhe mit der Steigung; die gezeichnete Mitte rückt
      // um (1 − xref · kappa) je Meter s)
      const ds = v * dt;
      const dw = ds * (1 - xref * a.kappa);
      const pm = psi + (a.kappa * ds) / 2;
      X -= Math.sin(pm) * dw;
      Z -= Math.cos(pm) * dw;
      psi += a.kappa * ds;
      H += a.grade * ds;
      s += ds;
      sky.turn(psi);
      if (alt === 'raster') placeAlt(sky, camera, s);
      else if (alt === 'bezug') sky.placeShadow(camera, s, H);
      else sky.placeShadow(camera, s, H, a.kappa, xref);
      if (karte === 'weit') {
        if (alt === 'weit') placeFarAlt(sky, camera, s);
        else sky.far.place(camera, sky.sunDir, sky.farU, sky.farV, sky.farUp, sky.farOff);
      }
      sky.sun.updateMatrixWorld(true);
      sky.sun.target.updateMatrixWorld(true);
      sky.sun.shadow.updateMatrices(sky.sun);
      // feste Punkte: alle 30 Bilder neue, auf Höhe des Wegs, quer versetzt
      if (!pts.length || res.bilder % 30 === 0) {
        pts.length = 0;
        const vor = karte === 'weit' ? [120, 240, 360, 480] : [10, 30, 60, 80];
        const quer = karte === 'weit' ? [-150, -40, 40, 150] : [-8, 0, 8];
        for (const f of vor) {
          for (const q of quer) {
            const fx = -Math.sin(psi);
            const fz = -Math.cos(psi);
            pts.push([X + fx * f + fz * q * -1, H + a.grade * f + 0.5, Z + fz * f + fx * q]);
          }
        }
        prev = null;
      }
      const cur = pts.map(texel);
      if (prev) {
        let mb = 0;
        for (let i = 0; i < cur.length; i++) {
          for (const j of [0, 1]) {
            const dlt = cur[i][j] - prev[i][j];
            const f = Math.abs(dlt - Math.round(dlt));
            res.n++;
            res.sum += f;
            mb = Math.max(mb, f);
          }
        }
        res.max = Math.max(res.max, mb);
        if (mb > 0.02) res.ueber++;
      }
      prev = cur;
      res.bilder++;
    }
  }
  res.mittel = res.sum / Math.max(1, res.n);
  return res;
}

const GERADE = [{ m: 300, kappa: 0, grade: 0 }];
const HANG = [{ m: 300, kappa: 0, grade: 0.06 }];
const KURVE = [{ m: 300, kappa: 1 / 120, grade: 0 }];
const ALLES = [{ m: 120, kappa: 0, grade: 0.04 }, { m: 200, kappa: -1 / 90, grade: -0.03 }, { m: 100, kappa: 0, grade: 0 }, { m: 150, kappa: 1 / 300, grade: 0.05 }];
// Landstraße: Bezugslinie 7,25 m neben der Mitte (course.js KINDS.land.xref), enge Kurven
const LAND = [{ m: 150, kappa: 0, grade: 0.03, xref: 7.25 }, { m: 250, kappa: 1 / 110, grade: -0.02, xref: 7.25 }, { m: 100, kappa: 0, grade: 0, xref: 7.25 }, { m: 250, kappa: -1 / 150, grade: 0.04, xref: 7.25 }];
/** Neuausrichtungen auf dem Weg: die erste nach grenze, jede weitere nach (1 + SH_VOR) · grenze Kurswechsel. */
const neuAus = (weg, grenze) => {
  const dreh = weg.reduce((n, a) => n + Math.abs(a.kappa) * a.m, 0);
  return dreh < grenze ? 0 : 1 + Math.floor((dreh - grenze) / ((1 + SH_VOR) * grenze));
};
const bericht = [];
for (const [name, weg] of [['Gerade', GERADE], ['Steigung 6 %', HANG], ['Kurve R 120 m', KURVE], ['Strecke gemischt', ALLES], ['Landstraße', LAND]]) {
  for (const size of [2048, 1024]) {
    for (const mirror of [false, true]) {
      for (const [karte, grenze] of [['fein', SH_DREH], ['weit', FAR_DREH]]) {
        const r = fahrt(neuerHimmel(size, mirror), weg, { karte });
        // Neuausrichtungen in Kurven (je Neuausrichtung ein Bild, mit S-Kurven und Rundung je Abschnitt eines mehr)
        const erwartet = neuAus(weg, grenze) + weg.length;
        const was = `${name} (${karte === 'fein' ? 'Karte der Sonne' : 'weite Karte'}, ${size}${mirror ? ', Linksverkehr' : ''})`;
        ok(r.mittel < 0.02, `${was}: Raster wandert im Mittel ${r.mittel.toFixed(3)} Texel je Bild`);
        ok(r.ueber <= erwartet, `${was}: ${r.ueber} Bilder mit Sprung im Raster, erwartet höchstens ${erwartet} (Neuausrichtung)`);
        if (size === 2048 && !mirror) bericht.push(`${was}: ${r.mittel.toFixed(4)} Texel je Bild, ${r.ueber} von ${r.bilder} Bildern mit Sprung`);
      }
    }
  }
}
// Gegenproben: Wer eine der Behebungen weglässt, wandert
{
  const g = fahrt(neuerHimmel(), GERADE, { alt: 'raster' });
  const h = fahrt(neuerHimmel(), HANG, { alt: 'raster' });
  const k = fahrt(neuerHimmel(), KURVE, { alt: 'raster' });
  ok(g.mittel < 0.01, `Gegenprobe Gerade: ${g.mittel.toFixed(3)}`);
  ok(h.mittel > 0.03, `Gegenprobe Steigung: Das alte Einrasten wandert nur ${h.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  ok(k.mittel > 0.03, `Gegenprobe Kurve: Das alte Einrasten wandert nur ${k.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  bericht.push(`Gegenprobe (Einrasten bis 13.12.2026): Gerade ${g.mittel.toFixed(4)}, Steigung ${h.mittel.toFixed(3)}, Kurve ${k.mittel.toFixed(3)} Texel je Bild`);
  const wh = fahrt(neuerHimmel(), HANG, { karte: 'weit', alt: 'weit' });
  const wk = fahrt(neuerHimmel(), KURVE, { karte: 'weit', alt: 'weit' });
  ok(wh.mittel > 0.03, `Gegenprobe weite Karte an der Steigung: wandert nur ${wh.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  ok(wk.mittel > 0.03, `Gegenprobe weite Karte in der Kurve: wandert nur ${wk.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  bericht.push(`Gegenprobe (weite Karte bis 16.12.2026): Steigung ${wh.mittel.toFixed(3)}, Kurve ${wk.mittel.toFixed(3)} Texel je Bild`);
  const BOGEN = [{ m: 300, kappa: 1 / 110, grade: 0, xref: 7.25 }];
  const bf = fahrt(neuerHimmel(), BOGEN, { alt: 'bezug' });
  const bw = fahrt(neuerHimmel(), BOGEN, { karte: 'weit', alt: 'bezug' });
  ok(bf.mittel > 0.03 && bw.mittel > 0.03, `Gegenprobe Landstraßenkurve ohne Bezugslinie: wandert nur ${bf.mittel.toFixed(3)} / ${bw.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  bericht.push(`Gegenprobe (Landstraßenkurve R 110 m ohne Bezugslinie, bis 16.12.2026): Karte der Sonne ${bf.mittel.toFixed(3)}, weite ${bw.mittel.toFixed(3)} Texel je Bild`);
}
// Eine enge Landstraßenkurve (R 110 m) mit 100 km/h: höchstens 1,5 Neuausrichtungen der Karte der Sonne je Sekunde
// (bis 16.12.2026 alle 4° ohne Vorlauf: 3,6 je Sekunde)
{
  const r = fahrt(neuerHimmel(), [{ m: 600, kappa: 1 / 110, grade: 0, xref: 7.25 }], { v: 100 / 3.6 });
  const je = r.ueber / (r.bilder / 30);
  ok(je <= 1.5, `enge Kurve: ${je.toFixed(1)} Neuausrichtungen je Sekunde`);
  bericht.push(`enge Landstraßenkurve R 110 m bei 100 km/h: ${je.toFixed(2)} Neuausrichtungen je Sekunde (bis 16.12.2026: ${((100 / 3.6 / 110) / ((4 * Math.PI) / 180)).toFixed(1)})`);
}
// Beide Kästen bleiben in Fahrtrichtung (höchstens SH_DREH bzw. FAR_DREH daneben) und decken den Boden vor der Kamera
{
  const sky = neuerHimmel();
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  camera.position.set(1.8, 1.2, 0);
  camera.lookAt(1.8, 1.2, -10);
  camera.updateMatrixWorld(true);
  for (let i = 0; i < 400; i++) {
    sky.turn(i * 0.004);
    sky.placeShadow(camera, 1000 + i * 0.4, 0);
    sky.far.place(camera, sky.sunDir, sky.farU, sky.farV, sky.farUp, sky.farOff);
    const up = sky.sun.shadow.camera.up;
    const winkel = Math.atan2(-up.x, -up.z);
    ok(Math.abs(winkel) <= SH_DREH + 1e-9, `Kasten ${((winkel * 180) / Math.PI).toFixed(1)}° neben der Fahrtrichtung`);
    const upF = sky.far.camera.up;
    const winkelF = Math.atan2(-upF.x, -upF.z);
    ok(Math.abs(winkelF) <= FAR_DREH + 1e-9, `weiter Kasten ${((winkelF * 180) / Math.PI).toFixed(1)}° neben der Fahrtrichtung`);
    sky.sun.updateMatrixWorld(true);
    sky.sun.target.updateMatrixWorld(true);
    sky.sun.shadow.updateMatrices(sky.sun);
    for (const p of [[0, 0, 0], [-12, 0, 0], [12, 0, 0], [0, 0, -100], [0, 0, 25]]) {
      const v = new THREE.Vector4(...p, 1).applyMatrix4(sky.sun.shadow.matrix);
      ok(v.x > 0.02 && v.x < 0.98 && v.y > 0.02 && v.y < 0.98, `Punkt ${p} liegt außerhalb des Schattenkastens (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
    }
    for (const p of [[0, 0, 0], [-150, 0, -100], [150, 0, -100], [0, 0, -600], [-120, 0, -500], [120, 0, -500], [0, 0, 60]]) {
      const v = new THREE.Vector4(...p, 1).applyMatrix4(sunUniforms.uFarM.value);
      ok(v.x > 0.02 && v.x < 0.98 && v.y > 0.02 && v.y < 0.98, `Punkt ${p} liegt außerhalb der weiten Karte (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
    }
  }
}

// Die Sonne im Umgebungsbild (Spiegelungen in Lack und Glas) steht dort, wo das Licht herkommt – auch im Linksverkehr
// (world/spiegel.js: Die Simulation ist seitenverkehrt, das Bild wird zurückgespiegelt). Die Welt dreht das im
// Kartenrahmen gebackene Bild mit envRotation (three.js: die Sonne sunDirMap erscheint bei R_y(Winkel) · sunDirMap) und
// muss die Sonne der Simulation treffen; das Cockpit wird nicht mitgespiegelt und braucht Sonne und Drehung, wie das
// Bild sie zeigt (bildSonne, bildEnvRotation). Code-Audit 11 R44-D1, 20.12.2026: Im Linksverkehr stand die Sonne im
// Umgebungsbild vorn, wo sie hinten stand, und das Licht im Cockpit fiel von der anderen Seite. Gegenprobe ohne den Fix:
// rot im Linksverkehr.
{
  const Y = new THREE.Vector3(0, 1, 0);
  const nah = (a, b) => !!a && !!b && a.distanceTo(b) < 1e-6;
  const fmt = (v) => (v ? `(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})` : String(v));
  for (const mirror of [false, true]) {
    const sky = neuerHimmel(2048, mirror);
    for (let i = 0; i < 64; i++) {
      const psi = -Math.PI + (i * 2 * Math.PI) / 64 + 0.013;
      sky.turn(psi);
      const lage = `${mirror ? 'Linksverkehr' : 'Rechtsverkehr'}, Kurs ${psi.toFixed(2)}`;
      const welt = sky.sunDirMap.clone().applyAxisAngle(Y, sky.scene.environmentRotation.y);
      ok(nah(welt, sky.sunDir), `${lage}: Sonne im Umgebungsbild der Welt ${fmt(welt)}, Licht ${fmt(sky.sunDir)}`);
      const bild = mirror ? sky.sunDir.clone().setX(-sky.sunDir.x) : sky.sunDir.clone();
      ok(nah(sky.bildSonne, bild), `${lage}: Sonne fürs Cockpit ${fmt(sky.bildSonne)}, im Bild ${fmt(bild)}`);
      const cockpit = sky.bildEnvRotation ? sky.sunDirMap.clone().applyAxisAngle(Y, sky.bildEnvRotation.y) : null;
      ok(nah(cockpit, bild), `${lage}: Sonne im Umgebungsbild des Cockpits ${fmt(cockpit)}, im Bild ${fmt(bild)}`);
    }
  }
  // main.js gibt dem Cockpit beides so, wie das Bild es zeigt
  const { readFileSync } = await import('node:fs');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/cockpit\.scene\.environmentRotation\.copy\(sky\.bildEnvRotation\)/.test(main) && !/sky\.envRotation/.test(main), 'main.js: das Cockpit dreht sein Umgebungsbild nicht mit sky.bildEnvRotation');
  ok(/sunDir: sky\.bildSonne\b/.test(main) && !/sky\.sunDir\b/.test(main), 'main.js: das Cockpit bekommt nicht sky.bildSonne als Sonne');
  bericht.push('Sonne im Umgebungsbild: Welt und Cockpit in Rechts- und Linksverkehr je 64 Kurse');
}

for (const z of bericht) console.log('  ' + z);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);
