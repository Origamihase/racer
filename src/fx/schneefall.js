// Schneefall: weiche Flocken rund um die Kamera, wie der Regen ganz im Shader bewegt und in einem Zug gezeichnet.
//
// Die Flocken hängen in der Welt, nicht am Wagen: Eine Flocke, die vorn links schwebt, zieht beim Fahren vorbei, rückt beim
// Spurwechsel zur Seite und dreht sich in der Kurve aus dem Bild. Beim Regen sieht man das nicht, er fällt mit 11 m/s.
// Schnee sinkt mit gut 1 m/s, und hinge er an der Kamera, stünde er beim Abbiegen wie Schmutz auf der Linse.
//
// Jede Flocke wohnt in einem Kasten, der sich in der Welt wiederholt (Kantenlänge WEIT, für die nahen NAH). Gezeichnet wird
// die Wiederholung, die der Mitte des Bilds am nächsten ist, und zum Rand des Kastens hin blendet sie aus. So ist jede Flocke
// zu sehen. (Mit einer Kugel als Rand fiel fast die Hälfte in die Ecken: 3000 statt 1600 Flocken für dasselbe Bild)
//
// Bei Tempo ist eine Flocke im Bild ein Strich: Die Kamera fährt, solange der Verschluss offen ist, an ihr vorbei. Jede ist
// darum ein Viereck von dort, wo sie war, bis dorthin, wo sie ist. Je länger der Strich, desto blasser (dasselbe Licht auf
// mehr Bildpunkten). Vor der Haube hebt der Fahrtwind die Flocken über das Dach. Im Stand sind es runde, taumelnde Flocken.
import * as THREE from 'three';
import { CURVE_GLSL, TAG_GLSL, curveUniforms, tagUniforms } from '../curve.js';
import { WIND } from '../world/wind.js';
import { zufall } from '../zufall.js';
import { DACH_GLSL, dachUniforms } from './ueberdacht.js';

const OPTIK = zufall('optik');

/** Zahl der Flocken, je vier Ecken. (Die 2.600 Regenstriche haben zwei, dafür mit je zwei Blicken in die Tabelle der Kurve) */
export const FLOCKEN = 1600;
export const SCHNEEFALL = {
  weit: 48, // Kante des Kastens in m …
  nah: 16, // … und die der nahen Flocken (weit ist ein Vielfaches: ein Weg für beide)
  hoch: 20, // Höhe des Kastens in m, der nahen die Hälfte
  anteilNah: 0.55, // so viele wohnen im kleinen Kasten
  voraus: 9, // so viele Meter vor der Kamera liegt die Mitte
  sinkt: [0.9, 1.7], // m/s
  drift: 0.7, // m/s mit dem Wind
  gross: [0.022, 0.06], // Durchmesser in m (größer als eine echte Flocke: eher zwei, drei aneinander) …
  ruhig: 1.6, // … und im Stand so viel mal größer: Dort fehlt der Strich, der sie bei Tempo sichtbar macht
  verschluss: 1 / 55, // s
};

