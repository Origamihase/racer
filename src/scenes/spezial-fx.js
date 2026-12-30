// BrunnenTV-Spezialfolgen am Bild (game/spezialfolgen.js): das Wasserspiel – die Brunnen leuchten in wandernden Farben,
// ihre Tropfen fliegen im Takt (Shader des Wassers, kit/citycore.js uShow) – und der Stickstoffnebel, der nach dem
// Ruf über den Brunnen quillt und wieder vergeht („Ein Brunnen ohne Wasser und das sieht trotzdem so aus … Oh,
// vorbei.“). tvPlace (scenes/tv.js) ruft spezialFx in jedem Bild der Folge, tvStop räumt mit spezialFxStop auf.
import * as THREE from 'three';
import { TV } from '../world/xxl/brunnentv.js';
import { STICKSTOFF } from '../game/spezialfolgen.js';
import { smoothstep } from '../util.js';
import { sunUniforms } from '../curve.js';
import { m } from './context.js';

/** Stärke des Wasserspiels zur Zeit t der Folge (0 … 1): ab der Bauchbinde an, vor dem Abblenden wieder aus. */
export function showAt(t) {
  return smoothstep(TV.card, TV.card + 1.6, t) * (1 - smoothstep(TV.back[0] - 1.0, TV.back[0], t));
}

/** Dichte des Stickstoffnebels zur Zeit t (0 … 1): quillt nach dem Ruf auf, steht, vergeht. */
export function nebelAt(t) {
  const a = TV.call + STICKSTOFF.nebel.ab;
  const e = a + STICKSTOFF.nebel.dauer;
  return smoothstep(a, a + 0.6, t) * (1 - smoothstep(e - 1.1, e, t));
}

const fx = { nebel: null, showOn: false, tex: null };
const auge = new THREE.Vector3();

function puffTexture() {
  if (fx.tex) return fx.tex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,0.95)');
  r.addColorStop(0.45, 'rgba(240,246,250,0.55)');
  r.addColorStop(1, 'rgba(230,240,248,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  fx.tex = new THREE.CanvasTexture(c);
  fx.tex.colorSpace = THREE.SRGBColorSpace;
  return fx.tex;
}

const bausch = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, depthWrite: false, opacity: 0, fog: false }));

/**
 * Ein Bausch zum Übersetzen beim Laden (main/aufwaermen.js): Sein Programm hat sonst nichts in der Welt, es entstand erst,
 * wenn der Nebel aufquoll, und das Bild stockte mitten in der Folge (Code-Audit 11 R65-A7, 23.12.2026). Sein Material
 * bleibt: Mit ihm gäbe three.js auch das Programm wieder frei. In ohneWurf aufrufen.
 */
export const nebelMuster = bausch;

/** Die Wolke: ein Dutzend weicher Bäusche um die Mitte des Brunnens, fest verteilt (je Bausch Lage, Größe, Steigen). */
function buildNebel() {
  const g = new THREE.Group();
  let seed = 4711;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 14; i++) {
    const s = bausch();
    const a = (i / 14) * Math.PI * 2 + rnd() * 0.4;
    s.userData = { a, d: 0.25 + rnd() * 0.75, y: 0.3 + rnd() * 0.6, size: 1.1 + rnd() * 1.2, rise: 0.25 + rnd() * 0.5, ph: rnd() * 6.28 };
    s.renderOrder = 5;
    g.add(s);
  }
  g.visible = false;
  m.scene.add(g);
  return g;
}

/** In jedem Bild der Folge: r = tvRun (Mitte des Brunnens r.f im Rahmen des Wagens, Maße r.fi), t = Zeit der Folge. */
export function spezialFx(r, t) {
  const tv = m.game.tv;
  const key = tv && tv.spezial ? tv.spezial.key : null;
  const kit = m.xxl && m.xxl.towns && m.xxl.towns.kit;
  if (kit && kit.setShow) {
    if (key === 'wasserspiel') {
      kit.setShow(showAt(t), t);
      fx.showOn = true;
    } else if (fx.showOn) {
      kit.setShow(0, 0);
      fx.showOn = false;
    }
  }
  if (key !== 'stickstoff') {
    if (fx.nebel) fx.nebel.visible = false;
    return;
  }
  const k = nebelAt(t);
  if (!fx.nebel) fx.nebel = buildNebel();
  const g = fx.nebel;
  g.visible = k > 0.005;
  if (!g.visible) return;
  // die Mitte des Brunnens in der Welt (der Wagen steht still: wie die Kameras der Folge über carMatrix)
  g.position.copy(r.f).applyMatrix4(m.carMatrix);
  const rad = r.fi && r.fi.r > 0 ? Math.min(3.2, r.fi.r) : 1.8;
  const tn = t - (TV.call + STICKSTOFF.nebel.ab);
  // Ein Bausch ist ein flaches Bild: Wo er im Stein steckte, war der Nebel wie mit dem Lineal abgeschnitten (Kassel,
  // Marburg, 30.12.2026). Deshalb rückt jeder auf seinem Sehstrahl zur Kamera, bis er vor dem ganzen Brunnen steht, und
  // wird dabei so viel kleiner, dass er im Bild gleich groß bleibt; was hinten liegt, ist dafür dünner.
  auge.copy(m.camera.position).sub(g.position);
  const weit = Math.hypot(auge.x, auge.z);
  const vorn = Math.min((r.fi && r.fi.r > 0 ? r.fi.r : rad) + 0.5, weit - 0.6);
  for (const s of g.children) {
    const u = s.userData;
    const grow = 0.55 + 0.45 * smoothstep(0, 1.6, tn);
    const d = u.d * rad * (0.55 + 0.35 * smoothstep(0, 2.4, tn));
    const size = u.size * grow * Math.min(1.2, rad / 2);
    // (der Bausch bleibt über dem Pflaster: Ein Sprite, das den Boden schneidet, hätte unten eine harte Kante)
    s.position.set(Math.cos(u.a) * d, size * 0.42 + u.y * 0.5 + u.rise * Math.max(0, tn) * 0.3 + 0.05 * Math.sin(tn * 2 + u.ph), Math.sin(u.a) * d);
    const tief = (s.position.x * auge.x + s.position.z * auge.z) / weit;
    const f = Math.min(1, (weit - vorn) / (weit - tief));
    s.position.sub(auge).multiplyScalar(f).add(auge);
    s.scale.setScalar(size * f);
    s.material.opacity = (0.6 + 0.25 * (tief / rad)) * k;
    s.material.color.setScalar(sunUniforms.uTag.value); // (nachts so dunkel wie der Platz, curve.js uTag)
  }
}

/** Ende der Folge: Wasser wieder gewöhnlich, Nebel weg. */
export function spezialFxStop() {
  const kit = m.xxl && m.xxl.towns && m.xxl.towns.kit;
  if (fx.showOn && kit && kit.setShow) kit.setShow(0, 0);
  fx.showOn = false;
  if (fx.nebel) fx.nebel.visible = false;
}
