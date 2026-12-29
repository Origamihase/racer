// Fundstücke aus den Streams, Nord-, Ost- und Westdeutschland (Aufbau wie in data-andenken.js, die Stücke stehen in
// world/kit/ortsstuecke-nordwest.js). Über jedem Ort steht die Stelle im Stream.
export const ANDENKEN_NORDWEST = {
  // belegt: dlHhuuqDtjI (Gelbensande 10.08.2017) 0:34 bis 0:41 und 2:15
  Gelbensande: { name: 'gelbschild', satz: 'Ausgerechnet Gelbensande hat kein gelbes Ortsschild. Da hat schon mal jemand angefangen 🎨' },
  // belegt: DzLLyDbcqIA (Bonn 11.05.2017) 1:34:55
  Bonn: { name: 'kirschautomat', satz: 'Am Geldautomaten in Bonn hat Adam fünf Kirschen gesehen. Das müssen Freispiele sein 🍒' },
  // belegt: lwxJ23KDycI (Malente 01.03.2018) 16:42 und 20:11
  Malente: { name: 'doppelschranke', satz: 'Andere Orte haben einen Bahnübergang, Malente hat zwei. Adam hat sich riesig darauf gefreut 🚂' },
  // belegt: i18ttNga9wE (Bocholt 24.05.2018) 49:17 bis 49:44
  Bocholt: { name: 'viercent', satz: 'Vier Cent am Marktstand in Bocholt! Nur vier Cent hinlegen brachte Adam aber nicht übers Herz 🥤' },
  // belegt: a385DXrIq7c (Gräfenhainichen 08.08.2026) 14:02 bis 14:05
  'Gräfenhainichen': { name: 'wannenauto', satz: 'Diese Badewanne hat Steuerung, Motor und Bremse. In Gräfenhainichen badet man unterwegs 🛁' },
  // belegt: yrzjiFv1ucU (Elend 28.12.2017) 31:58 und 35:10
  Elend: { name: 'keksbaum', satz: 'In Elend sind alle Kekse in den Schnee gefallen. Und wenn da was wächst, gießt man mit Milch? 🍪' },
  // belegt: GxoBgkmQ68M (Prora in Binz 12.04.2018) 39:10 bis 39:17
  Binz: { name: 'bauschildwc', satz: 'So ein riesiges Bauschild am Strand von Prora! Gebaut werden drei Strandtoiletten 🚽' },
  // belegt: DEDUCnEXSjw (Wacken 03.08.2024) 3:45 bis 4:19
  Wacken: { name: 'rasenmaeher', satz: 'In Wacken durfte Adam gratis den Rasen mähen. Eine Anleitung gab es nicht, Hörner schon 🤘' },
  // belegt: vjdKsrctiBo (Ballontaufe über Bad Sassendorf 09.09.2023) 23:05 bis 23:13 und 25:00
  'Bad Sassendorf': { name: 'baronskorb', satz: 'Der Baron von Bad Sassendorf bringt den Müll nicht mehr runter. Deshalb fährt der im Korb mit 👑' },
  // belegt: ooln78a8Hw0 (Bremen, Upload 24.01.2017) 24:05 bis 24:13
  Bremen: { name: 'zauberschwein', satz: 'Dreimal rubbeln, ein bisschen brummeln, und „dann kommt da ein echtes Schwein raus“ 🐷' },
  // belegt: WCrGngpaXGk (Mittweida 10.09.2024) 11:39
  Mittweida: { name: 'orangeturbine', satz: 'Warum sind die Turbinen in Mittweida orange? Die Antwort: „weil wir das Orange haben wollten“ 🎨' },
  // belegt: jJMREOaqysk (Bottrop 18.10.2025) 7:23 und 10:58
  Bottrop: { name: 'spassmesser', satz: 'Achterbahn in Bottrop: 90 Prozent Spaß. Freifallturm: 5 Prozent. Man sieht es ihm an 🎢' },
  // belegt: 20GHZq0RCY8 (Lübeck 17.05.2018) 6:28
  'Lübeck': { name: 'taubennest', satz: 'Auf dem Kirchturm in Lübeck brütet eine Taube. Küssen ist nicht, die steht unter Naturschutz 🐦' },
  // belegt: v7vaRUgBeNw (Münster 20.09.2018) 1:47 bis 1:56
  'Münster': { name: 'radknaeuel', satz: 'So viele Fahrräder in Münster! Und dann hieß es, das sei heute „echt sehr sehr wenig“ 🚲' },
  // belegt: ilYym2LFz14 (Bröllin 26.04.2026) 10:49 bis 10:55
  'Bröllin': { name: 'pokalbruch', satz: 'Der Pokal für den Erfinder von IRL! In Bröllin kaum überreicht, und schon hieß es: „Er ist kaputt“ 🏆' },
  // belegt: dcHRftNgLNA (Alsdorf 31.10.2024) 10:30
  Alsdorf: { name: 'teddypflaster', satz: 'Grusel im Bergwerk von Alsdorf, und Adam ruft: „Teddy hat noch mehr Aua jetzt“. Pflaster drauf 🧸' },
  // belegt: 4Fkmi5RofwM (Dassow 26.03.2024) 23:56 bis 24:11
  Dassow: { name: 'kaefermassstab', satz: 'Echte Bäume im Modell? In Dassow lieber nicht. Das Ungeziefer wäre ja Maßstab eins zu eins 🐞' },
  // belegt: l80IyDfGOuA (Neustadt-Glewe 14.07.2023) 6:02 bis 6:08
  'Neustadt-Glewe': { name: 'gebauterhund', satz: 'Beim Camping in Neustadt-Glewe hat jemand einen Hund gebaut. Streicheln erlaubt, er beißt nicht 🐶' },
  // belegt: 8NhQ1MFGqrM (Sylt 27.08.2024) 7:37 und 19:36
  Sylt: { name: 'scheinsucher', satz: 'Der Metalldetektor fand auf Sylt nichts. Hier fallen wohl nur Scheine aus der Tasche 💶' },
  // belegt: 4hRfJtky5UQ (Ahlen 06.09.2018) 11:40
  Ahlen: { name: 'mammut', satz: 'Das Mammut in Ahlen sieht gruselig aus? „nein, es ist ganz zahm“ 🌼' },
  // belegt: wetqt_V8Um8 (Lügde 09.04.2023) 2:26 bis 2:34
  'Lügde': { name: 'baumfeuerwerk', satz: 'Adam streamt das Feuerwerk in Lügde, und genau vor der Kamera steht ein Baum 🎆' },
  // belegt: IBSfCCOd8pU (Norderstedt 17.01.2019) 10:05 bis 10:12
  Norderstedt: { name: 'friseurigel', satz: 'Frisch vom Friseur in Norderstedt: „ich bin kein Igel mehr“. Der Nächste ist gerade dran 🦔' },
  // belegt: ECO7ILiDVKM (Scharbeutz 22.11.2025) 10:42
  Scharbeutz: { name: 'nassersack', satz: 'Wettrutschen in Scharbeutz, und über Adam hieß es: „Der liegt wie so ein nasser Sack auf der Bahn“ 💦' },
  // belegt: RGbLlH2SLKc (Stade 05.07.2018) 0:21 bis 0:50
  Stade: { name: 'nudelstrauss', satz: 'In der Nudelschmiede in Stade gibt es Blumensträuße aus Nudeln. Bitte nicht gießen, nur kochen 🍝' },
  // belegt: iuLY_5R3ZRc (Bochum 23.11.2017) 8:47
  Bochum: { name: 'grillamboss', satz: 'Adam am Amboss in Bochum: „sieht ein bisschen so aus, als wenn ich versuchen würde zu grillen“ 🌭' },
};
