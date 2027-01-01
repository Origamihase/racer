// Fernziele auf den blauen Schildern und im Navi („A2 Hannover“), je Straße und Richtung.
//
// Ohne Eintrag hier nimmt export.mjs den nächsten Ort ab 100.000 Einwohnern an dieser Straße. Seit die Autobahnen im Ring
// um die Großstädte laufen (26.11.2026, quelle/ringe.py), hängen 22 davon an einer Anschlussstelle, und kein Knoten heißt
// mehr wie sie: Von Lübeck bis Köln hieß die A1 „Saarbrücken“, die A7 ab Flensburg „Hildesheim“, und wo eine Autobahn an
// einem Kreuz endet, stand „A2 Dreieck Werder“ statt „Berlin“ (Code-Audit 11, R84-A177, 1.1.2027).
//
// Ein Eintrag: [in Richtung der Knotenliste (ROADS), zurück], darin die Ziele in Fahrtrichtung. „Hamburg bis Kreuz
// Hamburg-Ost“: Auf den Etappen bis zu diesem Knoten steht Hamburg; ohne „bis“ gilt das Ziel bis zu seinem eigenen Knoten,
// das letzte bis zum Ende der Straße. null: wie ohne Eintrag.
//
// Quelle: was auf den echten Wegweisern steht, aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL; Schlüssel destination)
// über Overture Maps, Ausgabe 2026-12-16.0: 90.000 Angaben an den deutschen Autobahnen und ihren Rampen, je Etappe und
// Richtung gezählt (quelle/fernziele.py, README.md „Fernziele“). Genommen ist die nächste Stadt, die dort oft steht und
// im Spiel vorkommt. Was unter „von Hand“ steht, führt an ein Kreuz oder an die Anschlussstelle einer Großstadt; dort
// gilt die Stadt dahinter.
export const FERNZIELE = {
  A1: [
    ['Lübeck bis Scharbeutz', 'Hamburg bis Kreuz Hamburg-Ost', 'Bremen bis Bremer Kreuz', 'Osnabrück bis Dreieck Osnabrück-Nord', 'Dortmund bis Kamener Kreuz', 'Köln bis Kreuz Köln-Nord', 'Koblenz bis Kreuz Bliesheim', 'Trier bis Dreieck Vulkaneifel', 'Saarbrücken'],
    ['Trier bis Hermeskeil', 'Koblenz bis Dreieck Vulkaneifel', 'Köln bis Kreuz Köln-West', 'Dortmund bis Kreuz Wuppertal-Nord', 'Bremen bis Dreieck Stuhr', 'Hamburg bis AS Hamburg-Veddel', 'Lübeck', 'Puttgarden'],
  ],
  A2: [['Hannover bis AS Hannover-Herrenhausen', 'Berlin'], ['Hannover bis Kreuz Hannover-Ost', 'Dortmund bis AS Ahlen', 'Oberhausen']],
  A3: [
    ['Oberhausen', 'Köln bis AS Köln-Mülheim', 'Frankfurt am Main bis Mönchhof-Dreieck', 'Würzburg', 'Nürnberg bis AS Nürnberg-Nord', 'Regensburg', 'Passau'],
    ['Regensburg', 'Nürnberg bis Kreuz Nürnberg', 'Würzburg', 'Frankfurt am Main bis Offenbacher Kreuz', 'Köln bis Dreieck Heumar', 'Oberhausen', 'Arnhem'],
  ],
  A4W: [['Köln bis Kreuz Köln-Süd', 'Siegen'], ['Köln bis Dreieck Heumar', 'Aachen']],
  A4: [
    ['Erfurt bis Eisenach', 'Dresden bis Dreieck Dresden-West', 'Görlitz', 'Katowice', 'Krakau'],
    ['Katowice', 'Zgorzelec', 'Dresden bis Dreieck Dresden-Nord', 'Chemnitz bis Chemnitz-Glösa', 'Erfurt bis AS Erfurt-Ost', 'Frankfurt am Main'],
  ],
  A5: [
    ['Frankfurt am Main bis Bad Homburger Kreuz', 'Darmstadt', 'Heidelberg', 'Karlsruhe bis AS Karlsruhe-Durlach', 'Basel'],
    ['Karlsruhe bis Dreieck Karlsruhe', 'Heidelberg', 'Darmstadt', 'Frankfurt am Main bis Frankfurter Kreuz', 'Kassel'],
  ],
  A6: [['Mannheim', 'Heilbronn', 'Nürnberg bis Feucht', 'Prag'], ['Nürnberg bis Altdorf bei Nürnberg', 'Heilbronn', 'Mannheim', 'Saarbrücken']],
  A7: [
    ['Hamburg bis Kreuz Hamburg-Nordwest', 'Hannover bis Kreuz Hannover-Ost', 'Kassel bis AS Kassel-Nord', 'Würzburg bis Kreuz Biebelried', 'Ulm bis Kreuz Ulm/Elchingen', 'Füssen'],
    ['Ulm bis Kreuz Ulm/Elchingen', 'Würzburg bis Kreuz Biebelried', 'Kassel bis Dreieck Kassel-Süd', 'Hannover bis AS Hannover-Anderten', 'Hamburg bis Maschener Kreuz', 'Flensburg'],
  ],
  A8: [['Stuttgart bis AS Stuttgart-Degerloch', 'München'], ['Stuttgart bis AS Stuttgart-Degerloch', 'Karlsruhe']],
  A8S: [['Salzburg'], ['München']],
  A9: [['Leipzig bis Schkeuditzer Kreuz', 'Nürnberg bis Kreuz Nürnberg', 'München'], ['Nürnberg bis Kreuz Nürnberg', 'Berlin']],
  // Berliner Ring, hin über Süden, Osten und Norden
  A10: [['Frankfurt (Oder) bis Dreieck Spreeau', 'Hamburg bis Dreieck Havelland', 'Magdeburg'], ['Hamburg bis Dreieck Havelland', 'Frankfurt (Oder) bis Dreieck Spreeau', 'Magdeburg']],
  A115: [['Potsdam', 'Leipzig'], ['Berlin']],
  A113: [['Dresden'], ['Berlin']],
  A111: [['Hamburg'], ['Berlin']],
  A11: [['Stettin'], ['Berlin']],
  A12: [['Frankfurt (Oder)', 'Warschau'], ['Lodz', 'Berlin']],
  A13: [['Dresden'], ['Berlin']],
  A14: [['Magdeburg bis Kreuz Magdeburg', 'Halle an der Saale', 'Leipzig', 'Dresden'], ['Leipzig', 'Halle an der Saale', 'Magdeburg bis AS Magdeburg-Sudenburg', 'Wismar']],
  A19: [['Berlin'], ['Rostock']],
  A20: [['Rostock', 'Stralsund bis Grimmen', 'Berlin'], ['Stralsund bis Greifswald', 'Rostock', 'Lübeck']],
  A21: [['Hamburg'], ['Kiel']],
  A215: [['Kiel'], ['Hamburg']],
  A23: [['Heide'], ['Hamburg']],
  A24: [['Berlin'], ['Hamburg']],
  A27: [['Bremerhaven', 'Bremen bis AS Bremen-Vahr', 'Hannover'], ['Bremen bis Bremer Kreuz', 'Bremerhaven', 'Cuxhaven']],
  A28: [['Oldenburg', 'Bremen'], ['Oldenburg', 'Leer']],
  A29: [['Oldenburg', 'Osnabrück'], ['Wilhelmshaven']],
  A30: [['Osnabrück bis Lotter Kreuz', 'Hannover'], ['Osnabrück bis Kreuz Osnabrück-Süd', 'Amsterdam']],
  A31: [['Oberhausen'], ['Emden']],
  A33: [['Bielefeld bis AS Bielefeld-Zentrum', 'Paderborn', 'Kassel'], ['Paderborn', 'Bielefeld bis Kreuz Bielefeld', 'Osnabrück bis Osnabrück-Fledder', 'Bremen']],
  A36: [['Bad Harzburg', 'Halle an der Saale'], ['Braunschweig']],
  A38: [['Leipzig bis Markkleeberg', 'Dresden'], ['Nordhausen', 'Kassel']],
  A39: [['Lüneburg'], ['Hamburg']],
  A39S: [['Braunschweig bis Kreuz Braunschweig-Süd', 'Kassel'], ['Braunschweig bis Kreuz Braunschweig-Süd', 'Wolfsburg']],
  A40: [['Essen bis AS Essen-Zentrum', 'Dortmund'], ['Essen bis AS Essen-Zentrum', 'Venlo']],
  A43: [['Wuppertal'], ['Recklinghausen', 'Münster']],
  A44W: [['Düsseldorf bis Kreuz Düsseldorf-Nord', 'Essen'], ['Düsseldorf bis Kreuz Düsseldorf-Nord', 'Mönchengladbach bis Kreuz Meerbusch', 'Aachen']],
  A44: [['Kassel bis Kreuz Kassel-West', 'Hannover'], ['Dortmund']],
  A44O: [['Eisenach'], ['Kassel']],
  A45: [['Hagen bis Westhofener Kreuz', 'Siegen', 'Frankfurt am Main bis Gambacher Kreuz', 'Hanau bis Langenselbolder Dreieck', 'Würzburg'], ['Gießen bis Gambacher Kreuz', 'Dortmund']],
  A46: [['Düsseldorf bis AS Düsseldorf-Bilk', 'Wuppertal bis AS Wuppertal-Elberfeld', 'Dortmund'], ['Düsseldorf bis Kreuz Düsseldorf-Süd', 'Neuss', 'Heinsberg']],
  A46O: [['Meschede'], ['Dortmund']],
  A48: [['Koblenz', 'Trier'], ['Koblenz', 'Frankfurt am Main']],
  A49: [['Marburg bis Borken (Hessen)', 'Gießen'], ['Kassel']],
  A52: [['Düsseldorf'], ['Mönchengladbach']],
  A52S: [['Essen'], ['Düsseldorf']],
  A57: [['Köln'], ['Krefeld', 'Nijmegen']],
  A59: [['Köln'], ['Düsseldorf']],
  A59S: [['Bonn', 'Koblenz'], ['Bonn', 'Köln']],
  A60: [['Mainz', 'Koblenz'], ['Mainz', 'Frankfurt am Main']],
  A61: [['Mönchengladbach', 'Koblenz bis Kreuz Koblenz', 'Ludwigshafen', 'Heilbronn'], ['Ludwigshafen', 'Koblenz bis Kreuz Koblenz', 'Köln bis Kreuz Bliesheim', 'Venlo']],
  A62: [['Kaiserslautern'], ['Trier']],
  A66W: [['Frankfurt am Main'], ['Wiesbaden']],
  A66: [['Hanau', 'Fulda'], ['Hanau', 'Frankfurt am Main']],
  A67: [['Mannheim'], ['Frankfurt am Main']],
  A70: [['Bamberg', 'Bayreuth'], ['Bamberg', 'Schweinfurt', 'Würzburg']],
  A71: [['Erfurt bis AS Erfurt-Bindersleben', 'Schweinfurt'], ['Erfurt bis Erfurter Kreuz', 'Sangerhausen']],
  A72: [['Chemnitz bis Kreuz Chemnitz', 'Leipzig'], ['Chemnitz bis Kreuz Chemnitz', 'Hof']],
  A73: [['Coburg', 'Nürnberg', 'München'], ['Nürnberg', 'Bamberg', 'Suhl']],
  A81: [['Heilbronn', 'Stuttgart bis Dreieck Leonberg', 'Singen (Hohentwiel)', 'Winterthur'], ['Schaffhausen', 'Stuttgart bis Dreieck Leonberg', 'Heilbronn', 'Würzburg']],
  A92: [['Landshut', 'Deggendorf'], ['Landshut', 'München']],
  A93: [['Regensburg', 'München'], ['Regensburg', 'Hof']],
  A93S: [['Innsbruck'], ['München']],
  A96: [['Lindau', 'Bregenz'], ['München']],
  // Münchner Ring, hin über Westen und Norden in den Osten
  A99: [['Nürnberg bis Kreuz München-Nord', 'Salzburg'], ['Nürnberg bis Kreuz München-Nord', 'Stuttgart bis Dreieck München-Eschenried', 'Lindau']],
  A391: [['Kassel'], ['Lüneburg']],
  A480: [['Gießen', 'Wetzlar'], ['Gießen', 'Kassel']],
  A661: [['Frankfurt am Main bis Dreieck Erlenbruch', 'Offenbach am Main bis AS Offenbach-Kaiserlei', 'Darmstadt'], ['Bad Homburg vor der Höhe']],
  // von Hand: über die Grenze
  D8: [null, ['Dresden bis AS Dresden-Südvorstadt', 'Chemnitz']],
  A320: [['Metz'], ['Saarbrücken']],
  E40: [null, ['Gent', 'Brüssel', 'Lüttich', 'Aachen bis AS Aachen-Brand', 'Düsseldorf']],
  E47: [['Kopenhagen'], null],
  AP7: [null, ['Valencia', 'Barcelona', 'La Jonquera']],
  // von Hand: Bundesstraßen
  B3N: [null, ['Celle', 'Hannover']],
  B4: [['Gifhorn', 'Braunschweig'], null],
  B4S: [['Flensburg'], ['Hamburg']],
  B10: [['Stuttgart'], ['Ulm']],
  B10W: [['Stuttgart'], ['Karlsruhe']],
  B31: [['Friedrichshafen', 'Überlingen', 'Singen (Hohentwiel)'], null],
  B31H: [['Titisee-Neustadt', 'Stuttgart'], null],
  B73: [['Stade', 'Buxtehude', 'Hamburg'], null],
  B76: [null, ['Kiel', 'Lübeck']],
  B170: [null, ['Teplice', 'Zinnwald-Georgenfeld', 'Dresden']],
  B217: [null, ['Hannover']],
  B256: [null, ['Neuwied', 'Köln']],
  B470: [['Bad Windsheim', 'Neustadt an der Aisch'], ['Bad Windsheim', 'Würzburg']],
  B480: [null, ['Paderborn']],
};
