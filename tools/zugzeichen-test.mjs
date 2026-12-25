// Das Fenster und die zwei Scheinwerfer lassen den Untergrund stehen, egal ob Karte, Abzeichen oder Navi.
import assert from 'node:assert/strict';
import { drawTransitBadge, drawTransitShape, drawTurnIcon } from '../src/map/symbols.js';
import { ctx2d } from './lib/fakedom.mjs';

for (const kind of ['zug', 'faehre', 'flug']) {
  for (const [ort, zeichne] of [
    ['Karte', (ctx) => drawTransitBadge(ctx, kind, 32, 32, 24)],
    ['Überfahrt', (ctx) => drawTransitShape(ctx, kind, 32, 32, 1, '#fff')],
    ['Ansage', (ctx) => drawTurnIcon(ctx, kind, 32, 32, 40)],
  ]) {
    const ctx = ctx2d();
    const wo = kind + ' in ' + ort;
    ctx.globalCompositeOperation = 'source-over';
    let pfad;
    let ausschnitte;
    let farbe = 0;
    ctx.beginPath = () => { pfad = []; };
    ctx.rect = (x, y, w, h) => pfad.push((u, v) => u >= x && u <= x + w && v >= y && v <= y + h);
    ctx.arc = (x, y, r) => pfad.push((u, v) => Math.hypot(u - x, v - y) < r);
    ctx.clearRect = () => assert.fail(wo + ' löscht den Untergrund');
    ctx.fillRect = ctx.fill = ctx.stroke = (regel) => {
      assert.equal(ctx.globalCompositeOperation, 'source-over', wo + ' löscht den Untergrund');
      if (regel === 'evenodd') ausschnitte = pfad;
      farbe++;
    };
    zeichne(ctx);
    assert.ok(farbe > 0, wo + ' fehlt');
    if (kind === 'zug') {
      const offen = (x, y) => ausschnitte?.filter((trifft) => trifft(x, y)).length % 2 === 1;
      assert.ok(offen(0, -6) && offen(-6, 4) && offen(6, 4), wo + ' braucht Fenster und beide Lampen als Ausschnitte');
      assert.ok(!offen(0, 4), wo + ' zwischen den Lampen fehlt die Front');
    }
  }
}
console.log('Karte, Überfahrt und Ansage für Autozug, Fähre und Flug geprüft.');
