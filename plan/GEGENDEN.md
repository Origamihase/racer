# Gegenden: welcher Wald wo steht

Seit dem 24.12.2026 sieht die Landschaft nicht mehr überall gleich aus. Der Besitzer: „Ich genieße es richtig, wenn jede
Stadt anders aussieht und wenn auch die Waldstücke nicht immer gleich aussehen.“ Bis dahin standen von der Nordsee bis
Malta dieselbe Fichte und derselbe Laubbaum. Jetzt liegt jede Straße der Karte in einer von 107 Gegenden, und jede Gegend
hat ihre eigenen Wälder, Feldbäume, Alleen, Hecken, Findlinge und so viele Windräder, wie dort wirklich stehen.

Ob neben der Straße Wald, Acker, Wiese oder Dorf liegt, sagt weiter die Karte (`src/world/xxl/landcover.js`). Die Gegend
sagt nur, wie es dort aussieht.

## Wo steht was im Code

- `src/world/xxl/gegend.js`: die Gegenden, ihre Flächen auf der Karte, die Mischung der Wälder, Alleen, Hecken und
  Windräder. Ein Waldbestand ist 140 bis 400 Meter lang, dann beginnt der nächste. Welcher, entscheidet ein eigener Zufall aus
  der Strecke: Jede Fahrt sieht denselben Wald.
- `src/world/xxl/bestand.js`: die 45 Waldbestände. Jeder ist eine Liste von Reihen mit Abstand, Größe und Baumarten.
- `src/world/kit/baumarten.js` und `src/world/kit/waldsachen.js`: die Formen der Bäume, Steine, Stümpfe und Stauden, je in
  drei Stufen für nah, mittel und fern.
- `src/world/xxl/pflanzen.js`: was ein Bestand die Grafikkarte kostet, mit seinem Schatten. Ist er teurer als der alte
  Mischwald, stehen seine Bäume so viel weiter auseinander, bis er gleich viel kostet.
- `tools/gegenden-test.mjs` und `tools/baumarten-test.mjs` prüfen das alles, auch diese Liste.

Wer eine Gegend ändert, sieht zuerst nach, was dort in echt wächst, und trägt es hier mit Quelle ein. Die Spalte „Wälder
im Spiel“ nennt die drei häufigsten Bestände, der Prüfstand vergleicht sie mit dem Code. Die Texte sind eigene
Zusammenfassungen der Quellen vom 24.12.2026. Wie viele Bäume einer Art auf 100 Metern stehen, Farben und Größen sind für
das Spiel gewählt.

## Deutschland

