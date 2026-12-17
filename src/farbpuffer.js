// Farbpuffer der Render-Ziele (Audit 9, Befund BR6, 16.12.2026). Die Bilder der Welt (Hauptbild, Spiegel,
// Seitenfenster, Facecam, Rückfahrkamera, Vorpass der Scheibe) entstehen in Render-Zielen mit halben Gleitkommazahlen
// (Licht über 1, keine Stufen im Dunkeln). Hineinzeichnen kann WebGL 2 dort nur mit EXT_color_buffer_float oder
// EXT_color_buffer_half_float; fehlten beide (seltene Grafik), blieb jedes dieser Ziele unvollständig: Die Welt war
// schwarz, ohne jede Meldung. main.js fragt deshalb gleich nach dem Anlegen des Renderers nach (farbpufferPruefen).
// Ohne die Erweiterungen zeichnen die Bilder in 8 Bit je Kanal (etwas Stufen im Dunkeln statt schwarz), und was in
// Tafeln mit echten Zahlen rechnet (der Fangboden, world/xxl/fangboden.js) oder in three.js nur in halben
// Gleitkommazahlen geht (das Umgebungsbild aus PMREMGenerator, world/sky.js updateEnv), bleibt aus. Ohne Renderer
// (Prüfstände in Node) gilt der Normalfall: halbe Gleitkommazahlen.
import { HalfFloatType, UnsignedByteType } from 'three';

export const FARBPUFFER = { halb: true };

/** Kann der Renderer in halbe Gleitkommazahlen zeichnen? Merkt es sich für bildTyp und den Fangboden. */
export function farbpufferPruefen(renderer) {
  const ext = renderer.extensions;
  FARBPUFFER.halb = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  return FARBPUFFER.halb;
}

/** Typ der Farbe für ein Render-Ziel, das ein Bild aufnimmt (statt fest THREE.HalfFloatType). */
export const bildTyp = () => (FARBPUFFER.halb ? HalfFloatType : UnsignedByteType);
