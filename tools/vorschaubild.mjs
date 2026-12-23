// Das Vorschaubild, das Discord, WhatsApp und andere zu einem Link auf das Spiel zeigen: docs/vorschau.jpg. Zuerst
// `npm run build`, dann
//
//   node tools/vorschaubild.mjs              schreibt docs/vorschau.jpg
//   node tools/vorschaubild.mjs bild.jpg     woandershin (zum Ansehen, bevor es das alte ersetzt)
//
// Alles darauf kommt aus dem Spiel: die Startszene eines Streams (Erlensee, Mini Adam rollt vom Ladeplatz und winkt),
// davor Logo, Titel und Motto des Titelbilds, nur größer, damit man sie auch auf dem Handy liest. Den Text schreibt
// niemand hier hinein, die Zeilen sind Kopien aus dem Titelbild der Seite.
//
// Welche Datei die Seiten dazu holen, steht im Kopf von docs/index.html (og:image). tools/auslieferung-test.mjs prüft, dass
// es sie gibt, dass Breite und Höhe stimmen und dass sie klein genug ist. Die Schrift ist die des Rechners: Das
// ausgelieferte Bild ist mit Inter gezeichnet (SIL Open Font License).
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { oeffne } from './lib/spielseite.mjs';

const ZIEL = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'vorschau.jpg'));
/** Größe, die alle ohne Beschnitt zeigen (1,91 : 1). */
const BREITE = 1200;
const HOEHE = 630;
/** So viel größer wird gezeichnet und danach verkleinert: Schräge Kanten werden glatt. */
const MAL = 2;
/** So viele Sekunden, nachdem sein Gruß beginnt („Partypeople!“), hat Mini Adam die Hand oben. */
const HAND_OBEN = 0.64;
/** Kamera von schräg vorn, im Maß des Wagens (Meter, −z ist vorn): Der Wagen steht rechts, links ist Platz für den Titel. */
const KAMERA = { von: [-0.38, 1.35, -4.65], nach: [1.34, 0.69, 0], winkel: 35 };

const STIL = `
  #hud, .hud, .screen, .toast, .tips { visibility: hidden !important; }
  .vorschau { zoom: ${MAL}; position: fixed; inset: 0; z-index: 99; max-width: none; display: flex; flex-direction: column; justify-content: center; align-items: flex-start;
    padding: 0 0 44px 60px; background: linear-gradient(90deg, rgba(6,7,10,0.8) 0%, rgba(6,7,10,0.6) 34%, rgba(6,7,10,0) 58%); }
  .vorschau * { animation: none !important; }
  .vorschau .title-live { font-size: 27px; padding: 6px 18px; border-radius: 11px; }
  .vorschau h1 { font-size: 106px; margin: 18px 0 12px; white-space: nowrap; }
  .vorschau h2 { font-size: 46px; line-height: 1.16; }
  .vorschau .title-xxl { display: block; }
  .vorschau .tagline { font-size: 27px; margin: 20px 0 0; }`;

const s = await oeffne({ keim: 5, breite: BREITE * MAL, hoehe: HOEHE * MAL, hud: true, fahrt: false });
await s.page.addStyleTag({ content: STIL });
await s.ev(() => {
  const davor = document.createElement('div');
  davor.className = 'vorschau title-card';
  for (const was of ['.title-logo', 'h1', 'h2', '.tagline']) davor.append(document.querySelector(`.screen-title ${was}`).cloneNode(true));
  document.body.append(davor);
  __MA.frozen = true;
  window.__UHR.halt();
  __MA.tips.stop();
  __MA.start();
});
await s.kamera((camera, wagen, { von, nach, winkel }) => {
  const punkt = (p) => camera.position.clone().set(...p).applyMatrix4(wagen);
  const ziel = punkt(nach);
  camera.position.copy(punkt(von));
  camera.lookAt(ziel);
  camera.fov = winkel;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}, KAMERA);
const gegruesst = await s.ev((danach) => {
  const weiter = () => {
    window.__UHR.vor(1000 / 30);
    // Nur das Zielbild zeichnen, die Bewegung davor in denselben Zeitschritten berechnen.
    __MA.step(1 / 30, 1 / 30, false);
  };
  const gruss = () => !!document.querySelector('.sub-bar.sub-adam');
  for (let i = 0; i < 300 && !gruss(); i++) weiter();
  for (let i = 0; i < danach * 30; i++) weiter();
  __MA.redraw();
  return gruss();
}, HAND_OBEN);
if (!gegruesst) s.fehler.push('Mini Adam grüßt in der Startszene nicht: Ohne Gruß winkt er auch nicht');
const gross = await s.page.screenshot({ type: 'png', timeout: 90_000 });
const url = await s.ev(async ([png, breite, hoehe]) => {
  const antwort = await fetch(`data:image/png;base64,${png}`);
  const klein = await createImageBitmap(await antwort.blob(), { resizeWidth: breite, resizeHeight: hoehe, resizeQuality: 'high' });
  const leinwand = document.createElement('canvas');
  leinwand.width = breite;
  leinwand.height = hoehe;
  leinwand.getContext('2d').drawImage(klein, 0, 0);
  return leinwand.toDataURL('image/jpeg', 0.86);
}, [gross.toString('base64'), BREITE, HOEHE]);
const bild = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
await s.zu();
if (s.fehler.length) {
  console.error(s.fehler.join('\n'));
  process.exit(1);
}
writeFileSync(ZIEL, bild);
console.log(`${ZIEL}: ${BREITE} × ${HOEHE}, ${Math.round(bild.length / 1024)} KB`);
