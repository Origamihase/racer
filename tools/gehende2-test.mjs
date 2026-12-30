// Wer im Ort wohin geht, Teil 2 von 3: ein weiteres Drittel der Orte (die Prüfungen stehen in gehende-test.mjs, dort auch warum in Teilen).
// node tools/gehende2-test.mjs
process.env.GEHENDE_TEIL = '2/3';
await import('./gehende-test.mjs');
