// Was unter einem Dach nicht fällt: Regenstriche (rain.js) und Schneeflocken (schneefall.js) fragen beide im Shader, ob ihr
// Punkt unter einem der Dächer über der Fahrbahn liegt (world/dach.js Daecher).
import * as THREE from 'three';
import { DACH_MAX } from '../world/dach.js';

/** Eigene Uniforms der Dächer, einmal für alles, was fällt (rain.js setzt sie Bild für Bild). */
export const dachUniforms = () => ({
  // (d0, d1, x0, x1) in Metern vor dem Wagen in der ungebogenen Welt, seitlich wie der Spieler; darunter bis zur Höhe uRoofY
  // über der Straße fällt nichts. Leer: weit weg.
  uRoof: { value: Array.from({ length: DACH_MAX }, () => new THREE.Vector4(1e5, 1e5, 0, 0)) },
  uRoofY: { value: new Array(DACH_MAX).fill(-100) },
  // wie viele davon gerade gelten: ohne Dach spart sich jeder Strich und jede Flocke den Blick in die Tabelle der Kurve
  uRoofN: { value: 0 },
});

/** ueberdacht(p): 0 im Freien … 1 unter einem Dach. Braucht CURVE_GLSL davor (cwSample). */
export const DACH_GLSL = /* glsl */ `
  #define DACH_MAX ${DACH_MAX}
  uniform vec4 uRoof[DACH_MAX];
  uniform float uRoofY[DACH_MAX];
  uniform int uRoofN;
  float ueberdacht(vec3 p) {
    if (uRoofN == 0) return 0.0;
    // Lage des Punkts in der ungebogenen Welt (Meter voraus d, seitlich f, Höhe über der Straße h) aus der Bahn der
    // Straße, die Länge einmal nachgebessert
    vec2 Q; float th; float Y; float k; float dk; float xr; float g;
    float d = -p.z;
    cwSample(d, Q, th, Y, k, dk, xr, g);
    d += dot(p.xz - Q, vec2(-sin(th), -cos(th)));
    cwSample(d, Q, th, Y, k, dk, xr, g);
    float f = dot(p.xz - Q, vec2(cos(th), -sin(th)));
    float h = p.y - Y;
    float roof = 0.0;
    for (int i = 0; i < DACH_MAX; i++) {
      vec4 r = uRoof[i];
      float e = min(min(d - r.x, r.y - d), min(f - r.z, r.w - f));
      roof = max(roof, smoothstep(-0.3, 0.3, e) * (1.0 - step(uRoofY[i], h)));
    }
    return roof;
  }`;
