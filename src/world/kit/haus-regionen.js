// Stadt-Baukasten, Teil Häuser: die regionalen Spielarten (name@gegend) – Farben, Ortsbilder (DRESS), Hof, Vorbau
// und das regionale Haus. Aus town.js gelöst; town.js trägt jede Haus-Variante damit in jeder Gegend ein.
import { PAL } from './citycore.js';
import { BACKSTEINE, REET } from './palette.js';
import { house } from './haus-bau.js';
import { RINDE } from '../../curve.js';

// --- Regionale Spielarten ---------------------------------------------------------------------------------------
// Jede Haus-Variante (addHouse, shopHouse) gibt es auch als name@gegend: gleiche Breite, gleiche Rolle (Dorfhaus,
// Reihenhaus, Laden), aber Wände, Dach, Giebel, Fenster und Zutaten der Gegend. Der Ortsplan nimmt sie nach dem
// Ortsbild des Orts (layout.js lookOf). Norddeutscher Backstein nach research/landmarks/stil-backstein
// (Treppengiebel, Bremer Haus, Reetdach), die anderen nach allgemeinem Wissen, liebevoll vereinfacht. Dazu fünf
// Ortsbilder aus der Mitte Deutschlands (der Besitzer am 24.11.2026: „Gestalte die Orte noch unterschiedlicher, damit
// sie nicht alle gleich aussehen“): Fachwerk, Schiefer (Bergisches Land, Siegerland, Westerwald), Kurort, Gründerzeit
// und roter Sandstein (Main, Neckar, Rhein).
// Dazu (25.11.2026, „Kannst du jede Stadt individualisieren?“, Steckbriefe in steckbrief.js) Barock, Plattenbau,
// Nachkriegsbau, Bäderarchitektur und Schwarzwald.
export const REGIONS = ['brick', 'dutch', 'alpine', 'med', 'nordic', 'british', 'american', 'japanese', 'fachwerk', 'schiefer', 'kurort', 'gruenderzeit', 'sandstein', 'barock', 'platte', 'nachkrieg', 'baeder', 'schwarzwald', 'haussmann', 'laube', 'levante', 'kolonial', 'altstadt'];
const R_FRAME = 0xf3ecdd; // cremeweiße Fensterrahmen (nie reinweiß)
export const R_CREAM = 0xeadfcb;
const R_PANTILE = 0xc8694a;
const R_COPPER = 0x86ac9e;
const R_SLATE = 0x5f656d;
const R_TILE_DARK = 0x4a5058;
const R_TERRACOTTA = 0xc4673f;
const R_SANDSTONE = 0xead2bc; // helle Gewände um rote Sandsteinfassaden
const R_GERANIUM = [0xd8453a, 0xf06a8a, 0xd8453a];
const R_TINTS = {
  brick: [...BACKSTEINE.backstein, BACKSTEINE.klinker[0]],
  bremen: [0xf2d98e, 0xb9cba3, 0xb9c9d2, 0xe6cdb5],
  dutch: BACKSTEINE.gracht,
  zaan: [0x4f7a5a, 0x5e8a68, 0x46705a],
  wood: [0x9a6a44, 0x8a5c3b, 0xa8774d, 0x7e5536],
  alpTown: [0xf4e7c8, 0xf2d5c4, 0xe3ecd9, 0xf6efe0, 0xe9d7a8],
  med: [0xe8c48a, 0xd9946a, 0xf2e2c4, 0xe9b9a6, 0xf3d98e, 0xf4efe6],
  nordWood: [0xa8443a, 0xd9a441, 0xefe9dc, 0xb9cfe0, 0xa8443a],
  nordTown: [0xd9a441, 0xc8673f, 0xe9c97a, 0xb5503c, 0xefe2c4],
  gbPastel: [0xf4efe6, 0xf0c8c0, 0xcfe3d0, 0xcfe0ea, 0xf2e2a8],
  gbBrick: [0xb5654a, 0xc9a26a, 0x9a5a44, 0xa8603f],
  gbCottage: [0xf4efe4, 0xefe6d2, 0xe8dcc0],
  gbStone: [0xd8c18e, 0xcdb582, 0xe2cfa0],
  usSiding: [0xf4f1ea, 0xc9dbe8, 0xf2e2a8, 0xc7d6b8, 0xdedbd2],
  usMain: [0xb5654a, 0xc9a26a, 0xd8cbb0, 0x9a5a44],
  jp: [0xf2efe6, 0xe9e4d8, 0xdcd8cf, 0xe8e0cc],
  // Gefache: weiß, Creme, helles Ocker, Rosé (das Holz ist dunkel)
  fachwerk: [0xf4efe4, 0xefe4cc, 0xf0dcb4, 0xeed8cc, 0xe6e8da],
  // Schieferbehang in Blaugrau (Anthrazit kam im Spiel schwarz heraus: Die Wände standen wie Löcher in der Zeile)
  schiefer: [0x6b7580, 0x76808b, 0x636d78, 0x7c858f],
  // Bäderarchitektur in Pastell
  kurort: [0xf6efe0, 0xf3e2b8, 0xeed6d2, 0xdfe8dc, 0xf4f0ea, 0xdde6ee],
  // Stuck und Sandstein der Gründerzeit
  gruenderzeit: [0xe8d8b8, 0xd9c7a6, 0xcfc2b0, 0xe6d2c0, 0xd6cfc4, 0xf0e4cc],
  // roter Buntsandstein
  sandstein: [0xa9574a, 0xb4644f, 0x9d5143, 0xbc6f5a, 0xa65e4e],
  // Barock: Ocker, Schönbrunner Gelb, Rosé, Hellgrau mit weißen Lisenen
  barock: [0xf1d27a, 0xeec27f, 0xf0cdbf, 0xe4ddcf, 0xf3e1a6, 0xe9b98f],
  // Plattenbau: Beton in Beige, Grau und den Pastelltönen der Sanierung
  platte: [0xd9d3c4, 0xc9c6bd, 0xe8dcb8, 0xcfdce0, 0xe6cfc0, 0xd7e0c8],
  // Wiederaufbau der Fünfziger: helles Gelb, Lindgrün, Lachs, Taubenblau
  nachkrieg: [0xf0e2a8, 0xd8e2c0, 0xf0cdb8, 0xcfd9e2, 0xe9e2d2, 0xe8d5a8],
  // Bäderarchitektur: Weiß und Creme
  baeder: [0xfbfaf6, 0xf6f2e8, 0xf4eedf, 0xeef2f4, 0xf8f4ea],
  // Schwarzwald: dunkles Holz über weißem Sockel; im Städtle bunter Putz
  swHolz: [0x8a5a3a, 0x7a4e33, 0x96643f, 0x6e4630],
  swStadt: [0xf3e6c4, 0xf2d0c0, 0xdfe8d2, 0xf6efe0, 0xeed79c, 0xd8e4ea],
  // Paris: heller Haustein, kaum Unterschied von Haus zu Haus
  haussmann: [0xeee3cc, 0xe6d9bd, 0xf2e9d6, 0xddcfb2, 0xe9dcc2],
  // Laubenstädte: Sandstein und Putz in Grau, Ocker, Rosé
  laube: [0xd9cbb0, 0xe8d6a8, 0xe9c9b8, 0xcfd3cc, 0xd8c49a],
  // Levante: Kalkstein in Honig und Sand
  levante: [0xe8cf9a, 0xdfc289, 0xf0dcae, 0xd6b67a, 0xecd8b4],
  // Kolonialstil der Karibik und Lateinamerikas: kräftige Farben
  kolonial: [0x5fbfb4, 0xf2a7b8, 0xf6d06a, 0x8fc3e8, 0xf08a5d, 0xb9de8a],
  // Altstädte Mitteleuropas (Prag, Krakau, Danzig, Vilnius): bunte Bürgerhäuser
  altstadt: [0xf2c46a, 0xe89a7a, 0x9cc4b0, 0xf0e0b0, 0xd6a0b8, 0xa8c4e0],
};
export const MATERIAL = new Set([R_TINTS.brick, R_TINTS.dutch, R_TINTS.zaan, R_TINTS.wood, R_TINTS.nordWood, R_TINTS.gbBrick, R_TINTS.gbStone, R_TINTS.usMain, R_TINTS.schiefer, R_TINTS.sandstein, R_TINTS.swHolz]);
const GB_DOORS = [0xb33a3a, 0x2f3f66, 0x2f5d4a, 0xe0b83a, 0x2e3036];
export const hashName = (n) => {
  let h = 7;
  for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
  return h;
};
const pickN = (h, arr) => arr[h % arr.length];
// was jede Gegend vom Grundhaus übernimmt: Maße, Laden, Geschosse; Stil, Dach und Zierde setzt sie selbst
const PLAIN = { style: 'plaster', jetty: 0, timberFrom: undefined, dormers: 0, shutter: undefined, gable: undefined, gableWin: undefined, corners: undefined, wall: undefined };

