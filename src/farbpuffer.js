// Farbpuffer der Render-Ziele (Audit 9, Befund BR6, 16.12.2026). Die Bilder der Welt (Hauptbild, Spiegel,
// Seitenfenster, Facecam, Rückfahrkamera, Vorpass der Scheibe) entstehen in Render-Zielen mit halben Gleitkommazahlen
// (Licht über 1, keine Stufen im Dunkeln). Hineinzeichnen kann WebGL 2 dort nur mit EXT_color_buffer_float oder
// EXT_color_buffer_half_float; fehlten beide (seltene Grafik), blieb jedes dieser Ziele unvollständig: Die Welt war
// schwarz, ohne jede Meldung. main.js fragt deshalb gleich nach dem Anlegen des Renderers nach (farbpufferPruefen).
// Ohne die Erweiterungen zeichnen die Bilder in 8 Bit je Kanal (etwas Stufen im Dunkeln statt schwarz), und was in
// Tafeln mit echten Zahlen rechnet (der Fangboden, world/xxl/fangboden.js) oder in three.js nur in halben
// Gleitkommazahlen geht (das Umgebungsbild aus PMREMGenerator, world/sky.js updateEnv), bleibt aus. Ohne Renderer
// (Prüfstände in Node) gilt der Normalfall: halbe Gleitkommazahlen.
import { HalfFloatType, UnsignedByteType, WebGLRenderTarget } from 'three';

export const FARBPUFFER = { halb: true };

/** Kann der Renderer in halbe Gleitkommazahlen zeichnen? Merkt es sich für bildTyp und den Fangboden. */
export function farbpufferPruefen(renderer) {
  const ext = renderer.extensions;
  FARBPUFFER.halb = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  return FARBPUFFER.halb;
}

/** Typ der Farbe für ein Render-Ziel, das ein Bild aufnimmt (statt fest THREE.HalfFloatType). */
export const bildTyp = () => (FARBPUFFER.halb ? HalfFloatType : UnsignedByteType);

/**
 * Render-Ziel für ein Bild der Welt (Hauptbild, Spiegel, Seitenfenster, Facecam, Rückfahrkamera), opt wie bei three.js.
 * Gebraucht wird davon hinterher nur die Farbe: Tiefe und Schablone (der Fangboden) gelten nur, solange der Durchgang
 * zeichnet. Mit Kantenglättung (samples) fasst die Grafikkarte die Teilpunkte am Ende zusammen, und three.js tut das von
 * sich aus auch für Tiefe und Schablone. Unter Windows (Direct3D) gibt es dafür keinen schnellen Weg: Auf dem Laptop
 * des Eigentümers (Adreno X1-85, 1920 × 1080) kostete allein das bis zu 60 der 70 ms eines Bilds, und „Auto“ zeichnete
 * deshalb nur gut halb so scharf (22.12.2026; seit der Schablone vom 30.11.2026, gemessen wurde sonst in kleineren
 * Fenstern). Deshalb hier nur die Farbe: dasselbe Bild, Punkt für Punkt.
 */
export const bildZiel = (w, h, opt) => new WebGLRenderTarget(w, h, { type: bildTyp(), resolveDepthBuffer: false, resolveStencilBuffer: false, ...opt });
