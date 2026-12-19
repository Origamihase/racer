// Browser-Proben langsam wie auf dem Server der CI (Code-Audit 11, Runde 18): Dort (SwiftShader, zwei Kerne) zeichnet die
// Seite zwischen zwei Aktionen der Probe oft kein Bild. Hier fast immer – was darauf baut (eine Taste, die erst das
// nächste Bild abholt; ein Stand „nach dem Laden“, der vom ersten Bild abhängt; eine feste Wartezeit als „ein Bild kam“),
// ist hier grün und dort rot. Vorgeladen bremst dieses Modul jede Seite, die eine Probe öffnet:
//
//   node --import ./tools/lib/langsam.mjs tools/browser-smoke.mjs
//   LANGSAM_RAF=2500 LANGSAM_CPU=4 node --import ./tools/lib/langsam.mjs tools/klick-probe.mjs
//
// LANGSAM_RAF (ms, Standard 1200): So lange wartet jedes requestAnimationFrame der Seite – das Spiel zeichnet höchstens
// alle LANGSAM_RAF ms ein Bild (Playwrights eigene Prüfungen laufen in ihrer eigenen Welt und bleiben schnell).
// LANGSAM_CPU (Standard 1, nur Chromium): Emulation.setCPUThrottlingRate – alles in der Seite läuft so viel langsamer.
// Am Code der Proben ändert sich nichts.
import { chromium, webkit } from 'playwright';

const RAF = Number(process.env.LANGSAM_RAF ?? 1200);
const CPU = Number(process.env.LANGSAM_CPU ?? 1);

/**
 * Init-Skript der Seite: Jedes requestAnimationFrame kommt frühestens nach ms Millisekunden. Was es an window
 * ersetzt, ersetzt es mit seinem Gegenstück (requestAnimationFrame mit cancelAnimationFrame) – die Seite soll nur
 * seltener Bilder bekommen, sonst nichts anders sehen (tools/langsam-test.mjs).
 */
export function bremseBilder(ms) {
  // (mit eigener Nummer je Bestellung, und cancelAnimationFrame sagt sie ab – Zeitgeber oder schon bestelltes Bild:
  // Bis Code-Audit 11 R19 gab requestAnimationFrame die Nummer des Zeitgebers zurück, cancelAnimationFrame lief damit
  // ins Leere, und ein abgesagtes Bild kam doch – die Schleife der Karte, mapscreen.js stop, lief nach dem Schließen
  // weiter, mit jedem Öffnen eine mehr)
  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);
  const offen = new Map();
  let nr = 0;
  window.requestAnimationFrame = (f) => {
    const id = ++nr;
    const b = { bild: 0 };
    b.zeit = setTimeout(() => {
      b.bild = raf((t) => {
        offen.delete(id);
        f(t);
      });
    }, ms);
    offen.set(id, b);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const b = offen.get(id);
    if (!b) return;
    offen.delete(id);
    clearTimeout(b.zeit);
    if (b.bild) caf(b.bild);
  };
}

function bremse(ctx, cdp) {
  if (RAF > 0) ctx.addInitScript(bremseBilder, RAF);
  if (cdp && CPU > 1)
    ctx.on('page', (p) =>
      ctx
        .newCDPSession(p)
        .then((s) => s.send('Emulation.setCPUThrottlingRate', { rate: CPU }))
        .catch((e) => console.error(`[langsam] ${e.message}`)),
    );
  return ctx;
}

for (const [typ, cdp] of [[chromium, true], [webkit, false]]) {
  const launch = typ.launch.bind(typ);
  typ.launch = async (o) => {
    const b = await launch(o);
    // (browser.newPage legt seinen Kontext auch mit newContext an)
    const neu = b.newContext.bind(b);
    b.newContext = async (opt) => bremse(await neu(opt), cdp);
    return b;
  };
}
console.error(`[langsam] requestAnimationFrame alle ${RAF} ms, CPU ×${CPU}`);