/** Rolle eines Grundhauses: 'cottage' (Dorf, ein Geschoss), 'house' (Dorf, zwei), 'town' (Reihenhaus), 'shop'. */
export function roleOf(kind, p) {
  if (kind === 'shop') return 'shop';
  if (kind === 'village') return (p.floors ?? 2) === 1 ? 'cottage' : 'house';
  return 'town';
}

/** Regionale Fassung eines Grundhauses: { tints, p } (p ersetzt Teile der Grundparameter). */
export const DRESS = {
  brick(role, p, h) {
    const d = p.d ?? 9;
    if (role === 'cottage') {
      // Hallenhaus mit Reetdach: dicker, steiler Strohhut, gekreuzte Giebelbretter
      return { tints: R_TINTS.brick, p: { ...PLAIN, style: 'brick', band: R_CREAM, roof: 'front', rh: p.w * 0.66, roofCol: REET, roofT: 0.5, oe: 0.55, og: 0.5, horse: true, chimney: false, frame: R_FRAME, ground: 'door', flowers: [PAL.red, 0xf6b7c9] } };
    }
    if (role === 'house') {
      return { tints: R_TINTS.brick, p: { ...PLAIN, style: 'timber', timberFrom: 0, roof: 'front', rh: p.w * 0.6, roofCol: R_PANTILE, frame: R_FRAME, gableWin: 'win', flowers: [PAL.red] } };
    }
    if (role === 'town' && h % 3 === 0) {
      // Bremer Haus: Hochparterre mit Treppe, Erker über zwei Geschosse, Attika mit Gesims, Vorgarten
      return { tints: R_TINTS.bremen, p: { ...PLAIN, roof: 'flat', parapet: 0.7, cornice: R_FRAME, roofCol: PAL.concrete, base: 1.2, stoop: true, bay: true, bayFloors: 2, bayRoof: R_COPPER, floors: Math.min(3, p.floors ?? 3), door: 0x2f5d4a, frame: R_FRAME, winH: 1.6, flowers: undefined, chimney: false, setback: 3, yard: 'garden' } };
    }
    // Giebelhaus mit Treppengiebel (manchmal Halsgiebel): Backstein, helle Gesimse, weiße Rahmen, Pfannendach
    return { tints: R_TINTS.brick, p: { ...PLAIN, style: 'brick', band: R_CREAM, roof: 'front', gable: h % 4 === 1 ? 'neck' : 'step', rh: p.w * 0.6, roofCol: R_PANTILE, og: 0.3, frame: R_FRAME, winW: 1.0, winH: 1.7, flowers: undefined, chimney: false, d } };
  },
  dutch(role, p, h) {
    if (role === 'cottage') {
      // Zaanse Häuschen: grüne Holzverschalung, weiße Kanten und Rahmen, rote Ziegel
      return { tints: R_TINTS.zaan, p: { ...PLAIN, style: 'siding', corners: R_FRAME, roof: 'front', rh: p.w * 0.62, roofCol: 0x9a4b3a, frame: R_FRAME, door: 0x2f4f3f, gableWin: 'win', ground: 'door', flowers: undefined } };
    }
    // Grachtenhaus: dunkler Backstein, hoch und schmal, Hals-, Glocken- oder Treppengiebel, große weiße Fenster, Lastbalken
    const floors = Math.max(p.floors ?? 3, role === 'house' ? 2 : 3) + (role === 'town' ? 1 : 0);
    return { tints: R_TINTS.dutch, p: { ...PLAIN, roof: 'front', gable: pickN(h, ['neck', 'bell', 'step', 'bell', 'neck']), rh: p.w * 0.68, roofCol: 0x5c5650, floors, frame: R_FRAME, winW: 1.1, winH: 1.8, door: pickN(h >> 3, [0x2f4f3f, 0x3a3f5a, 0x5a2f2f]), hoist: true, flowers: undefined, chimney: false, band: R_CREAM } };
  },
  alpine(role, p, h) {
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      // Bauernhaus: weiß verputztes Erdgeschoss, Holz darüber, flaches Dach mit weitem Überstand, Balkon mit Geranien
      return { tints: R_TINTS.wood, p: { ...PLAIN, style: 'siding', corners: false, lowerCol: 0xf2ede2, floors: 2, roof: 'front', rh: p.w * 0.3, roofCol: 0x6b5a4c, oe: 0.9, og: 1.2, balcony: { col: 0x7b5233, flowers: R_GERANIUM }, shutter: 0x55804f, frame: R_FRAME, gableWin: 'win', flowers: R_GERANIUM, flowersAll: true } };
    }
    // Marktgasse: bunter Putz, flaches Satteldach, Läden mit Blumen, manche mit Erker
    return { tints: R_TINTS.alpTown, p: { ...PLAIN, roof: 'side', rh: d * 0.26, roofCol: 0x6e6a66, oe: 0.7, shutter: pickN(h, [0x55804f, 0x8a3b32, 0x55804f]), frame: R_FRAME, flowers: R_GERANIUM, flowersAll: true, chimney: false } };
  },
  med(role, p, h) {
    const d = p.d ?? 9;
    const shutter = pickN(h, [0x5f8a5a, 0x6f8fa8, 0x8a6a4a, 0x5f8a5a]);
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.med, p: { ...PLAIN, roof: 'hip', rh: Math.min(p.w, d) * 0.22, roofCol: R_TERRACOTTA, oe: 0.35, shutter, frame: R_FRAME, flowers: R_GERANIUM, chimney: false, ground: p.ground } };
    }
    const flat = h % 3 === 0;
    return { tints: R_TINTS.med, p: { ...PLAIN, roof: flat ? 'flat' : 'side', parapet: flat ? 0.8 : 0, cornice: R_FRAME, roofCol: flat ? 0xe8dcc6 : R_TERRACOTTA, rh: d * 0.2, oe: 0.35, shutter, frame: R_FRAME, balc: 'iron', flowers: undefined, chimney: false } };
  },
  nordic(role, p, h) {
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      // Holzhaus: Falunrot, Ocker, Weiß, Hellblau; weiße Kanten und Rahmen; dunkles oder rotes Dach
      return { tints: R_TINTS.nordWood, p: { ...PLAIN, style: 'siding', corners: R_FRAME, roof: p.roof === 'front' ? 'front' : 'side', rh: (p.roof === 'front' ? p.w : d) * 0.58, roofCol: pickN(h, [0x3f4247, 0x9c4a3a, 0x4a4d52]), frame: R_FRAME, dormers: p.roof === 'front' ? 0 : 1, flowers: undefined, ground: p.ground } };
    }
    // Altstadt: Putz in Ocker, Rost, Gelb, steile Dächer
    return { tints: R_TINTS.nordTown, p: { ...PLAIN, roof: 'side', rh: d * 0.55, roofCol: pickN(h, [0x9c4a3a, 0x3f4247]), frame: R_FRAME, dormers: 1, flowers: undefined } };
  },
  british(role, p, h) {
    const d = p.d ?? 9;
    const door = pickN(h, GB_DOORS);
    if (role === 'cottage') {
      return { tints: R_TINTS.gbCottage, p: { ...PLAIN, roof: 'side', rh: d * 0.55, roofCol: REET, roofT: 0.5, oe: 0.5, frame: R_FRAME, door, ground: 'door', dormers: 1, flowers: [PAL.red, 0xf6b7c9] } };
    }
    if (role === 'house') {
      return { tints: R_TINTS.gbStone, p: { ...PLAIN, roof: 'side', rh: d * 0.48, roofCol: R_SLATE, frame: R_FRAME, door, bay: true, flowers: undefined } };
    }
    if (role === 'town') {
      // Reihenhaus: Stuck in Pastell, Erker, Treppe, kleiner Vorplatz mit Gitter
      return { tints: R_TINTS.gbPastel, p: { ...PLAIN, roof: 'side', rh: d * 0.26, roofCol: R_SLATE, base: 0.9, stoop: true, bay: true, bayFloors: h % 2 ? 2 : 1, bayRoof: R_SLATE, frame: R_FRAME, door, winH: 1.6, chimneyX: 0.42, flowers: undefined, setback: 1.6, yard: 'area' } };
    }
    return { tints: R_TINTS.gbBrick, p: { ...PLAIN, style: 'brick', band: R_CREAM, roof: 'side', rh: d * 0.26, roofCol: R_SLATE, frame: R_FRAME, door, chimneyX: 0.42, flowers: undefined } };
  },
  american(role, p, h) {
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      // Holzhaus mit Veranda, weißem Zaun und Vorgarten
      return { tints: R_TINTS.usSiding, p: { ...PLAIN, style: 'siding', corners: R_FRAME, roof: role === 'cottage' ? 'side' : 'front', rh: (role === 'cottage' ? d : p.w) * 0.42, roofCol: 0x5a5e66, frame: R_FRAME, shutter: pickN(h, [0x2e3a35, 0x3a4660, undefined]), porch: true, dormers: role === 'cottage' ? 2 : 0, ground: 'door', flowers: undefined, setback: 3.4, yard: 'picket' } };
    }
    if (role === 'town') {
      // Stadthaus hinter einem Vorgarten: verputzt oder aus Stein in den Farben des Orts, ein bis zwei Geschosse, Flachdach mit
      // Gesims, manches mit Erker. (Bis zum 30.12.2026 standen hier Brownstones aus New York mit hoher Treppe, auch in
      // Kalifornien, Florida und Texas. New York selbst baut seine Straßen in stadthaus.js)
      return { tints: R_TINTS.usSiding, p: { ...PLAIN, floors: h % 3 ? 2 : 1, gh: 3.1, roof: 'flat', parapet: 0.6, cornice: R_FRAME, roofCol: PAL.concrete, base: 0.4, bay: h % 2 ? true : undefined, bayRoof: R_SLATE, frame: R_FRAME, cross: 1, winW: 1.15, winH: 1.5, door: pickN(h >> 2, [0x2e6a72, 0x8a3b32, 0x3a4660]), flowers: undefined, chimney: false, setback: 2.4, yard: 'garden' } };
    }
    // Main Street: Backstein, Flachdach hinter hoher Blendfassade mit Gesims
    return { tints: R_TINTS.usMain, p: { ...PLAIN, style: 'brick', band: R_CREAM, roof: 'flat', parapet: 1.2, cornice: R_FRAME, roofCol: PAL.concrete, frame: R_FRAME, cross: 1, flowers: undefined, chimney: false } };
  },
  fachwerk(role, p, h) {
    // Fachwerk: dunkles Holz über hellem Gefach, vorkragende Geschosse, steile Giebel zur Straße, rote Ziegel, Geranien;
    // Läden und Reihenhäuser mit verputztem Erdgeschoss
    const low = role === 'cottage' || role === 'house';
    return { tints: R_TINTS.fachwerk, p: { ...PLAIN, style: 'timber', timberFrom: low ? 0 : 1, jetty: 0.25, roof: 'front', rh: p.w * 0.72, roofCol: pickN(h, [0xa8452f, 0x8b3e2c, 0xb5523a, 0x6b5a52]), shutter: pickN(h >> 2, [undefined, 0x55804f, 0x8a3b32, undefined]), frame: R_FRAME, gableWin: 'win', flowers: R_GERANIUM, flowersAll: true } };
  },
  schiefer(role, p, h) {
    // Schieferhaus: dunkler Behang, weiße Rahmen und Eckbretter, grüne Klappläden und Türen, Schieferdach; Läden mit
    // hellem Erdgeschoss
    const d = p.d ?? 9;
    const front = role === 'cottage' || h % 3 === 0;
    return { tints: R_TINTS.schiefer, p: { ...PLAIN, style: 'siding', corners: R_FRAME, lowerCol: role === 'shop' ? 0xf2ede2 : undefined, roof: front ? 'front' : 'side', rh: (front ? p.w : d) * 0.55, roofCol: pickN(h, [0x3c4148, R_SLATE, 0x464b52]), frame: R_FRAME, shutter: 0x2f6b3f, door: 0x2f5d4a, gableWin: front ? 'win' : undefined, flowers: undefined } };
  },
  kurort(role, p, h) {
    // Kurort: Villen mit Walmdach hinter Vorgärten, an der Promenade Pastellfassaden mit Mansarde und Eisenbalkonen
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.kurort, p: { ...PLAIN, roof: 'hip', rh: Math.min(p.w, d) * 0.34, roofCol: R_TILE_DARK, oe: 0.45, frame: R_FRAME, shutter: pickN(h, [0x6f8fa8, undefined, 0x55804f]), flowers: [PAL.red, 0xf6b7c9], setback: 3, yard: 'garden' } };
    }
    return { tints: R_TINTS.kurort, p: { ...PLAIN, roof: 'mansard', rh: 2.8, roofCol: R_TILE_DARK, cornice: R_FRAME, frame: R_FRAME, balc: 'iron', winH: 1.7, flowers: undefined, chimney: false } };
  },
  gruenderzeit(role, p, h) {
    // Gründerzeit: hohe Stuckfassaden in Sandstein und Ocker, Mansarddach aus Schiefer, Gesims, hohe Fenster
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.gruenderzeit, p: { ...PLAIN, roof: 'hip', rh: Math.min(p.w, d) * 0.3, roofCol: R_SLATE, frame: R_FRAME, winH: 1.6, flowers: undefined } };
    }
    return { tints: R_TINTS.gruenderzeit, p: { ...PLAIN, floors: Math.min(4, (p.floors ?? 3) + 1), roof: 'mansard', rh: 3.2, roofCol: pickN(h, [R_SLATE, 0x4f555c]), cornice: 0xf1e7d2, frame: R_FRAME, winW: 1.05, winH: 1.9, base: 0.6, balc: h % 2 ? 'iron' : undefined, flowers: undefined, chimney: false } };
  },
  sandstein(role, p, h) {
    // Sandstein: rote Fassaden mit hellen Gewänden über einem dunkelroten Sockel, steile Ziegeldächer – im Dorf mit dem
    // Giebel zur Straße und Geranien, in der Stadt längs mit Gauben, Läden mit hellem Erdgeschoss
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.sandstein, p: { ...PLAIN, roof: 'front', rh: p.w * 0.66, roofCol: pickN(h, [0x8b3e2c, 0x6b3a32, 0x7a4436]), frame: R_SANDSTONE, base: 0.6, baseCol: 0x7e4034, gableWin: 'win', flowers: R_GERANIUM } };
    }
    return { tints: R_TINTS.sandstein, p: { ...PLAIN, roof: 'side', rh: d * 0.5, roofCol: pickN(h, [0x6b3a32, R_TILE_DARK, 0x7a4436]), frame: R_SANDSTONE, base: 0.9, baseCol: 0x7e4034, lowerCol: role === 'shop' ? R_SANDSTONE : undefined, dormers: 2, winH: 1.7, flowers: undefined, chimney: false } };
  },
  barock(role, p, h) {
    // Barock: Putz in Ocker und Rosé, weiße Lisenen an den Ecken, hohe Fenster, Mansarde mit Gauben bzw. Walmdach
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.barock, p: { ...PLAIN, roof: 'hip', rh: Math.min(p.w, d) * 0.42, roofCol: pickN(h, [R_SLATE, 0xa8452f]), oe: 0.35, corners: R_FRAME, frame: R_FRAME, winH: 1.55, shutter: pickN(h >> 2, [undefined, 0x55804f, undefined]), flowers: undefined, base: 0.5, baseCol: 0xd9cdb5 } };
    }
    return { tints: R_TINTS.barock, p: { ...PLAIN, floors: Math.min(4, Math.max(3, p.floors ?? 3)), roof: 'mansard', rh: 3.0, roofCol: pickN(h, [R_SLATE, 0x4f555c, 0xa8452f]), dormers: Math.max(1, Math.round(p.w / 3.2)), cornice: R_FRAME, corners: R_FRAME, frame: R_FRAME, winW: 1.05, winH: 1.85, base: 0.6, baseCol: 0xd9cdb5, flowers: undefined, chimney: false } };
  },
  platte(role, p, h) {
    // Plattenbau (WBS 70 und Verwandte): Großtafeln mit Fugen, fünf, sechs Geschosse, Flachdach, Loggien mit bunten
    // Brüstungen; im Dorf das Einfamilienhaus mit Zeltdach in grauem Putz
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: [0xd6d0c4, 0xcfc8b8, 0xe2dccc, 0xc8c4bc], p: { ...PLAIN, w: p.w, floors: 2, roof: 'hip', rh: Math.min(p.w, d) * 0.3, roofCol: pickN(h, [0x6b4a3c, R_TILE_DARK, 0x8b3e2c]), oe: 0.3, frame: R_FRAME, cross: 1, flowers: undefined, ground: p.ground } };
    }
    const shop = role === 'shop';
    return { tints: R_TINTS.platte, p: { ...PLAIN, style: 'panel', floors: shop ? 5 : 6, gh: p.ground === 'shop' ? 3.4 : 2.8, fh: 2.8, roof: 'flat', parapet: 0.3, cornice: 0xcfcac0, roofCol: PAL.concrete, frame: R_FRAME, cross: 1, winW: 1.35, winH: 1.35, base: 0.4, baseCol: 0x9c968c, loggia: pickN(h, [[0xd06a4a, 0xe8b84a], [0x5f8fb8, 0xe6e2d6], [0x6fae6a, 0xe6e2d6], [0xc94f6d, 0xf2d27a]]), loggiaFrom: h % 2, flowers: undefined, chimney: false, flatWin: true, lamp: false } };
  },
  nachkrieg(role, p, h) {
    // Wiederaufbau der Fünfziger: schlichte Lochfassaden in Pastell, flach geneigtes Satteldach ohne Gauben, Fenster ohne
    // Sprossen, schmale Balkone; im Dorf das Siedlungshaus mit steilem Dach
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.nachkrieg, p: { ...PLAIN, roof: 'side', rh: d * 0.55, roofCol: pickN(h, [0x8b3e2c, R_TILE_DARK, 0x6b5a52]), oe: 0.25, frame: R_FRAME, cross: 1, dormers: 1, flowers: undefined } };
    }
    return { tints: R_TINTS.nachkrieg, p: { ...PLAIN, floors: Math.min(5, Math.max(3, (p.floors ?? 3) + 1)), roof: 'side', rh: d * 0.2, roofCol: pickN(h, [0x8b3e2c, R_TILE_DARK, 0x6b5a52]), oe: 0.3, frame: R_FRAME, cross: 0, winW: 1.25, winH: 1.3, loggia: h % 3 === 0 ? [0xe6e2d6, 0xd9cfa8] : undefined, loggiaFrom: 1, flowers: undefined, chimney: false } };
  },
  baeder(role, p, h) {
    // Bäderarchitektur an Ost- und Nordsee: weiße Villen mit Holzveranden und Balkonen über die ganze Front,
    // Zierwerk in Weiß, Walm- oder Giebeldach
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      const front = h % 2 === 0;
      return { tints: R_TINTS.baeder, p: { ...PLAIN, floors: 2, roof: front ? 'front' : 'hip', rh: front ? p.w * 0.55 : Math.min(p.w, d) * 0.36, roofCol: pickN(h >> 1, [R_TILE_DARK, 0x8b3e2c, R_SLATE]), oe: 0.45, frame: R_FRAME, gableWin: 'round', balcony: { col: R_FRAME, flowers: undefined }, porch: true, flowers: undefined, setback: 3.4, yard: 'picket' } };
    }
    return { tints: R_TINTS.baeder, p: { ...PLAIN, floors: Math.min(4, Math.max(3, p.floors ?? 3)), roof: 'side', rh: d * 0.42, roofCol: pickN(h, [R_TILE_DARK, R_SLATE, 0x8b3e2c]), dormers: 2, frame: R_FRAME, balcony: { col: R_FRAME, flowers: undefined }, balc: role === 'town' ? 'iron' : undefined, bay: role === 'town' ? true : undefined, bayFloors: 2, bayRoof: R_TILE_DARK, winH: 1.6, flowers: undefined, chimney: false } };
  },
  schwarzwald(role, p, h) {
    // Schwarzwaldhaus: riesiges, tief heruntergezogenes Walmdach, Holz über weißem Sockelgeschoss, Laube mit Geranien,
    // grüne Läden; im Städtle bunter Putz mit steilen Giebeln und Klappläden
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.swHolz, p: { ...PLAIN, style: 'siding', corners: false, lowerCol: 0xf2ede2, floors: 2, roof: 'hip', rh: Math.min(p.w, d) * 0.62, roofCol: pickN(h, [0x6b5a4c, 0x5a4a40, 0x7a5a44]), oe: 1.2, balcony: { col: 0x6e4630, flowers: R_GERANIUM }, shutter: 0x3f7a4a, frame: R_FRAME, flowers: R_GERANIUM, flowersAll: true, chimney: false } };
    }
    return { tints: R_TINTS.swStadt, p: { ...PLAIN, roof: 'front', rh: p.w * 0.78, roofCol: pickN(h, [0xa8452f, 0x8b3e2c, 0x6b5a52]), shutter: pickN(h >> 2, [0x3f7a4a, 0x8a3b32, 0x3f7a4a, 0x2f4f6a]), frame: R_FRAME, gableWin: 'win', flowers: R_GERANIUM, flowersAll: true } };
  },
  haussmann(role, p, h) {
    // Haussmann: sechs Geschosse aus hellem Haustein, durchlaufende Eisenbalkone, Mansarde aus Zink mit Gauben, hohe
    // Fenster; im Vorort das Steinhaus mit Walmdach und grauen Läden
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.haussmann, p: { ...PLAIN, roof: 'hip', rh: Math.min(p.w, d) * 0.4, roofCol: pickN(h, [0x7d858c, 0xb5603e]), oe: 0.3, frame: R_FRAME, shutter: pickN(h >> 2, [0x9aa3a8, 0x6f8fa8, 0xd8d4c8]), winH: 1.6, flowers: undefined } };
    }
    return { tints: R_TINTS.haussmann, p: { ...PLAIN, floors: Math.max(4, Math.min(5, (p.floors ?? 3) + 2)), fh: 2.75, roof: 'mansard', rh: 3.0, roofCol: 0x7d858c, dormers: Math.max(1, Math.round(p.w / 3)), cornice: 0xf4ecdc, frame: R_FRAME, winW: 1.1, winH: 2.0, base: 0.5, baseCol: 0xd6c9ae, balc: 'iron', flowers: undefined, chimney: false } };
  },
  laube(role, p, h) {
    // Laubenstadt: Bögen über dem Gehweg, darüber drei Geschosse Putz oder Sandstein, flaches Ziegeldach längs, Erker
    const d = p.d ?? 9;
    if (role === 'cottage' || role === 'house') {
      return { tints: R_TINTS.laube, p: { ...PLAIN, roof: 'side', rh: d * 0.36, roofCol: pickN(h, [0xb5603e, 0x8b3e2c]), oe: 0.6, shutter: pickN(h, [0x55804f, 0x8a3b32]), frame: R_FRAME, flowers: R_GERANIUM } };
    }
    return { tints: R_TINTS.laube, p: { ...PLAIN, floors: Math.max(3, Math.min(4, (p.floors ?? 3) + 1)), roof: 'side', rh: d * 0.3, roofCol: pickN(h, [0xb5603e, 0x8b3e2c, 0x9a5440]), oe: 0.9, arcade: true, setback: 2.1, yard: 'plain', frame: R_FRAME, winH: 1.6, shutter: pickN(h >> 2, [undefined, 0x55804f, undefined]), flowers: R_GERANIUM, chimney: false } };
  },
  levante(role, p, h) {
    // Levante: würfelige Häuser aus Kalkstein, Flachdach mit niedriger Brüstung, kleine Fenster ohne Läden, Holztüren
    const flat = { ...PLAIN, roof: 'flat', parapet: 0.6, cornice: 0xf0dfba, roofCol: 0xd9c49a, frame: 0xf0dfba, cross: 0, winW: 0.8, winH: 1.05, door: pickN(h, [0x6b4a32, 0x2f6b8a, 0x5a7a4a]), flowers: undefined, chimney: false, base: 0.2, baseCol: 0xc9ae7a };
    if (role === 'cottage' || role === 'house') return { tints: R_TINTS.levante, p: { ...flat, floors: Math.min(2, p.floors ?? 2) } };
    // (manches mit Balkönchen aus Eisen vor hohen Fenstertüren: Hölzerne über die ganze Front gehören in die Alpen)
    return { tints: R_TINTS.levante, p: { ...flat, floors: Math.min(4, Math.max(2, p.floors ?? 3)), ...(h % 3 === 0 ? { balc: 'iron', winH: 1.9, winW: 0.9 } : {}) } };
  },
  kolonial(role, p, h) {
    // Kolonialstil: ein, zwei Geschosse in kräftigen Farben, hohe Fenstertüren mit Läden, weiß gestrichener Holzbalkon (dunkel
    // und voller Geranien sah er nach Alpen aus), Attika über dem Flachdach mit weißem Gesims
    const shutter = pickN(h, [0x2f6b8a, 0x3f7a4a, 0xf3ecdd, 0x8a3b32]);
    const low = role === 'cottage' || role === 'house';
    return { tints: R_TINTS.kolonial, p: { ...PLAIN, floors: low ? 1 : 2, gh: p.ground === 'shop' ? 3.4 : 3.2, fh: 3.0, roof: 'flat', parapet: 0.9, cornice: R_FRAME, roofCol: 0xe8dcc6, frame: R_FRAME, cross: 0, winW: 1.0, winH: 2.1, shutter, base: 0.3, baseCol: 0xf3ecdd, balcony: !low && h % 2 === 0 ? { col: R_FRAME, flowers: undefined } : undefined, flowers: undefined, chimney: false } };
  },
  altstadt(role, p, h) {
    // Altstadt Mitteleuropas: schmale, hohe Bürgerhäuser in kräftigem Putz, geschweifter oder Treppengiebel zur Straße,
    // manche mit einer Attika vor dem Dach (Krakau), weiße Gesimse
    const d = p.d ?? 9;
    if (role === 'cottage') {
      return { tints: R_TINTS.altstadt, p: { ...PLAIN, roof: 'side', rh: d * 0.5, roofCol: pickN(h, [0xb5603e, 0x8b3e2c]), frame: R_FRAME, dormers: 1, flowers: undefined } };
    }
    const floors = Math.max(3, Math.min(4, (p.floors ?? 3) + 1));
    if (h % 3 === 0) return { tints: R_TINTS.altstadt, p: { ...PLAIN, floors, roof: 'flat', parapet: 1.5, cornice: R_FRAME, roofCol: 0xb5603e, corners: R_FRAME, frame: R_FRAME, winH: 1.6, flowers: undefined, chimney: false } };
    return { tints: R_TINTS.altstadt, p: { ...PLAIN, floors, roof: 'front', gable: pickN(h >> 1, ['bell', 'step', 'bell', 'neck']), rh: p.w * 0.7, roofCol: pickN(h >> 3, [0xb5603e, 0x8b3e2c, 0x86ac9e]), corners: R_FRAME, band: R_FRAME, frame: R_FRAME, winH: 1.6, flowers: undefined, chimney: false } };
  },
  japanese(role, p, h) {
    const d = p.d ?? 9;
    const street = role === 'town' || role === 'shop';
    return { tints: R_TINTS.jp, p: { ...PLAIN, lowerCol: 0x5e4636, floors: Math.max(2, Math.min(p.floors ?? 2, 3)), roof: street ? 'side' : 'hip', rh: street ? d * 0.24 : Math.min(p.w, d) * 0.3, roofCol: R_TILE_DARK, roofT: 0.3, oe: 0.75, eave: R_TILE_DARK, frame: 0x5e4636, cross: 2, flowers: undefined, chimney: false, ground: p.ground === 'garage' ? 'door' : p.ground } };
  },
};

