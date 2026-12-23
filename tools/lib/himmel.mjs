// Der Himmel ohne Grafik, nur seine Sonne und ihre beiden Schattenkarten, wie main.js ihn am Tag aufstellt:
// tools/schattenraster-test.mjs (liegt das Raster fest auf der Welt?) und tools/schattenflimmern-test.mjs.
//
//   const sky = neuerHimmel();
//   sky.placeShadow(kamera, s, x);   // die feine Karte, danach sky.far.place(…) für die weite
import * as THREE from 'three';
import { Sky } from '../../src/world/sky.js';
import { FarShadow } from '../../src/world/farshadow.js';

/** size: Texel je Seite beider Karten; mirror: Linksverkehr (die Welt ist gespiegelt). */
export function neuerHimmel(size = 2048, mirror = false) {
  const sky = Object.create(Sky.prototype);
  sky.sunDirMap = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
  sky.sunDir = sky.sunDirMap.clone();
  sky.psi = 0;
  sky.mirror = mirror;
  sky.root = new THREE.Group();
  sky.envRotation = new THREE.Euler();
  sky.scene = { environmentRotation: new THREE.Euler() };
  sky.sun = new THREE.DirectionalLight(0xffffff, 1);
  sky.sun.castShadow = true;
  sky.sun.shadow.mapSize.set(size, size);
  const c = sky.sun.shadow.camera;
  c.up.set(0, 0, -1);
  c.near = 10;
  c.far = 400;
  sky.eU = new THREE.Vector3();
  sky.eV = new THREE.Vector3();
  sky.turn(0);
  sky.shadowAxes();
  sky.shU = sky.eU.clone();
  sky.shV = sky.eV.clone();
  sky.farU = sky.eU.clone();
  sky.farV = sky.eV.clone();
  sky.farUp = new THREE.Vector3(0, 0, -1);
  sky.farOff = { u: 0, v: 0 };
  sky.shOdo = null;
  sky.shadowK = 0;
  sky.shadowBox();
  sky.far = new FarShadow();
  sky.far.setSize(size);
  return sky;
}
