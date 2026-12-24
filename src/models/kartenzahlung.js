// Karte im Rahmen der rechten Hand. Das Lesegerät steht im Rahmen der Hütte, Fuß bei y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { W } from '../curve.js';
import { liveLogoTexture } from '../textures.js';
import { SoftPart, toGeometry } from './softMesh.js';
import { FABRIC } from './adamSculpt.js';

function teil(parent, geo, material, x, y, z) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function kartenzahlung(haut) {
  const schwarz = W.std({ color: 0x141923, roughness: 0.55 });
  const rand = W.std({ color: 0x525b6a, roughness: 0.34 });
  const karte = new THREE.Group();
  karte.name = 'LIVE-Kreditkarte';
  // Die Fläche liegt an den Fingerkuppen. Der Daumen fasst um die hintere Ecke.
  karte.position.set(0.01, -0.077, 0.04);
  karte.rotation.z = -0.44;
  // Dieselbe Stoffoberfläche wie die Hand. Die drei Polster bilden ein einziges Netz,
  // damit am Tresen kein zusätzliches Shaderprogramm übersetzt werden muss.
  const kugel = new THREE.SphereGeometry(1, 16, 10);
  const farbe = new THREE.Color(FABRIC.skin);
  const polster = (x, y, z, rx, ry, rz) => new SoftPart(
    kugel.attributes.position.array.slice(), kugel.attributes.normal.array.slice(), kugel.index.array,
  ).flat(farbe).transform(new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z));
  const griff = toGeometry([
    polster(0.017, 0.054, -0.014, 0.016, 0.03, 0.013),
    polster(0.006, 0.049, 0.015, 0.017, 0.024, 0.013),
    polster(0.004, 0.072, -0.003, 0.018, 0.012, 0.021),
  ]);
  teil(karte, griff, haut, 0, 0, 0).name = 'Kartengriff';
  // Abgerundete Ecken, goldener Chip, kontaktlos und dieselbe Skyline wie auf der Kappe.
  const form = new THREE.Shape();
  const x = 0.038, y = 0.06, r = 0.007;
  form.moveTo(-x + r, -y);
  form.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  form.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  form.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  form.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  teil(karte, new THREE.ExtrudeGeometry(form, { depth: 0.002, bevelEnabled: false, curveSegments: 4 }), schwarz, 0, 0, -0.001);
  teil(karte, new THREE.BoxGeometry(0.075, 0.017, 0.001), rand, 0, -0.033, 0.0012);
  const logo = liveLogoTexture({ w: 256, h: 256, bg: '#141923' });
  const druck = W.std({ map: logo, roughness: 0.55 });
  teil(karte, new THREE.PlaneGeometry(0.07, 0.064), druck, 0, -0.021, -0.0014).rotation.y = Math.PI;
  const gold = W.std({ color: 0xffc954, roughness: 0.4, metalness: 0.2 });
  teil(karte, new RoundedBoxGeometry(0.022, 0.017, 0.002, 2, 0.001), gold, 0.015, 0.019, -0.0014);
  for (const rad of [0.005, 0.01, 0.015]) {
    teil(karte, new THREE.TorusGeometry(rad, 0.0011, 5, 10, 1.4), gold, -0.008, 0.019, -0.0014).rotation.z = Math.PI - 0.7;
  }

  const leser = new THREE.Group();
  leser.name = 'Kartenleser';
  teil(leser, new RoundedBoxGeometry(0.11, 0.046, 0.174, 2, 0.013), schwarz, 0, 0.023, 0);
  teil(leser, new RoundedBoxGeometry(0.104, 0.014, 0.165, 2, 0.006), rand, 0, 0.04, 0);
  teil(leser, new RoundedBoxGeometry(0.094, 0.008, 0.1, 2, 0.004), W.std({ color: 0x142935 }), 0, 0.046, -0.019);
  const licht = teil(leser, new RoundedBoxGeometry(0.084, 0.013, 0.019, 2, 0.005), W.basic({ color: 0xffad37 }), 0, 0.04, -0.079);
  const taste = new RoundedBoxGeometry(0.024, 0.008, 0.014, 1, 0.003);
  for (let i = 0; i < 6; i++) teil(leser, taste, schwarz, ((i % 3) - 1) * 0.031, 0.048, i < 3 ? 0.044 : 0.064);
  return { karte, leser, licht };
}