/**
 * Vorgarten oder Vorplatz vor einem zurückgesetzten Haus (Tiefe sb): Rasen mit Weg und Zaun, oder Pflaster mit Gitter.
 * luecke: So weit links und rechts der Tür (doorX) bleibt das Gitter offen, bis an die Wangen der Treppe.
 */
function yard(b, w, sb, kind, doorX, luecke) {
  const { F, G } = b;
  const near = b.lod === 0;
  const lawn = kind === 'area' || kind === 'plain' ? PAL.sidewalk : PAL.grass[0];
  // Unter dem Laubengang liegt der Boden über dem durchgehenden Gehweg.
  const boden = () => F.box(0, 0, -sb / 2, w, kind === 'plain' ? 0.13 : 0.12, sb, lawn, { skip: 'b' });
  // (Rasen wie blumen.js rasen: So folgt er der Jahreszeit, und Schnee bleibt darauf liegen)
  if (lawn === PAL.sidewalk) boden();
  else b.organisch(boden, RINDE);
  if (kind === 'plain') return; // Boden unter dem Laubengang
  if (kind !== 'area') F.box(doorX, 0.12, -sb / 2, 1.2, 0.02, sb, PAL.sidewalk);
  if (kind === 'picket') {
    // weißer Lattenzaun mit Lücke am Weg
    for (const sgn of [-1, 1]) {
      const x0 = sgn > 0 ? doorX + 0.8 : -w / 2 + 0.1;
      const x1 = sgn > 0 ? w / 2 - 0.1 : doorX - 0.8;
      if (x1 - x0 < 0.4) continue;
      F.box((x0 + x1) / 2, 0.5, -0.25, x1 - x0, 0.07, 0.05, R_FRAME);
      // (die Latten sind von beiden Seiten zu sehen: vom Gehweg und vom Garten, schräg auch von der Nachbarseite)
      if (near) for (let x = x0 + 0.06; x <= x1; x += 0.16) G.rect(x, 0.12, -0.22, 0.09, 0.85, R_FRAME, { beide: true });
      else G.rect((x0 + x1) / 2, 0.12, -0.22, x1 - x0, 0.8, R_FRAME, { k: 0.95 });
    }
  } else if (kind === 'garden') {
    // niedrige Hecke mit Lücke am Weg, ein Busch
    for (const sgn of [-1, 1]) {
      const x0 = sgn > 0 ? doorX + 0.75 : -w / 2 + 0.1;
      const x1 = sgn > 0 ? w / 2 - 0.1 : doorX - 0.75;
      if (x1 - x0 < 0.4) continue;
      b.organisch(() => F.rbox((x0 + x1) / 2, 0.12, -0.45, x1 - x0, 0.75, 0.6, 0.2, PAL.crown[2], { g: [0.8, 1.05] }), true);
    }
    if (near) F.ball(w / 2 - 1.2, 0.7, -sb + 1.0, 0.7, PAL.crown[1], { ws: 7, hs: 5 });
  } else {
    // Vorplatz mit schwarzem Gitter (eine Lücke an der Treppe; kein Stab vor ihren Wangen, dort läge er in deren Ebene)
    for (const sgn of [-1, 1]) {
      const x0 = sgn > 0 ? doorX + luecke : -w / 2 + 0.05;
      const x1 = sgn > 0 ? w / 2 - 0.05 : doorX - luecke;
      if (x1 - x0 < 0.3) continue;
      F.box((x0 + x1) / 2, 1.0, -0.12, x1 - x0, 0.05, 0.05, PAL.darkMetal);
      if (near) for (let x = x0 + 0.05; x <= x1 - 0.02; x += 0.14) G.rect(x, 0.12, -0.1, 0.03, 0.9, PAL.darkMetal, { beide: true });
    }
  }
}