export class Schneefall {
  constructor(scene, count = FLOCKEN) {
    const S = SCHNEEFALL;
    const g = new THREE.InstancedBufferGeometry();
    // (x: hinten 0, vorn 1; y: quer −1 … 1)
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const ort = new Float32Array(count * 4);
    for (let i = 0; i < ort.length; i++) ort[i] = OPTIK.random();
    g.setAttribute('aOrt', new THREE.InstancedBufferAttribute(ort, 4));
    g.instanceCount = count;
    this.anzahl = count;
    this.uniforms = {
      uTime: { value: 0 },
      uSpeed: { value: 0 },
      uStark: { value: 0 },
      uWeg: { value: new THREE.Vector3() }, // Mitte des Kastens in der Welt (ein Rest von weit und hoch)
      uMitte: { value: new THREE.Vector3() }, // … und im Bild
      uDreh: { value: new THREE.Vector2(1, 0) }, // Kurs: cos, sin
      uBild: { value: new THREE.Vector2(1280, 720) },
      uCurve: curveUniforms.uCurve,
      ...tagUniforms(),
      ...dachUniforms(),
    };
    const f1 = (v) => v.toFixed(3);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: CURVE_GLSL + TAG_GLSL + DACH_GLSL + /* glsl */ `
        attribute vec4 aOrt; // Lage im Kasten (je 0 … 1), Zufall
        uniform float uTime;
        uniform float uSpeed;
        uniform float uStark;
        uniform vec3 uWeg;
        uniform vec3 uMitte;
        uniform vec2 uDreh;
        uniform vec2 uBild;
        varying vec3 vP; // längs, quer (in halben Breiten), halbe Länge
        varying float vA;
        varying vec3 vLicht;
        // Der Wagen schiebt die Luft vor sich her: Was auf ihn zukommt, steigt vor der Scheibe über das Dach
        float hebt(vec3 p) {
          vec2 r = p.xz - uWagen.xy;
          float vor = dot(r, uWagen.zw);
          float quer = dot(r, vec2(-uWagen.w, uWagen.z));
          return (1.0 - smoothstep(1.0, 9.0, vor)) * exp(-quer * quer * 0.22) * (1.0 - smoothstep(1.2, 3.4, p.y)) * min(uSpeed * 0.055, 1.5);
        }
        // … und was er trifft, liegt auf Blech und Glas: Im Wagen schneit es nicht
        float imWagen(vec3 p) {
          vec2 r = p.xz - uWagen.xy;
          float vor = dot(r, uWagen.zw);
          float quer = dot(r, vec2(-uWagen.w, uWagen.z));
          return step(abs(quer), 0.96) * step(-2.3, vor) * step(vor, 1.6) * step(p.y, 1.47 - 0.5 * smoothstep(0.3, 1.6, vor));
        }
        void main() {
          float nah = step(aOrt.w, ${f1(S.anteilNah)});
          float kante = mix(${f1(S.weit)}, ${f1(S.nah)}, nah);
          float hoch = mix(${f1(S.hoch)}, ${f1(S.hoch / 2)}, nah);
          // zweiter Zufall aus dem ersten
          float z1 = fract(aOrt.w * 43.7);
          float z2 = fract(aOrt.w * 291.3);
          float sinkt = mix(${f1(S.sinkt[0])}, ${f1(S.sinkt[1])}, z1);
          // taumeln: jede in ihrem Takt um ihre Bahn
          float takt = uTime * (0.7 + 0.9 * z2);
          vec2 taumel = vec2(sin(takt + aOrt.x * 40.0), cos(takt * 0.83 + aOrt.z * 40.0)) * (0.14 + 0.3 * z2);
          vec3 q = vec3(aOrt.x * kante + taumel.x, aOrt.y * hoch - uTime * sinkt, aOrt.z * kante + taumel.y) - uWeg;
          vec3 k = vec3(kante, hoch, kante);
          q = mod(q + 0.5 * k, k) - 0.5 * k;
          vec3 e = abs(q) / (0.5 * k);
          vA = uStark * (1.0 - smoothstep(0.6, 1.0, max(max(e.x, e.z), e.y)));
          vec3 p = vec3(uDreh.x * q.x - uDreh.y * q.z, q.y, uDreh.y * q.x + uDreh.x * q.z) + uMitte;
          // woher sie kommt: Die Welt zieht mit uSpeed nach hinten (+z), die Flocke sinkt
          vec3 alt = p + vec3(0.0, sinkt, -uSpeed) * ${f1(S.verschluss)};
          vec3 fest = p;
          p.y += hebt(p);
          alt.y += hebt(alt);
          vec4 c1 = projectionMatrix * viewMatrix * vec4(p, 1.0);
          vec4 c0 = projectionMatrix * viewMatrix * vec4(alt, 1.0);
          // (am Rand des Kastens, hinter der Kamera oder neben dem Bild: nichts zu zeichnen)
          if (vA < 0.004 || c1.w < 0.4 || c0.w < 0.4 || max(abs(c1.x), abs(c1.y)) > 1.3 * c1.w) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          // im Bild (Bildpunkte): von dort bis hier, dazu ringsum die halbe Breite
          vec2 b1 = c1.xy / c1.w * 0.5 * uBild;
          vec2 b0 = c0.xy / c0.w * 0.5 * uBild;
          vec2 weg = b1 - b0;
          float lang = length(weg);
          vec2 laengs = lang > 0.01 ? weg / lang : vec2(1.0, 0.0);
          // Wer ganz nah an der Linse vorbeikommt, ist kein Balken quer durchs Bild
          float hoechst = 0.16 * uBild.y;
          float kurz = min(lang, hoechst);
          float halb = 0.25 * mix(${f1(S.ruhig)}, 1.0, smoothstep(0.0, 14.0, uSpeed)) * mix(${f1(S.gross[0])}, ${f1(S.gross[1])}, z2 * z2) * projectionMatrix[1][1] * uBild.y / c1.w;
          // nie schmäler als gut ein Bildpunkt (sonst flimmert sie), dafür blasser
          float breit = clamp(halb, 0.85, 0.012 * uBild.y);
          float deckt = min(1.0, halb / breit);
          vA *= mix(deckt, deckt * deckt, 0.5) * pow(2.0 * breit / (2.0 * breit + kurz), 0.38);
          // ganz nahe sind unscharf und blass
          vA *= smoothstep(0.7, 3.0, c1.w);
          // (weicher Rand: das Viereck ist anderthalbmal so breit wie die Flocke)
          float r = breit * 1.5;
          vec2 bild = b1 - laengs * kurz * (1.0 - position.x) + laengs * r * (2.0 * position.x - 1.0) + vec2(-laengs.y, laengs.x) * r * position.y;
          vP = vec3((kurz * (position.x - 0.5) + r * (2.0 * position.x - 1.0)) / r, position.y, 0.5 * kurz / r);
          vA *= (1.0 - ueberdacht(fest)) * (1.0 - imWagen(p));
          // (nachts fängt sie dazu etwas Licht aus Fenstern und Laternen)
          vLicht = cwTag(p) + vec3(0.15, 0.13, 0.11) * uLampe;
          gl_Position = vec4(bild / (0.5 * uBild) * c1.w, c1.z, c1.w);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP;
        varying float vA;
        varying vec3 vLicht;
        void main() {
          float d = length(vec2(max(abs(vP.x) - vP.z, 0.0), vP.y));
          float a = 1.0 - smoothstep(0.25, 1.0, d);
          gl_FragColor = vec4(vec3(0.93, 0.95, 1.0) * vLicht, a * vA);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide, // (gespiegelt im Linksverkehr und im Rückspiegel)
    });
    this.netz = new THREE.Mesh(g, mat);
    this.netz.frustumCulled = false;
    this.netz.visible = false;
    this.netz.name = 'Schneefall';
    // nach den Scheiben des Teslas wie die Gischt (rain.js)
    this.netz.renderOrder = 3;
    const size = new THREE.Vector2();
    this.netz.onBeforeRender = (renderer) => {
      const rt = renderer.getRenderTarget();
      if (rt) this.uniforms.uBild.value.set(rt.width, rt.height);
      else this.uniforms.uBild.value.copy(renderer.getDrawingBufferSize(size));
    };
    scene.add(this.netz);
    // Lage des Bild-Ursprungs in der Welt, mitgeführt aus Weg, Kurs und Höhe (wie sky.js placeShadow)
    this.lage = null;
    this.blick = new THREE.Vector3();
  }

  /** Weg, Kurs und Höhe fortschreiben. psi: Kurs, kappa: Krümmung, xref: Bezugslinie, y: Höhe der Straße am Wagen. */
  fuehre(s, { psi = 0, kappa = 0, xref = 0, y = 0 }) {
    let o = this.lage;
    if (!o || !(Math.abs(s - o.s) < 60) || !(Math.abs(y - o.y) < 30)) {
      // (nach einem Sprung geht es am selben Fleck der Flocken weiter)
      this.lage = { s, psi, y, kappa, xref, x: o?.x ?? 0, z: o?.z ?? 0, h: o?.h ?? 0 };
      return;
    }
    const ds = (s - o.s) * (1 - ((xref + o.xref) / 2) * ((kappa + o.kappa) / 2));
    const m = o.psi + Math.atan2(Math.sin(psi - o.psi), Math.cos(psi - o.psi)) / 2;
    o.x -= Math.sin(m) * ds;
    o.z -= Math.cos(m) * ds;
    o.h += y - o.y;
    Object.assign(o, { s, psi, y, kappa, xref });
  }

  /** Bild für Bild. stark: 0 … 1, camera: die Kamera der Welt, lage: siehe fuehre; speed: so schnell zieht die Welt vorbei. */
  update(t, { s, speed, stark, camera, lage }) {
    this.netz.visible = stark > 0.02;
    if (!this.netz.visible) {
      this.lage = null;
      return;
    }
    const S = SCHNEEFALL;
    const U = this.uniforms;
    this.fuehre(s, lage);
    const o = this.lage;
    // Mitte: ein Stück vor der Kamera, wohin sie schaut
    camera.getWorldDirection(this.blick);
    const eben = Math.hypot(this.blick.x, this.blick.z) || 1;
    const x = camera.position.x + (this.blick.x / eben) * S.voraus;
    const y = camera.position.y + 2.5;
    const z = camera.position.z + (this.blick.z / eben) * S.voraus;
    U.uMitte.value.set(x, y, z);
    const c = Math.cos(o.psi), n = Math.sin(o.psi);
    // Bild → Welt: um psi um die Hochachse (three.js), und mit dem Wind weiter
    U.uDreh.value.set(c, n);
    const rest = (v, m) => ((v % m) + m) % m;
    U.uWeg.value.set(
      rest(o.x + c * x + n * z - WIND.dir[0] * S.drift * t, S.weit),
      rest(o.h + y, S.hoch),
      rest(o.z - n * x + c * z - WIND.dir[1] * S.drift * t, S.weit),
    );
    U.uTime.value = t;
    U.uSpeed.value = speed;
    U.uStark.value = stark;
  }
}
