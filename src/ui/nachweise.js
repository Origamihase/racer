// Was außer dem eigenen Code mit dem Spiel ausgeliefert wird und wem es gehört – für „Über das Spiel“ (src/ui/menus.js),
// neben den Kartendaten (src/map/credits.js). tools/auslieferung-test.mjs hält beide Listen vollständig.

/**
 * Die Lizenz des Spiels selbst (Wunsch des Eigentümers, 24.12.2026: „Eine kommerzielle Nutzung soll nicht erlaubt
 * sein.“). Der ganze Text und was nicht darunter fällt, steht in LICENSE.md.
 */
export const SPIEL_LIZENZ = {
  text: 'Für nicht kommerzielle Zwecke darf jeder das Spiel nutzen, ändern und weitergeben. Eine kommerzielle Nutzung ist nicht erlaubt. Für Kartendaten, Musik, Bibliotheken und alles, was zu SkylineTV LIVE gehört, gelten eigene Bedingungen. ',
  name: 'PolyForm Noncommercial License 1.0.0',
  url: 'https://github.com/Origamihase/racer/blob/main/LICENSE.md',
};

/**
 * Programmbibliotheken im gebauten game.js (Code-Audit 11, Befund D1, 19.12.2026): Die MIT-Lizenz von three.js verlangt,
 * dass ihr Copyright-Vermerk und ihr Erlaubnistext in jeder Kopie stehen; build.mjs warf beide weg (legalComments
 * 'none'), und „Über das Spiel“ nannte three.js nicht. pkg: Paket in node_modules, dessen Code esbuild ins Bundle
 * nimmt; licenseText: der Wortlaut seiner Datei LICENSE (nie übersetzen, nie kürzen – der Prüfstand vergleicht ihn
 * mit node_modules, also auch nach einem Update).
 */
export const LIBRARIES = [
  {
    pkg: 'three',
    name: 'three.js',
    url: 'https://threejs.org/',
    by: 'Copyright © 2010-2026 three.js authors',
    license: 'MIT-Lizenz',
    licenseText: [
      'The MIT License',
      'Copyright © 2010-2026 three.js authors',
      'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:',
      'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.',
      'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
    ],
  },
];

/**
 * Ton- und Bilddateien, die neben index.html in docs/ liegen (Code-Audit 11, Befund D2, 19.12.2026): „Über das Spiel“
 * behauptete „ohne Bilder- oder Tondateien“, ausgeliefert werden aber drei MP3. file: Pfad relativ zu docs/; what: wo
 * das Spiel sie spielt; by: von wem. Die Lieder sind die des Eigentümers (ID3 „origamihase“; die Radio-Ansagen in
 * data.js nennen sie „von Origamihase“). Den Wololo-Ruf hat er am 07.12.2026 für die Chat-Aktion geliefert
 * (data.js AKTIONEN); der Text sagt nur „Wololo“ und nennt kein Spiel (Entscheidung vom 07.12.2026).
 */
export const MEDIA = [
  { file: 'audio/bananensaft-boost.mp3', what: 'Radio, „Bananensaft Boost“', by: 'Lied von Origamihase' },
  { file: 'audio/push-dont-blush.mp3', what: 'Radio, „Push Don’t Blush“', by: 'Lied von Origamihase' },
  { file: 'audio/wololo.mp3', what: 'Chat-Aktion „Wololo“', by: 'Ruf bereitgestellt von Origamihase' },
  { file: 'mitbringsel.webp', what: 'Bilder im Menü beim Mitleidskauf', by: 'gerendert aus den Modellen des Spiels' },
];
