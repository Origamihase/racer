// Die Bilder der Waren im Menü beim Mitleidskauf (src/ui/kauftafel.js): von jedem Mitbringsel, das Mini Adam kaufen kann, das
// 3D-Modell, das er nachher in der Hand hält, freigestellt und mit hellem Rand wie ein Aufkleber.
//
//   node tools/mitbringsel-bilder.mjs           nach jeder Änderung an einem Mitbringsel und nach jedem neuen
//   node tools/mitbringsel-bilder.mjs ordner    woandershin (zum Ansehen, bevor es die alten ersetzt)
//
// Schreibt docs/mitbringsel.webp (alle auf einem Bogen), src/ui/kaufbilder.js (wo auf dem Bogen welches liegt) und
// tools/lib/mitbringsel-mass.json (wie die Modelle dabei aussahen). Ob das alles noch passt, prüft tools/kauftafel-test.mjs.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ZIEL = process.argv[2] ? resolve(process.argv[2]) : null;
/** Ein Bild: so viele Pixel breit und hoch (auf der Tafel höchstens 72, bei doppelter Auflösung), rand: der helle Saum. */
const BILD = { px: 144, mal: 3, rand: 3.5, spalten: 8, guete: 0.86 };

// Im Browser: jedes Ding einmal zeichnen und auf den Bogen setzen
const seite = `
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildMitbringsel } from './src/models/mitbringsel.js';
import { mass, menueDinge } from './tools/lib/mitbringsel-mass.mjs';
const B = ${JSON.stringify(BILD)};
const dinge = menueDinge();
const gross = B.px * B.mal;
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setSize(gross, gross);
r.setClearColor(0, 0);
r.toneMapping = THREE.ACESFilmicToneMapping;
r.toneMappingExposure = 0.96;
const szene = new THREE.Scene();
szene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
szene.environmentIntensity = 0.55;
const sonne = new THREE.DirectionalLight(0xfff2dc, 2.3);
sonne.position.set(-1.2, 2.2, 2.6);
szene.add(sonne, new THREE.HemisphereLight(0xffffff, 0xd9c3a8, 0.55));
const cam = new THREE.PerspectiveCamera(20, 1, 0.01, 10);
const blick = new THREE.Vector3(0.24, 0.2, 1).normalize();
const p = new THREE.Vector3();
const flaeche = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const bogen = flaeche(B.px * B.spalten, B.px * Math.ceil(dinge.length / B.spalten));
const auf = bogen.getContext('2d');
auf.imageSmoothingQuality = 'high';
const masse = {};
for (const [i, name] of dinge.entries()) {
  const g = buildMitbringsel(name);
  masse[name] = mass(g);
  // (die Materialien des Spiels biegen die Welt: Hier reichen schlichte mit denselben Werten)
  g.traverse((o) => {
    if (!o.material) return;
    const { color, map, roughness = 0.8, transparent, opacity, depthWrite, vertexColors, isMeshBasicMaterial } = o.material;
    const Art = isMeshBasicMaterial ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
    o.material = new Art({ color, map, transparent, opacity, depthWrite, vertexColors, ...(isMeshBasicMaterial ? {} : { roughness }) });
  });
  szene.add(g);
  // so nah heran, dass das Ding den Platz ausfüllt
  const punkte = [];
  g.traverse((o) => {
    const a = o.geometry?.attributes.position;
    for (let k = 0; a && k < a.count; k += 3) punkte.push(new THREE.Vector3().fromBufferAttribute(a, k));
  });
  const mitte = new THREE.Box3().setFromPoints(punkte).getCenter(new THREE.Vector3());
  let weit = 1;
  for (let k = 0; k < 6; k++) {
    cam.position.copy(mitte).addScaledVector(blick, weit);
    cam.lookAt(mitte);
    cam.updateMatrixWorld(true);
    const [x0, x1, y0, y1] = punkte.reduce((m, q) => (p.copy(q).project(cam), [Math.min(m[0], p.x), Math.max(m[1], p.x), Math.min(m[2], p.y), Math.max(m[3], p.y)]), [9, -9, 9, -9]);
    const h = Math.tan((cam.fov * Math.PI) / 360) * weit;
    mitte.add(p.set(((x0 + x1) / 2) * h, ((y0 + y1) / 2) * h, 0).applyQuaternion(cam.quaternion));
    weit *= Math.max(x1 - x0, y1 - y0) / 2 / (1 - (2 * B.rand + 3) / B.px);
  }
  cam.position.copy(mitte).addScaledVector(blick, weit);
  cam.lookAt(mitte);
  r.render(szene, cam);
  szene.remove(g);
  const [x, y] = [(i % B.spalten) * B.px, Math.floor(i / B.spalten) * B.px];
  // der Saum: der Umriss in Creme, einmal ringsum
  const saum = flaeche(gross, gross);
  const s = saum.getContext('2d');
  s.drawImage(r.domElement, 0, 0);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#fff6e2';
  s.fillRect(0, 0, gross, gross);
  for (let k = 0; k < 24; k++) auf.drawImage(saum, x + Math.cos((k / 24) * 2 * Math.PI) * B.rand, y + Math.sin((k / 24) * 2 * Math.PI) * B.rand, B.px, B.px);
  auf.drawImage(r.domElement, x, y, B.px, B.px);
}
window.__fertig = { dinge, masse, bild: bogen.toDataURL('image/webp', B.guete), groesse: [bogen.width, bogen.height] };
`;
const { outputFiles } = await esbuild.build({ stdin: { contents: seite, resolveDir: ROOT, sourcefile: 'bilder.js' }, bundle: true, format: 'iife', write: false, logLevel: 'error', define: { __BUILD__: '"bilder"' } });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
await page.setContent('<body></body>');
await page.addScriptTag({ content: outputFiles[0].text });
const { dinge, masse, bild, groesse } = await page.evaluate(() => window.__fertig);
await browser.close();

