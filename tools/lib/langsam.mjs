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

function bremse(ctx, cdp) {
  if (RAF > 0)
    ctx.addInitScript((ms) => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => setTimeout(() => raf(f), ms);
    }, RAF);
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
