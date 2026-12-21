// Anzeige für die Probefahrt. Zählt nur gerenderte Hauptbilder, keine Spiegel- oder
// Physikschritte. Die Spieluhr kann beschleunigen, requestAnimationFrame bleibt in Echtzeit.
export function bildrate(app, ziel) {
  let feld = null;
  let seit = null;
  let anzahl = 0;
  const reset = () => {
    seit = null;
    anzahl = 0;
    if (feld) feld.textContent = '– FPS · ' + ziel.width + ' × ' + ziel.height;
  };
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'F8' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    // Die Messtaste überspringt keine Szene über input.anyKey.
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (feld) {
      feld.remove();
      feld = null;
    } else {
      feld = document.createElement('div');
      feld.id = 'bildrate';
      app.appendChild(feld);
    }
    reset();
  }, true);
  return (jetzt, gezeichnet) => {
    if (!feld) return;
    if (!gezeichnet) {
      if (seit !== null) reset();
      return;
    }
    if (seit === null) {
      seit = jetzt;
      return;
    }
    anzahl++;
    const ms = jetzt - seit;
    if (ms < 1000) return;
    feld.textContent = Math.round(1000 * anzahl / ms) + ' FPS · ' + ziel.width + ' × ' + ziel.height;
    seit = jetzt;
    anzahl = 0;
  };
}