| Gegend | So ist es dort in echt | Wälder im Spiel | Quellen |
| --- | --- | --- | --- |
| Nordseemarsch | Grünes Flachland hinter den Deichen, im nassen Sietland Wiesen und Weiden, die Höfe auf Warften | Auwald, Eichenmischwald, Birkenwald | [Marschland](https://de.wikipedia.org/wiki/Marschland) |
| Altes Land | Das größte geschlossene Obstanbaugebiet Nordeuropas | Eichenmischwald, Auwald | [Altes Land](https://de.wikipedia.org/wiki/Altes_Land) |
| Holsteinische Knicks | Kleine Wälder, Seen und Äcker zwischen Knicks: Wallhecken aus Sträuchern mit einzelnen Bäumen | Buchenhalle, Eichenmischwald, Fichtenforst | [Holsteinische Schweiz](https://de.wikipedia.org/wiki/Holsteinische_Schweiz) · [Knick (Wallhecke)](https://de.wikipedia.org/wiki/Knick_%28Wallhecke%29) |
| Ostseeküste und Rügen | Alte Buchen auf den Kreidefelsen von Jasmund; auf Rügen beginnt die Deutsche Alleenstraße | Buchenhalle, Kiefernforst, Moorbirken | [Rügen](https://de.wikipedia.org/wiki/R%C3%BCgen) · [Deutsche Alleenstraße](https://de.wikipedia.org/wiki/Deutsche_Alleenstra%C3%9Fe) |
| Mecklenburgische Seenplatte | Rund um die Müritz 72 % Wald, 13 % Seen und 8 % Moore: große Buchenwälder, sonst Kiefernforste | Kiefernforst, Buchenhalle, Moorbirken | [Müritz-Nationalpark](https://de.wikipedia.org/wiki/M%C3%BCritz-Nationalpark) |
| Spreewald | Über 12.000 ha Wald in der nassen Niederung; auf Niedermoor wächst Erlenbruch | Erlenbruch, Kiefernforst | [Biosphärenreservat Spreewald](https://de.wikipedia.org/wiki/Biosph%C3%A4renreservat_Spreewald) · [Bruchwald](https://de.wikipedia.org/wiki/Bruchwald) |
| Oberlausitz | Kiefern auf Sand, dazu Eichen und Buchen | Kiefernforst, Fichtenforst, Buchenhalle | [Lausitz](https://de.wikipedia.org/wiki/Lausitz) · [Niederschlesische Heide](https://de.wikipedia.org/wiki/Niederschlesische_Heide) |
| Brandenburg | 37 % Wald, davon rund 70 % Kiefern; kein Bundesland hat mehr Alleen | Kiefernforst, Kiefernheide, Birkenwald | [Brandenburg](https://de.wikipedia.org/wiki/Brandenburg) · [Allee](https://de.wikipedia.org/wiki/Allee) |
| Lüneburger Heide | Heidekraut, Wacholder und Sandbirken, ringsum Kiefernforste | Kiefernheide, Kiefernforst, Eichenmischwald | [Lüneburger Heide](https://de.wikipedia.org/wiki/L%C3%BCneburger_Heide) |
| Altmark und Wendland | Auf Sand Kiefern, auf feuchteren Böden Eichen und Buchen; auch die Geest im Wendland trägt Kiefern | Kiefernforst, Eichenmischwald, Moorbirken | [Altmark](https://de.wikipedia.org/wiki/Altmark) · [Wendland](https://de.wikipedia.org/wiki/Wendland) |
| Moor und Geest | Große Moore; kennzeichnender Baum ist die Moor-Birke | Moorbirken, Kiefernforst, Eichenmischwald | [Emsland](https://de.wikipedia.org/wiki/Emsland) · [Moor-Birke](https://de.wikipedia.org/wiki/Moor-Birke) |
| Niederrhein | Kopfweiden prägen das Bild der Landschaft | Auwald, Eichenmischwald, Kiefernforst | [Kopfweide](https://de.wikipedia.org/wiki/Kopfweide) |
| Münsterland | Äcker, Wiesen, kleine Wälder und Wallhecken im Wechsel, die Münsterländer Parklandschaft | Eichenmischwald, Buchenhalle, Kiefernforst | [Münsterland](https://de.wikipedia.org/wiki/M%C3%BCnsterland) |
| Ruhrgebiet | Auf alten Hüttenflächen wächst Industriewald, vom Rohboden bis zum Vorwald; die Birke kommt als Erste | Birkenwald, Buchenhalle, Eichenmischwald | [Landschaftspark Duisburg-Nord](https://de.wikipedia.org/wiki/Landschaftspark_Duisburg-Nord) · [Hänge-Birke](https://de.wikipedia.org/wiki/H%C3%A4nge-Birke) |
| Bördelandschaft | Schwarzerde mit Weizen und Zuckerrüben; Pyramidenpappeln wachsen als Alleebäume am schnellsten | Eichenmischwald, Buchenhalle, Auwald | [Magdeburger Börde](https://de.wikipedia.org/wiki/Magdeburger_B%C3%B6rde) · [Allee](https://de.wikipedia.org/wiki/Allee) |
| Leipziger Tieflandsbucht | Im Auwald Eschen (40 %), Ahorne (15 %) und Eichen | Hartholzaue, Eichenmischwald, Kiefernforst | [Leipziger Auwald](https://de.wikipedia.org/wiki/Leipziger_Auwald) |
| Harz | Unten Buchen und Fichten, oben Fichten, viele nach dem Borkenkäfer tot; dazwischen kommen Ebereschen und Birken hoch | Buchenhalle, Bergfichtenwald, Totes Fichtenholz; ab 420 m Totes Fichtenholz, Bergfichtenwald, Kahlschlag | [Harz (Mittelgebirge)](https://de.wikipedia.org/wiki/Harz_%28Mittelgebirge%29) |
| Weserbergland | Im Solling Fichten, Buchen und 250 Jahre alte Eichenalleen, im Reinhardswald Buchen und alte Hute-Eichen | Buchenhalle, Fichtenforst, Eichenmischwald | [Solling](https://de.wikipedia.org/wiki/Solling) · [Reinhardswald](https://de.wikipedia.org/wiki/Reinhardswald) |
| Sauerland | Buchen und gepflanzte Fichten, von denen 2018 bis 2023 rund 14.000 ha abstarben; Europas größtes Anbaugebiet für Weihnachtsbäume (18.000 ha) | Fichtenforst, Buchenhalle, Kahlschlag | [Sauerland](https://de.wikipedia.org/wiki/Sauerland) |
| Siegerland und Wittgenstein | Hauberge: Niederwald aus Eichen und Birken | Hauberg, Fichtenforst, Buchenhalle | [Hauberg](https://de.wikipedia.org/wiki/Hauberg) |
| Bergisches Land | Von Natur aus Buchen und Eichen, große Flächen mit Fichten aufgeforstet | Buchenhalle, Eichenmischwald, Hauberg | [Bergisches Land](https://de.wikipedia.org/wiki/Bergisches_Land) |
| Wetterau | Auen und Äcker, nach Osten hin Buchenwälder, Hecken und Streuobst | Buchenhalle, Eichenmischwald, Auwald | [Wetterau](https://de.wikipedia.org/wiki/Wetterau) |
| Westerwald und Taunus | Teils bewaldete Kuppen und Hochflächen aus Basalt; im Taunus steht vorwiegend Wald | Buchenhalle, Eichenmischwald, Fichtenforst | [Westerwald](https://de.wikipedia.org/wiki/Westerwald) · [Taunus](https://de.wikipedia.org/wiki/Taunus) |
| Moseltal | Weinberge an sehr steilen Hängen; im Schiefergebirge Niederwald, die Lohhecken | Hauberg, Eichenmischwald, Fichtenforst | [Mosel](https://de.wikipedia.org/wiki/Mosel) · [Niederwald](https://de.wikipedia.org/wiki/Niederwald) |
| Mittelrhein und Rheinhessen | An den Hängen Reben, Eichen und Hainbuchen; in Rheinhessen Wein, Zuckerrüben und Obst | Eichenmischwald, Hauberg, Auwald | [Mittelrhein](https://de.wikipedia.org/wiki/Mittelrhein) · [Rheinhessen](https://de.wikipedia.org/wiki/Rheinhessen) |
| Deutsche Weinstraße | Reben, in den Gärten Feigen, Pinien, Zypressen und Palmen | Eichenmischwald, Kiefern auf Sandstein | [Deutsche Weinstraße](https://de.wikipedia.org/wiki/Deutsche_Weinstra%C3%9Fe) |
| Pfälzerwald | Buntsandstein mit Buchen, Eichen und Kiefern | Kiefern auf Sandstein, Buchenhalle, Kiefernforst | [Pfälzerwald](https://de.wikipedia.org/wiki/Pf%C3%A4lzerwald) |
| Eifel | Buchenwälder wie im Kermeter, weite Teile mit Fichten bepflanzt, dazu Wacholderheiden | Buchenhalle, Fichtenforst, Wacholderheide | [Nationalpark Eifel](https://de.wikipedia.org/wiki/Nationalpark_Eifel) · [Wacholderheide](https://de.wikipedia.org/wiki/Wacholderheide) |
| Hunsrück und Saarland | Buchenwald auf Quarzit, an steilen Hängen Eichen | Buchenhalle, Fichtenforst, Eichenmischwald | [Nationalpark Hunsrück-Hochwald](https://de.wikipedia.org/wiki/Nationalpark_Hunsr%C3%BCck-Hochwald) |
| Spessart und Odenwald | Eichen und Buchen | Buchenhalle, Eichenmischwald, Kiefernforst | [Spessart](https://de.wikipedia.org/wiki/Spessart) |
| Kaiserstuhl und Markgräflerland | Lössterrassen mit Reben und Obst | Auwald, Buchenhalle, Eichenmischwald | [Kaiserstuhl (Gebirge)](https://de.wikipedia.org/wiki/Kaiserstuhl_%28Gebirge%29) |
| Schwarzwald | Buchen und Tannen, aufgeforstet mit Fichten | Tannenwald, Bergfichtenwald, Buchenhalle | [Schwarzwald](https://de.wikipedia.org/wiki/Schwarzwald) |
| Oberrheinebene | Auf den sandigen Hardtebenen vor allem Kiefern | Kiefernforst, Auwald, Eichenmischwald | [Hardtwald (Karlsruhe)](https://de.wikipedia.org/wiki/Hardtwald_%28Karlsruhe%29) |
| Württembergisches Unterland | Die größten Streuobstbestände am Fuß der Alb, Obstbäume auch an den Straßen; im Schönbuch Laubwald, Fichten und Kiefern | Buchenhalle, Eichenmischwald, Mischwald | [Streuobstwiese](https://de.wikipedia.org/wiki/Streuobstwiese) · [Allee](https://de.wikipedia.org/wiki/Allee) · [Schönbuch](https://de.wikipedia.org/wiki/Sch%C3%B6nbuch) |
| Schwäbische Alb | Kalkbuchenwälder (39 % Buche) und Wacholderheiden | Buchenhalle, Wacholderheide, Fichtenforst | [Schwäbische Alb](https://de.wikipedia.org/wiki/Schw%C3%A4bische_Alb) |
| Bodensee | Rund 1.600 Obstbaubetriebe, 280.000 t Äpfel im Jahr | Buchenhalle, Mischwald, Auwald | [Bodensee](https://de.wikipedia.org/wiki/Bodensee) |
| Oberschwaben und Allgäu | Der Altdorfer Wald besteht hauptsächlich aus Fichten, Buchen sind selten; sonst Milchwirtschaft | Fichtenforst, Mischwald, Moorbirken | [Altdorfer Wald](https://de.wikipedia.org/wiki/Altdorfer_Wald) · [Oberschwaben](https://de.wikipedia.org/wiki/Oberschwaben) |
| Mainfranken | Weinbau an den Talhängen des Mains, im Steigerwald sehr alte Buchenwälder | Eichenmischwald, Buchenhalle, Kiefernforst | [Mainfranken](https://de.wikipedia.org/wiki/Mainfranken) · [Steigerwald](https://de.wikipedia.org/wiki/Steigerwald) |
| Rhön | Basaltkuppen und Buchenwald | Buchenhalle, Basaltblöcke, Fichtenforst | [Rhön](https://de.wikipedia.org/wiki/Rh%C3%B6n) |
| Vogelsberg | Das größte geschlossene Basaltmassiv Europas | Buchenhalle, Fichtenforst, Basaltblöcke | [Vogelsberg](https://de.wikipedia.org/wiki/Vogelsberg) |
| Nordhessen | Alte Buchenwälder am Edersee, UNESCO-Welterbe | Buchenhalle, Eichenmischwald, Fichtenforst | [Nationalpark Kellerwald-Edersee](https://de.wikipedia.org/wiki/Nationalpark_Kellerwald-Edersee) |
| Thüringer Becken und Hainich | Alte Buchenwälder im Hainich, UNESCO-Welterbe | Buchenhalle, Eichenmischwald, Kiefernforst | [Nationalpark Hainich](https://de.wikipedia.org/wiki/Nationalpark_Hainich) |
| Thüringer Wald und Fichtelgebirge | Fichtenwälder herrschen vor, nur an Steilhängen stehen noch Buchen | Bergfichtenwald, Fichtenforst, Totes Fichtenholz | [Naturpark Thüringer Wald](https://de.wikipedia.org/wiki/Naturpark_Th%C3%BCringer_Wald) · [Fichtelgebirge](https://de.wikipedia.org/wiki/Fichtelgebirge) |
| Erzgebirge und Vogtland | Fichten; die Vogelbeere gilt als Nationalbaum und steht oft an Straßen | Bergfichtenwald, Fichtenforst, Buchenhalle | [Vogelbeere](https://de.wikipedia.org/wiki/Vogelbeere) |
| Sächsisches Hügelland | Im Lösshügelland kaum Wald, dafür Getreide, Gemüse und Obst; geschlossen ist der Tharandter Wald | Mischwald, Eichenmischwald, Fichtenforst | [Mittelsächsisches Lösshügelland](https://de.wikipedia.org/wiki/Mittels%C3%A4chsisches_L%C3%B6ssh%C3%BCgelland) · [Tharandter Wald](https://de.wikipedia.org/wiki/Tharandter_Wald) |
| Nürnberger Reichswald | 62 % Kiefern, 19 % Fichten | Kiefernforst, Fichtenforst, Eichenmischwald | [Nürnberger Reichswald](https://de.wikipedia.org/wiki/N%C3%BCrnberger_Reichswald) |
| Fränkische Schweiz und Altmühltal | Felstürme aus Kalk und Dolomit zwischen Laub- und Nadelwald | Felsen im Kalk, Buchenhalle, Wacholderheide | [Fränkische Schweiz](https://de.wikipedia.org/wiki/Fr%C3%A4nkische_Schweiz) |
| Mittelfranken | Äcker, Wiesen und Wälder wechseln kleinräumig; Kiefern im Norden Bayerns | Kiefernforst, Eichenmischwald, Fichtenforst | [Mittelfränkisches Becken](https://de.wikipedia.org/wiki/Mittelfr%C3%A4nkisches_Becken) · [Waldkiefer](https://de.wikipedia.org/wiki/Waldkiefer) |
| Oberpfalz | In den tieferen Lagen vor allem Waldkiefern | Kiefernforst, Fichtenforst, Moorbirken | [Naturpark Oberpfälzer Wald](https://de.wikipedia.org/wiki/Naturpark_Oberpf%C3%A4lzer_Wald) |
| Bayerischer Wald | Bergmischwald, in den Hochlagen Fichten, viele nach dem Borkenkäfer tot | Bergfichtenwald, Tannenwald, Buchenhalle; ab 780 m Totes Fichtenholz, Bergfichtenwald, Tannenwald | [Nationalpark Bayerischer Wald](https://de.wikipedia.org/wiki/Nationalpark_Bayerischer_Wald) |
| Hallertau | Das größte zusammenhängende Hopfenanbaugebiet der Welt (2.400 km²) | Fichtenforst, Mischwald, Kiefernforst | [Hallertau](https://de.wikipedia.org/wiki/Hallertau) |
| Donau und Niederbayern | Im Gäuboden Löss mit Getreide, Mais und Zuckerrüben | Fichtenforst, Mischwald, Auwald | [Gäuboden](https://de.wikipedia.org/wiki/G%C3%A4uboden) |
| Alpenvorland | Wiesen und Wälder im Wechsel | Fichtenforst, Mischwald, Moorbirken | [Alpenvorland](https://de.wikipedia.org/wiki/Alpenvorland) |
| Alpen | Bergmischwald aus Buchen, Tannen und Fichten, höher oben Lärchen | Bergmischwald, Bergfichtenwald, Kahlschlag; ab 1250 m Lärchenwald, Bergfichtenwald | [Bergmischwald](https://de.wikipedia.org/wiki/Bergmischwald) · [Europäische Lärche](https://de.wikipedia.org/wiki/Europ%C3%A4ische_L%C3%A4rche) |
| Mitteldeutschland | Deutschlands Wald im Schnitt: 22 % Kiefern, 21 % Fichten, 17 % Buchen, 12 % Eichen | Mischwald, Buchenhalle, Kiefernforst | [Wald in Deutschland](https://de.wikipedia.org/wiki/Wald_in_Deutschland) |

## Nachbarn und der Rest der Welt

| Gegend | So ist es dort in echt | Wälder im Spiel | Quellen |
| --- | --- | --- | --- |
| Wiener Becken und Donauland | Im Wienerwald Buchen, Eichen und Hainbuchen, im Südosten fast zur Hälfte Nadelwald mit Schwarzkiefern | Schwarzkiefernwald, Eichenmischwald, Auwald | [Wienerwald](https://de.wikipedia.org/wiki/Wienerwald) · [Schwarzkiefer](https://de.wikipedia.org/wiki/Schwarzkiefer) |
| Steirisches Hügelland | 61 % Wald, dazwischen Wiesen, Obst- und Weingärten; bei Gleisdorf die Apfelstraße | Mischwald, Buchenhalle, Kiefernforst | [Steiermark](https://de.wikipedia.org/wiki/Steiermark) · [Steirische Apfelstraße](https://de.wikipedia.org/wiki/Steirische_Apfelstra%C3%9Fe) |
| Schweizer Mittelland | Buchen und Tannen, dazu gepflanzte Fichten; Äpfel vor allem im Thurgau | Buchenhalle, Mischwald, Fichtenforst | [Mittelland (Schweiz)](https://de.wikipedia.org/wiki/Mittelland_%28Schweiz%29) |
| Elsass | Im Hagenauer Forst lichte Kiefern und Eichen auf Sand, in den Vogesen Buchen mit Tannen | Eichenmischwald, Buchenhalle, Auwald | [Heiliger Forst](https://de.wikipedia.org/wiki/Heiliger_Forst) · [Vogesen](https://de.wikipedia.org/wiki/Vogesen) |
| Pariser Becken und Burgund | Im Wald von Fontainebleau 45 % Eichen, 40 % Kiefern, 10 % Buchen und Felsen aus Sandstein; Alleen an den Nationalstraßen | Eichenmischwald, Buchenhalle, Kiefern auf Sandstein | [Wald von Fontainebleau](https://de.wikipedia.org/wiki/Wald_von_Fontainebleau) · [Allee](https://de.wikipedia.org/wiki/Allee) |
| Landes de Gascogne | 90 % Seekiefern auf 10.000 km² | Seekiefernforst, Moorbirken | [Landes de Gascogne](https://de.wikipedia.org/wiki/Landes_de_Gascogne) |
| Provence und Languedoc | Oliven, Obst und Wein, dazwischen Macchie; am Canal du Midi standen 42.000 Platanen | Macchie mit Pinien, Pinienwald, Steineichen | [Provence](https://de.wikipedia.org/wiki/Provence) · [Macchie](https://de.wikipedia.org/wiki/Macchie) · [Canal du Midi](https://de.wikipedia.org/wiki/Canal_du_Midi) |
| Mittelmeerküste | Aleppo-Kiefern und Macchie an trockenen Küsten | Macchie mit Pinien, Pinienwald, Steineichen | [Aleppo-Kiefer](https://de.wikipedia.org/wiki/Aleppo-Kiefer) · [Macchie](https://de.wikipedia.org/wiki/Macchie) |
| Toskana und Latium | Pinien, Ölbäume und Reben; die Zypresse ist der Alleebaum der Toskana | Steineichen, Eichenmischwald, Pinienwald | [Toskana](https://de.wikipedia.org/wiki/Toskana) · [Mittelmeer-Zypresse](https://de.wikipedia.org/wiki/Mittelmeer-Zypresse) |
| Süditalien und Sizilien | Hartweizen, Wein, Oliven und Zitrusfrüchte, größere Wälder nur in den Bergen | Macchie mit Pinien, Steineichen, Pinienwald | [Sizilien](https://de.wikipedia.org/wiki/Sizilien) |
| Poebene | Zuckerrüben, Mais, Weizen und Reis; Italien hat 118.800 ha Pappelpflanzungen | Pappelpflanzung, Auwald | [Po-Ebene](https://de.wikipedia.org/wiki/Po-Ebene) · [Pappeln](https://de.wikipedia.org/wiki/Pappeln) |
| Apennin | Flaumeichen, Zerreichen und Edelkastanien, darüber Buchen, auf Kalk auch Schwarzkiefern | Buchenhalle, Eichenmischwald, Schwarzkiefernwald | [Apennin](https://de.wikipedia.org/wiki/Apennin) |
| Kastilische Hochebene | Dehesas: beweidete Haine aus Stein- und Korkeichen | Steineichenhain, Steineichen, Pinienwald | [Dehesa](https://de.wikipedia.org/wiki/Dehesa) · [Steineiche](https://de.wikipedia.org/wiki/Steineiche) |
| Atlantikküste Spaniens | Große Pflanzungen aus Eukalyptus und Nadelbäumen, an der Küste Seekiefern | Eukalyptuswald, Eichenmischwald, Seekiefernforst | [Galicien](https://de.wikipedia.org/wiki/Galicien) · [See-Kiefer](https://de.wikipedia.org/wiki/See-Kiefer) |
| Portugal | Getreidefelder mit Olivenhainen und Korkeichen, Eukalyptus, an der Südküste Kiefern | Steineichenhain, Eukalyptuswald, Pinienwald | [Portugal](https://de.wikipedia.org/wiki/Portugal) |
| Kanaren und Kapverden | Die Kanarische Kiefer ist der wichtigste Forstbaum, die Dattelpalme das Natursymbol der Inseln; Kap Verde ist sehr trocken | Trockenbusch, Kanarenkiefern | [Kanarische Kiefer](https://de.wikipedia.org/wiki/Kanarische_Kiefer) · [Kanarische Dattelpalme](https://de.wikipedia.org/wiki/Kanarische_Dattelpalme) · [Kap Verde](https://de.wikipedia.org/wiki/Kap_Verde) |
| Holländisches Polderland | Hinter Deichen trockengepumptes Land; Reihen von Kopfweiden prägen die Landschaft | Auwald, Eichenmischwald | [Polder](https://de.wikipedia.org/wiki/Polder) · [Knotwilg](https://nl.wikipedia.org/wiki/Knotwilg) |
| Veluwe und Twente | Kiefernwald und Heide | Kiefernforst, Kiefernheide, Buchenhalle | [Veluwe](https://de.wikipedia.org/wiki/Veluwe) |
| Flandern und Brabant | Im Sonienwald bei Brüssel alte Buchenhallen, daneben Eichen, Eschen und Ahorne | Buchenhalle, Eichenmischwald, Auwald | [Sonienwald](https://de.wikipedia.org/wiki/Sonienwald) |
| Ardennen | Zumeist Eichen und Buchen, dazu Erlen, Birken und Eschen | Eichenmischwald, Buchenhalle, Fichtenforst | [Ardennen](https://de.wikipedia.org/wiki/Ardennen) |
| Dänemark | Größtenteils Laubwald, vor allem Buchen und Eichen | Buchenhalle, Eichenmischwald, Fichtenforst | [Dänemark](https://de.wikipedia.org/wiki/D%C3%A4nemark) |
| Südschweden | Weite Nadelwälder, nach Norden mehr Birken; reine Laubwälder nur ganz im Süden | Nordischer Wald, Birkenwald, Bergfichtenwald | [Schweden](https://de.wikipedia.org/wiki/Schweden) |
| Norwegen | Fichtenwald, wo es feucht ist, Kiefernwald, wo es trocken ist | Nordischer Wald, Bergfichtenwald, Birken am Fjell; ab 700 m Birken am Fjell | [Norwegen](https://de.wikipedia.org/wiki/Norwegen) |
| Finnland | 86 % Wald: 50 % Kiefern, 30 % Fichten, 16,5 % Birken | Kiefernforst, Nordischer Wald, Birkenwald | [Finnland](https://de.wikipedia.org/wiki/Finnland) |
| Lappland | Fichten auf frischen, Kiefern auf trockenen Böden, dazwischen Birken; ganz im Norden bleiben nur gedrungene Birken | Lappland, Birken am Fjell, Moorbirken | [Lappland](https://de.wikipedia.org/wiki/Lappland) · [Finnland](https://de.wikipedia.org/wiki/Finnland) |
| Polnisches Tiefland | Im Kampinos-Wald bei Warschau Kiefern auf Dünen, Erlen in den Sümpfen | Kiefernforst, Birkenwald, Eichenmischwald | [Nationalpark Kampinos](https://de.wikipedia.org/wiki/Nationalpark_Kampinos) |
| Schlesien und Kleinpolen | Im Tiefland Kiefernheide, in den Beskiden Fichten, darunter Mischwald mit Tannen und Buchen | Kiefernforst, Mischwald, Buchenhalle | [Niederschlesische Heide](https://de.wikipedia.org/wiki/Niederschlesische_Heide) · [Schlesische Beskiden](https://de.wikipedia.org/wiki/Schlesische_Beskiden) |
| Litauen | Im Dzūkija-Nationalpark Kiefern, dazu Birken, Fichten und Erlen | Kiefernforst, Birkenwald, Nordischer Wald | [Dzūkija National Park](https://en.wikipedia.org/wiki/Dz%C5%ABkija_National_Park) |
| Böhmen | Im Böhmerwald herrschen Fichten vor; das Böhmische Mittelgebirge ist für sein Obst bekannt | Fichtenforst, Kiefernforst, Buchenhalle | [Biosphärenreservat Šumava](https://de.wikipedia.org/wiki/Biosph%C3%A4renreservat_%C5%A0umava) · [Böhmisches Mittelgebirge](https://de.wikipedia.org/wiki/B%C3%B6hmisches_Mittelgebirge) |
| Slawonien | Auen- und Eichenwälder; die slawonische Eiche geht in alle Welt | Eichenmischwald, Auwald | [Slawonien](https://de.wikipedia.org/wiki/Slawonien) |
| Kroatisches Bergland | 85 % Laubwald, 15 % Nadelwald; im Gorski kotar Buchen und Tannen auf Kalk | Buchenhalle, Eichenmischwald, Tannenwald | [Kroatien](https://de.wikipedia.org/wiki/Kroatien) · [Gorski kotar](https://de.wikipedia.org/wiki/Gorski_kotar) |
| England | Buchenwälder in den Chilterns, uralte Eichen im Sherwood Forest, 390.000 km Hecken | Eichenmischwald, Buchenhalle | [Chiltern Hills](https://de.wikipedia.org/wiki/Chiltern_Hills) · [Sherwood Forest](https://de.wikipedia.org/wiki/Sherwood_Forest) · [Hedge](https://en.wikipedia.org/wiki/Hedge) |
| Schottland | Im Caledonian Forest Kiefern, Birken, Ebereschen, Espen und Wacholder | Kaledonischer Kiefernwald, Fichtenforst, Birken am Fjell | [Caledonian Forest](https://en.wikipedia.org/wiki/Caledonian_Forest) |
| Irland | Bei Killarney einer der ältesten Eichenwälder der Insel; Felder zwischen jahrhundertealten Hecken | Eichenmischwald, Fichtenforst, Auwald | [Killarney-Nationalpark](https://de.wikipedia.org/wiki/Killarney-Nationalpark) · [Hedge](https://en.wikipedia.org/wiki/Hedge) |
| Malta | Fast ohne Wald und große Bäume: Johannisbrot, Ölbäume, Sträucher | Trockenbusch, Pinienwald | [Malta](https://de.wikipedia.org/wiki/Malta) |
| Florida | Sumpf-Kiefern bis in die Mitte Floridas, Königspalmen in den Everglades | Sumpfkiefern, Palmenhain | [Sumpf-Kiefer](https://de.wikipedia.org/wiki/Sumpf-Kiefer) · [Königspalme](https://de.wikipedia.org/wiki/K%C3%B6nigspalme) |
| Südstaaten | Eichen und Hickorys, zur Küste hin Sumpf-Kiefern; die Virginia-Eiche steht für den alten Süden | Sumpfkiefern, Eichenmischwald | [Southeastern mixed forests](https://en.wikipedia.org/wiki/Southeastern_mixed_forests) · [Sumpf-Kiefer](https://de.wikipedia.org/wiki/Sumpf-Kiefer) · [Quercus virginiana](https://en.wikipedia.org/wiki/Quercus_virginiana) |
| Texas Hill Country | Wacholder (Ashe juniper) und Lebenseichen auf Kalkhügeln | Steineichen, Wacholderheide | [Texas Hill Country](https://en.wikipedia.org/wiki/Texas_Hill_Country) |
| Prärie | Für Wald zu trocken; Pappeln (Cottonwood) an den Flüssen | Auwald, Eichenmischwald | [Great Plains](https://de.wikipedia.org/wiki/Great_Plains) · [Populus deltoides](https://en.wikipedia.org/wiki/Populus_deltoides) |
| Appalachen und Neuengland | Vermont ist zu 77 % von Laubwald bedeckt, vor allem von Ahorn | Ahornwald, Buchenhalle, Nordischer Wald | [Vermont](https://de.wikipedia.org/wiki/Vermont) · [New England–Acadian forests](https://en.wikipedia.org/wiki/New_England%E2%80%93Acadian_forests) |
| Große Seen | Zucker- und Rot-Ahorn, Buchen, Birken und Espen, dazu Kiefern und Fichten | Ahornwald, Birkenwald, Nordischer Wald | [Western Great Lakes forests](https://en.wikipedia.org/wiki/Western_Great_Lakes_forests) |
| Rocky Mountains | Gelb-Kiefern und Zitterpappeln, die in Utah riesige Klone bilden | Gelbkiefernwald, Bergfichtenwald, Espenwald | [Gelb-Kiefer](https://de.wikipedia.org/wiki/Gelb-Kiefer) · [Amerikanische Zitterpappel](https://de.wikipedia.org/wiki/Amerikanische_Zitterpappel) |
| Wüsten des Südwestens | Saguaro-Kakteen in der Sonora-Wüste | Kakteenwüste, Trockenbusch | [Sonora-Wüste](https://de.wikipedia.org/wiki/Sonora-W%C3%BCste) |
| Großes Becken | Beifußsteppe (sagebrush, 38,7 %) mit Wacholder und kleinen Kiefern | Trockenbusch, Wacholderheide | [Great Basin Desert](https://en.wikipedia.org/wiki/Great_Basin_Desert) |
| Kalifornien | Kalifornische Steineichen; gepflanzt wird am häufigsten die Washingtonpalme | Steineichen, Trockenbusch, Gelbkiefernwald | [Kalifornische Steineiche](https://de.wikipedia.org/wiki/Kalifornische_Steineiche) · [Washingtonia robusta](https://en.wikipedia.org/wiki/Washingtonia_robusta) |
| Pazifischer Nordwesten | Gemäßigter Regenwald aus Douglasien, Rotzedern, Sitka-Fichten und Hemlocktannen, darunter Farne | Regenwald, Ahornwald, Kahlschlag | [Pacific temperate rainforests](https://en.wikipedia.org/wiki/Pacific_temperate_rainforests) |
| Nordmexiko | Dornbusch mit Mesquite, dazwischen Haine aus Lebenseichen | Trockenbusch, Kakteenwüste, Steineichen | [Tamaulipan mezquital](https://en.wikipedia.org/wiki/Tamaulipan_mezquital) |
| Karibik | Die Königspalme ist hier zu Hause | Palmenhain | [Königspalme](https://de.wikipedia.org/wiki/K%C3%B6nigspalme) |
| Jordanien | Kleine Wälder aus Kiefern, Zypressen, Eichen und Akazien | Trockenbusch, Macchie mit Pinien | [Jordanien](https://de.wikipedia.org/wiki/Jordanien) |
| Armenien | Aprikosen, Feigen und Granatäpfel; die Aprikose gehört zu den Symbolen des Landes | Steineichen, Eichenmischwald | [Armenien](https://de.wikipedia.org/wiki/Armenien) |
| Kap der Guten Hoffnung | Fynbos aus niedrigen Hartlaubsträuchern; die Pinien brachten der Sage nach die Hugenotten mit | Trockenbusch, Pinienwald | [Fynbos](https://de.wikipedia.org/wiki/Fynbos) · [Pinus pinea](https://en.wikipedia.org/wiki/Pinus_pinea) |
| Japan | Sicheltannen stehen auf 12 % des ganzen Landes | Sicheltannenforst, Ahornwald | [Sicheltanne](https://de.wikipedia.org/wiki/Sicheltanne) |

## Alleen

Je Gegend steht im Code, welcher Baum an ihren Alleen wächst und welcher Anteil der Landstraßen eine ist.

- Linden im Nordosten: Brandenburg ist das alleenreichste Bundesland, Mecklenburg-Vorpommern hat rund
  4.000 km ([Allee](https://de.wikipedia.org/wiki/Allee)).
- Obstbäume in Württemberg und überall, wo gemostet wurde (ebenda). Im Solling 250 Jahre alte Eichenalleen
  ([Solling](https://de.wikipedia.org/wiki/Solling)).
- Vogelbeeren im Erzgebirge und in anderen Mittelgebirgen ([Vogelbeere](https://de.wikipedia.org/wiki/Vogelbeere)).
- Platanen in Frankreich ([Platanen](https://de.wikipedia.org/wiki/Platanen), [Canal du Midi](https://de.wikipedia.org/wiki/Canal_du_Midi)),
  Zypressen in der Toskana ([Mittelmeer-Zypresse](https://de.wikipedia.org/wiki/Mittelmeer-Zypresse)), Washingtonpalmen in
  Südkalifornien, Königspalmen in der Karibik.

## Hecken

- Schleswig-Holstein, Münsterland: Wallhecken ([Knick](https://de.wikipedia.org/wiki/Knick_%28Wallhecke%29)).
- England und Irland: Allein England hat 390.000 km Hecken, viele sind über 700 Jahre alt
  ([Hedge](https://en.wikipedia.org/wiki/Hedge)).
- Wetterau: Hecken zwischen den Äckern ([Wetterau](https://de.wikipedia.org/wiki/Wetterau)).
- In Börden, Marschen, Hochebenen und Wüsten stehen kaum welche.

## Was auf den Äckern wächst

Seit dem zweiten Teil hat jede Gegend auch ihre eigenen Felder, und sie stehen wirklich da: Korn hüfthoch, Mais über Kopf,
Hopfen am sieben Meter hohen Draht. Bis dahin lagen überall dieselben acht Farbflächen im Gras.

- `src/world/xxl/flur.js`: 30 Arten von Feldern und ihre Anteile je Gegend, `src/world/kit/flursachen.js`: die Pflanzen am
  Feldrand, `src/world/xxl/feldbau.js` und `fieldtex.js`: die Flächen mit ihren Mustern.
- In Deutschland folgen die Anteile den Anbauflächen des Bundeslands, die das Statistische Bundesamt für 2022 nennt (`LAND`
  in `flur.js`, Fachserie 3 Reihe 3.1.2).
- Dazu kommt, wofür eine Gegend bekannt ist. **Dieser Anteil ist größer als in echt**, damit man im Vorbeifahren sieht, wo man
  ist: Von den Feldern an der Straße trägt in der Hallertau die Hälfte Hopfen und in Dithmarschen fast ein Drittel Kohl.
- Außerhalb Deutschlands sind die Anteile nach den Quellen geschätzt.
- Es ist immer Hochsommer, aber alles steht so, wie man es kennt: Der Raps blüht, obwohl er das im Mai tut, und auf dem Spargel
  liegt die Folie. Ein Sechstel der Kornfelder ist schon abgeerntet, auf den Stoppeln liegen Ballen.

Die Spalte „Auf den Feldern im Spiel“ nennt die drei häufigsten Früchte, `tools/flur-test.mjs` vergleicht sie mit dem Code.

### Deutschland

| Gegend | Auf den Feldern im Spiel | So ist es dort in echt | Quellen |
| --- | --- | --- | --- |
| Nordseemarsch | Kohl, Mais, Weizen | Einer der größten deutschen Kohlerzeuger; der Anbau begann Ende des 19. Jahrhunderts | [Dithmarschen](https://de.wikipedia.org/wiki/Dithmarschen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Altes Land | Obst, Mais, Weizen | Das größte geschlossene Obstanbaugebiet Nordeuropas | [Altes Land](https://de.wikipedia.org/wiki/Altes_Land) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Holsteinische Knicks | Mais, Weizen, Raps | Wie in ganz Schleswig-Holstein: Mais und Weizen vor Gerste und Raps | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Ostseeküste und Rügen | Weizen, Raps, Mais | Wie in ganz Mecklenburg-Vorpommern: Auf mehr als jedem fünften Feld steht Raps, so viel wie in keinem anderen Bundesland | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mecklenburgische Seenplatte | Weizen, Raps, Mais | Wie in ganz Mecklenburg-Vorpommern: viel Weizen und Raps | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Spreewald | Gemüse, Mais, Weizen | Rund 500 Hektar Gurken für die Spreewälder Gurken | [Spreewald](https://de.wikipedia.org/wiki/Spreewald) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Oberlausitz | Weizen, Raps, Mais | Wie in ganz Sachsen: Weizen, Gerste, Raps und Mais | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Brandenburg | Mais, Weizen, Roggen | Auf fast jedem fünften Feld Roggen; um Beelitz das größte Spargelgebiet des Landes | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Beelitz](https://de.wikipedia.org/wiki/Beelitz) |
| Lüneburger Heide | Kartoffeln, Weizen, Mais | Um Uelzen vor allem Kartoffeln, dazu Getreide und Zuckerrüben; auf dem Sand Roggen und Spargel | [Landkreis Uelzen](https://de.wikipedia.org/wiki/Landkreis_Uelzen) · [Roggen](https://de.wikipedia.org/wiki/Roggen) · [Gemüsespargel](https://de.wikipedia.org/wiki/Gem%C3%BCsespargel) |
| Altmark und Wendland | Weizen, Mais, Raps | Äcker, Wiesen und Forste zu je einem Drittel; Roggen ist das Getreide der Sandböden | [Altmark](https://de.wikipedia.org/wiki/Altmark) · [Roggen](https://de.wikipedia.org/wiki/Roggen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Moor und Geest | Mais, Weizen, Roggen | Im Oldenburger Münsterland über 4.500 Hektar Obst und Gemüse, und die Niedersächsische Spargelstraße | [Oldenburger Münsterland](https://de.wikipedia.org/wiki/Oldenburger_M%C3%BCnsterland) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Niederrhein | Mais, Weizen, Gerste | Gemüse um Straelen, Spargel auf den Sandböden von Walbeck | [Straelen](https://de.wikipedia.org/wiki/Straelen) · [Walbeck (Geldern)](https://de.wikipedia.org/wiki/Walbeck_%28Geldern%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Münsterland | Mais, Weizen, Gerste | Wie in ganz Nordrhein-Westfalen, dazu Spargel um Füchtorf | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Gemüsespargel](https://de.wikipedia.org/wiki/Gem%C3%BCsespargel) |
| Ruhrgebiet | Mais, Weizen, Gerste | Wie in ganz Nordrhein-Westfalen: Weizen, Mais und Gerste | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bördelandschaft | Weizen, Zuckerrüben, Raps | Auf dem Löss vor allem Weizen und Zuckerrüben, kaum ein Baum | [Magdeburger Börde](https://de.wikipedia.org/wiki/Magdeburger_B%C3%B6rde) · [Hildesheimer Börde](https://de.wikipedia.org/wiki/Hildesheimer_B%C3%B6rde) · [Soester Börde](https://de.wikipedia.org/wiki/Soester_B%C3%B6rde) |
| Leipziger Tieflandsbucht | Weizen, Raps, Mais | Lössboden, wie ihn Weizen und Zuckerrüben brauchen | [Leipziger Tieflandsbucht](https://de.wikipedia.org/wiki/Leipziger_Tieflandsbucht) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Harz | Weizen, Mais, Raps | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Weserbergland | Mais, Weizen, Gerste | Mehr Wald und weniger Äcker als sonst in Niedersachsen; Hafer ist ein Getreide der Mittelgebirge | [Landkreis Holzminden](https://de.wikipedia.org/wiki/Landkreis_Holzminden) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Sauerland | Mais, Weizen, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Siegerland und Wittgenstein | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bergisches Land | Mais, Weizen, Gerste | Viele eigene Obstsorten; nach Osten hin wird das Wetter für Äcker ungünstig | [Bergisches Land](https://de.wikipedia.org/wiki/Bergisches_Land) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Wetterau | Weizen, Gerste, Mais | Äcker auf fruchtbarem Löss, nach Osten hin Streuobst | [Wetterau](https://de.wikipedia.org/wiki/Wetterau) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Westerwald und Taunus | Weizen, Gerste, Mais | Kriftel nennt sich „Obstgarten des Vordertaunus“: Äpfel, Kirschen und Erdbeeren neben dem Getreide | [Kriftel](https://de.wikipedia.org/wiki/Kriftel) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Moseltal | Wein, Weizen, Gerste | Das größte Weingebiet der Welt in Steillagen | [Mosel (Weinanbaugebiet)](https://de.wikipedia.org/wiki/Mosel_%28Weinanbaugebiet%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mittelrhein und Rheinhessen | Wein, Weizen, Gerste | Rheinhessen ist das Land der Reben und Rüben, dazu Äpfel, Spargel, Sonnenblumen und Getreide | [Rheinhessen](https://de.wikipedia.org/wiki/Rheinhessen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Deutsche Weinstraße | Wein, Gemüse, Weizen | Reben an der Haardt, in der Ebene davor Obst und Gemüse | [Deutsche Weinstraße](https://de.wikipedia.org/wiki/Deutsche_Weinstra%C3%9Fe) · [Vorderpfalz](https://de.wikipedia.org/wiki/Vorderpfalz) |
| Pfälzerwald | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Eifel | Weizen, Gerste, Mais | Äcker nur in den tieferen Teilen, etwa in der Südeifel und im Maifeld | [Eifel](https://de.wikipedia.org/wiki/Eifel) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Hunsrück und Saarland | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Spessart und Odenwald | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Kaiserstuhl und Markgräflerland | Wein, Obst, Weizen | Reben auf Lössterrassen; in Tälern wie dem Eggenertal überwiegend Obst | [Kaiserstuhl (Gebirge)](https://de.wikipedia.org/wiki/Kaiserstuhl_%28Gebirge%29) · [Markgräflerland](https://de.wikipedia.org/wiki/Markgr%C3%A4flerland) |
| Schwarzwald | Weizen, Mais, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Oberrheinebene | Mais, Weizen, Spargel | Spargel, Obst, Gemüse und Tabak; Mais war in Baden schon im 19. Jahrhundert verbreiteter als sonst in Deutschland | [Oberrheinische Tiefebene](https://de.wikipedia.org/wiki/Oberrheinische_Tiefebene) · [Mais](https://de.wikipedia.org/wiki/Mais) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Württembergisches Unterland | Weizen, Mais, Wein | Der Kraichgau zählt zu den Kornkammern Süddeutschlands, dazu Wein, Obst und Zuckerrüben | [Kraichgau](https://de.wikipedia.org/wiki/Kraichgau) · [Württemberg (Weinanbaugebiet)](https://de.wikipedia.org/wiki/W%C3%BCrttemberg_%28Weinanbaugebiet%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Schwäbische Alb | Weizen, Mais, Gerste | Hauptsächlich Sommergerste, Winterweizen und Wintergerste, dazu wieder Dinkel und Linsen | [Schwäbische Alb](https://de.wikipedia.org/wiki/Schw%C3%A4bische_Alb) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bodensee | Obst, Hopfen, Wein | Um Tettnang bedeutender Anbau von Obst und Hopfen | [Tettnang](https://de.wikipedia.org/wiki/Tettnang) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Oberschwaben und Allgäu | Weizen, Mais, Gerste | Im Schussenbecken Hopfengärten und Obst, sonst Milchwirtschaft und Getreide | [Oberschwaben](https://de.wikipedia.org/wiki/Oberschwaben) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mainfranken | Wein, Weizen, Gerste | Wein am Main, auf dem Löss Zuckerrüben, Weizen, Braugerste und Raps | [Mainfranken](https://de.wikipedia.org/wiki/Mainfranken) · [Ochsenfurter Gau](https://de.wikipedia.org/wiki/Ochsenfurter_Gau) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Rhön | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Vogelsberg | Weizen, Gerste, Mais | Außen mischen sich Wiesen und Äcker unter den Wald | [Vogelsberg](https://de.wikipedia.org/wiki/Vogelsberg) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Nordhessen | Weizen, Gerste, Mais | Witzenhausen gilt als das größte geschlossene Kirschengebiet Europas | [Witzenhausen](https://de.wikipedia.org/wiki/Witzenhausen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Thüringer Becken und Hainich | Weizen, Raps, Gerste | Fruchtbare Äcker; an der Fahner Höhe seit dem 19. Jahrhundert viel Obst | [Thüringer Becken](https://de.wikipedia.org/wiki/Th%C3%BCringer_Becken) · [Fahner Höhe](https://de.wikipedia.org/wiki/Fahner_H%C3%B6he) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Thüringer Wald und Fichtelgebirge | Weizen, Raps, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Erzgebirge und Vogtland | Weizen, Raps, Mais | Im Vogtland wuchsen schon Kartoffeln, bevor Friedrich II. sie 1746 befahl | [Vogtland](https://de.wikipedia.org/wiki/Vogtland) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Sächsisches Hügelland | Weizen, Raps, Mais | Die Lommatzscher Pflege gilt als Kornkammer Sachsens; zwischen Grimma, Döbeln und Oschatz stehen 1.300 Hektar Obst | [Lommatzscher Pflege](https://de.wikipedia.org/wiki/Lommatzscher_Pflege) · [Dürrweitzschen (Grimma)](https://de.wikipedia.org/wiki/D%C3%BCrrweitzschen_%28Grimma%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Nürnberger Reichswald | Gemüse, Mais, Weizen | Das Knoblauchsland zwischen Nürnberg, Fürth und Erlangen ist eines der größten Gemüsegebiete Deutschlands | [Knoblauchsland](https://de.wikipedia.org/wiki/Knoblauchsland) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Fränkische Schweiz und Altmühltal | Mais, Weizen, Gerste | Das größte zusammenhängende Süßkirschengebiet Deutschlands | [Süßkirsche](https://de.wikipedia.org/wiki/S%C3%BC%C3%9Fkirsche) · [Fränkische Schweiz](https://de.wikipedia.org/wiki/Fr%C3%A4nkische_Schweiz) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mittelfranken | Mais, Weizen, Gerste | Wie in ganz Bayern; um Spalt wächst seit mindestens 1341 Hopfen | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Spalt](https://de.wikipedia.org/wiki/Spalt) |
| Oberpfalz | Mais, Weizen, Gerste | Der Amberger Pfarrer Johann Heinrich Werner machte die Kartoffel hier zum Volksnahrungsmittel | [Johann Heinrich Werner](https://de.wikipedia.org/wiki/Johann_Heinrich_Werner) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bayerischer Wald | Mais, Weizen, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Hallertau | Hopfen, Mais, Weizen | Das größte zusammenhängende Hopfenanbaugebiet der Welt | [Hallertau](https://de.wikipedia.org/wiki/Hallertau) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Donau und Niederbayern | Weizen, Mais, Gerste | Im Gäuboden auf großen Feldern Weizen und Zuckerrüben, dazu Mais, Kartoffeln und Feldgemüse | [Gäuboden](https://de.wikipedia.org/wiki/G%C3%A4uboden) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Alpenvorland | Mais, Weizen, Gerste | Wie in ganz Bayern; Hafer steht auch im Alpenvorland | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) |
| Alpen | Mais, Weizen, Gerste | Kaum Äcker; Hafer wächst bis in 1.700 Metern Höhe | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mitteldeutschland | Weizen, Raps, Gerste | Wie in ganz Thüringen: Weizen, Gerste und Raps | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |

### Nachbarn und der Rest der Welt

| Gegend | Auf den Feldern im Spiel | So ist es dort in echt | Quellen |
| --- | --- | --- | --- |
| Wiener Becken und Donauland | Wein, Weizen, Mais | Im Weinviertel Österreichs größtes Weinbaugebiet, im Marchfeld Getreide und Gemüse, im Waldviertel Graumohn | [Weinviertel](https://de.wikipedia.org/wiki/Weinviertel) · [Marchfeld](https://de.wikipedia.org/wiki/Marchfeld) · [Waldviertel](https://de.wikipedia.org/wiki/Waldviertel) |
| Steirisches Hügelland | Mais, Kürbisse, Obst | Im Süden Ölkürbisse, um Gleisdorf die Steirische Apfelstraße, dazu Wein | [Steirisches Kürbiskernöl](https://de.wikipedia.org/wiki/Steirisches_K%C3%BCrbiskern%C3%B6l) · [Steirische Apfelstraße](https://de.wikipedia.org/wiki/Steirische_Apfelstra%C3%9Fe) · [Steiermark](https://de.wikipedia.org/wiki/Steiermark) |
| Schweizer Mittelland | Weizen, Mais, Obst | Weizen, Gerste, Hafer, Roggen, Kartoffeln, Mais, Rüben und Raps; im Thurgau Obst für den Most | [Agriculture in Switzerland](https://en.wikipedia.org/wiki/Agriculture_in_Switzerland) · [Kanton Thurgau](https://de.wikipedia.org/wiki/Kanton_Thurgau) |
| Elsass | Wein, Kohl, Weizen | Wein vor den Vogesen, Hopfen, und eines der größten Weißkohlgebiete Europas | [Elsass](https://de.wikipedia.org/wiki/Elsass) · [Krautergersheim](https://de.wikipedia.org/wiki/Krautergersheim) |
| Pariser Becken und Burgund | Weizen, Raps, Gerste | Getreide, Zuckerrüben und Raps, Wein in Burgund, dazu drei Viertel des Flachses der EU (2006) | [Agriculture in France](https://en.wikipedia.org/wiki/Agriculture_in_France) · [Gemeiner Lein](https://de.wikipedia.org/wiki/Gemeiner_Lein) · [Burgund](https://de.wikipedia.org/wiki/Burgund) |
| Landes de Gascogne | Mais, Wein | Neben dem Kiefernwald großflächig Mais, im Norden die Weinberge von Bordeaux | [Nouvelle-Aquitaine](https://en.wikipedia.org/wiki/Nouvelle-Aquitaine) · [Chalosse](https://de.wikipedia.org/wiki/Chalosse) |
| Provence und Languedoc | Wein, Lavendel, Oliven | Lavendel ist die Pflanze der Hochprovence; in der Camargue Reis und Wein | [Echter Lavendel](https://de.wikipedia.org/wiki/Echter_Lavendel) · [Camargue](https://de.wikipedia.org/wiki/Camargue) |
| Mittelmeerküste | Zitrusfrüchte, Oliven, Wein | Um Valencia reifen 60 % der spanischen Zitrusfrüchte, dort und im Delta des Ebro wächst Reis | [Agriculture in Spain](https://en.wikipedia.org/wiki/Agriculture_in_Spain) · [Reis](https://de.wikipedia.org/wiki/Reis) |
| Toskana und Latium | Wein, Oliven, Weizen | Reben und Oliven auf den Hügeln, im Hinterland Getreide, in den trockengelegten Sümpfen Sonnenblumen | [Toskana](https://de.wikipedia.org/wiki/Toskana) · [Tuscany](https://en.wikipedia.org/wiki/Tuscany) |
| Süditalien und Sizilien | Oliven, Weizen, Wein | Der Süden Italiens lebt von Weizen und Zitrusfrüchten, Apulien von seinen Oliven | [Agriculture in Italy](https://en.wikipedia.org/wiki/Agriculture_in_Italy) · [Apulien](https://de.wikipedia.org/wiki/Apulien) |
| Poebene | Mais, Reis, Weizen | Der Norden Italiens baut vor allem Mais, Reis, Zuckerrüben und Soja an | [Agriculture in Italy](https://en.wikipedia.org/wiki/Agriculture_in_Italy) · [Reis](https://de.wikipedia.org/wiki/Reis) |
| Apennin | Weizen, Oliven, Wein | Umbrien ist für Olivenöl und Wein bekannt; auf fast einem Drittel der Felder Italiens steht Getreide | [Umbria](https://en.wikipedia.org/wiki/Umbria) · [Agriculture in Italy](https://en.wikipedia.org/wiki/Agriculture_in_Italy) |
| Kastilische Hochebene | Gerste, Wein, Weizen | Gerste, Weizen, Oliven und Wein; La Mancha ist mit 190.000 Hektar das größte Weingebiet Spaniens | [Agriculture in Spain](https://en.wikipedia.org/wiki/Agriculture_in_Spain) · [Kastilien-La Mancha](https://de.wikipedia.org/wiki/Kastilien-La_Mancha) |
| Atlantikküste Spaniens | Mais, Klee, Wein | Für den Mais stehen überall Speicher auf Stelzen, die Hórreos; sonst Weiden für Milchkühe | [Hórreo](https://de.wikipedia.org/wiki/H%C3%B3rreo) · [Galicien](https://de.wikipedia.org/wiki/Galicien) · [Asturien](https://de.wikipedia.org/wiki/Asturien) |
| Portugal | Oliven, Wein, Weizen | Im Alentejo Wein, Oliven und Korkeichen, im Land auch Weizen und Mais | [Alentejo](https://de.wikipedia.org/wiki/Alentejo) · [Agriculture in Portugal](https://en.wikipedia.org/wiki/Agriculture_in_Portugal) |
| Kanaren und Kapverden | Gemüse, Wein, Kartoffeln | Bananen, Tomaten, Gurken, Kartoffeln und Wein | [Kanarische Inseln](https://de.wikipedia.org/wiki/Kanarische_Inseln) |
| Holländisches Polderland | Tulpen, Kartoffeln, Weizen | Um Lisse Tulpen auf sandigem Boden, sonst Getreide, Gemüse und Früchte | [Keukenhof](https://de.wikipedia.org/wiki/Keukenhof) · [Niederlande](https://de.wikipedia.org/wiki/Niederlande) |
| Veluwe und Twente | Klee, Mais, Kartoffeln | Äcker und Weiden nur am Rand von Wald und Heide | [Veluwe](https://de.wikipedia.org/wiki/Veluwe) · [Niederlande](https://de.wikipedia.org/wiki/Niederlande) |
| Flandern und Brabant | Mais, Weizen, Kartoffeln | Im Haspengau Weizen, Mais und Zuckerrüben, in Belgien dazu Kartoffeln und 16.000 Hektar Flachs | [Hespengau](https://de.wikipedia.org/wiki/Hespengau) · [Belgien](https://de.wikipedia.org/wiki/Belgien) · [Gemeiner Lein](https://de.wikipedia.org/wiki/Gemeiner_Lein) |
| Ardennen | Mais, Klee, Gerste | Ackerbau und Viehzucht zwischen Hecken | [Ardennen](https://de.wikipedia.org/wiki/Ardennen) |
| Dänemark | Gerste, Weizen, Klee | Auf 60 % der Fläche Gerste, Hafer, Weizen und Roggen, sonst Futterpflanzen und Flachs | [Dänemark](https://de.wikipedia.org/wiki/D%C3%A4nemark) |
| Südschweden | Weizen, Gerste, Raps | Im Süden Weizen, Raps und Zuckerrüben, weiter nördlich Gerste und Hafer | [Agriculture in Sweden](https://en.wikipedia.org/wiki/Agriculture_in_Sweden) · [Schonen](https://de.wikipedia.org/wiki/Schonen) |
| Norwegen | Gerste, Klee, Hafer | Fast nur Hafer, Roggen und Gerste, sonst Weiden | [Agriculture in Norway](https://en.wikipedia.org/wiki/Agriculture_in_Norway) |
| Finnland | Gerste, Hafer, Klee | Gerste vor Hafer, Kartoffeln und Weizen; um Suonenjoki Erdbeeren | [Agriculture in Finland](https://en.wikipedia.org/wiki/Agriculture_in_Finland) · [Suonenjoki](https://de.wikipedia.org/wiki/Suonenjoki) |
| Lappland | Klee, Gerste, Kartoffeln | Nirgends auf der Welt wächst Getreide weiter nördlich; je weiter im Norden, desto mehr Vieh | [Agriculture in Finland](https://en.wikipedia.org/wiki/Agriculture_in_Finland) |
| Polnisches Tiefland | Roggen, Obst, Weizen | Polen ist der zweitgrößte Roggen- und der drittgrößte Apfelerzeuger der Welt, dazu Weizen, Kartoffeln und Mais | [Agriculture in Poland](https://en.wikipedia.org/wiki/Agriculture_in_Poland) |
| Schlesien und Kleinpolen | Weizen, Raps, Mais | Weizen, Roggen, Gerste, Hafer, Mais, Kartoffeln, Raps und Zuckerrüben | [Silesia](https://en.wikipedia.org/wiki/Silesia) · [Agriculture in Poland](https://en.wikipedia.org/wiki/Agriculture_in_Poland) |
| Litauen | Weizen, Klee, Raps | Weizen vor Zuckerrüben, Gerste, Raps und Kartoffeln | [Agriculture in Lithuania](https://en.wikipedia.org/wiki/Agriculture_in_Lithuania) |
| Böhmen | Weizen, Raps, Gerste | Hopfen um Saaz, in Mähren Getreide, Raps und Zuckerrüben; Tschechien liefert Blaumohn | [Saazer Hopfen](https://de.wikipedia.org/wiki/Saazer_Hopfen) · [Mähren](https://de.wikipedia.org/wiki/M%C3%A4hren) · [Schlafmohn](https://de.wikipedia.org/wiki/Schlafmohn) |
| Slawonien | Mais, Weizen, Zuckerrüben | Kroatien baut Mais, Weizen, Zuckerrüben, Kartoffeln, Wein und Obst an | [Kroatien](https://de.wikipedia.org/wiki/Kroatien) · [Agriculture in Croatia](https://en.wikipedia.org/wiki/Agriculture_in_Croatia) |
| Kroatisches Bergland | Mais, Klee, Kartoffeln | Kroatien baut Mais, Weizen, Zuckerrüben, Kartoffeln, Wein und Obst an | [Kroatien](https://de.wikipedia.org/wiki/Kroatien) · [Agriculture in Croatia](https://en.wikipedia.org/wiki/Agriculture_in_Croatia) |
| England | Weizen, Gerste, Raps | Auf drei Vierteln der Äcker Getreide, mehr als die Hälfte davon Weizen; in East Anglia viel Gerste, in Kent Obst und Hopfen | [Agriculture in the United Kingdom](https://en.wikipedia.org/wiki/Agriculture_in_the_United_Kingdom) · [East Anglia](https://de.wikipedia.org/wiki/East_Anglia) · [Kent](https://de.wikipedia.org/wiki/Kent) |
| Schottland | Gerste, Klee, Weizen | Im Osten Weizen und Gerste auf sehr guten Böden, sonst Weiden | [Agriculture in Scotland](https://en.wikipedia.org/wiki/Agriculture_in_Scotland) |
| Irland | Gerste, Klee, Kartoffeln | Vor allem Gras, dazu Gerste, Weizen, Hafer und Kartoffeln | [Agriculture in Ireland](https://en.wikipedia.org/wiki/Agriculture_in_Ireland) |
| Malta | Gemüse, Kartoffeln, Wein | Kartoffeln, Blumenkohl, Tomaten, Weizen, Gerste, Wein, Oliven und Zitrusfrüchte | [Agriculture in Malta](https://en.wikipedia.org/wiki/Agriculture_in_Malta) |
| Florida | Zitrusfrüchte, Zuckerrohr, Gemüse | Orangen, Zuckerrohr, Tomaten und Erdbeeren | [Agriculture in Florida](https://en.wikipedia.org/wiki/Agriculture_in_Florida) |
| Südstaaten | Baumwolle, Soja, Mais | Der Baumwollgürtel; in Georgia auch Erdnüsse, Mais und Soja | [Cotton Belt](https://en.wikipedia.org/wiki/Cotton_Belt) · [Agriculture in Georgia](https://en.wikipedia.org/wiki/Agriculture_in_Georgia_%28U.S._state%29) |
| Texas Hill Country | Baumwolle, Hirse, Mais | Kein Staat der USA erntet mehr Baumwolle; dazu Sorghumhirse, bei der die USA weltweit vorn liegen | [Agriculture in Texas](https://en.wikipedia.org/wiki/Agriculture_in_Texas) · [Sorghumhirsen](https://de.wikipedia.org/wiki/Sorghumhirsen) |
| Prärie | Mais, Soja, Weizen | Im Corn Belt Mais und Soja, in Kansas Weizen | [Corn Belt](https://de.wikipedia.org/wiki/Corn_Belt) · [Kansas](https://de.wikipedia.org/wiki/Kansas) |
| Appalachen und Neuengland | Mais, Klee, Obst | Milchwirtschaft in Vermont, Kartoffeln in Maine, Äpfel und Silomais in Pennsylvania | [New England](https://en.wikipedia.org/wiki/New_England) · [Vermont](https://en.wikipedia.org/wiki/Vermont) · [Pennsylvania](https://en.wikipedia.org/wiki/Pennsylvania) |
| Große Seen | Mais, Soja, Obst | Mais und Soja, in Michigan auch Kirschen, Äpfel und Zuckerrüben | [Agriculture in Michigan](https://en.wikipedia.org/wiki/Agriculture_in_Michigan) · [Agriculture in Wisconsin](https://en.wikipedia.org/wiki/Agriculture_in_Wisconsin) |
| Rocky Mountains | Klee, Weizen, Mais | Im Osten Colorados Mais, Weizen und Heu | [Colorado](https://en.wikipedia.org/wiki/Colorado) |
| Wüsten des Südwestens | Klee, Gemüse, Baumwolle | Nur bewässert: Luzerne, Salat, Zuckerrüben und Baumwolle, etwa im Imperial Valley | [Imperial Valley](https://en.wikipedia.org/wiki/Imperial_Valley) · [Arizona](https://en.wikipedia.org/wiki/Arizona) |
| Großes Becken | Kartoffeln, Klee, Weizen | Idaho erntet ein Drittel der Kartoffeln der USA | [Agriculture in Idaho](https://en.wikipedia.org/wiki/Agriculture_in_Idaho) · [Idaho](https://de.wikipedia.org/wiki/Idaho) |
| Kalifornien | Wein, Obst, Zitrusfrüchte | Trauben, Mandeln, Orangen und Zitronen, dazu Gemüse und Reis | [Kalifornien](https://de.wikipedia.org/wiki/Kalifornien) · [Kalifornisches Längstal](https://de.wikipedia.org/wiki/Kalifornisches_L%C3%A4ngstal) · [Reis](https://de.wikipedia.org/wiki/Reis) |
| Pazifischer Nordwesten | Weizen, Obst, Hopfen | Washington liefert drei Viertel des Hopfens und mehr als die Hälfte der Äpfel der USA, dazu Weizen und Kartoffeln | [Agriculture in Washington](https://en.wikipedia.org/wiki/Agriculture_in_Washington_%28state%29) · [Hop production in the United States](https://en.wikipedia.org/wiki/Hop_production_in_the_United_States) |
| Nordmexiko | Mais, Weizen, Gemüse | Mais und Weizen, dazu Gemüse und Sorghumhirse | [Agriculture in Mexico](https://en.wikipedia.org/wiki/Agriculture_in_Mexico) · [Sorghumhirsen](https://de.wikipedia.org/wiki/Sorghumhirsen) |
| Karibik | Zuckerrohr, Gemüse, Kartoffeln | Seit dem 16. Jahrhundert Zuckerrohr | [Zuckerrohr](https://de.wikipedia.org/wiki/Zuckerrohr) |
| Jordanien | Oliven, Gemüse, Weizen | Im Hochland Weizen, Gerste und Oliven, im Jordantal Tomaten, Gurken und Zitrusfrüchte | [Agriculture in Jordan](https://en.wikipedia.org/wiki/Agriculture_in_Jordan) |
| Armenien | Obst, Wein, Weizen | Kartoffeln, Weizen, Trauben, Gerste, Äpfel und Aprikosen | [Agriculture in Armenia](https://en.wikipedia.org/wiki/Agriculture_in_Armenia) |
| Kap der Guten Hoffnung | Wein, Weizen, Obst | Weinbau; Südafrika erntet auch Mais, Weizen und Äpfel | [Westkap](https://de.wikipedia.org/wiki/Westkap) · [Agriculture in South Africa](https://en.wikipedia.org/wiki/Agriculture_in_South_Africa) |
| Japan | Reis, Gemüse, Soja | Reis ist die wichtigste Kulturpflanze, dazu Bohnen | [Japan](https://de.wikipedia.org/wiki/Japan) |

## Was auf den Weiden steht

Wo die Karte Grünland zeigt, lag bis zum dritten Teil überall dieselbe leere Wiese mit ein paar Bäumen. Jetzt stehen dort die
Tiere der Gegend, um sie herum die Zäune, die man dort kennt, und auf den gemähten Wiesen liegt das Heu.

- `src/world/xxl/weide.js`: elf Arten von Grünland (`WIESEN`), 48 Rassen (`RASSEN`) und was davon in welcher Gegend steht (`WEIDEN`).
  `src/world/kit/weidetiere.js`: die Herden aus Plüsch, `src/world/kit/weidesachen.js`: Zäune, Mauern, Heu und Stadel.
- Ein Hof hält auf 1,4 Kilometern Straße höchstens zwei Rassen und setzt überall denselben Zaun. Danach kommt der nächste Hof, und
  jede Straße hat andere.
- **Welche Tiere in einer Gegend stehen, folgt den Quellen. Wie viele es an der Straße sind, ist geschätzt.** Rassen, für die eine
  Gegend bekannt ist, sieht man dort öfter als in echt.
- Es ist immer Sommer: Das Vieh ist draußen, das Heu ist gemäht, und die Heide blüht.

Die Spalte „Im Spiel vor allem in“ nennt bis zu drei Gegenden, in denen die Rasse den größten Anteil der Tiere stellt.
`tools/weide-test.mjs` vergleicht sie mit dem Code.

| Rasse | Im Spiel vor allem in | So ist es in echt | Quellen |
| --- | --- | --- | --- |
| Schwarzbunte | Große Seen, Altmark und Wendland, Litauen | Holsteiner sind die häufigste Milchkuh Deutschlands. Ihr Vorläufer, das Schwarzbunte Niederungsrind, kommt von den Küsten Norddeutschlands und der Niederlande | [Holstein-Rind](https://de.wikipedia.org/wiki/Holstein-Rind) · [Deutsches Schwarzbuntes Niederungsrind](https://de.wikipedia.org/wiki/Deutsches_Schwarzbuntes_Niederungsrind) |
| Rotbunte | Finnland, Veluwe und Twente, Lappland | Holsteiner gibt es auch rot-weiß. In Finnland stehen sie für Ayrshire-Rinder, die braun-weiß gescheckt sind | [Holstein-Rind](https://de.wikipedia.org/wiki/Holstein-Rind) · [Ayrshire-Rind](https://de.wikipedia.org/wiki/Ayrshire-Rind) |
| Fleckvieh | Bayerischer Wald, Donau und Niederbayern, Hallertau | Weißer Kopf, blassgelb bis rotbraun gescheckt. Im Schwarzwald steht es für Vorder- und Hinterwälder, die beide aus dem Südschwarzwald stammen | [Fleckvieh](https://de.wikipedia.org/wiki/Fleckvieh) · [Vorderwälder-Rind](https://de.wikipedia.org/wiki/Vorderw%C3%A4lder-Rind) · [Hinterwälder-Rind](https://de.wikipedia.org/wiki/Hinterw%C3%A4lder-Rind) |
| Braunvieh | Oberschwaben und Allgäu, Bodensee, Schweizer Mittelland | Zu Hause im Allgäu, in Schwaben, Vorarlberg, Westtirol und der Ostschweiz | [Braunvieh](https://de.wikipedia.org/wiki/Braunvieh) |
| Hochlandrind | Schottland, Veluwe und Twente | Die älteste registrierte Viehrasse (1884). In den Niederlanden weiden sie frei auf der Heide der Veluwe | [Schottisches Hochlandrind](https://de.wikipedia.org/wiki/Schottisches_Hochlandrind) · [Nationalpark Veluwezoom](https://de.wikipedia.org/wiki/Nationalpark_Veluwezoom) |
| Graurinder | Slawonien, Wiener Becken und Donauland, Süditalien und Sizilien | Graue Rinder mit weit ausladenden Hörnern: das Ungarische Steppenrind auch am Neusiedler See, das Maremmaner Rind in der südlichen Toskana, die Podolica in Süditalien | [Ungarisches Steppenrind](https://de.wikipedia.org/wiki/Ungarisches_Steppenrind) · [Maremmaner Rind](https://de.wikipedia.org/wiki/Maremmaner_Rind) · [Podolica](https://de.wikipedia.org/wiki/Podolica) |
| Longhorn | Texas Hill Country | Hörner bis über 2,5 Meter Spannweite, das Fell in vielen Farben | [Texas Longhorn](https://de.wikipedia.org/wiki/Texas_Longhorn) |
| Angus | Kalifornien, Prärie, Südstaaten | Meist einfarbig schwarz, ohne Hörner, aus Ostschottland. In den USA eine der häufigsten Fleischrassen | [Aberdeen Angus](https://de.wikipedia.org/wiki/Aberdeen_Angus) |
| Angler Rind | Holsteinische Knicks | Einfarbig dunkelrot bis sattbraun, entstanden in Angeln zwischen Schlei und Flensburger Förde | [Angler (Rind)](https://de.wikipedia.org/wiki/Angler_%28Rind%29) |
| Rotes Höhenvieh | Harz, Siegerland und Wittgenstein, Vogelsberg | Alte, einfarbig rote Rassen der Mittelgebirge von Niedersachsen bis Bayern, im Harz das Harzer Rotvieh | [Rotes Höhenvieh](https://de.wikipedia.org/wiki/Rotes_H%C3%B6henvieh) · [Harzer Rotvieh](https://de.wikipedia.org/wiki/Harzer_Rotvieh) |
| Gelbvieh | Mainfranken, Mittelfranken, Fränkische Schweiz und Altmühltal | Auch Frankenvieh genannt, einfarbig gelb | [Gelbvieh](https://de.wikipedia.org/wiki/Gelbvieh) |
| Glanrind | Pfälzerwald, Hunsrück und Saarland, Mittelrhein und Rheinhessen | Vorwiegend in Rheinland-Pfalz zu Hause, einfarbig gelblich | [Glanrind](https://de.wikipedia.org/wiki/Glanrind) |
| Limpurger | Württembergisches Unterland | Die älteste noch lebende Rinderrasse Württembergs, hell- bis rotgelb | [Limpurger](https://de.wikipedia.org/wiki/Limpurger) |
| Murnau-Werdenfelser | Alpenvorland | Robuste alte Landrasse aus Oberbayern | [Murnau-Werdenfelser-Rind](https://de.wikipedia.org/wiki/Murnau-Werdenfelser-Rind) |
| Grauvieh | Alpen | In Tirol und Südtirol, auf den Almen im ganzen österreichischen Alpenraum | [Tiroler Grauvieh](https://de.wikipedia.org/wiki/Tiroler_Grauvieh) |
| Charolais | Pariser Becken und Burgund | Einfarbig weiß bis cremefarben, benannt nach der Gegend um Charolles | [Charolais](https://de.wikipedia.org/wiki/Charolais) |
| Limousin | Landes de Gascogne | Aus der gleichnamigen Region in Zentralfrankreich | [Limousin (Rind)](https://de.wikipedia.org/wiki/Limousin_%28Rind%29) |
| Blonde d'Aquitaine | Landes de Gascogne | Aus dem Südwesten Frankreichs | [Blonde d’Aquitaine](https://de.wikipedia.org/wiki/Blonde_d%E2%80%99Aquitaine) |
| Weißblaue Belgier | Ardennen, Flandern und Brabant | Weiß, schwarz-weiß oder blau-weiß und sehr kräftig | [Weißblaue Belgier](https://de.wikipedia.org/wiki/Wei%C3%9Fblaue_Belgier) |
| Piemonteser | Poebene | Weiß-gelblich mit Grau, vor allem im Piemont | [Piemonteser Rind](https://de.wikipedia.org/wiki/Piemonteser_Rind) |
| Chianina | Toskana und Latium, Apennin | Die größte Rinderrasse der Welt, aus der Toskana, Umbrien und den Marken | [Chianina](https://de.wikipedia.org/wiki/Chianina) |
| Rotvieh | Südschweden, Dänemark, Norwegen | Die roten Milchkühe des Nordens: in Dänemark, Schweden und Norwegen je eine eigene Rasse, in Norwegen die häufigste | [Rotes Dänisches Milchrind](https://de.wikipedia.org/wiki/Rotes_D%C3%A4nisches_Milchrind) · [Schwedisches Rotvieh](https://de.wikipedia.org/wiki/Schwedisches_Rotvieh) · [Norwegisches Rotvieh](https://de.wikipedia.org/wiki/Norwegisches_Rotvieh) |
| Asturische Rinder | Atlantikküste Spaniens, Armenien | Asturien ist die Milchkammer Spaniens. Für den Käse Afuega’l Pitu geben Frisona-Kühe und die einheimischen Asturiana de los Valles die Milch. In Armenien stehen sie für die Rinder der Bergweiden | [Asturien](https://de.wikipedia.org/wiki/Asturien) · [Afuega’l Pitu](https://de.wikipedia.org/wiki/Afuega%E2%80%99l_Pitu) · [Agriculture in Armenia](https://en.wikipedia.org/wiki/Agriculture_in_Armenia) |
| rotbraune Rinder | Portugal | Im Süden des Alentejo weidet das Vieh zwischen Kork- und Steineichen (der Farbton ist für das Spiel gewählt) | [Alentejo](https://de.wikipedia.org/wiki/Alentejo) |
| Barrosã | Portugal | Aus dem nördlichen Portugal | [Barrosã](https://de.wikipedia.org/wiki/Barros%C3%A3) |
| Kampfrind | Kastilische Hochebene, Provence und Languedoc | In Spanien, Portugal und Südfrankreich; die Stiere schwarz, viele Kühe rotbraun | [Spanisches Kampfrind](https://de.wikipedia.org/wiki/Spanisches_Kampfrind) · [Camargue](https://de.wikipedia.org/wiki/Camargue) |
| Hereford | Wüsten des Südwestens, Prärie, Texas Hill Country | Aus Herefordshire in England, beliebt auch bei den Züchtern im Südwesten der USA | [Hereford-Rind](https://de.wikipedia.org/wiki/Hereford-Rind) |
| Brahman | Florida, Karibik, Nordmexiko | Ein Zebu, ab 1900 in den Südstaaten der USA gezüchtet, meist hell- bis mittelgrau | [Brahman (Zebu)](https://de.wikipedia.org/wiki/Brahman_%28Zebu%29) |
| Jersey | Appalachen und Neuengland | Gelblich bis hellbraun, von der Kanalinsel Jersey; Milchwirtschaft prägt Vermont | [Jersey-Rind](https://de.wikipedia.org/wiki/Jersey-Rind) · [Vermont](https://de.wikipedia.org/wiki/Vermont) |
| Wagyū | Japan | Rinderrassen japanischen Ursprungs, meist schwarz | [Wagyū](https://de.wikipedia.org/wiki/Wagy%C5%AB) |
| Schafe | Kap der Guten Hoffnung, Thüringer Becken und Hainich, Kroatisches Bergland | Das Merinolandschaf stellt etwa 30 Prozent der deutschen Schafe. In der übrigen Welt stehen sie für die weißen Schafe des Landes | [Merinolandschaf](https://de.wikipedia.org/wiki/Merinolandschaf) · [Yorkshire Dales](https://de.wikipedia.org/wiki/Yorkshire_Dales) |
| Deichschafe | Nordseemarsch, Altes Land, Holländisches Polderland | Schafe beweiden an der Nordsee Deiche und Salzwiesen; in den Niederlanden ist das Texelschaf die häufigste Rasse | [Nationalpark Schleswig-Holsteinisches Wattenmeer](https://de.wikipedia.org/wiki/Nationalpark_Schleswig-Holsteinisches_Wattenmeer) · [Texelschaf](https://de.wikipedia.org/wiki/Texelschaf) |
| Coburger Fuchsschaf | Fränkische Schweiz und Altmühltal | Alte Landschafrasse karger Mittelgebirge, rötliche Wolle | [Coburger Fuchsschaf](https://de.wikipedia.org/wiki/Coburger_Fuchsschaf) |
| Gotlandschaf | Südschweden | Silbergrau bis dunkelbraun, vor allem in Schweden | [Gotlandschaf](https://de.wikipedia.org/wiki/Gotlandschaf) |
| Schwarzköpfe | Rhön, Jordanien, Schottland | Weiße Wolle, dunkler Kopf: in der Rhön das Rhönschaf, in Nordhessen das Schwarzkopfschaf, in Schottland das Scottish Blackface. In Jordanien stehen sie für Fettschwanzschafe | [Rhönschaf](https://de.wikipedia.org/wiki/Rh%C3%B6nschaf) · [Deutsches schwarzköpfiges Fleischschaf](https://de.wikipedia.org/wiki/Deutsches_schwarzk%C3%B6pfiges_Fleischschaf) · [Scottish Blackface](https://de.wikipedia.org/wiki/Scottish_Blackface) · [Fettschwanzschafe](https://de.wikipedia.org/wiki/Fettschwanzschafe) |
| Pommersches Landschaf | Ostseeküste und Rügen | Sehr alte Landrasse mit blaugrauer bis bräunlicher Wolle und dunklem Kopf | [Rauhwolliges Pommersches Landschaf](https://de.wikipedia.org/wiki/Rauhwolliges_Pommersches_Landschaf) |
| Heidschnucken | Lüneburger Heide | Die Graue Gehörnte Heidschnucke hält mit ihren Schäfern die Lüneburger Heide offen | [Heidschnucke](https://de.wikipedia.org/wiki/Heidschnucke) · [Lüneburger Heide](https://de.wikipedia.org/wiki/L%C3%BCneburger_Heide) |
| Ziegen | Kanaren und Kapverden, Malta, Mittelmeerküste | Braune und weiße. In der Bunten Deutschen Edelziege gingen 1928 alle braunen Ziegen Deutschlands auf; auch auf den Kanaren werden Ziegen gehalten | [Bunte Deutsche Edelziege](https://de.wikipedia.org/wiki/Bunte_Deutsche_Edelziege) · [Kanarische Inseln](https://de.wikipedia.org/wiki/Kanarische_Inseln) |
| Thüringer Waldziege | Thüringer Wald und Fichtelgebirge | Hell- bis dunkelbraun, um 1900 aus thüringischen Landschlägen entstanden | [Thüringer Waldziege](https://de.wikipedia.org/wiki/Th%C3%BCringer_Waldziege) |
| schwarze Ziegen | Jordanien | In Jordanien leben über eine Million Schafe und 500.000 Ziegen | [Jordanien](https://de.wikipedia.org/wiki/Jordanien) |
| Warmblut | Südstaaten, Schwäbische Alb, Lüneburger Heide | Hannoveraner aus dem Landgestüt Celle, Holsteiner, Westfalen, Württemberger aus Marbach. Lexington in Kentucky nennt sich Pferdehauptstadt der Welt | [Hannoveraner (Pferd)](https://de.wikipedia.org/wiki/Hannoveraner_%28Pferd%29) · [Holsteiner](https://de.wikipedia.org/wiki/Holsteiner) · [Westfälisches Pferdestammbuch](https://de.wikipedia.org/wiki/Westf%C3%A4lisches_Pferdestammbuch) · [Württemberger Warmblut](https://de.wikipedia.org/wiki/W%C3%BCrttemberger_Warmblut) · [Bluegrass region](https://en.wikipedia.org/wiki/Bluegrass_region) |
| Reitpferde | Oberrheinebene, Ruhrgebiet, Großes Becken | Warmblüter in mehreren Farben, im Großen Becken stehen sie für die Mustangs: Über die Hälfte aller Mustangs lebt in Nevada | [Warmblüter (Pferd)](https://de.wikipedia.org/wiki/Warmbl%C3%BCter_%28Pferd%29) · [Mustang (Pferd)](https://de.wikipedia.org/wiki/Mustang_%28Pferd%29) |
| Rappen | Böhmen, Atlantikküste Spaniens, Holländisches Polderland | Friesen in den Niederlanden, Asturcón-Ponys in Asturien, Kladruber in Böhmen, die es nur als Schimmel und Rappen gibt | [Friese](https://de.wikipedia.org/wiki/Friese) · [Asturcon-Pony](https://de.wikipedia.org/wiki/Asturcon-Pony) · [Kladruber](https://de.wikipedia.org/wiki/Kladruber) |
| Schimmel | Provence und Languedoc, Steirisches Hügelland, Irland | Camargue-Pferde im Rhonedelta, Lipizzaner in Piber, Connemara-Ponys in Irland, Lusitanos in Portugal, Kladruber in Böhmen | [Camargue-Pferd](https://de.wikipedia.org/wiki/Camargue-Pferd) · [Lipizzaner](https://de.wikipedia.org/wiki/Lipizzaner) · [Connemara-Pony](https://de.wikipedia.org/wiki/Connemara-Pony) · [Lusitano](https://de.wikipedia.org/wiki/Lusitano) · [Kladruber](https://de.wikipedia.org/wiki/Kladruber) |
| Fjordpferd | Norwegen | Aus dem Vestland Norwegens, immer ein Falbe mit Aalstrich | [Norwegisches Fjordpferd](https://de.wikipedia.org/wiki/Norwegisches_Fjordpferd) |
| Konik | Polnisches Tiefland | Falbes Pony mit dunklem Aalstrich, vor allem aus Polen | [Konik](https://de.wikipedia.org/wiki/Konik) |
| Haflinger | Schwarzwald, Alpenvorland, Spessart und Odenwald | Gebirgspferd vom Tschögglberg in Südtirol: Fuchs mit flachsblonder bis weißer Mähne | [Haflinger](https://de.wikipedia.org/wiki/Haflinger) |
| Gänse | Elsass, Wiener Becken und Donauland, Landes de Gascogne | Die Diepholzer Gans stammt aus den Mooren um Diepholz; Gänse stehen auch auf den Weiden Dithmarschens | [Diepholzer Gans](https://de.wikipedia.org/wiki/Diepholzer_Gans) · [Dithmarschen](https://de.wikipedia.org/wiki/Dithmarschen) |

### Zäune, Wiesen und Heu

- Holz und Draht gibt es überall; Holzzäune stehen um Pferde- wie um Rinderweiden, dazu kommen Elektrozäune
  ([Weidezaun](https://de.wikipedia.org/wiki/Weidezaun)). In den USA machte der Stacheldraht das Weideland der Rancher dicht
  ([Stacheldraht](https://de.wikipedia.org/wiki/Stacheldraht)). Pferde stehen im Spiel nie hinter Draht, sondern hinter Holz,
  Mauern oder breiten Bändern.
- Trockenmauern um Äcker und Weiden: Südeuropa, Irland, Nordengland, Wales und die Alpen
  ([Trockenmauerwerk](https://de.wikipedia.org/wiki/Trockenmauerwerk)).
- Schweden, Norwegen, Finnland: Zäune aus schräg gelegten Stangen, die zwischen Paaren von Pfählen klemmen
  ([Roundpole fence](https://en.wikipedia.org/wiki/Roundpole_fence)).
- USA: der Zickzackzaun aus gespaltenen Stangen, der ohne Pfosten steht
  ([Split-rail fence](https://en.wikipedia.org/wiki/Split-rail_fence)), und die Bretterzäune der Gestüte in Kentucky
  ([Bluegrass region](https://en.wikipedia.org/wiki/Bluegrass_region)).
- Marsch und Polder: Gräben statt Zäune, sie entwässern das Land ([Marschland](https://de.wikipedia.org/wiki/Marschland),
  [Polder](https://de.wikipedia.org/wiki/Polder)).
- Heu liegt in Schwaden, in Ballen oder als Silage in Folie gewickelt ([Heu](https://de.wikipedia.org/wiki/Heu),
  [Grassilage](https://de.wikipedia.org/wiki/Grassilage)). Im Spreewald steht es in Schobern, in den Alpen hing es früher auf
  Heinzen und liegt bis heute in Heustadeln ([Dieme](https://de.wikipedia.org/wiki/Dieme),
  [Scheune](https://de.wikipedia.org/wiki/Scheune)).
- Streuobst: Baden-Württemberg voran, vor allem das Vorland der Schwäbischen Alb, darunter weiden Rinder oder Schafe
  ([Streuobstwiese](https://de.wikipedia.org/wiki/Streuobstwiese)).
- Wacholderheiden entstehen, wo Schafe und Ziegen weiden: Schwäbische Alb und Altmühltal
  ([Wacholderheide](https://de.wikipedia.org/wiki/Wacholderheide), [Magerrasen](https://de.wikipedia.org/wiki/Magerrasen)).
- Kastilien, Extremadura, Alentejo: lichte Haine aus Stein- und Korkeichen, unter denen das Vieh weidet
  ([Dehesa](https://de.wikipedia.org/wiki/Dehesa), [Alentejo](https://de.wikipedia.org/wiki/Alentejo)).
- Lappland: Zwergsträucher und Flechten über der Baumgrenze ([Fjell](https://de.wikipedia.org/wiki/Fjell)).
- Störche: Polen gilt als ihr Land, vor allem Masuren (für Litauen nebenan ist der Anteil übernommen). Dazu kommen das
  Elsass, der Spreewald und Rühstädt an der Elbe, das storchenreichste Dorf Deutschlands
  ([Weißstorch](https://de.wikipedia.org/wiki/Wei%C3%9Fstorch),
  [Rühstädt](https://de.wikipedia.org/wiki/R%C3%BChst%C3%A4dt)).

## Windräder

Wie viele Windräder an der Autobahn stehen, folgt der Leistung an Land je Quadratkilometer (`WIND` in `gegend.js`, kW je
km²). In Brandenburg bleibt es bei der Dichte, die bis dahin überall galt.

- Bundesländer am 31.12.2025 nach [Windenergie in Deutschland](https://de.wikipedia.org/wiki/Windenergie_in_Deutschland):
  Schleswig-Holstein 610, Bremen 475, Brandenburg 322, Niedersachsen 293, Sachsen-Anhalt 283, Nordrhein-Westfalen 267, Saarland 220, Rheinland-Pfalz 218,
  Mecklenburg-Vorpommern 168, Hamburg 161, Hessen 133, Thüringen 117, Sachsen 78, Baden-Württemberg 58, Bayern 39, Berlin 19. Deutschland im
  Mittel 191.
- Länder 2025 nach [Wind power by country](https://en.wikipedia.org/wiki/Wind_power_by_country), geteilt durch die Fläche (in
  den Niederlanden, Belgien, Dänemark und Großbritannien zählen die Anlagen auf See mit):
  Niederlande 284, Belgien 190, Dänemark 176, Großbritannien 137, Luxemburg 89, Irland 73, Spanien 66, Portugal 61, Österreich 51, Frankreich 47,
  Italien 45, Schweden 39, Litauen 38, Polen 34, Finnland 28, Kroatien 24, USA 17, Japan 17, Norwegen 13, Dominikanische Republik 10, Jordanien 7,
  Tschechien 5, Mexiko 4, Südafrika 4, Schweiz 3, Kanada 2.
- Einzelne Staaten der USA nach den Artikeln „Wind power in …“: Iowa 80, Texas 57, Oklahoma 50, Kansas 33, Kalifornien 15.
- Eine Gegend in mehreren Ländern bekommt deren Mittel. Nationalparks und Biosphärenreservate (Harz, Bayerischer Wald,
  Spreewald) haben keine.