/** Veranda vor der Front (Amerika): Boden, weiße Pfosten, Pultdach, Geländer, zwei Stufen. Gibt die Tiefe zurück. */
function porch(b, w, gh, base, roofCol, doorX) {
  const F = b.F;
  const near = b.lod === 0;
  const pd = 2.0;
  const pw = w - 0.6;
  F.box(0, 0, pd / 2, pw, base + 0.02, pd, R_FRAME, { g: [0.8, 1] });
  const y1 = base + gh - 0.1;
  const y2 = y1 - 0.5;
  b.at(0, 0, 0, Math.PI / 2, () => F.extrude([[0, y1], [0, y1 + 0.16], [-(pd + 0.25), y2 + 0.16], [-(pd + 0.25), y2]], -pw / 2 - 0.15, pw / 2 + 0.15, roofCol, { g: [0.86, 1.02], crease: 2 }));
  const n = Math.max(2, Math.round(pw / 2.4)) + 1;
  for (let i = 0; i < n; i++) F.box(-pw / 2 + 0.12 + (i * (pw - 0.24)) / (n - 1), base, pd - 0.14, 0.16, y2 - base, 0.16, R_FRAME);
  if (near) {
    for (const sgn of [-1, 1]) {
      const x0 = sgn > 0 ? doorX + 0.75 : -pw / 2 + 0.12;
      const x1 = sgn > 0 ? pw / 2 - 0.12 : doorX - 0.75;
      if (x1 - x0 > 0.3) F.box((x0 + x1) / 2, base + 0.85, pd - 0.14, x1 - x0, 0.07, 0.07, R_FRAME);
    }
  }
  F.box(doorX, 0, pd + 0.2, 1.3, base * 0.5, 0.4, R_FRAME, { skip: 'b' });
  return pd + 0.45;
}

