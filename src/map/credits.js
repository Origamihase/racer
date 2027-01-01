// Woher die Daten der Karte kommen und was ihre Lizenzen verlangen – für „Über das Spiel“ (src/ui/menus.js).
// Quellen und Wege stehen in tools/map/README.md („Quellen und Lizenzen“). Sechs der sieben Quellen bitten um einen
// Nachweis dort, wo die Daten benutzt werden: GeoNames und ESA WorldCover (CC BY 4.0: Quelle und Lizenz nennen und
// sagen, dass die Daten angepasst wurden), OpenStreetMap (ODbL: „© OpenStreetMap-Mitwirkende“ mit Link und Lizenz;
// die Flüsse in water-data.js, die Straßennummern aus tools/map/nummern.mjs und die Fernziele aus tools/map/fernziele.mjs
// sind abgeleitete Datenbanken), die Quellen der Höhenkacheln mit ihren Hinweisen im Wortlaut, die Satellitenbilder von
// Sentinel-2 (ein vorgegebener Satz mit dem Jahr der Bilder; daraus sind die Farben in src/world/xxl/bodenfarbe-daten.js)
// und d3-celestial (BSD: Copyright, Bedingungen und Haftungsausschluss im Wortlaut; daraus sind die Sterne in
// src/world/sterne-daten.js).

/**
 * Die Quellen der Karte: was (what), von wem (name, url), unter welcher Lizenz (license, optional mit licenseUrl oder
 * dem Wortlaut licenseText: nie übersetzen, nie kürzen) und was das Spiel daran geändert hat (changed).
 */
export const MAP_SOURCES = [
  { what: 'Straßenverläufe, Küsten, Grenzen und Seen', name: 'Natural Earth', url: 'https://www.naturalearthdata.com/', license: 'gemeinfrei' },
  {
    what: 'Flüsse, Straßennummern, Fernziele und einzelne Einwohnerzahlen', name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', by: '© OpenStreetMap-Mitwirkende, über Overture Maps',
    license: 'ODbL', licenseUrl: 'https://opendatacommons.org/licenses/odbl/', changed: 'Flüsse zusammengesetzt, vereinfacht und ans Straßennetz angepasst, Nummern und Fernziele je Etappe ausgewählt',
  },
  {
    what: 'Orte (Lage und Einwohnerzahlen)', name: 'GeoNames', url: 'https://www.geonames.org/',
    license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/deed.de', changed: 'Auswahl und Namen fürs Spiel angepasst, einzelne Einwohnerzahlen durch amtliche ersetzt',
  },
  { what: 'Höhen', name: 'Terrain Tiles', by: 'Mapzen, AWS Open Data' },
  {
    what: 'Wald, Siedlungen und Äcker', name: 'ESA WorldCover 2021', url: 'https://esa-worldcover.org/',
    by: '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium',
    license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/deed.de', changed: 'vergröbert und zu Wald, Siedlung, Acker und Fels zusammengefasst',
  },
  {
    what: 'Farbe des Bodens', name: 'Sentinel-2', url: 'https://registry.opendata.aws/sentinel-2-l2a-cogs/', by: 'Contains modified Copernicus Sentinel data 2019–2021',
    license: 'Copernicus Sentinel data licence', licenseUrl: 'https://ads.atmosphere.copernicus.eu/licences/ec-sentinel', changed: 'je Gegend und Jahreszeit zu einer Farbe gemittelt',
  },
  {
    what: 'Sterne am Nachthimmel', name: 'd3-celestial', url: 'https://github.com/ofrohn/d3-celestial', by: 'Copyright (c) 2015, Olaf Frohn', license: 'BSD-Lizenz',
    changed: 'so gestellt, wie sie an Heiligabend 2026 um 18:30 Uhr über Erlensee stehen',
    licenseText: [
      'Copyright (c) 2015, Olaf Frohn All rights reserved.',
      'Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:',
      '1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.',
      '2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.',
      '3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.',
      'THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.',
    ],
  },
];

/**
 * Die Hinweise der Höhenquellen im Wortlaut (Seite „Attribution“ der Terrain Tiles, tilezen/joerd, gelesen am
 * 19.11.2026) – nie übersetzen, nie kürzen. Gezeigt wird der Hinweis jeder Quelle, deren Gebiet die Karte berührt;
 * where sagt, woran das hängt (cc: ein Land der Karte, north: Straßen nördlich dieser Breite), ohne where gilt der
 * Hinweis überall. tools/save-test.mjs prüft die Liste gegen die Karte: Kommt ein Land dazu oder fällt eins weg,
 * meldet sich der Test.
 */
export const TERRAIN_NOTICES = [
  { text: 'ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736;', where: { north: 60 } },
  { text: 'Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich;', where: { cc: 'AT' } },
  { text: 'Canada terrain data contains information licensed under the Open Government Licence – Canada;', where: { cc: 'CA' } },
  { text: 'Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers;' },
  { text: 'Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration' },
  { text: 'Mexico terrain data source: INEGI, Continental relief, 2016;', where: { cc: 'MX' } },
  { text: 'Norway terrain data © Kartverket;', where: { cc: 'NO' } },
  { text: 'United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved;', where: { cc: 'GB' } },
  { text: 'United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.' },
];
