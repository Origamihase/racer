// Ortspläne des Stadt-Baukastens, Teil 4 von 4: jeder vierte Ort der Karte (die Prüfungen stehen in citykit-test.mjs,
// dort warum in Teilen – Code-Audit 10, Befund P6, 18.12.2026: an einem Stück bis an die Grenze von 900 s).
// node tools/citykit-orte4-test.mjs
process.env.CITYKIT_TEIL = 'orte4/4';
await import('./citykit-test.mjs');
