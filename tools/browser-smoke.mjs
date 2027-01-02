// Browser-Probe: lädt das gebaute Spiel (docs/index.html, so wie GitHub Pages es ausliefert) in einem echten Chromium
// und fährt es kurz an. Fällt durch, wenn die Seite einen Fehler wirft oder etwas davon nicht klappt:
//   Titelbild erscheint – Fahrt startet – die Spielschleife fährt den Wagen in Echtzeit vorwärts –
//   der Zwischenstand landet im Spielstand – Pause und Weiter – das Bild ist nicht leer – im Linksverkehr sitzen die
//   Kameras der Welt gespiegelt im Wagen, und der Wasserfilm liegt auf der Scheibe des Cockpits – eine Grafikstufe
//   ohne Schatten hält keine Schattenkarte – ein verlorener Grafik-Kontext pausiert, nach der Wiederherstellung geht
//   es weiter, und solange er fehlt, wird kein Bild aus der leeren Leinwand genommen – auf einer Grafik ohne
//   Farbpuffer in Gleitkomma ist die Welt zu sehen – neu geladen mitten im Stream, ist er gebucht – zwei Tabs buchen
//   keinen Stream doppelt – ist der Speicher voll, steht ein Hinweis am Rand (auf Touch in der Fahrt kurz oben, in den
//   Menüs als Zeile mit ⓘ in der Karte, auf nichts) – ohne Web Audio (fehlt oder wirft)
//   startet der Stream still – „So steuerst du“ liegt in keinem Format auf Navi-Zeile oder Gruß – läuft game.js gar
//   nicht (der Browser versteht es nicht), sagt es das Ladebild – ein verdeckter Tab lädt bis zum Titel.
//
//   npm run smoke                     (braucht Playwright und Chromium: npm ci && npx playwright install chromium)
//   SMOKE_BILD=probe.png npm run smoke   legt zusätzlich ein Bildschirmfoto ab (der Fahrt, oder dort, wo es hakte)
import { chromium } from 'playwright';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zeigtFehler } from './lib/konsole.mjs';
import { mitschreiben } from './lib/fassungen.mjs';
import { speicherFuellen, zeileMessen, speicherVollTouch } from './lib/speicherzeile.mjs';
import { menuTextProbe, RECHNER, titelAmRechner } from './lib/menutext.mjs';
import { CAR_TYPES } from '../src/models/vehicles.js';
import { fillTemplate, JOB_TEMPLATES } from '../src/data.js';
import { STAPEL } from '../src/game/durchsagen.js';
import { AKTIV_JOBS } from '../src/game/fivejobs.js';
import { cleanStream } from '../src/save.js';
import { KLEINSTE } from '../src/ui/sicht.js';

const docs = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const seite = pathToFileURL(join(docs, 'index.html')).href + '?debug';
const fehler = [];
// Laden und Neuladen des Spiels: nur, bis die neue Seite steht (commit), dann wartet jeder Schritt selbst im Takt auf den
// Titel. Auf „load“ zu warten, mit Playwrights Frist von 30 s, brach auf der Software-Grafik der CI ab (Code-Audit 10,
// Befund P3: „Neu laden mitten im Stream“, page.reload: Timeout 30000ms exceeded, dreimal).
const NAV = { waitUntil: 'commit', timeout: 90_000 };
// „Losfahren“ wartet, bis alle Programme der Grafikkarte da sind (main/aufwaermen.js, seit 29.12.2026 läuft das unter dem
// Titel weiter): auf der Software-Grafik der CI bis zu 50 s, vorher steckte die Zeit im Warten auf den Titel. Auch der Klick
// selbst: Playwright meldet ihn erst als fertig, wenn die Seite wieder antwortet.
const LOS = 180_000;
let schritt = '';
const pruefe = (ok, was) => {
  if (!ok) throw new Error(was);
};
// Ein Handy in neuer Größe. Die Seite stellt ihren Maßstab bei resize (ui/seitenmass.js). Das Ereignis kommt erst mit dem
// nächsten gezeichneten Bild, auf der Software-Grafik der CI oft lange nach der Messung: Am 2.1.2027 maß die Probe 568 × 320
// noch im Maßstab von 412 × 390. Darum hier gleich selbst melden. Zurück kommt die Größe, in der die Seite ausgelegt ist.
const fensterAmHandy = async (seite, width, height) => {
  await seite.setViewportSize({ width, height });
  return seite.evaluate(() => {
    window.dispatchEvent(new Event('resize'));
    return [innerWidth, innerHeight];
  });
};

