// Welche Meldungen der Konsole eines Browsers einen Fehler des Spiels anzeigen (Code-Audit 11, Runde 2, Befund Z1,
// 19.12.2026). Die Probes zählten nur `console.error` und Seitenfehler. Fehler der Grafik meldet der Browser aber als
// Warnung („WebGL: INVALID_OPERATION: …“, „[.WebGL-…]GL_INVALID_VALUE: …“, „WebGL: too many errors“), three.js
// ebenso („THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN“, „THREE.WebGLProgram: Shader Error“,
// „THREE.Material: 'x' is not a property …“): Kein solcher Fehler hätte eine Probe rot gemacht.
//
// Nicht gezählt: Leistungshinweise des Treibers („[.WebGL-…]GL Driver Message (OpenGL, Performance …): GPU stall due to
// ReadPixels“ – die Probes lesen die Leinwand selbst) und die eigenen Hinweise des Spiels („Mini Adam: kein Ton …“,
// „Mini Adam: Grafik ohne EXT_color_buffer_float …“), mit denen es ohne eine Fähigkeit des Browsers weiterläuft.

/** Warnung der Grafik (WebGL, ANGLE oder three.js), die einen Fehler anzeigt. */
export const GRAFIK_WARNUNG = /GL_INVALID|GL_OUT_OF_MEMORY|^WebGL: |^THREE\./;

/**
 * Was nach einem erzwungenen Verlust des Grafik-Kontexts (WEBGL_lose_context) und seiner Rückkehr kommt: three.js legt
 * seine Verwalter neu an, Geometrien und Render-Ziele aus dem alten Kontext behalten aber dessen Rückruf zum Abbau und
 * löschen beim nächsten dispose() Objekte des verlorenen Kontexts – ohne Wirkung, nur die Meldung (gemessen mit
 * getError nach jedem Aufruf: Sky.updateEnv, Abbau der Welt). Nur nach einem solchen Verlust ausgenommen.
 */
export const NACH_KONTEXTVERLUST = /object does not belong to this context|WebGL: too many errors|CONTEXT_LOST_WEBGL/;

/**
 * Zeigt diese Meldung (Playwright ConsoleMessage) einen Fehler an? kontextWeg: Die Probe hat den Grafik-Kontext schon
 * einmal verloren gehen lassen.
 */
export function zeigtFehler(m, kontextWeg = false) {
  const t = m.type();
  if (t === 'error') return true;
  if (t !== 'warning') return false;
  const text = m.text();
  if (kontextWeg && NACH_KONTEXTVERLUST.test(text)) return false;
  return GRAFIK_WARNUNG.test(text);
}

/**
 * Kommt diese Meldung nur davon, dass die Probe selbst einen Abruf ins Internet gesperrt hat (spielseite.mjs ohneNetz)? gesperrt:
 * die Adressen dieser Abrufe. Eine Datei des Spiels, die fehlt, gehört nicht dazu.
 */
export const wegenSperre = (m, gesperrt) => gesperrt.has(m.location()?.url) || [...gesperrt].some((url) => m.text().includes(url));