const webp = Buffer.from(bild.split(',')[1], 'base64');
const stand = createHash('sha256').update(webp).digest('hex').slice(0, 8);
const js = `// Von tools/mitbringsel-bilder.mjs geschrieben, nicht von Hand ändern: wo auf docs/mitbringsel.webp welches Mitbringsel liegt.
const BOGEN = {
  datei: 'mitbringsel.webp?v=${stand}',
  spalten: ${BILD.spalten},
  dinge: [
${dinge.map((d) => `    '${d}',`).join('\n')}
  ],
};

/** Der Ausschnitt des Bogens für das Mitbringsel ding als CSS (Hintergrund eines quadratischen Felds), null: kein Bild. */
export function bildLage(ding) {
  const { datei, spalten, dinge } = BOGEN;
  const i = dinge.indexOf(ding);
  if (i < 0) return null;
  const reihen = Math.ceil(dinge.length / spalten);
  return {
    backgroundImage: \`url(\${datei})\`,
    backgroundSize: \`\${spalten * 100}% \${reihen * 100}%\`,
    backgroundPosition: \`\${((i % spalten) / (spalten - 1)) * 100}% \${(Math.floor(i / spalten) / Math.max(1, reihen - 1)) * 100}%\`,
  };
}
`;
const json = `{\n${Object.entries(masse).map(([d, m]) => `  "${d}": ${JSON.stringify(m)}`).join(',\n')}\n}\n`;
if (ZIEL) {
  mkdirSync(ZIEL, { recursive: true });
  for (const [name, inhalt] of [['mitbringsel.webp', webp], ['kaufbilder.js', js], ['mitbringsel-mass.json', json]]) writeFileSync(join(ZIEL, name), inhalt);
} else {
  writeFileSync(join(ROOT, 'docs', 'mitbringsel.webp'), webp);
  writeFileSync(join(ROOT, 'src', 'ui', 'kaufbilder.js'), js);
  writeFileSync(join(ROOT, 'tools', 'lib', 'mitbringsel-mass.json'), json);
}
console.log(`${dinge.length} Mitbringsel, ${groesse.join(' × ')}, ${(webp.length / 1024).toFixed(0)} KB`);
