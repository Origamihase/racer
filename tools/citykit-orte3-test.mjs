// Ortspläne des Stadt-Baukastens, Teil 3 von 4: jeder vierte Ort der Karte (die Prüfungen stehen in citykit-test.mjs,
// dort warum in Teilen – Code-Audit 10, Befund P6, 18.12.2026: an einem Stück bis an die Grenze von 900 s).
// node tools/citykit-orte3-test.mjs
process.env.CITYKIT_TEIL = 'orte3/4';
await import('./citykit-test.mjs');