let page;
let kontextWeg = false;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  page.on('pageerror', (e) => fehler.push(`Seitenfehler: ${e.message}`));
  // (auch Warnungen der Grafik: WebGL und three.js melden ihre Fehler so – lib/konsole.mjs; nach dem erzwungenen
  // Kontextverlust unten ohne die Meldungen, die three.js dann ohne Wirkung schreibt)
  page.on('console', (m) => {
    if (zeigtFehler(m, kontextWeg)) fehler.push(`Konsole: ${m.text()}`);
  });
  // Software-Grafik (SwiftShader) schafft nur wenige Bilder je Sekunde: auf Fortschritt warten statt auf eine feste Zeit.
  const faehrt = async (ab, was, timeout = 30_000) => {
    try {
      await page.waitForFunction((km) => __MA.game.odometer > km, ab, { timeout });
    } catch {
      // Auch bei blockierter Seite muss die Probe mit einer Fehlermeldung enden.
      const z = await Promise.race([lies(), page.waitForTimeout(3000)]).catch(() => null);
      throw new Error(`${was}, nach ${timeout / 1000} s: ${z ? `${z.km.toFixed(1)} m, ${z.kmh.toFixed(0)} km/h, Zustand ${z.state}` : 'die Seite antwortet nicht'}`);
    }
  };
  const lies = () => page.evaluate(() => ({ state: __MA.state, km: __MA.game.odometer, kmh: __MA.game.player.speed * 3.6 }));

  schritt = 'Laden bis zum Titelbild';
  let t0 = Date.now();
  // (der Lader in index.html meldet nur, wenn game.js geladen, aber nie gelaufen ist – nie bei einem gewöhnlichen
  // Laden; das Ladebild ist nach dem Titel fort, darum merkt sich die Seite, was es bis dahin sagte)
  // Nur im ersten Tab prüfen wir jede Zeichnung der Grafikkarte. Die anderen Tabs laden ohne diese Messung.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const st = document.querySelector('.load-status');
      if (st) new MutationObserver(() => st.dataset.fehler && (window.__ladeFehler = st.textContent)).observe(st, { attributes: true, childList: true });
    });
    // Wie viele Programme der Treiber für das erste Bild des Titels baut (jedes hält die Seite auf dem Laptop des Eigentümers
    // rund 50 ms an): three.js fragt nach jedem genau einmal
    let programme = 0;
    let alle = 0;
    const info = WebGL2RenderingContext.prototype.getProgramInfoLog;
    WebGL2RenderingContext.prototype.getProgramInfoLog = function (...a) {
      programme++;
      alle++;
      return info.apply(this, a);
    };
    const bild = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => bild((t) => {
      programme = 0;
      fn(t);
    });
    // die Shader-Programme genau am Ende des Aufwärmens (Marke ma:compiled, main/aufwaermen.js), vor dem ersten Bild der Fahrt
    const mark = performance.mark.bind(performance);
    performance.mark = (n, ...a) => {
      if (n === 'ma:menue') {
        // (im nächsten Bild: Was liegt dann in der Mitte von „Losfahren“ obenauf?)
        bild(() => {
          const r = document.querySelector('.screen-title [data-action="start"]').getBoundingClientRect();
          window.__menueDa = { oben: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-action]')?.dataset.action ?? null, ladebild: !!document.querySelector('#loading:not(.done)'), bild: performance.getEntriesByName('ma:frame').length };
        });
      }
      if (n === 'ma:frame') Object.assign(window, { __ersteProgramme: programme, __bisTitel: alle });
      if (n === 'ma:compiled' && window.__MA) {
        window.__programmeGeladen = __MA.renderer.info.programs.map((p) => p.cacheKey);
        // … und welche Szenen dabei das Umgebungsbild des Himmels hatten (Code-Audit 11 R43-L1)
        window.__umgebungGeladen = { cockpit: !!__MA.cockpit.scene.environment, facecam: !!__MA.facecam.scene.environment };
        // … und ob die Karte des Navis bereitliegt: ihre Texturen angelegt, das erste Stück gemalt
        const karte = __MA.cockpit.screen.navi?.painter;
        window.__naviGeladen = !!karte?.warp?.ready && !!karte.stueckCtx;
      }
      return mark(n, ...a);
    };
  });
  await page.addInitScript(mitschreiben);
  await page.goto(seite, NAV);
  await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 120_000, polling: 500 });
  pruefe(await page.isVisible('.screen-title'), 'Titelbild ist nicht sichtbar');
  const ladeFehler = await page.evaluate(() => window.__ladeFehler);
  pruefe(!ladeFehler, `Das Ladebild meldete beim Laden einen Fehler: ${ladeFehler}`);
  // Das Menü liegt schon über dem Ladebild und lässt sich bedienen, während die Programme des Titels entstehen, eins nach dem
  // anderen. Sein erstes Bild baut dann fast keins mehr (#539, 31.12.2026: Es baute 54 am Stück, vom Menü sah man so lange nichts)
  await page.waitForFunction(() => performance.getEntriesByName('ma:frame').length > 0, null, { timeout: LOS, polling: 250 });
  const start = await page.evaluate(() => ({ ...window.__menueDa, programme: window.__ersteProgramme, alle: window.__bisTitel }));
  pruefe(start.oben === 'start' && start.ladebild && !start.bild, `Vor dem ersten 3D-Bild ist das Menü nicht zu bedienen: ${JSON.stringify(start)}`);
  pruefe(start.programme <= 8, `Das erste Bild des Titels baut ${start.programme} Programme am Stück, so lange steht das Menü still`);
  // … und davor entsteht nur, was es zeigt: Jedes weitere hielt das 3D-Bild auf dem Laptop rund 60 ms auf (1.1.2027: 64 statt 51)
  pruefe(start.alle <= 56, `Bis zum ersten Bild des Titels entstehen ${start.alle} Programme, es braucht rund 50`);
  console.log(`✓ Titelbild nach ${((Date.now() - t0) / 1000).toFixed(1)} s, das Menü schon davor, bis dahin ${start.alle} Programme, im ersten Bild noch ${start.programme}`);

  schritt = 'Fahrt starten';
  await page.evaluate(() => {
    __MA.tips?.stop?.();
    __MA.start();
    __MA.skipIntro();
  });
  // Shader-Programme vor der Fahrt (main/aufwaermen.js übersetzt sie vor und unter dem Titel, der Start holt den Rest nach;
  // später darf keins mehr mitten in der Fahrt entstehen). Der Stand von genau dem Ende des Aufwärmens, nicht von jetzt:
  // Was erst ein Bild der Fahrt übersetzte, zählte sonst je nach Rechner mit oder nicht (Audit 11, Runde 18)
  const programme = () => page.evaluate(() => __MA.renderer.info.programs.map((p) => p.cacheKey));
  const beimLaden = await page.evaluate(() => window.__programmeGeladen);
  pruefe(Array.isArray(beimLaden) && beimLaden.length > 0, 'Prüfung: kein Stand der Shader-Programme am Ende des Aufwärmens (Marke ma:compiled)');
  const geladen = new Set(beimLaden);
  // Cockpit und Facecam übersetzen mit dem Umgebungsbild des Himmels, wenn es eins gibt – beide schon beim Aufwärmen
  // (Code-Audit 11 R43-L1, 20.12.2026: Die Facecam bekam es erst beim ersten Wetterwechsel, sky.updateEnv, und three.js
  // übersetzte ihren Mini Adam dann mitten in der Fahrt neu. Nur je nach Wetter beim Laden sichtbar, darum hier der Stand
  // vom Ende des Aufwärmens)
  const umgebung = await page.evaluate(() => window.__umgebungGeladen);
  pruefe(umgebung && umgebung.cockpit === umgebung.facecam, `Beim Aufwärmen hat nicht jede Szene das Umgebungsbild des Himmels: ${JSON.stringify(umgebung)}`);
  // (24.12.2026: Beides entstand erst mit dem ersten Navi-Ziel, und auf dem Laptop des Besitzers stockte die Fahrt dabei)
  pruefe(await page.evaluate(() => window.__naviGeladen), 'Beim Aufwärmen wurde die Karte des Navis nicht vorbereitet (cockpit.screen.vorwaermen)');

  await page.waitForFunction(() => __MA.state === 'drive', null, { timeout: 30_000 });
  const a = await lies();
  console.log(`✓ Fahrt läuft (${a.kmh.toFixed(0)} km/h)`);

  schritt = 'erstes Bild der Fahrt';
  // Die Software-Grafik der CI baut die Fassungen der Programme beim ersten Zeichnen. Erst ein späteres
  // Bild wartet darauf. Am 29.12.2026 dauerte das 13 bis 53 s. Diese Zeit gehört noch zum Start.
  t0 = Date.now();
  await faehrt(a.km, 'Nach dem Start kommt kein zweites Bild', 120_000);
  // Die CPU kann schon mehrere Schritte voraus sein. Das Bild vom Browser abholen, damit auch die Grafik fertig ist.
  await page.screenshot({ timeout: 120_000 });
  a.km = (await lies()).km;
  console.log(`✓ erstes Bild der Fahrt (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

  schritt = 'Spielschleife in Echtzeit';
  t0 = Date.now();
  // Nach der Ausfahrt aus dem Ladepark rollt der Wagen. Für die nächsten fünf Meter die Taste für Strom halten.
  await page.keyboard.down('ArrowUp');
  await faehrt(a.km + 5, `Wagen kommt nicht voran, er stand bei ${a.km.toFixed(1)} m`);
  await page.keyboard.up('ArrowUp');
  const b = await lies();
  pruefe(b.state === 'drive', `Zustand nach der Fahrt: ${b.state}`);
  console.log(`✓ Spielschleife fährt (5 m in ${((Date.now() - t0) / 1000).toFixed(1)} s)`);

  schritt = 'Shader vorgewärmt';
  // was es sonst erst beim ersten Mal gibt: Rempler (Aufkleber, Wölkchen), offenes Fahrerfenster, Polizei, Regen
  // auf der Scheibe (Vorpass), die Drohnensicht, seit Code-Audit 11 (L2) die Rückfahrkamera (baut sich erst beim
  // ersten R) – je ein paar Bilder; danach kein neues Programm
  await page.evaluate(() => {
    __MA.view = 'cockpit';
    __MA.cockpit.rear.update(0, true, 0);
    __MA.redraw(true);
    __MA.game.player.damage.hit('front');
    __MA.tesla.setWindow(0.5);
    // (die Fahrt beginnt im Ladepark, abseits der Autobahn: Dorthin schickt der Verkehr keine Polizei – Audit 11, R9-V2.
    // Für das Vorwärmen kommt sie trotzdem, wie bis dahin auf die Autobahn, die gerade zu sehen ist)
    const T = __MA.traffic;
    const passiv = T.passive;
    T.passive = false;
    T.police(__MA.game.player.s, 'PROBE');
    T.passive = passiv;
    __MA.rain(1);
    for (let i = 0; i < 4; i++) __MA.step(1 / 30);
    __MA.view = 'drone';
    for (let i = 0; i < 4; i++) __MA.step(1 / 30);
    __MA.view = 'cockpit';
    __MA.tesla.setWindow(0);
    __MA.rain(0);
  });
  // … und jede Fahrzeugart einmal wirklich im Bild, mit und ohne Bremslicht, Blinker und Blaulicht: Die Polizei oben kommt
  // von hinten und war in keinem der Bilder zu sehen. Dass ihre Aufschrift erst in der Fahrt übersetzt wurde, blieb darum
  // hier verborgen (Code-Audit 11 R65-A6, 23.12.2026)
  const gezeichnet = await page.evaluate((arten) => {
    const { THREE, scene, camera, renderer } = __MA;
    const wagen = arten.map((art, i) => {
      const v = __MA.fahrzeug(art, {});
      v.group.position.copy(new THREE.Vector3((i - arten.length / 2) * 3, -1, -30).applyMatrix4(camera.matrixWorld));
      v.group.traverse((o) => (o.frustumCulled = false));
      v.setPoliceText?.('PROBE');
      scene.add(v.group);
      return v;
    });
    const vorher = renderer.info.programs.length;
    for (const an of [false, true]) {
      for (const v of wagen) {
        v.setBrake(an);
        v.setBlink(an ? 2 : 0);
        v.updateLights(an ? 0.1 : 0, an);
      }
      __MA.redraw();
    }
    // (die Aufschrift hat ein Programm: Der Streifenwagen war also im Bild)
    let schrift = 0;
    wagen[arten.indexOf('polizei')].group.traverse((o) => (schrift += o.material?.transparent && renderer.properties.get(o.material).currentProgram ? 1 : 0));
    // Beim Einscheren in der Verfolgeransicht werden Lack und Ladung durchscheinend.
    // Dieselben Netze noch einmal mit dieser Programmvariante zeichnen.
    const lkw = wagen[arten.indexOf('schwer')];
    const stoffe = [lkw.koerper.material, lkw.cargo.material];
    try {
      for (const mat of stoffe) {
        mat.transparent = true;
        mat.needsUpdate = true;
      }
      __MA.redraw();
    } finally {
      for (const mat of stoffe) {
        mat.transparent = false;
        mat.needsUpdate = true;
      }
    }
    for (const v of wagen) scene.remove(v.group);
    return { schrift, dazu: renderer.info.programs.length - vorher };
  }, [...Object.keys(CAR_TYPES), 'lkw', 'schwer', 'begleit', 'polizei']);
  pruefe(gezeichnet.schrift > 0, 'Prüfung: Der Streifenwagen war in keinem Bild, seine Aufschrift hat kein Programm');
  const neu = (await programme()).filter((k) => !geladen.has(k));
  pruefe(!neu.length, `${neu.length} Shader erst in der Fahrt übersetzt: ${neu.map((k) => k.slice(-40)).join(' · ')}`);
  // … auch was es nur in manchen Folgen und Schattenkarten gibt (Audit 9, Befund LF3, 16.12.2026): zwei Regenbogen
  // nacheinander, jeder mit eigenem Material, das danach frei wird (wie in zwei Folgen), und ein Schattenwerfer mit
  // Textur gleich hinter Instanzen. Hier zählt jedes Programm, das es vorher nicht gab – auch eines mit bekanntem
  // Schlüssel, das freigegeben und neu übersetzt wurde. (Vom Werfer zählt nur sein Tiefen-Programm: Seine Farbe ist
  // ein Muster dieser Prüfung, nicht des Spiels.)
  const selten = await page.evaluate(() => {
    const R = __MA.renderer;
    const T = __MA.THREE;
    const vorher = new Set(R.info.programs);
    const neuSeit = () => R.info.programs.filter((p) => !vorher.has(p));
    const out = [];
    for (let n = 1; n <= 2; n++) {
      const bogen = __MA.regenbogen(3);
      bogen.userData.set(0.8);
      __MA.scene.add(bogen);
      for (let i = 0; i < 2; i++) __MA.step(1 / 30);
      for (const p of neuSeit()) out.push(`Regenbogen ${n}: ${p.type} ${p.cacheKey.slice(-30)}`);
      __MA.scene.remove(bogen);
      bogen.userData.dispose();
    }
    // (und ein Bausch des Stickstoffnebels: Eine Spezialfolge kommt in der Probe nie vor, Code-Audit 11 R65-A7)
    const nebel = __MA.nebel();
    nebel.frustumCulled = false;
    nebel.material.opacity = 0.5;
    __MA.scene.add(nebel);
    __MA.redraw();
    for (const p of neuSeit()) if (R.properties.get(nebel.material).currentProgram === p) out.push(`Stickstoffnebel: ${p.type} ${p.cacheKey.slice(-30)}`);
    if (!R.properties.get(nebel.material).currentProgram) out.push('Prüfung: der Stickstoffnebel war nicht im Bild');
    __MA.scene.remove(nebel);
    nebel.material.dispose();
    const tex = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.needsUpdate = true;
    const box = new T.BoxGeometry(0.01, 0.01, 0.01);
    const inst = new T.InstancedMesh(box, new T.MeshLambertMaterial(), 1);
    inst.setMatrixAt(0, new T.Matrix4());
    const bild = new T.Mesh(box, new T.MeshLambertMaterial({ map: tex }));
    const g = new T.Group();
    for (const o of [inst, bild]) {
      o.userData.probe = true; // (lib/fassungen.mjs: ein Muster dieser Prüfung)
      o.castShadow = true;
      o.frustumCulled = false;
      o.position.set(0, -50, 0);
      g.add(o);
    }
    __MA.scene.add(g);
    R.shadowMap.needsUpdate = true;
    for (let i = 0; i < 2; i++) __MA.step(1 / 30);
    for (const p of neuSeit()) if (p.type === 'MeshDepthMaterial') out.push(`Schatten mit Textur: ${p.cacheKey.slice(-30)}`);
    __MA.scene.remove(g);
    inst.dispose();
    inst.material.dispose();
    bild.material.dispose();
    box.dispose();
    tex.dispose();
    return out;
  });
  pruefe(!selten.length, `${selten.length} Shader erst in der Fahrt übersetzt: ${selten.join(' · ')}`);
  // Übersetzt allein genügt nicht: Jeder davon muss beim Laden auch schon einmal gezeichnet haben, in jede Art von Zielbild
  const zuerst = await page.evaluate(() => window.__FASSUNGEN.neu);
  pruefe(!zuerst.length, `${zuerst.length} Shader zeichnen erst nach dem Laden zum ersten Mal: ${zuerst.slice(0, 8).join(' · ')}`);
  console.log('✓ alle Shader beim Laden übersetzt und einmal gezeichnet (auch jede Fahrzeugart, Regenbogen, Stickstoffnebel und Schatten mit Textur)');

  schritt = 'Zwischenstand';
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const offen = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1') || '{}').pending);
  pruefe(offen && offen.distance > 0, `kein Zwischenstand im Spielstand: ${JSON.stringify(offen)}`);
  console.log(`✓ Zwischenstand gespeichert (${offen.distance.toFixed(0)} m)`);

  schritt = 'Bild';
  const farben = await page.evaluate(() => {
    const c = __MA.renderer.domElement;
    const k = document.createElement('canvas');
    k.width = 64;
    k.height = 36;
    const x = k.getContext('2d');
    __MA.step(1 / 30);
    x.drawImage(c, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data;
    const s = new Set();
    for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
    return s.size;
  });
  pruefe(farben > 20, `Bild wirkt leer (${farben} Farbtöne)`);
  console.log(`✓ Bild hat ${farben} Farbtöne`);
  if (process.env.SMOKE_BILD) await page.screenshot({ path: process.env.SMOKE_BILD });

  // Linksverkehr (Audit 9, Befunde RD2 und RD5, 16.12.2026): Gespiegelt wird nur, was die Szene der Welt zeichnet
  // (world/spiegel.js). Jede Kamera, die sie vom Wagen aus zeichnet (Hauptbild, Rückspiegel, Seitenfenster der Facecam),
  // sitzt und schaut deshalb im Linksverkehr spiegelbildlich zu ihrer Lage im Rechtsverkehr; und was zum Cockpit gehört,
  // nimmt dessen Kamera: Die Achsen der Wischer liegen im Wasserfilm (uGlass) dort, wo das Cockpit sie zeichnet. Vorher
  // filmte das Seitenfenster im Linksverkehr die Gegenfahrbahn, und der Film lag ein Drittel der Bildbreite zu weit links.
  // (__MA.spiegel = true zeichnet auf der deutschen Autobahn wie im Linksverkehr.)
  schritt = 'Linksverkehr';
  const lv = await page.evaluate(() => {
    const T = __MA.THREE;
    const ws = __MA.windshield;
    const root = __MA.cockpit.root;
    const r = __MA.renderer;
    const render = r.render;
    const imWagen = new T.Matrix4();
    let lagen = null;
    r.render = function (szene, kamera) {
      if (lagen && szene === __MA.scene && kamera.isPerspectiveCamera) {
        kamera.updateMatrixWorld();
        root.updateWorldMatrix(true, false);
        imWagen.copy(root.matrixWorld).invert().multiply(kamera.matrixWorld);
        lagen.set(kamera, { p: new T.Vector3().setFromMatrixPosition(imWagen), d: new T.Vector3(0, 0, -1).transformDirection(imWagen) });
      }
      return render.apply(this, arguments);
    };
    const name = (k) => (k === __MA.camera ? 'Hauptbild' : k === __MA.sideCam ? 'Seitenfenster der Facecam' : k.userData.rowLod === 'spiegel' ? `Rückspiegel (Kamera ${k.id})` : `Kamera ${k.id}`);
    const je = [];
    try {
      for (const an of [false, true]) {
        __MA.spiegel = an;
        __MA.step(1 / 30);
        lagen = new Map();
        __MA.redraw(true);
        const kameras = lagen;
        lagen = null;
        const inv = ws.glassMatrix.clone().invert();
        root.updateWorldMatrix(true, false);
        const film = ws.kin.map((k) => {
          const f = new T.Vector3(k.px, k.pu, 1).applyMatrix3(inv);
          const c = new T.Vector3(k.px, k.pu, 0).applyMatrix4(ws.glassBasis).applyMatrix4(root.matrixWorld).project(__MA.cockpitCam);
          return Math.hypot(f.x / f.z - (c.x + 1) / 2, f.y / f.z - (c.y + 1) / 2);
        });
        je.push({ kameras, film });
      }
    } finally {
      r.render = render;
      __MA.spiegel = undefined;
      __MA.step(1 / 30);
    }
    const [rechts, links] = je;
    const aus = [];
    const r3 = (v) => JSON.stringify(v.toArray().map((x) => +x.toFixed(3)));
    for (const [k, a] of rechts.kameras) {
      const b = links.kameras.get(k);
      if (!b) aus.push(`${name(k)} zeichnet nur im Rechtsverkehr`);
      else if (Math.max(Math.abs(a.p.x + b.p.x), Math.abs(a.p.y - b.p.y), Math.abs(a.p.z - b.p.z)) > 0.05 || Math.max(Math.abs(a.d.x + b.d.x), Math.abs(a.d.y - b.d.y), Math.abs(a.d.z - b.d.z)) > 0.1) {
        aus.push(`${name(k)} im Wagen: rechts ${r3(a.p)} → ${r3(a.d)}, links ${r3(b.p)} → ${r3(b.d)} (nicht gespiegelt)`);
      }
    }
    for (const k of links.kameras.keys()) if (!rechts.kameras.has(k)) aus.push(`${name(k)} zeichnet nur im Linksverkehr`);
    if (Math.max(...rechts.film, ...links.film) > 0.005) aus.push(`Wasserfilm: Achsen der Wischer ${rechts.film.map((x) => x.toFixed(3)).join('/')} (rechts) und ${links.film.map((x) => x.toFixed(3)).join('/')} (links) Bildbreiten neben dem Cockpit`);
    return { aus, kameras: [...rechts.kameras.keys()].map(name), seite: rechts.kameras.has(__MA.sideCam), zurueck: __MA.tesla.root.scale.x === 1 };
  });
  pruefe(!lv.aus.length, lv.aus.join(' · '));
  pruefe(lv.zurueck, 'nach dem Schritt bleibt die Welt gespiegelt');
  console.log(`✓ Linksverkehr: ${lv.kameras.join(', ')} gespiegelt im Wagen, Wasserfilm auf der Scheibe des Cockpits`);
  if (!lv.seite) console.log('– Seitenfenster der Facecam aus (Qualität), dort nicht geprüft');

  // Grafikstufe ohne Schatten (Audit 9, Befund RS1, 16.12.2026): Danach hält kein Licht mehr eine Schattenkarte, und die
  // weite Schattenkarte des Himmels ist klein – von jeder Stufe mit Schatten aus, auch von „mittel“ mit derselben
  // Auflösung wie „niedrig“ (vorher blieb dort die Karte der Sonne bis zum Neuladen belegt). Umgeschaltet wird ohne
  // Bild dazwischen, so übersetzt die Software-Grafik keine Shader neu.
  schritt = 'Grafikstufe ohne Schatten';
  const stufe = await page.evaluate(() => {
    const vorher = __MA.save.settings.quality;
    const karten = () => {
      const r = [];
      for (const sz of [__MA.scene, __MA.cockpit.scene, __MA.facecam.scene]) {
        sz.traverse((o) => {
          if (o.isLight && o.shadow && o.shadow.map) r.push(`${o.type} (${o.shadow.map.width}²)`);
        });
      }
      return r;
    };
    const aus = [];
    try {
      for (const von of ['hoch', 'mittel']) {
        __MA.menus.h.setting('quality', von);
        __MA.redraw(true);
        if (!karten().length) aus.push(`„${von}“ zeichnet keine Schattenkarte`);
        __MA.menus.h.setting('quality', 'niedrig');
        const rest = karten();
        if (__MA.renderer.shadowMap.enabled) aus.push('„niedrig“ zeichnet Schatten');
        if (rest.length) aus.push(`„${von}“ → „niedrig“: ${rest.join(', ')} behält die Schattenkarte`);
        if (__MA.sky.far.size > 4) aus.push(`„${von}“ → „niedrig“: weite Schattenkarte ${__MA.sky.far.size}²`);
      }
    } finally {
      __MA.menus.h.setting('quality', vorher);
      __MA.redraw(true);
    }
    return aus;
  });
  pruefe(!stufe.length, stufe.join(' · '));
  console.log('✓ Grafikstufe ohne Schatten gibt die Schattenkarten frei');

  schritt = 'Pause und Weiter';
  await page.evaluate(() => __MA.pause());
  const p1 = await lies();
  await page.waitForTimeout(1500);
  // (und wenigstens zwei Bilder der Spielschleife: Auf dem Server kam in 1,5 s oft keins, dann sagte der Vergleich nichts)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const p2 = await lies();
  pruefe(p2.km === p1.km, `Wagen fährt in der Pause weiter: ${p1.km.toFixed(1)} → ${p2.km.toFixed(1)} m`);
  await page.evaluate(() => __MA.resume());
  await faehrt(p2.km, 'nach „Weiter“ fährt der Wagen nicht');
  console.log('✓ Pause hält an, Weiter fährt weiter');

  schritt = 'Grafik-Kontext verloren';
  kontextWeg = true;
  const verloren = await page.evaluate(async () => {
    const ext = __MA.renderer.getContext().getExtension('WEBGL_lose_context');
    if (!ext) return null;
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    const pausiert = __MA.menus.current === 'pause';
    // (Audit 9, Befund ZS7, 16.12.2026) Aus der verlorenen, leeren Leinwand wird kein Bild genommen: weder ein
    // Blitzerfoto (im nächsten Bild) noch das Standbild einer Folge (beim Beenden oder Neustart aus der Pause) – vorher
    // landete dann ein durchsichtiges Bild als Standbild der Folge im Album
    const leinwand = __MA.renderer.domElement;
    const male = CanvasRenderingContext2D.prototype.drawImage;
    let kopiert = 0;
    CanvasRenderingContext2D.prototype.drawImage = function (src, ...a) {
      if (src === leinwand) kopiert++;
      return male.call(this, src, ...a);
    };
    const standbild = __MA.album.shot;
    try {
      __MA.game.ui.photo(150, '12:00', 120);
      __MA.redraw();
      __MA.albumShot({ f: { x: 0, z: 9 }, isl: 3, fi: null, tv: { n: 999 } });
    } finally {
      CanvasRenderingContext2D.prototype.drawImage = male;
    }
    // (Audit 11, Befund B5, 18.12.2026) Solange der Kontext fehlt, sagt die Pause, warum „Weiterfahren“ nicht geht, und
    // kommt er nicht wieder, dass Neuladen hilft – vorher tat der Knopf einfach nichts
    const note = () => document.querySelector('.grafik-note')?.textContent || '';
    const hinweis = { gleich: note() };
    __MA.resume();
    hinweis.weiter = __MA.menus.current === 'pause' && note();
    await new Promise((r) => setTimeout(r, 5300));
    hinweis.lange = note();
    ext.restoreContext();
    await new Promise((r) => setTimeout(r, 500));
    hinweis.danach = note();
    return { pausiert, verloren: __MA.renderer.getContext().isContextLost(), kopiert, standbild: __MA.album.shot !== standbild, hinweis };
  });
  if (verloren === null) console.log('– WEBGL_lose_context fehlt, Kontextverlust nicht geprüft');
  else {
    pruefe(verloren.pausiert, 'Kontextverlust öffnet die Pause nicht');
    pruefe(!verloren.kopiert && !verloren.standbild, `ohne Grafik-Kontext ${verloren.kopiert} Bild(er) aus der leeren Leinwand kopiert (Blitzerfoto, Standbild der Folge)`);
    pruefe(!verloren.verloren, 'Grafik-Kontext kommt nicht zurück');
    const h = verloren.hinweis;
    pruefe(/Grafik wurde zurückgesetzt/.test(h.gleich) && /Grafik wurde zurückgesetzt/.test(h.weiter || ''), `ohne Grafik-Kontext sagt die Pause nicht, warum „Weiterfahren“ nicht geht: ${JSON.stringify(h)}`);
    pruefe(/neu laden/.test(h.lange) && !h.danach, `Grafik-Kontext bleibt weg: kein Hinweis aufs Neuladen, oder er bleibt danach stehen: ${JSON.stringify(h)}`);
    const k1 = await lies();
    await page.evaluate(() => __MA.resume());
    // Auch nach der Wiederherstellung muss die Software-Grafik die Programme neu aufbauen.
    // Das fertige Bild abholen, bevor die nächste Probe ihren Fehler auslöst.
    await faehrt(k1.km, 'nach dem Kontextverlust fährt der Wagen nicht weiter', 120_000);
    await page.screenshot({ timeout: 120_000 });
    console.log('✓ Kontextverlust pausiert, sagt warum (nach 5 s: neu laden), nimmt kein Bild aus der leeren Leinwand, danach geht es weiter');
  }

  schritt = 'Seite ohne Fehler';
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  pruefe(!(await page.isVisible('.errbox')), 'Der Fehlerkasten ist zu sehen');

  // (zuletzt: Der Fehlerkasten erscheint, wenn ein Bild wirft, und das Spiel fährt danach weiter – src/ui/errorbox.js)
  schritt = 'Fehlerkasten';
  await page.evaluate(() => {
    const g = __MA.game;
    const u = g.update;
    // genau ein Bild wirft (eine feste Zeit reichte auf der langsamen Software-Grafik der CI nicht immer für ein Bild)
    g.update = () => {
      g.update = u;
      throw new Error('Probe');
    };
  });
  await page.waitForSelector('.errbox', { timeout: 20_000 });
  const kasten = await page.textContent('.errbox');
  pruefe(/Bild: Probe/.test(kasten) && /Stand /.test(kasten), `Fehlerkasten: ${kasten}`);
  const k2 = await lies();
  // Seit der ersten Messung rollt der Wagen aus. Für die drei Meter erneut Strom geben.
  await page.keyboard.down('ArrowUp');
  await faehrt(k2.km + 3, `nach dem Fehler fährt der Wagen nicht weiter, er stand bei ${k2.km.toFixed(1)} m`);
  await page.keyboard.up('ArrowUp');
  // Nur die absichtliche Meldung von reportError darf in der Liste stehen, kein zweiter Fehler.
  pruefe(fehler.length === 1 && fehler[0].split('\n')[0] === 'Konsole: [Bild] Error: Probe', 'Erwartet wurde nur der absichtliche Bildfehler');
  fehler.pop();
  console.log('✓ Fehlerkasten erscheint, danach geht es weiter');

  // Neu laden mitten im Stream (Audit 9, Befund ZS1, 16.12.2026): Die neue Seite hielt den Zwischenstand, den die alte
  // beim Verlassen schrieb, für den eines anderen, laufenden Tabs und buchte ihn nie. Jetzt bucht sie ihn, sobald der
  // Browser die Sperre der alten Seite freigibt (src/main/tabs.js) – genau einmal, und der Titel sagt es. (Angehalten:
  // So schreibt die alte Seite beim Verlassen dieselben Zahlen wie hier.)
  schritt = 'Neu laden mitten im Stream';
  const betrag = await page.evaluate(() => {
    __MA.pause();
    window.dispatchEvent(new Event('pagehide'));
    return __MA.game.interim().money;
  });
  const alt = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')));
  pruefe(cleanStream(alt.pending), `kein Zwischenstand vor dem Neuladen: ${JSON.stringify(alt.pending)}`);
  pruefe(alt.pending.money === betrag, `veralteter Zwischenstand vor dem Neuladen: ${alt.pending.money} statt ${betrag} €`);
  t0 = Date.now();
  // (nicht auf „load“ warten, mit Playwrights Frist von 30 s: Auf der Software-Grafik der CI baut die Seite oft länger,
  // und der Schritt brach dreimal dort ab – Code-Audit 10, Befund P3, 18.12.2026. Wie beim verdeckten Tab: nur bis die
  // neue Seite steht, dann im Takt auf den Titel; jede Frage an die Seite wartet, bis ihr Hauptfaden frei ist)
  await page.reload(NAV);
  await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 120_000, polling: 500 });
  const gebucht = () => page.evaluate(() => ({ wallet: __MA.save.wallet, runs: __MA.save.stats.runs, note: __MA.save.streamNote, pending: __MA.save.pending }));
  // (nach dem Titelbild baut die Seite noch weiter – auf der Software-Grafik der CI dauert es, bis ihr Zeitgeber dran ist)
  await page.waitForFunction((n) => __MA.save.stats.runs > n, alt.stats.runs, { timeout: 90_000, polling: 250 }).catch(async () => {
    throw new Error(`der Stream der alten Seite ist nicht gebucht: vorher ${alt.wallet} € + ${alt.pending.money} €, ${alt.stats.runs} Streams · jetzt ${JSON.stringify(await gebucht())}`);
  });
  const frisch = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')));
  const soll = Math.round((alt.wallet + alt.pending.money) * 100) / 100;
  pruefe(frisch.wallet === soll && frisch.stats.runs === alt.stats.runs + 1 && !frisch.pending, `nach dem Neuladen nicht genau einmal gebucht: Guthaben ${frisch.wallet} statt ${soll}, Streams ${alt.stats.runs} → ${frisch.stats.runs}, offen ${JSON.stringify(frisch.pending)}`);
  const titel = await page.textContent('.screen-title');
  pruefe(/Voriger Stream ohne Abspann gebucht/.test(titel), 'der Titel sagt nicht, dass der Stream gebucht ist');
  console.log(`✓ neu geladen mitten im Stream: gebucht (${alt.pending.money} €), der Titel sagt es (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

  // „Spielstand zurücksetzen“ fragt nach (Audit 9, Befund ZS8, 16.12.2026): Ein Doppelklick und ein gehaltenes Enter
  // (der Browser klickt bei jeder Wiederholung) bestätigten die Rückfrage gleich mit, und alles war gelöscht. Hier lassen
  // beide den Spielstand stehen (src/ui/menus.js confirmClick; ein eigener Klick bestätigt, prüft tools/menues-test.mjs).
  schritt = 'Rückfrage beim Zurücksetzen';
  // Der Titel steht schon, während die übrigen Grafikprogramme entstehen. Erst ein fertiges
  // Bild danach abholen, damit der Doppelklick und die Wiederholungen von Enter nicht darauf warten.
  await page.waitForFunction(() => performance.getEntriesByName('ma:compiled').length > 0, null, { timeout: LOS, polling: 500 });
  await page.screenshot({ timeout: 120_000 });
  const gesichert = () => page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')));
  const einstellungen = async () => {
    await page.click('.screen-title [data-action="settings"]');
    await page.waitForSelector('.screen-settings [data-action="reset"]', { state: 'visible' });
  };
  const unberuehrt = async (was) => {
    await page.waitForTimeout(300);
    pruefe(await page.isVisible('.screen-settings [data-action="reset"][data-confirm="1"]'), `${was} stellt keine Rückfrage`);
    const s = await gesichert();
    pruefe(s && s.wallet === frisch.wallet && s.stats.runs === frisch.stats.runs, `${was} löscht den Spielstand: ${JSON.stringify(s && { wallet: s.wallet, runs: s.stats.runs })}`);
  };
  await einstellungen();
  await page.dblclick('.screen-settings [data-action="reset"]');
  await unberuehrt('ein Doppelklick');
  await page.keyboard.press('Escape');
  await einstellungen();
  await page.focus('.screen-settings [data-action="reset"]');
  // (länger, als die Rückfrage mindestens wartet: Wiederholungen über 1,2 s)
  await page.keyboard.down('Enter');
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(200);
    await page.keyboard.down('Enter');
  }
  await page.keyboard.up('Enter');
  await unberuehrt('gehaltenes Enter');
  // Über 1,2 s seit der Frage. Der Browser kann auch für einen Kurzbefehl den fokussierten Knopf
  // anklicken. Beim Loslassen der Leertaste ist Strg hier schon wieder oben (#541).
  await page.keyboard.down('Control');
  await page.keyboard.down('Space');
  await page.keyboard.up('Control');
  await page.keyboard.up('Space');
  await unberuehrt('Strg + Leertaste');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __MA.menus.current === 'title', null, { timeout: 30_000 });
  console.log('✓ Rückfrage beim Zurücksetzen: Doppelklick, gehaltenes Enter und Strg + Leertaste löschen nichts');
  // Speicher voll (Code-Audit 11, Befund B1, 19.12.2026): Nahm localStorage keinen Spielstand mehr (die Herkunft teilt
  // ihr Kontingent mit anderen Seiten), lief das Spiel still weiter, und nach dem Neuladen war der Stream fort. Jetzt
  // steht ein Hinweis am Rand (src/ui/speicherhinweis.js, nicht mitten im Bild), bis ein Schreibvorgang wieder
  // durchkommt, und der bringt mit, was vorher nicht hineinkam. Der Speicher wird hier vor dem nächsten Stream gefüllt.
  schritt = 'Speicher voll';
  // (die Bilder des Albums weichen beim Speichern zuerst: Hier gibt es keine, so scheitert der Spielstand selbst)
  await page.evaluate(speicherFuellen);
  // ein neuer Stream (auch für die zwei Tabs)
  await page.evaluate(() => {
    __MA.tips?.stop?.();
    __MA.start();
    __MA.skipIntro();
  });
  await page.waitForFunction(() => __MA.state === 'drive' && __MA.game.running, null, { timeout: 30_000 });
  const hinweis = () =>
    page.evaluate(() => {
      const e = document.querySelector('.speicher-hinweis');
      const r = e && e.getBoundingClientRect();
      return r && { text: e.textContent, links: r.left, oben: r.top, rechts: innerWidth - r.right, unten: innerHeight - r.bottom, b: innerWidth, h: innerHeight };
    });
  // Der erste Zwischenstand nach einer Spielsekunde passt nicht mehr hinein. Bei langsamer Softwaregrafik
  // genügten 20 s Wanduhr dafür nicht immer (Lauf 51990527622). Wie bei Touch zwei Spielsekunden ohne Bild
  // rechnen. Der echte Schreibversuch, die Warnung und das Nachschreiben nach dem Freiräumen bleiben in der Probe.
  await page.evaluate(() => __MA.step(2, 1 / 30, false));
  await page.waitForFunction(() => document.querySelector('.speicher-hinweis'), null, { timeout: 20_000 }).catch(async () => {
    throw new Error(`Speicher voll: kein Hinweis – im Speicher ${JSON.stringify(await page.evaluate(() => ({ pending: !!JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')).pending, schluessel: Object.keys(localStorage).length, zwischenstand: !!__MA.save.pending })))}`);
  });
  const voll = await hinweis();
  const platte = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')).startNext);
  pruefe(voll && /nicht gespeichert/.test(voll.text), `Speicher voll: kein Hinweis (${JSON.stringify(voll)})`);
  // (am Rand: unten rechts, ganz außerhalb des mittleren Drittels des Bilds)
  pruefe(voll && voll.rechts < 40 && voll.unten < 40 && voll.links > voll.b / 3 && voll.oben > (voll.h * 2) / 3, `Speicher voll: Der Hinweis steht nicht am Rand (${JSON.stringify(voll)})`);
  // in der Pause: nicht am Rand, sondern als Zeile in der Karte, mit ⓘ, das die Erklärung öffnet; Esc schließt sie, die
  // Pause bleibt (Code-Audit 11, Runde 2, Befund V2; der Eigentümer, 19.12.2026: „Menüs fest, Fahrt kurz als Toast“ und
  // „Stelle in den Menüs auch ein kleines Infosymbol hinter der Meldung“; tools/lib/speicherzeile.mjs)
  // (Esc wirkt erst im nächsten Bild der Fahrt, und davon braucht die Software-Grafik einige: 3,6 s auf einem schnellen
  // Rechner, auf einem langsamen der CI über 10 s, Lauf 52040838933. Darum hier und beim Weiterfahren bis 60 s)
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __MA.menus.current === 'pause', null, { timeout: 60_000 });
  await page.waitForTimeout(400);
  const imMenu = await page.evaluate(zeileMessen, false);
  pruefe(!imMenu.probleme.length, `Speicher voll, Pause: ${imMenu.probleme.join(' · ')}`);
  // Die Pausenkarte blendet sich beim ersten Zeichnen noch ein. Mit SwiftShader dauerte es bis zum nächsten Bild
  // 57 s (29.12.2026). Weiter auf einen sichtbaren und stabilen Knopf warten, bevor der echte Klick kommt.
  await page.click('.screen-pause .speicher-info', { timeout: 120_000 });
  await page.waitForTimeout(300);
  const erklaert = await page.evaluate(zeileMessen, true);
  pruefe(!erklaert.probleme.length, `Speicher voll, Pause, ⓘ: ${erklaert.probleme.join(' · ')}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const zu = await page.evaluate(() => ({ menu: __MA.menus.current, offen: !!document.querySelector('.speicher-erklaerung') }));
  pruefe(zu.menu === 'pause' && !zu.offen, `Speicher voll, Pause: Esc schließt die Erklärung nicht (${JSON.stringify(zu)})`);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __MA.menus.current === null && __MA.state === 'drive', null, { timeout: 60_000 });
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) if (k.startsWith('smoke-fremd-')) localStorage.removeItem(k);
    // (der nächste Zwischenstand: 15 s Spielzeit)
    for (let i = 0; i < 600 && document.querySelector('.speicher-hinweis'); i++) __MA.step(1, 1 / 30, false);
  });
  const frei = await hinweis();
  const nach = await page.evaluate(() => ({ disk: JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')), mem: __MA.save.startNext }));
  pruefe(!frei && nach.disk.pending && nach.disk.startNext === nach.mem, `Speicher wieder frei: Hinweis ${JSON.stringify(frei)}, im Speicher Zwischenstand ${!!nach.disk.pending}, Startort ${nach.disk.startNext} statt ${nach.mem} (vorher ${platte})`);
  console.log('✓ Speicher voll: Hinweis am Rand, in der Pause als Zeile mit ⓘ und Erklärung, nach dem Freiräumen schreibt der nächste Zwischenstand alles nach');
  // (der Wagen stand dabei ohne Strom; auf der Software-Grafik der CI läuft die Spielzeit in Echtzeit viel langsamer als
  // die Uhr, und aus dem Stand kam er in 30 s nicht weit genug – darum mit gehaltener Taste im Takt der Spielzeit)
  const c = await lies();
  await page.keyboard.down('ArrowUp');
  const gefahren = await page.evaluate((km) => {
    for (let i = 0; i < 120 && __MA.game.odometer <= km; i++) __MA.step(1, 1 / 30, false);
    return { km: __MA.game.odometer, kmh: __MA.game.player.speed * 3.6, state: __MA.state, running: __MA.game.running };
  }, c.km + 3);
  await page.keyboard.up('ArrowUp');
  pruefe(gefahren.km > c.km + 3, `nach dem Neuladen fährt der Wagen nicht: ${JSON.stringify({ vorher: c, nachher: gefahren })}`);

  schritt = 'Blitzerfoto';
  // Zwei Blitze direkt hintereinander. Das nächste Bild darf die erste Aufnahme nicht überschreiben.
  const blitzbilder = await page.evaluate(() => {
    const bild = HTMLCanvasElement.prototype;
    const pinsel = CanvasRenderingContext2D.prototype;
    const blob = bild.toBlob;
    const text = pinsel.fillText;
    const zeilen = new Map();
    const fotos = [];
    let nr = 0;
    try {
      pinsel.fillText = function (t, ...arg) {
        if (typeof t === 'string' && t.includes('ERLAUBT')) zeilen.set(this.canvas, t);
        return text.call(this, t, ...arg);
      };
      bild.toBlob = function (...arg) {
        if (!zeilen.has(this)) return blob.apply(this, arg);
        // Nur den Aufruf zählen. Im Prüfspiel kein Polaroid einblenden.
        fotos.push([nr, zeilen.get(this)]);
      };
      for (nr = 1; nr <= 3; nr++) {
        if (nr < 3) __MA.game.ui.photo(130 + nr, '12:0' + nr, 100);
        __MA.redraw();
      }
    } finally {
      bild.toBlob = blob;
      pinsel.fillText = text;
    }
    return fotos;
  });
  const erwartet = [[2, '131 km/h   12:01   ERLAUBT 100'], [3, '132 km/h   12:02   ERLAUBT 100']];
  pruefe(JSON.stringify(blitzbilder) === JSON.stringify(erwartet), 'Blitzerfoto im falschen Bild oder vertauscht: ' + JSON.stringify(blitzbilder));

  // zwei Tabs (Audit 3, Befund 7): Ein zweiter Tab bucht den laufenden Stream des ersten nicht; startet er selbst einen,
  // endet der im ersten Tab und ist genau einmal gebucht
  schritt = 'Zwei Tabs';
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const vorher = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')));
  pruefe(cleanStream(vorher.pending)?.tab, 'Zwischenstand des ersten Tabs fehlt oder ist unvollständig');
  const stand = (pg) => pg.evaluate(() => ({ state: __MA.state, over: __MA.game.over && __MA.game.over.reason, running: __MA.game.running, paused: __MA.paused, pending: __MA.save.pending && __MA.save.pending.tab, ls: (JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')).pending || {}).tab }));
  // der erste Tab hält seine Bilder an (__MA.frozen), sonst teilen sich zwei Spiele die Software-Grafik der CI und der
  // zweite lädt minutenlang; was hier geprüft wird, hängt nicht an Bildern: Der Spielstand und sein storage-Ereignis
  await page.evaluate(() => {
    __MA.frozen = true;
    // Das LIVE-Zeichen pulsiert auch bei stehender Spielschleife. Es kostet den zweiten Tab unter der
    // CPU-Bremse die Zeit fürs Aufwärmen. Nur im ersten Tab auch die laufenden Animationen anhalten.
    for (const a of document.getAnimations()) a.pause();
  });
  const page2 = await page.context().newPage();
  page2.on('pageerror', (e) => fehler.push(`Seitenfehler (2. Tab): ${e.message}`));
  // (Code-Audit 8, Befund T1: der zweite Tab sammelte keine Konsolenfehler)
  page2.on('console', (m) => {
    if (zeigtFehler(m)) fehler.push(`Konsole (2. Tab): ${m.text()}`);
  });
  // nach vorn, wie ein Tab, den man gerade öffnet: Hinten bremst Chromium Zeitgeber und Bilder
  await page2.bringToFront();
  // Er fährt los, sobald sein Menü da ist. Dann fehlen noch alle Programme der Grafikkarte (main/aufwaermen.js, 29.12.2026): Es
  // steht am Knopf, und die Fahrt beginnt erst, wenn alle da sind
  await page2.addInitScript(() => {
    const mark = performance.mark.bind(performance);
    const los = () => {
      const { wallet, streamNote: note, pending } = __MA.save;
      const knopf = document.querySelector('.screen-title [data-action="start"]');
      __MA.tips?.stop?.();
      knopf.click();
      window.__losGleich = { wallet, note, pending, knopf: knopf.textContent, state: __MA.state };
    };
    performance.mark = (n, ...a) => {
      if (n === 'ma:menue') setTimeout(los);
      return mark(n, ...a);
    };
  });
  await page2.goto(seite, NAV);
  // (beide Tabs auf Software-Grafik: der zweite lädt in der CI deutlich langsamer als der erste)
  await page2.waitForFunction(() => window.__losGleich, null, { timeout: 240_000, polling: 500 });
  const zweit = await page2.evaluate(() => window.__losGleich);
  pruefe(zweit.state === 'title' && /Gleich geht’s los/.test(zweit.knopf), `„Losfahren“, sobald das Menü da ist: Zustand ${zweit.state}, am Knopf steht „${zweit.knopf}“`);
  pruefe(zweit.wallet === vorher.wallet && !zweit.note && zweit.pending && zweit.pending.tab === vorher.pending.tab, `2. Tab bucht den laufenden Stream: ${JSON.stringify(zweit)}`);
  await page2.waitForFunction(() => ['charge', 'drive'].includes(__MA.state), null, { timeout: 180_000, polling: 250 });
  const [bereit, los] = await page2.evaluate(() => ['ma:compiled', 'ma:start'].map((n) => performance.getEntriesByName(n)[0]?.startTime));
  pruefe(bereit <= los, `Die Fahrt beginnt, bevor alle Programme der Grafikkarte da sind: bereit ${bereit}, los ${los}`);
  await page2.evaluate(() => __MA.skipIntro());
  // der Zwischenstand gilt erst für einen laufenden Stream (die Fahrt beginnt im nächsten Bild)
  await page2.waitForFunction(() => __MA.state === 'drive' && __MA.game.running, null, { timeout: 180_000, polling: 250 }).catch(async (e) => {
    throw new Error(`2. Tab fährt nicht los: ${e.message.split('\n')[0]} · ${JSON.stringify(await stand(page2))}`);
  });
  await page2.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  // der erste Tab liegt jetzt hinten: requestAnimationFrame steht dort, also im Takt fragen statt je Bild
  await page.waitForFunction(() => __MA.game.over && __MA.game.over.reason === 'tab', null, { timeout: 120_000, polling: 250 }).catch(async (e) => {
    throw new Error(`${e.message.split('\n')[0]} · 1. Tab ${JSON.stringify(await stand(page))} · 2. Tab ${JSON.stringify(await stand(page2))}`);
  });
  const erst = await page.evaluate(() => ({ money: __MA.game.over.money, wallet: __MA.save.wallet, runs: __MA.save.stats.runs }));
  // (gelesen im ersten Tab, der gebucht hat: Andere Tabs sehen localStorage erst etwas später. Schrieb der zweite im
  // selben Augenblick – unter Last kennt er die Buchung dann noch nicht und schreibt über sie hinweg –, liest der erste
  // das, führt zusammen und schreibt die Buchung zurück: src/main/tabs.js payBack, hinten mit gedrosselten Zeitgebern
  // etwa eine Sekunde später. Darauf warten, statt nur einmal zu lesen; Folge zu Audit 9, 17.12.2026)
  pruefe(Number.isFinite(erst.money), 'Betrag des ersten Tabs fehlt');
  const sollGeld = Math.round((vorher.wallet + erst.money) * 100) / 100;
  await page
    .waitForFunction(
      ([geld, runs]) => {
        const s = JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1'));
        return s.wallet === geld && s.stats.runs === runs;
      },
      [sollGeld, vorher.stats.runs + 1],
      { timeout: 20_000, polling: 250 },
    )
    .catch(() => {});
  const nachher = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')));
  pruefe(nachher.wallet === sollGeld && nachher.stats.runs === vorher.stats.runs + 1, `1. Tab nicht genau einmal gebucht (nach bis zu 20 s): vorher ${vorher.wallet} + ${erst.money}, jetzt ${nachher.wallet}, Streams ${vorher.stats.runs} → ${nachher.stats.runs}`);
  const zweiterTab = cleanStream(nachher.pending)?.tab;
  pruefe(zweiterTab && zweiterTab !== vorher.pending.tab, 'der Zwischenstand des 2. Tabs fehlt oder ist unvollständig');
  await page2.close();
  console.log('✓ zwei Tabs: der zweite bucht nichts doppelt, der erste endet gebucht');

  // (Code-Audit 8, Befund T1) was beide Tabs seit dem Fehlerkasten geworfen haben – der zweite beim Laden und Losfahren,
  // der erste beim storage-Ereignis und danach. Bis dahin wurde die Liste nach dem Fehlerkasten geleert und nie mehr
  // geprüft. Der erste Tab liegt hinten, dort laufen Zeitgeber höchstens einmal je Sekunde: kurz warten.
  schritt = 'Zwei Tabs ohne Fehler';
  await page.waitForTimeout(2500);
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log('✓ zwei Tabs ohne Fehler der Seite');

  // Ein anderer Tab schreibt den Spielstand, dieser steht im Titel (Audit 11 R11-S1, 19.12.2026): Der Titel blieb beim
  // alten Stand, bis etwas ihn neu aufbaute – Guthaben 40 € zu tief, „Start Fulda“, und „Losfahren“ begann dort, wo der
  // andere Tab den nächsten Start gezogen hatte (Darmstadt). Hier schreibt der erste Tab (wie ein Tab, dessen Stream
  // eben zu Ende ging) Guthaben, einen Besuch und den nächsten Startort; der neue Tab im Titel zeigt beides und beginnt
  // seinen Stream dort. Ein Schreibvorgang, der nur den Zwischenstand ändert (ein Stream läuft drüben), baut den Titel
  // nicht neu auf (sonst verlöre das Menü alle paar Sekunden den Fokus).
  schritt = 'Titel nach dem Schreibvorgang eines anderen Tabs';
  const pageTitel = await page.context().newPage();
  pageTitel.on('pageerror', (e) => fehler.push(`Seitenfehler (Titel-Tab): ${e.message}`));
  await pageTitel.bringToFront();
  await pageTitel.goto(seite, NAV);
  await pageTitel.waitForFunction(() => window.__MA && __MA.state === 'title' && __MA.menus.current === 'title', null, { timeout: 240_000, polling: 500 });
  await pageTitel.evaluate(() => __MA.tips?.stop?.());
  // (der Zwischenstand des geschlossenen 2. Tabs ist dann gebucht: Danach ändert sich das Guthaben nur noch hier)
  await pageTitel.waitForFunction(() => !__MA.save.pending, null, { timeout: 30_000, polling: 250 });
  await pageTitel.waitForTimeout(1000);
  const titelText = () => pageTitel.evaluate(() => document.querySelector('.screen-title .title-stats').textContent);
  const zuvor = await pageTitel.evaluate(() => ({ wallet: __MA.save.wallet, start: __MA.save.startNext }));
  const ziel = zuvor.start === 'Hanau' ? 'Erlensee' : 'Hanau';
  const sollTitel = Math.round((zuvor.wallet + 40) * 100) / 100;
  // (ein Schreibvorgang, der nichts Gezeigtes ändert – wie der Zwischenstand eines Streams drüben: kein neuer Aufbau, das
  // alte Element der Zeile bleibt)
  await pageTitel.evaluate(() => (document.querySelector('.screen-title .title-stats').dataset.alt = '1'));
  const stempel = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1'));
    s.letzterStream = Date.now();
    localStorage.setItem('mini-adam-tesla-navi-v1', JSON.stringify(s));
    return s.letzterStream;
  });
  // Die alte Zeile bliebe auch dann stehen, wenn das Speicherereignis nie ankäme.
  await pageTitel.waitForFunction((t) => __MA.save.letzterStream === t, stempel, { timeout: 20_000, polling: 250 });
  pruefe(await pageTitel.evaluate(() => document.querySelector('.screen-title .title-stats').dataset.alt === '1'), 'ein Schreibvorgang ohne gezeigte Änderung baut den Titel neu auf');
  await page.evaluate(([ziel]) => {
    const s = JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1'));
    s.wallet = Math.round((s.wallet + 40) * 100) / 100;
    s.visits = { ...s.visits, [ziel]: 1 };
    s.startNext = ziel;
    localStorage.setItem('mini-adam-tesla-navi-v1', JSON.stringify(s));
  }, [ziel]);
  const geld = sollTitel.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  await pageTitel.waitForFunction(([g, z]) => {
    const t = document.querySelector('.screen-title .title-stats').textContent;
    return t.includes(g) && t.includes('Start ' + z);
  }, [geld, ziel], { timeout: 20_000, polling: 250 }).catch(() => {});
  const t3 = await titelText();
  pruefe(t3.includes(geld) && t3.includes('Start ' + ziel), `der Titel zeigt nach dem Schreibvorgang des anderen Tabs den alten Stand: „${t3}“ statt ${geld} € und Start ${ziel}`);
  // der Titel in den Fenstern kleiner Laptops (Code-Audit 11 R63-A6): Der Tastenhinweis stand auf „Feedback“ oder auf den
  // Zahlen, und die Liste der Knöpfe war höher als das Fenster (tools/lib/menutext.mjs)
  const eng = await titelAmRechner(pageTitel);
  pruefe(!eng.length, `Titel am Rechner: ${eng.join(' · ')}`);
  await pageTitel.click('.screen-title [data-action="start"]', { timeout: LOS });
  await pageTitel.waitForFunction(() => __MA.state === 'charge' || __MA.state === 'drive', null, { timeout: LOS, polling: 250 });
  const begonnen = await pageTitel.evaluate(() => __MA.save.start);
  pruefe(begonnen === ziel, `der Titel nannte Start ${ziel}, der Stream beginnt in ${begonnen}`);
  await pageTitel.close();
  // Die nächsten Proben verwenden jeweils ihren eigenen Spielstand. Jetzt auch den ersten
  // Tab schließen, damit er die Software-Grafik nicht weiter mit den Touch-Proben teilt.
  await page.context().close();
  page = null;
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log(`✓ Titel nach dem Schreibvorgang eines anderen Tabs: ${geld} €, Start ${ziel}, der Stream beginnt dort`);
  console.log(`✓ Titel am Rechner: ${RECHNER.length} Fenster ohne Rollen, der Tastenhinweis steht frei`);


  // Grafik ohne Farbpuffer in Gleitkomma (Audit 9, Befund BR6, 16.12.2026): Fehlen EXT_color_buffer_float und
  // EXT_color_buffer_half_float, zeichnen die Render-Ziele der Bilder in 8 Bit, Fangboden und Umgebungsbild bleiben aus
  // (src/farbpuffer.js). Vorher blieb jedes Ziel in halben Gleitkommazahlen unvollständig: Cockpit und HUD standen, die
  // Welt dahinter und die Spiegel waren schwarz, ohne Fehler. Ein eigener Tab, dem die Seite beide Erweiterungen
  // verweigert: Cockpit mit Facecam, nasser Scheibe (Vorpass) und Rückfahrkamera, dann die Drohnensicht – kein
  // Render-Ziel unvollständig, und die Welt hat Farben.
  schritt = 'Grafik ohne Farbpuffer in Gleitkomma';
  const ohneKontext = await browser.newContext({ viewport: { width: 640, height: 360 } });
  await ohneKontext.addInitScript(() => {
    const weg = /^EXT_color_buffer_(half_)?float$/;
    for (const C of [self.WebGL2RenderingContext, self.WebGLRenderingContext]) {
      if (!C) continue;
      const hol = C.prototype.getExtension;
      C.prototype.getExtension = function (n) {
        return weg.test(n) ? null : hol.call(this, n);
      };
      const alle = C.prototype.getSupportedExtensions;
      C.prototype.getSupportedExtensions = function () {
        return (alle.call(this) || []).filter((n) => !weg.test(n));
      };
    }
  });
  const page3 = await ohneKontext.newPage();
  const unfertig = [];
  page3.on('pageerror', (e) => fehler.push(`Seitenfehler (ohne Gleitkomma): ${e.message}`));
  page3.on('console', (m) => {
    if (/Framebuffer is incomplete|not renderable|INVALID_FRAMEBUFFER_OPERATION/i.test(m.text())) unfertig.push(m.text());
    else if (m.type() === 'error') fehler.push(`Konsole (ohne Gleitkomma): ${m.text()}`);
  });
  await page3.bringToFront();
  await page3.goto(seite, NAV);
  await page3.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
  const ohne = await page3.evaluate(() => {
    __MA.frozen = true;
    __MA.tips?.stop?.();
    __MA.start();
    __MA.skipIntro();
    for (let i = 0; i < 300 && __MA.state !== 'drive'; i++) __MA.step(1 / 30);
    __MA.view = 'cockpit';
    __MA.rain(1);
    for (let i = 0; i < 10; i++) __MA.step(1 / 30);
    __MA.cockpit.rear.update(0, true, 0);
    __MA.redraw(true);
    __MA.rain(0);
    __MA.view = 'drone';
    __MA.step(1 / 30);
    const k = document.createElement('canvas');
    k.width = 64;
    k.height = 36;
    const x = k.getContext('2d');
    __MA.step(1 / 30);
    x.drawImage(__MA.renderer.domElement, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data;
    const s = new Set();
    for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
    const ext = __MA.renderer.extensions;
    return { state: __MA.state, farben: s.size, halb: ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'), fang: __MA.xxl.fangboden(), vorpass: !!__MA.windshield.soft, rueck: !!__MA.cockpit.rear.rt };
  });
  pruefe(!ohne.halb, 'die Seite bekommt die Erweiterungen doch');
  pruefe(ohne.state === 'drive' && ohne.vorpass && ohne.rueck, `nicht alles gezeichnet: ${JSON.stringify(ohne)}`);
  pruefe(!unfertig.length, `${unfertig.length} Mal Render-Ziel unvollständig: ${unfertig[0]}`);
  pruefe(ohne.farben > 20, `Welt ohne Farbpuffer in Gleitkomma leer (${ohne.farben} Farbtöne)`);
  pruefe(!ohne.fang, 'Fangboden an, obwohl seine Tafeln nicht gezeichnet werden können');
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log(`✓ ohne Farbpuffer in Gleitkomma: Bilder in 8 Bit (${ohne.farben} Farbtöne), kein Render-Ziel unvollständig`);

  // Das Spiel in diesem Tab läuft nur auf __MA.step. Ein kurzer Druck samt Loslassen zwischen zwei Schritten
  // muss die Physik erreichen, auch bei gesperrtem Gamepad. Danach im Pausenmenü noch einmal abfragen.
  schritt = 'Bremstipp und Pause bei gesperrter Gamepad-API';
  await page3.evaluate(() => {
    window.__padAbfragen = 0;
    Object.defineProperty(navigator, 'getGamepads', { value() {
      window.__padAbfragen++;
      throw new DOMException('Gamepad gesperrt', 'SecurityError');
    } });
    const p = __MA.game.player;
    p.configure({ cruise: true });
    p.cruiseSet = p.speed;
  });
  await page3.keyboard.press('ArrowDown');
  const eingabe = await page3.evaluate(() => {
    __MA.step(1 / 30, 1 / 30, false);
    const tempo = __MA.game.player.cruiseSet;
    __MA.pause();
    __MA.step(1 / 30, 1 / 30, false);
    return { tempo, pause: __MA.paused && __MA.menus.current === 'pause', abfragen: window.__padAbfragen };
  });
  await ohneKontext.close();
  pruefe(eingabe.tempo === null && eingabe.pause && eingabe.abfragen === 1, `Bremstipp und Pause: ${JSON.stringify(eingabe)}`);
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log('✓ Bremstipp zwischen zwei Bildern schaltet den Tempomaten aus, Fahrt und Pause laufen ohne Gamepad-Zugriff');

  // Ohne Web Audio (Audit 11, Befund B3, 18.12.2026): Fehlt AudioContext, war das abgefangen; warf der Konstruktor
  // (älteres Safari bei zu vielen Audio-Kontexten, Erweiterungen, die Web Audio sperren), flog der Fehler aus startRun:
  // „Losfahren“ tat nichts. Beide Arten in einem eigenen Tab, Klick auf den echten Knopf: Der Stream beginnt, still.
  schritt = 'Ohne Web Audio';
  for (const art of ['fehlt', 'wirft']) {
    const ctxA = await browser.newContext({ viewport: { width: 640, height: 360 } });
    await ctxA.addInitScript((wirft) => {
      const weg = wirft
        ? function () {
          throw new DOMException('AudioContext nicht verfügbar', 'NotSupportedError');
        }
        : undefined;
      window.AudioContext = weg;
      window.webkitAudioContext = weg;
    }, art === 'wirft');
    const pA = await ctxA.newPage();
    pA.on('pageerror', (e) => fehler.push(`Seitenfehler (Web Audio ${art}): ${e.message}`));
    await pA.goto(seite, NAV);
    await pA.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
    await pA.evaluate(() => __MA.tips?.stop?.());
    await pA.click('.screen-title button:has-text("Losfahren")', { timeout: LOS });
    const st = await pA
      .waitForFunction(() => (__MA.state === 'charge' || __MA.state === 'drive') && __MA.state, null, { timeout: LOS, polling: 250 })
      .then((h) => h.jsonValue())
      .catch(() => pA.evaluate(() => __MA.state));
    await ctxA.close();
    pruefe(st === 'charge' || st === 'drive', `Web Audio ${art}: „Losfahren“ startet keinen Stream (Zustand ${st})`);
  }
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log('✓ ohne Web Audio (fehlt oder wirft): „Losfahren“ startet den Stream, still');

  // „So steuerst du“ beim ersten Start (Audit 11, Befund B7, 18.12.2026): Hochkant lag die Karte über der Navi-Zeile
  // (iPhone 390 × 844) oder wuchs unten links über OMIs Gruß (360 × 740 mit Tastatur), in 667 × 375 lag der Gruß halb
  // unter ihr. Ein frischer Tab je Eingabeart (die Karte kommt einmal je Gerät), angehalten, dann die Messung der freien
  // Sicht (tools/sicht-check.js, Szene „erster Start“: Karte, Navi-Zeile, Gruß) in Hoch- und Querformaten.
  schritt = 'So steuerst du: Karte, Navi-Zeile und Gruß';
  const sichtCheck = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'sicht-check.js'), 'utf8');
  const karte = [];
  // (mit Tastatur auch 390 × 844: Blitzerfoto und Kürbis-Rahmen lagen in schmalen Fenstern in der freien Sicht, R5-K2;
  // und hochkant über 480 px, 481 × 854 ohne und 768 × 1024 mit Platz für eine Facecam: Dort lagen Untertitel,
  // Blitzerfoto, Rahmen-Hinweis und Kürbis in der freien Sicht, der Rahmen-Hinweis als Säule aus Buchstaben – R6-L2)
  // (mit Touch auch 360 × 740, so breit sind die meisten Handys mit Android: Dort standen „Ladestopp einplanen“,
  // „BrunnenTV hier“ und „Kaugummi ziehen“ über dem Rand ihrer Pille, R64-A4. Und quer im Browser mit seiner Leiste,
  // 712 × 325 wie iPhone 12 mini und 873 × 337 wie viele mit Android: Dort lagen Knöpfe auf dem Info-Feld, R64-A7.
  // Und hochkant das kleinste, 375 × 553, iPhone SE, 6, 7 und 8 in Safari: Dort lag das Blitzerfoto auf dem Info-Feld und
  // der Navi-Zeile, Herrn Schönnbruns Wertung auf dem Hinweis, und in der Drohnenansicht fehlte das Glücksrad, R64-A14.
  // Und quer noch niedriger, 756 × 308 wie Pixel 9 und 10, 568 × 270 wie ein iPhone SE mit vergrößerter Anzeige, 563 × 260,
  // wenn der Browser jede Seite auf 150 Prozent stellt: Er legt die Seite dort wenigstens 320 px hoch aus,
  // src/ui/seitenmass.js, R84-A222. Ebenso hochkant in 320 × 454, iPhone SE mit vergrößerter Anzeige in Safari, und fast
  // quadratisch in 412 × 390, der halben Höhe eines geteilten Bildschirms: R84-A223)
  for (const [touch, formate] of [[true, [[390, 844], [360, 740], [375, 553], [844, 390], [667, 375], [712, 325], [873, 337], [756, 308], [568, 270], [563, 260], [320, 454], [412, 390]]], [false, [[360, 740], [390, 844], [481, 854], [768, 1024], [1280, 720], [1024, 600], [667, 375]]]]) {
    const ctxH = await browser.newContext({ viewport: { width: formate[0][0], height: formate[0][1] }, ...(touch ? { isMobile: true, hasTouch: true } : {}) });
    const pH = await ctxH.newPage();
    pH.on('pageerror', (e) => fehler.push(`Seitenfehler (So steuerst du): ${e.message}`));
    await pH.goto(seite, NAV);
    await pH.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
    const da = await pH.evaluate(() => {
      __MA.frozen = true;
      __MA.tips?.stop?.();
      __MA.start();
      __MA.skipIntro();
      for (let i = 0; i < 300 && __MA.state !== 'drive'; i++) __MA.step(1 / 30);
      return !__MA.ui.hintEl.classList.contains('hidden');
    });
    pruefe(da, `${touch ? 'Touch' : 'Tastatur'}: Die Karte „So steuerst du“ steht beim ersten Start nicht da`);
    // Bricht darauf eine Tastengruppe in eine neue Zeile, beginnt sie links wie die erste. (Code-Audit 11 R84-A220, 2.1.2027: Am
    // Laptop stand „Leertaste Hupe“ um 10 px eingerückt unter „V Kamera“)
    if (!touch) {
      let brueche = 0;
      for (const [width, height] of [[1366, 640], [1280, 600], [1067, 500], [760, 450]]) {
        await pH.setViewportSize({ width, height });
        const neueZeile = await pH.evaluate(() => {
          __MA.step(1 / 30);
          const mass = (e) => e.getBoundingClientRect();
          return [...__MA.ui.hintEl.querySelectorAll('.hint-more')]
            .filter((g) => g.previousElementSibling && mass(g).top > mass(g.previousElementSibling).top + 9)
            .map((g) => ({ text: g.textContent, rueckt: mass(g).left - mass(g.parentElement).left }));
        });
        brueche += neueZeile.length;
        const schief = neueZeile.filter((z) => Math.abs(z.rueckt) > 0.5);
        pruefe(!schief.length, `${width} × ${height}, „So steuerst du“: ${schief.map((z) => `„${z.text}“ ist um ${z.rueckt.toFixed(1)} px eingerückt`).join(', ')}`);
      }
      pruefe(brueche > 0, '„So steuerst du“: In keinem Fenster bricht eine Zeile um, die Einrückung ist nicht geprüft');
    }
    await pH.addScriptTag({ content: sichtCheck });
    for (const [w, h] of formate) {
      const ausgelegt = await fensterAmHandy(pH, w, h);
      const [minB, minH] = w > h ? KLEINSTE.quer : KLEINSTE.hoch;
      const knapp = Math.min(ausgelegt[0] - minB, ausgelegt[1] - minH); // so viel größer als das kleinste Fenster
      const passt = touch && (w < minB || h < minH) ? knapp >= 0 && knapp <= 4 && Math.abs(ausgelegt[0] / ausgelegt[1] - w / h) < 0.02 : ausgelegt[0] === w && ausgelegt[1] === h;
      pruefe(passt, `${w} × ${h}: ausgelegt in ${ausgelegt.join(' × ')}`);
      // (auf dem iPhone SE passt die Wertung mit den längsten Werten gerade so. DejaVu Sans, die Schrift der CI, ist gut ein
      // Zehntel breiter als die des iPhones und bräche ihre Zeilen um: Hier stehen die Buchstaben so eng wie dort)
      await pH.evaluate((eng) => (document.body.style.letterSpacing = eng ? '-0.06em' : ''), h > w && h < 600);
      // hochkant auch in der Drohnenansicht: Dort lag die Karte beim ersten Start auf Tacho und Karte (R6-L3)
      for (const view of h > w ? ['cockpit', 'drone'] : ['cockpit']) {
        const r = await pH.evaluate((v) => {
          __MA.view = v;
          __MA.step(1 / 30);
          // (dazu der Hinweis auf den Käufer eines Rahmens, allein und mit Untertitel: In 360 × 740 mit Tastatur war er
          // 28 px breit, eine Säule aus Buchstaben durchs ganze Bild, der Untertitel lag darauf; Code-Audit 11 R4-X1 –
          // und Blitzerfoto und Kürbis-Rahmen: In 360 × 740 und 390 × 844 mit Tastatur lagen beide unten rechts in der
          // freien Sicht; Code-Audit 11 R5-K2 – und die Untertitel und alle Rahmen: hochkant über 480 px lagen sie in
          // der freien Sicht; R6-L2)
          // (und die Bauchbinde von BrunnenTV: In 667 × 375 mit Touch ragte „mit Herrn Schönnbrun“ aus ihr heraus, und in
          // 360 × 740 mit Tastatur „Hupe“ aus dieser Karte – sicht-check misst seitdem auch Schrift, die aus ihrem Kasten
          // ragt; Code-Audit 11 R38-R1, R38-R2)
          // (und mit Touch jede Aufschrift der Knöpfe: In 667 × 375 stieß „Bremse“ an den Rand des Kreises, „⛲ BrunnenTV
          // hier“ stand über der Pille; Code-Audit 11 R49-M1 – und die Schrift in Herrn Schönnbruns Wertung: hochkant stand
          // „spiegelgleich“ rechts neben der Karte über dem Bildrand; R49-M2)
          // (und die ganze Folge BrunnenTV mit Wertung, Untertitel und Knöpfen: Auf Handys lagen Hupe und Bremse,
          // hochkant auch Bauchbinde und Untertitel auf der Wertung; Code-Audit 11 R64-A6)
          // (und das Glücksrad, mit und ohne Chat: Auf dem Handy steht es im Feld des Chats)
          return window.__sichtCheck().rows.filter((x) => x.szene === 'erster Start' || x.szene === 'Felder' || x.szene.startsWith('Glücksrad') || x.szene.startsWith('Untertitel') || x.szene.startsWith('Rahmen') || x.szene === 'Blitzerfoto' || x.szene === 'Tacho und Karte' || x.szene.startsWith('BrunnenTV') || x.szene.startsWith('Folge mit Wertung') || x.szene === 'Touch-Knöpfe' || x.szene === 'Wertung' || x.szene.startsWith('Nächste Ausfahrt'));
        }, view);
        const wo = `${w} × ${h}${touch ? ' Touch' : ''}${view === 'drone' ? ' Drohne' : ''}`;
        pruefe(r.filter((x) => x.szene === 'erster Start').length >= 2, `${wo}: „erster Start“ nicht gemessen`);
        pruefe(r.filter((x) => x.was.startsWith('Rahmen-Hinweis')).length >= 6, `${wo}: Rahmen-Hinweis nicht gemessen`);
        pruefe(r.filter((x) => x.szene.startsWith('Untertitel')).length >= 5, `${wo}: Untertitel nicht gemessen`);
        pruefe(r.some((x) => x.was === 'Blitzerfoto' && x.kasten) && r.some((x) => x.was === 'Rahmen kuerbis strip-bottom'), `${wo}: Blitzerfoto oder Kürbis-Rahmen nicht gemessen`);
        pruefe(view !== 'drone' || r.some((x) => x.was === 'Tacho und Karte' && x.kasten), `${wo}: Tacho und Karte nicht gemessen`);
        pruefe(r.some((x) => x.szene === 'BrunnenTV' && x.kasten), `${wo}: Bauchbinde von BrunnenTV nicht gemessen`);
        pruefe(!touch || r.some((x) => x.szene === 'Touch-Knöpfe'), `${wo}: Aufschriften der Touch-Knöpfe nicht gemessen`);
        pruefe(r.some((x) => x.szene === 'Wertung' && x.kasten), `${wo}: Herrn Schönnbruns Wertung nicht gemessen`);
        pruefe(r.filter((x) => x.szene.startsWith('Folge mit Wertung') && x.was === 'Wertung' && x.kasten).length === 2, `${wo}: Folge mit Wertung nicht gemessen`);
        pruefe(r.filter((x) => x.was === 'Glücksrad' && x.kasten).length === 4, `${wo}: Glücksrad nicht gemessen`);
        // (hochkant steht die Navi-Ansage in beiden Ansichten da, quer nur in der Drohne, siehe unten)
        pruefe(w > h || r.filter((x) => x.was === 'Name der nächsten Ausfahrt').length === 6, `${wo}: nächste Ausfahrt nicht gemessen`);
        for (const x of r.filter((y) => !y.ok)) karte.push(`${wo}: ${x.was} bei ${x.kasten}${x.frei === false ? ' in der freien Sicht' : ''}${x.andere.length ? ' über ' + x.andere.join(', ') : ''}`);
      }
      // quer auch die Schrift des Rahmens „© Keine Rechte“ in der Drohnenansicht: Dort liegen Tacho und Karte in der
      // Spalte des Chats über dem rechten Streifen (Code-Audit 11 R33-D1, 20.12.2026: in 1280 × 720, 1024 × 600 und
      // 667 × 375 stand ein Schriftzug unter ihnen – RAHMEN_DECKT kannte das Kärtchen nicht)
      if (w > h) {
        const r = await pH.evaluate(() => {
          __MA.view = 'drone';
          __MA.step(1 / 30);
          const rows = window.__sichtCheck().rows.filter((x) => x.szene === 'Rahmen keinerechte Schrift' || x.szene === 'Tacho und Karte' || x.szene.startsWith('Glücksrad') || x.szene.startsWith('Nächste Ausfahrt'));
          __MA.view = 'cockpit';
          return rows;
        });
        const wo = `${w} × ${h}${touch ? ' Touch' : ''} Drohne`;
        pruefe(r.some((x) => x.szene === 'Rahmen keinerechte Schrift') && r.some((x) => x.was === 'Tacho und Karte' && x.kasten), `${wo}: Schrift des Rahmens „keinerechte“ oder Tacho und Karte nicht gemessen`);
        pruefe(r.filter((x) => x.was === 'Glücksrad' && x.kasten).length === 4, `${wo}: Glücksrad nicht gemessen`);
        pruefe(r.filter((x) => x.was === 'Name der nächsten Ausfahrt').length === 6, `${wo}: nächste Ausfahrt nicht gemessen`);
        for (const x of r.filter((y) => !y.ok && y.szene !== 'Tacho und Karte')) karte.push(`${wo}: ${x.was} bei ${x.kasten}${x.frei === false ? ' in der freien Sicht' : ''} – ${x.andere.join(', ')}`);
      }
    }
    // die Navi-Ansage der Drohne zwischen Info-Feld und Chat, neben dem Balken der linken Spur, in jeder Breite zwischen
    // „unter die Felder“ (NARROW_MID) und den breiten Fenstern: Code-Audit 11 R55-G1 (20.12.2026) – in 722 bis 850 px
    // Breite bekam sie neben dem Balken 84 bis 132 px und stand als Säule aus Buchstaben bis in die Bildmitte
    // („Ausfahrt Frankfurt am Main-Höchst“ in 800 × 600: 97 × 484 px). Dazu die Bauchbinde von BrunnenTV in denselben
    // Breiten: R55-G2 – in 700 bis 740 px ragte „mit Herrn Schönnbrun“ rechts aus ihr (R38-R1 galt nur kleinen Formaten)
    // Und die Untertitel in beiden Ansichten: In 722 bis 850 px Breite reichte die längste Sprachdurchsage 15 px in die
    // freie Sicht (R62-T5, 22.12.2026)
    // Und die nächste Ausfahrt im blauen Schild der Navi-Ansage: Ihr Name war dort bis auf den letzten Buchstaben
    // weggekürzt (R64-A3, 22.12.2026). Und „So steuerst du“, auch im halben Fenster eines kleinen Laptops (683 × 625):
    // Unten links lag die Karte dort auf dem Anfang der Navi-Zeile (R64-A5). Und Herrn Schönnbruns Wertung in der Folge:
    // Bis 760 px lag sie auf der Navi-Zeile und dem Hinweis (R64-A6)
    if (!touch) {
      // Fünf lange Aufträge statt einer zufälligen (oft kürzeren) Liste. Mit Fortschrittsbalken passten in
      // 683 × 625 weder die nächste Ausfahrt noch die Wertung, in 761 × 561 lag die Starthilfe auf der Liste.
      const jobs = [...AKTIV_JOBS, ...JOB_TEMPLATES].filter((j) => ['lava', 'schwer', 'unterwegs', 'left20', 'blitzfrei'].includes(j.id))
        .map(({ text, id }) => ({ text, progress: id === 'left20' ? 0.65 : 0 }));
      for (const [w, h] of [[562, 561], [640, 580], [683, 625], [700, 660], [701, 661], [761, 561], [761, 700], [1068, 571], ...[700, 701, 722, 740, 760, 800, 850, 900, 1000, 1100, 1239].map((b) => [b, 600])]) {
        await pH.setViewportSize({ width: w, height: h });
        for (const view of ['cockpit', 'drone']) {
          const drohne = view === 'drone';
          const wo = `${w} × ${h}${drohne ? ' Drohne' : ''}`;
          const r = await pH.evaluate(({ v, liste }) => {
            __MA.view = v;
            __MA.step(1 / 30);
            const { game, ui, sicht } = __MA;
            const vorher = game.jobs;
            game.jobs = liste;
            ui.jobs(liste);
            ui.layout();
            if (ui.hud.classList.contains('hud-narrow')) {
              const passt = () => ui.infoEl.getBoundingClientRect().bottom <= sicht.infoBottom(innerWidth, innerHeight) + 1;
              ui.wette({ text: '🎲 3 Minuten ohne Kratzer und Rempler (15 € von Satelliten_FFM)', progress: 0.5, left: 90 });
              if (!passt() || !ui.wetteEl.offsetHeight) throw new Error(`${innerWidth} × ${innerHeight}: Wette passt nicht ins Info-Feld`);
              ui.wette(null);
              if (!passt() || ui.jobsEl.querySelectorAll('.job-text').length !== 5 || !ui.jobsEl.offsetHeight) throw new Error(`${innerWidth} × ${innerHeight}: fünf Jobs nach der Wette fehlen oder sind zu hoch`);
            }
            const { rows } = window.__sichtCheck();
            game.jobs = vorher;
            ui.jobs(vorher);
            const amRand = (x) => x.was === 'Blitzerfoto' || x.was.startsWith('Rahmen-Hinweis') || x.was === 'Rahmen kuerbis strip-bottom' || x.was.startsWith('Glücksrad:');
            return rows.filter((x) => x.szene === 'erster Start' || x.szene.startsWith('Untertitel') || x.szene.startsWith('Folge mit Wertung') ||
              (innerWidth <= 700 && amRand(x)) || (v === 'drone' && (x.was === 'Navi-Ansage' || x.was === 'BrunnenTV' || x.szene.startsWith('Nächste Ausfahrt'))));
          }, { v: view, liste: jobs });
          if (w <= 700) {
            for (const name of ['Blitzerfoto', 'Rahmen-Hinweis elsa', 'Rahmen kuerbis strip-bottom', 'Glücksrad:']) {
              pruefe(r.some((x) => x.was.startsWith(name)), `${wo}: ${name} nicht gemessen`);
            }
          }
          pruefe(r.filter((x) => x.szene === 'erster Start').length >= 2, `${wo}: „erster Start“ nicht gemessen`);
          pruefe(r.filter((x) => x.szene.startsWith('Untertitel')).length >= 5, `${wo}: Untertitel nicht gemessen`);
          pruefe(!drohne || r.filter((x) => x.was === 'Navi-Ansage').length >= 3, `${wo}: Navi-Ansage nicht gemessen`);
          pruefe(!drohne || r.filter((x) => x.was === 'Name der nächsten Ausfahrt').length === 6, `${wo}: nächste Ausfahrt nicht gemessen`);
          pruefe(!drohne || r.some((x) => x.was === 'BrunnenTV' && x.kasten), `${wo}: Bauchbinde von BrunnenTV nicht gemessen`);
          pruefe(r.filter((x) => x.szene.startsWith('Folge mit Wertung') && x.was === 'Wertung' && x.kasten).length === 2, `${wo}: Folge mit Wertung nicht gemessen`);
          for (const x of r.filter((y) => !y.ok)) karte.push(`${wo}: ${x.szene} · ${x.was} bei ${x.kasten}${x.frei === false ? ' in der freien Sicht' : ''}${x.andere.length ? ' über ' + x.andere.join(', ') : ''}`);
        }
      }
      // Auf dem Laptop verschwanden bei einer Wette alle fünf Jobs, sobald ein Tipp oder eine Folge kam.
      for (const [w, h] of [[1280, 561], [1280, 600], [1280, 640], [1366, 640], [1536, 700]]) {
        await pH.setViewportSize({ width: w, height: h });
        const ok = await pH.evaluate((liste) => {
          const { ui, tips } = __MA;
          tips.off = false;
          tips.update = () => ({ show: 'laden' });
          __MA.step(1 / 30, 1 / 30, false);
          ui.jobs(liste, { wette: true, ja: 38 });
          ui.wette({ text: '🎲 Krausnick (Tropical Islands) in unter 3 Minuten (15 € von Satelliten_FFM)', left: 90, bis: 'bis 17:32', progress: 0.5 });
          const sichtbar = () => ui.wetteEl.offsetHeight && [...ui.jobsEl.querySelectorAll('.job-text')].filter((e) => e.offsetWidth).length === 5;
          ui.layout();
          const tipp = sichtbar() && ui.hintEl.classList.contains('tip') && ui.hintEl.offsetTop >= ui.infoEl.getBoundingClientRect().bottom;
          ui.hintEl.classList.add('hidden');
          ui.brunnenTV(12, 'Rothenburg ob der Tauber', 'Interview am Brunnen');
          ui.layout();
          const folge = ui.hud.querySelector('.bottom-strip.tv') && sichtbar();
          ui.brunnenTV(0);
          return !!(tipp && folge);
        }, jobs);
        pruefe(ok, `${w} × ${h}: fünf Jobs und Wette bei Tipp oder Folge nicht vollständig sichtbar`);
      }
      // Bei breiter Schrift ragten Uhrzeit und Unterzeile rechts aus dem Blitzerfoto.
      for (const w of [1280, 1366, 1440]) {
        await pH.setViewportSize({ width: w, height: 640 });
        const passt = await pH.evaluate(() => {
          const { ui } = __MA;
          ui.layout();
          ui.photo(null, 137, '14:32');
          ui.photoEl.style.fontFamily = '"DejaVu Sans", sans-serif';
          return ['.photo-cap', '.photo-sub'].every((name) => {
            const el = ui.photoEl.querySelector(name);
            return el.offsetWidth && el.scrollWidth <= el.clientWidth + 1;
          });
        });
        pruefe(passt, `${w} × 640: Beschriftung des Blitzerfotos fehlt oder ragt über den Rand`);
      }
    }
    // Die höhere Zeile entspricht etwa Noto Sans. Bei 712 × 325 überdeckte „So steuerst du“ die Hupe um 4 px,
    // bei 667 × 320 sogar mit der Schrift der CI um 14 px. Auf derselben Karte stehen danach die ersten Tipps.
    if (touch) {
      for (const id of ['Starthilfe', 'ausfahrt', 'brunnen', 'laden']) {
        for (const [w, h] of [[712, 325], [667, 320], [568, 320], [600, 300]]) {
          await fensterAmHandy(pH, w, h);
          const px = await pH.evaluate((name) => {
            const { ui, tips } = __MA;
            const karte = ui.hintEl;
            const hupe = document.querySelector('.touch .t-horn');
            const tipp = name !== 'Starthilfe';
            if (tipp) {
              tips.off = false;
              tips.update = () => ({ show: name });
            }
            karte.style.lineHeight = '1.4';
            __MA.step(1 / 30, 1 / 30, false);
            ui.fitStrips(true);
            if (!hupe.offsetHeight || !karte.offsetHeight || karte.classList.contains('tip') !== tipp) return null;
            return hupe.getBoundingClientRect().top - karte.offsetTop - karte.offsetHeight;
          }, id);
          pruefe(px > 0, `${w} × ${h} Touch: Abstand von ${id} zur Hupe ${px} px`);
        }
      }
    }
    if (touch) {
      // Das iPhone SE und das schmale Querformat mit großen Pedalen. Auf 568 × 320 verdeckten
      // Pause, Megafon und Wischer die Navi-Zeile. Der automatische Wischer brauchte sechs Zeilen.
      const ort = 'Krausnick (Tropical Islands)';
      const werte = { city: 'Darmstadt', ort, gleich: ort, ziel: 'Bad Godesberg', brunnen: 'Draitschbrunnen an der Brunnenallee', spender: 'marienkäfer_auf_rädern' };
      const saetze = STAPEL.map((d) => fillTemplate(d.text, werte));
      for (const [width, height] of [[568, 320], [562, 561]]) {
        await fensterAmHandy(pH, width, height);
        if (width === 568 && height === 320) {
          const quer = await pH.evaluate(() => window.__kleinesQuerformat());
          pruefe(!quer.length, quer.join(' · '));
        }
        const r = await pH.evaluate((durchsagen) => {
          __MA.view = 'cockpit';
          __MA.step(1 / 30);
          return window.__durchsagenCheck(durchsagen);
        }, saetze);
        pruefe(!r.length, `${width} × ${height} Touch: Durchsagen und Navi – ${r.slice(0, 3).join(' · ')}`);
      }
    }
    await pH.evaluate(() => (__MA.view = 'cockpit'));
    await ctxH.close();
  }
  pruefe(!karte.length, karte.join(' · '));
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log('✓ „So steuerst du“ liegt in Hoch- und Querformat weder auf der Navi-Zeile noch auf OMIs Gruß (hochkant auch in der Drohne nicht auf Tacho und Karte), Untertitel, Rahmen-Hinweis, Blitzerfoto, Kürbis und Glücksrad nicht in der freien Sicht und der Hinweis unter keinem Untertitel');

  // Speicher voll auf Handy und Tablet (Code-Audit 11, Runde 2, Befund V2): Die Zeile am Rand lag dort über den Pedalen,
  // OMIs Untertiteln und dem untersten Knopf der Pause. Jetzt in der Fahrt ein Hinweis oben, höchstens einer je Stream;
  // in Pause, Karte, Abspann und Titel die Zeile mit ⓘ in der Karte, hochkant und quer frei (tools/lib/speicherzeile.mjs)
  schritt = 'Speicher voll auf Touch';
  const sv = await speicherVollTouch(browser, seite, { NAV, fehler });
  pruefe(!sv.befunde.length, sv.befunde.join(' · '));
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log('✓ Speicher voll auf Touch: in der Fahrt ein Hinweis oben (einmal je Stream), keine Zeile über den Pedalen; in Pause, Karte, Abspann und Titel die Zeile mit ⓘ, hoch- und querkant frei, die Erklärung öffnet und schließt');

  // Text der Menüs (Code-Audit 11, Runde 26, R26-B1 bis B4): Mit der Schrift der CI lief hochkant der Zähler der Brunnen
  // aus dem Kopf der Karte, quer lag „Beta“ auf der Zeile des Titels, die Kappe „Ladestopp einplanen“ der Steuerung war
  // schmaler als ihr Text und ein Regler der Einstellungen ragte aus seiner Zeile (tools/lib/menutext.mjs)
  schritt = 'Text der Menüs';
  const mt = await menuTextProbe(browser, seite, { NAV, fehler });
  pruefe(!mt.befunde.length, mt.befunde.join(' · '));
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log(`✓ Text der Menüs: ${mt.gemessen.length} Menüs und Formate, jeder Text auf seiner Fläche, kein Schild darauf`);

  // Versteht ein Browser eine Stelle in game.js nicht, verwirft er das ganze Skript, auch den Fehlerkasten darin
  // (Audit 9, Befund LF5, 16.12.2026: Safari bis 16.3 kannte die static-Blöcke von three.js und einen Rückblick im
  // regulären Ausdruck nicht). Das Ladebild stand dann für immer bei „OMI wird geweckt …“; jetzt sagt der Lader in
  // index.html, dass das Spiel in diesem Browser nicht startet. Ein Ordner mit index.html und style.css und einem
  // game.js, das sich nicht lesen lässt – und einem, das gleich wirft, bevor es den Fehlerkasten gibt.
  schritt = 'Ladebild, wenn game.js nicht läuft';
  const kaputt = mkdtempSync(join(tmpdir(), 'smoke-ladebild-'));
  try {
    for (const f of ['index.html', 'style.css']) copyFileSync(join(docs, f), join(kaputt, f));
    // Das Motiv ist schon da, wenn game.js gerade erst lädt. Die leere Startmarke hält das
    // Ladebild fest, bis wir die Schrift und OMI quer, hochkant und im kleinen Fenster geprüft haben.
    writeFileSync(join(kaputt, 'game.js'), "performance.mark('ma:main');");
    const start = await browser.newPage({ reducedMotion: 'reduce' });
    await start.goto(pathToFileURL(join(kaputt, 'index.html')).href, NAV);
    await start.waitForSelector('.load-status', { timeout: 15_000 });
    for (const [width, height] of [[320, 480], [568, 320], [540, 410], [1366, 768]]) {
      await start.setViewportSize({ width, height });
      const passt = await start.evaluate(() => {
        const rect = (s) => document.querySelector('#loading ' + s).getBoundingClientRect();
        const text = [rect('h1'), rect('.load-sub'), rect('.nomi-orb'), rect('.load-status')];
        return rect('.load-art').width > 0 && text.every((r) => r.width && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight - 3)
          && text[0].bottom <= text[1].top && text[1].bottom <= text[3].top && text[2].right <= text[3].left;
      });
      pruefe(passt, `Ladebild ${width} × ${height}: Schrift oder OMI überdeckt oder außerhalb`);
    }
    await start.close();
    for (const [code, was] of [
      ["self.performance && performance.mark('ma:run');\nclass { }", 'nicht lesbar'],
      ["throw new Error('Probe vor dem Fehlerkasten');", 'wirft sofort'],
    ]) {
      writeFileSync(join(kaputt, 'game.js'), code);
      const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
      const p = await ctx.newPage();
      await p.goto(pathToFileURL(join(kaputt, 'index.html')).href, NAV);
      const text = await p
        .waitForFunction(() => document.querySelector('.load-status')?.dataset.fehler && document.querySelector('.load-status').textContent, null, { timeout: 15_000 })
        .then((h) => h.jsonValue())
        .catch(() => p.textContent('.load-status'));
      await p.setViewportSize({ width: 320, height: 480 });
      const rahmen = await p.locator('.load-status').boundingBox();
      pruefe(rahmen && rahmen.y >= 0 && rahmen.y + rahmen.height <= 480, `game.js ${was}: Fehlermeldung im Ladebild abgeschnitten`);
      await ctx.close();
      pruefe(/startet in diesem Browser nicht/.test(text), `game.js ${was}: Das Ladebild sagt „${text}“`);
    }
  } finally {
    rmSync(kaputt, { recursive: true, force: true });
  }
  console.log('✓ läuft game.js nicht, sagt es das Ladebild');

  // Im Hintergrund geöffnet (Strg+Klick, Mittelklick), lud ein Tab nichts, bis man ihn ansah: Der Lader in index.html
  // wartete auf requestAnimationFrame, und das ruft ein verdeckter Tab nicht (Audit 9, Befund LF4, 16.12.2026). Hier
  // ein Tab, der verdeckt ist und nie ein Bild zeichnet (Playwright hält jeden Tab sichtbar): Das Spiel lädt trotzdem
  // bis zum Titel – nichts, was laden muss, wartet auf ein Bild.
  schritt = 'Verdeckter Tab';
  const verdeckt = await browser.newContext({ viewport: { width: 640, height: 360 } });
  await verdeckt.addInitScript(() => {
    Object.defineProperty(Document.prototype, 'visibilityState', { get: () => 'hidden', configurable: true });
    Object.defineProperty(Document.prototype, 'hidden', { get: () => true, configurable: true });
    window.requestAnimationFrame = () => 0;
  });
  const page4 = await verdeckt.newPage();
  page4.on('pageerror', (e) => fehler.push(`Seitenfehler (verdeckt): ${e.message}`));
  await page4.goto(seite, NAV);
  // Erst am Titel nachsehen, ob und wann game.js geholt wurde: Jede Frage an die Seite wartet, bis ihr Hauptfaden frei
  // ist, und den belegt der Start (boot in main.js: Welt und Shader) am Stück – in der CI mit Software-Grafik 8 bis 16 s.
  // Die erste Fassung wartete 10 s auf die Marke ma:inject und war dort rot, obwohl die Marke nach 15 ms stand
  // (PR 232, 17.12.2026). Gefragt wird im Takt, nicht je Bild: Der verdeckte Tab zeichnet keins.
  const titelVerdeckt = await page4
    .waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 120_000, polling: 500 })
    .then(() => true)
    .catch(() => false);
  const verdecktStand = await page4.evaluate(() => ({
    sicht: document.visibilityState,
    verdeckt: document.hidden,
    geholt: performance.getEntriesByName('ma:inject')[0]?.startTime ?? null,
    bilder: performance.getEntriesByName('ma:frame').length,
  }));
  await verdeckt.close();
  // die Probe selbst: Sieht die Seite sich nicht verdeckt, sagt der Schritt nichts über den Lader
  pruefe(verdecktStand.sicht === 'hidden' && verdecktStand.verdeckt === true, `Prüfung: Die Seite sieht sich nicht verdeckt (${verdecktStand.sicht})`);
  pruefe(verdecktStand.geholt !== null, 'Der verdeckte Tab lädt game.js nicht');
  pruefe(titelVerdeckt, 'Der verdeckte Tab kommt nicht bis zum Titel');
  pruefe(verdecktStand.bilder === 0, 'Prüfung: Der verdeckte Tab hat doch ein Bild gezeichnet');
  pruefe(!fehler.length, `${fehler.length} Fehler`);
  console.log(`✓ im verdeckten Tab lädt das Spiel bis zum Titel, ohne ein Bild (game.js geholt nach ${Math.round(verdecktStand.geholt)} ms)`);
  console.log('\nBrowser-Probe grün');
} catch (e) {
  console.error(`✗ ${schritt}: ${e.message}`);
  if (fehler.length) console.error(`Fehler in der Seite:\n  ${fehler.join('\n  ')}`);
  if (process.env.SMOKE_BILD && page) await page.screenshot({ path: process.env.SMOKE_BILD }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