/** Haus der Gegend: setzt das Grundhaus um setback zurück (Vorgarten, Vorplatz) und baut die Veranda an. */
export function regionalHouse(b, p) {
  const sb = p.setback ?? 0;
  let info;
  b.at(0, 0, -sb, 0, () => {
    info = house(b, { ...p, roofTint: true });
    if (p.porch) {
      const cols = p.cols ?? Math.max(2, Math.round(p.w / 2.4));
      const dc = p.doorCol ?? (cols > 2 ? 1 : 0);
      porch(b, p.w, p.gh ?? 2.75, p.base ?? 0.3, p.roofCol ?? PAL.roof[0], -p.w / 2 + (p.w / cols) * (dc + 0.5));
    }
  });
  if (sb > 0) {
    const cols = p.cols ?? Math.max(2, Math.round(p.w / 2.4));
    const dc = p.doorCol ?? (cols > 2 ? 1 : 0);
    // (die Wangen aus stoop() in haus-bau.js reichen 49 cm über die Tür hinaus)
    yard(b, p.w, sb, p.yard ?? 'garden', -p.w / 2 + (p.w / cols) * (dc + 0.5), p.stoop ? (p.doorW ?? 1.05) / 2 + 0.49 : 0.85);
  }
  return { ...info, d: info.d + sb };
}
