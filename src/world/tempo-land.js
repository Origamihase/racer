// Tempo-Schilder am Rand der Autobahn (Baustelle, Blitzer-Zone, Tempo vor engen Kurven) so, wie sie im Land der
// Autobahn aussehen.
// Die Spielregeln rechnen weiter in km/h; nur das Schild zeigt die Zahl in der Einheit des Landes.
//   'eu'   roter Ring, schwarze Zahl, weißer Grund; Ende: weißer Kreis mit grauen Schrägstreifen (DE, AT, CH, FR …)
//   'gelb' wie 'eu' auf gelbem Grund (Schweden, Finnland)
//   'kmh'  wie 'eu' mit „km/h“ unter der Zahl (Irland, Mexiko)
//   'gb'   roter Ring, Zahl in mph; Ende: Nationales Tempolimit (weißer Kreis, ein schwarzer Schrägbalken)
//   'us'   weiße Tafel „SPEED LIMIT“ in mph; Ende: „END WORK ZONE SPEED LIMIT“ bzw. „END SPEED ZONE“
//   'ca'   weiße Tafel „MAXIMUM“ mit „km/h“; Ende wie 'us'
//   'jp'   roter Ring, blaue Zahl
const LAND_TEMPO = { SE: 'gelb', FI: 'gelb', IE: 'kmh', MX: 'kmh', GB: 'gb', US: 'us', CA: 'ca', JP: 'jp' };
const MPH = new Set(['gb', 'us']);
/** Alle Arten (die Kurvenschilder malen für jede ihre Scheiben vorab, world/kit/curvesigns.js). */
export const TEMPO_ARTEN = ['eu', ...new Set(Object.values(LAND_TEMPO))];

/** Art des Tempo-Schilds im Land cc. */
export function tempoArt(cc) {
  return LAND_TEMPO[cc] || 'eu';
}

/** Zahl auf dem Schild für ein Limit in km/h: in mph gerundet auf 5 (80 → 50, 120 → 75). */
export function tempoZahl(kmh, art) {
  if (typeof kmh !== 'number' || !MPH.has(art)) return kmh;
  return Math.round(kmh / 1.609344 / 5) * 5;
}

/** Einheit auf dem Schild selbst ('' wo sie nicht draufsteht). */
export function tempoEinheit(art) {
  return MPH.has(art) ? 'mph' : 'km/h';
}
