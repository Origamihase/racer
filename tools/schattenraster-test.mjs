// Schattenraster der Sonne (world/sky.js placeShadow, Testfahrt Wüstenrot 13.12.2026: „schneller Wechsel zwischen
// Licht und Schatten“): Das Raster der Schattenkarte liegt fest auf der Welt, auch an Steigungen und in Kurven. Sonst
// fallen die Treppchen an den Schattenkanten in jedem Bild anders, und die Kanten krisseln beim Fahren.
//
// Die Welt im Bild ist die Welt der Simulation (S, dort steht die Sonne fest), um den Kurs psi gedreht und so
// verschoben, dass der Spieler im Ursprung steht (curve.js, course.fill): Ein fester Punkt P liegt im Bild bei
// R(−psi) · (P − Lage des Spielers). Hier fährt ein Spieler eine Folge aus Geraden, Steigungen und Kurven; für feste
// Punkte am Weg wird Bild für Bild gemessen, um wie viel ihr Texel in der Schattenkarte springt. Fest auf der Welt
// heißt: um ganze Texel. Erlaubt sind nur die Bilder, in denen sich der Kasten nach der Kurve neu ausrichtet (SH_DREH).
// Gegenprobe: das Einrasten wie bis 13.12.2026 (nur auf das Rücken mit s) wandert an Steigungen und in Kurven.
import * as THREE from 'three';

const { Sky, SH_DREH } = await import('../src/world/sky.js');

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
  sky.shU = sky.eU.clone();
  sky.shV = sky.eV.clone();
  sky.shOdo = null;
  sky.shadowK = 0;
  sky.shadowBox();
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

/**
 * Fahrt: Abschnitte { m, kappa, grade } (Meter, Krümmung 1/m, Steigung). Gibt je Bild die mittlere und größte Wanderung
 * (Bruchteil eines Texels) fester Punkte zurück und wie viele Bilder über 0,02 Texel lagen.
 */
function fahrt(sky, abschnitte, alt = false, v = 14) {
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
  const texel = (P) => {
    // Punkt in S → Bild: R(−psi) · (P − Spieler)
    const dx = P[0] - X;
    const dz = P[2] - Z;
    const c = Math.cos(psi);
    const si = Math.sin(psi);
    V4.set(dx * c - dz * si, P[1] - H, dx * si + dz * c, 1).applyMatrix4(sky.sun.shadow.matrix);
    const size = sky.sun.shadow.mapSize.x;
    return [V4.x * size, V4.y * size];
  };
  for (const a of abschnitte) {
    for (let d = 0; d < a.m; d += v * dt) {
      // fahren: ein Bild weiter (Kurs ändert sich mit der Krümmung, Höhe mit der Steigung)
      const ds = v * dt;
      const pm = psi + (a.kappa * ds) / 2;
      X -= Math.sin(pm) * ds;
      Z -= Math.cos(pm) * ds;
      psi += a.kappa * ds;
      H += a.grade * ds;
      s += ds;
      sky.turn(psi);
      if (alt) placeAlt(sky, camera, s);
      else sky.placeShadow(camera, s, H);
      sky.sun.updateMatrixWorld(true);
      sky.sun.target.updateMatrixWorld(true);
      sky.sun.shadow.updateMatrices(sky.sun);
      // feste Punkte: alle 30 Bilder neue, 10 bis 80 m voraus, quer versetzt, auf Höhe des Wegs
      if (!pts.length || res.bilder % 30 === 0) {
        pts.length = 0;
        for (const f of [10, 30, 60, 80]) {
          for (const q of [-8, 0, 8]) {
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
const bericht = [];
for (const [name, weg] of [['Gerade', GERADE], ['Steigung 6 %', HANG], ['Kurve R 120 m', KURVE], ['Strecke gemischt', ALLES]]) {
  for (const size of [2048, 1024]) {
    for (const mirror of [false, true]) {
      const r = fahrt(neuerHimmel(size, mirror), weg);
      // Neuausrichtungen in einer Kurve: je SH_DREH Kurswechsel ein Bild
      const dreh = weg.reduce((n, a) => n + Math.abs(a.kappa) * a.m, 0) / SH_DREH + 1;
      // (im Mittel mit den Bildern der Neuausrichtung: in der Kurve R 120 m rund jedes 23. Bild, je etwa 0,25 Texel)
      ok(r.mittel < 0.02, `${name} (${size}${mirror ? ', Linksverkehr' : ''}): Raster wandert im Mittel ${r.mittel.toFixed(3)} Texel je Bild`);
      ok(r.ueber <= dreh * 1.5 + 1, `${name} (${size}${mirror ? ', Linksverkehr' : ''}): ${r.ueber} Bilder mit Sprung im Raster, erwartet höchstens ${Math.ceil(dreh * 1.5 + 1)} (Neuausrichtung)`);
      if (size === 2048 && !mirror) bericht.push(`${name}: ${r.mittel.toFixed(4)} Texel je Bild, ${r.ueber} von ${r.bilder} Bildern mit Sprung`);
    }
  }
}
// Gegenprobe: das alte Einrasten wandert an der Steigung und in der Kurve, auf der Geraden nicht
{
  const g = fahrt(neuerHimmel(), GERADE, true);
  const h = fahrt(neuerHimmel(), HANG, true);
  const k = fahrt(neuerHimmel(), KURVE, true);
  ok(g.mittel < 0.01, `Gegenprobe Gerade: ${g.mittel.toFixed(3)}`);
  ok(h.mittel > 0.03, `Gegenprobe Steigung: Das alte Einrasten wandert nur ${h.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  ok(k.mittel > 0.03, `Gegenprobe Kurve: Das alte Einrasten wandert nur ${k.mittel.toFixed(3)} Texel – die Probe sieht nichts`);
  bericht.push(`Gegenprobe (Einrasten bis 13.12.2026): Gerade ${g.mittel.toFixed(4)}, Steigung ${h.mittel.toFixed(3)}, Kurve ${k.mittel.toFixed(3)} Texel je Bild`);
}
// Der Kasten bleibt in Fahrtrichtung (höchstens SH_DREH daneben) und deckt den Boden um die Kamera
{
  const sky = neuerHimmel();
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  camera.position.set(1.8, 1.2, 0);
  camera.lookAt(1.8, 1.2, -10);
  camera.updateMatrixWorld(true);
  for (let i = 0; i < 400; i++) {
    sky.turn(i * 0.004);
    sky.placeShadow(camera, 1000 + i * 0.4, 0);
    const up = sky.sun.shadow.camera.up;
    const winkel = Math.atan2(-up.x, -up.z);
    ok(Math.abs(winkel) <= SH_DREH + 1e-9, `Kasten ${((winkel * 180) / Math.PI).toFixed(1)}° neben der Fahrtrichtung`);
    sky.sun.updateMatrixWorld(true);
    sky.sun.target.updateMatrixWorld(true);
    sky.sun.shadow.updateMatrices(sky.sun);
    for (const p of [[0, 0, 0], [-12, 0, 0], [12, 0, 0], [0, 0, -100], [0, 0, 25]]) {
      const v = new THREE.Vector4(...p, 1).applyMatrix4(sky.sun.shadow.matrix);
      ok(v.x > 0.02 && v.x < 0.98 && v.y > 0.02 && v.y < 0.98, `Punkt ${p} liegt außerhalb des Schattenkastens (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
    }
  }
}

for (const z of bericht) console.log('  ' + z);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);
