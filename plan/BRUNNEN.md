# Vorbilder der Ortsbrunnen

Die Miniaturen passen auf die vorhandenen Verkehrsinseln. Silhouette, Aufbau und Wasserbild orientieren sich an den Vorbildern. Steinfarben, Höhen, Strahlzahlen und Figurengruppen sind für die Spielwelt vereinfacht. Die Wertung misst das Modell. Historische Angaben im Chat beziehen sich auf das Original.

Für 380 der 427 Orte ist der Aufbau der Anlage anhand von Fotos, Plänen oder Beschreibungen nachvollziehbar. 46 weitere Einträge tragen ein †. Hier ist nur ein Teil belegt, etwa der Standort, der Name oder die Nutzung einer Wasserstelle. Form und Schmuck sind dann weitgehend frei gestaltet. Die Liste umfasst auch historische Brunnen, technische Anlagen und Quellen. In Rex stammt das Vorbild aus Petersberg.

Der [Brunnenpass](../src/world/kit/brunnenpass.js) hält Figur, Bauform und Titel zusammen. Für künftige Ziele ohne Vorlage gibt es weiterhin freie Entwürfe mit den beiden Farben aus dem Spielwappen.

## Mikrofonbrunnen der SkylineTV-LIVE-Stadt

Die erfundene Modellstadt hat einen [Hauptbrunnen](../src/world/kit/brunnen-mikrofon.js) nach der eingereichten Bildvorlage. Über dem Frankfurter Römer und den Hochhäusern ragt das schwarze Mikrofon mit dem SkylineTV-LIVE-Schriftzug auf. Auf dem Platz steht die Kamera schon auf dem Stativ. Das Modell ist für den Kreisverkehr verkleinert. Die Fassaden und die Ornamente am Beckenrand sind vereinfacht.

Die Wertung zählt die sechs Wasserbögen an der Mikrofonschale und die sechs Speier am inneren Becken. Dazwischen fließt das Wasser über sechs breite Überläufe ins äußere Becken. Sie zählen als Wasserflächen.

## Festschmuck

„Osterdeko soll es zu Ostern geben. Weihnachtsdeko zu Weihnachten“ (der Eigentümer, 24.12.2026). Sechs Vorlagen zeigen einen Brunnen im Festschmuck. Im Spiel trägt er ihn nur in dieser Zeit. Sonst steht dort derselbe Brunnen ohne ihn, mit eigenem Namen und eigenen Sätzen (`fest` in [brunnen-katalog.js](../src/world/kit/brunnen-katalog.js) und [brunnenpass.js](../src/world/kit/brunnenpass.js)).

Osterschmuck hängt von zwei Wochen vor bis zwei Wochen nach Ostern, Adventsschmuck vom ersten Advent bis zum 6. Januar ([festzeit.js](../src/game/festzeit.js)). Üblich ist der Osterschmuck [ab Palmsonntag, traditionell erst ab Karsamstag, und bis zwei Wochen nach Ostern](https://de.wikipedia.org/wiki/Osterbrunnen). Ein † steht hier, wo keine Quelle den Brunnen ohne Schmuck zeigt.

| Ort | Im Fest | Belegte Zeit | Sonst |
|---|---|---|---|
| Alfeld | Eierbogen | [ab Palmsonntag bis etwa vier Wochen nach Ostern](https://urlaub.nuernberger-land.de/detail/id=60f12cfefa700d6cb9f9eb56), je nach Wetter | Bogen, runde Platte und Trog ohne Eier und Kübel † |
| Auerswalde | Auerswalder Osterkrone | [Foto](https://commons.wikimedia.org/wiki/File:Osterbrunnen_Auerswalde_2025_%283%29.jpg) vom 7. April 2025, 13 Tage vor Ostern | der weiße Ring allein † |
| Birx | Birxer Osterbrunnen | [Fotos](https://rhoenkanal.de/2022/04/bunte-dorfbrunnen-in-brunnhartshausen-birx-danke-fuer-eure-fotos/) vom 15. April 2022, Karfreitag | der lange Trog mit Pfosten und Rohr, auf dem Foto unter dem Schmuck zu sehen |
| Hilpoltstein | Osterkrone | [Foto](https://commons.wikimedia.org/wiki/File:Osterbrunnen_vor_dem_Rathaus_Hilpoltstein.JPG) vom 16. April 2011, acht Tage vor Ostern | Marktbrunnen mit dem Brunnenmännlein: [Bronzefigur von 1560 aus der Gießerei Pankraz und Georg Labenwolf auf der Säule in der Mitte](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Hilpoltstein), auf dem Schild das Nürnberger Wappen, [daneben kleiner das der Stadt](https://www.komoot.com/highlight/6072414) |
| Sosberg | Sosberger Adventsbrunnen | [29. November 2021](https://sosberg.de/advent-advent): „Der Platz am Brunnen leuchtet wieder weihnachtlich“ | der Trog. Säule und Rohre sind frei ergänzt, auf dem Foto verdeckt sie die Leuchtkrone † |
| Zürich | Rosenbrunnen | [31. März bis 7. April 2026](https://swissfamilyfun.com/zurich-rose-fountains/), die Woche um Ostern | derselbe Brunnen ohne Rosen, [sechs Meter im Durchmesser und fast vier Meter hoch](https://en.wikipedia.org/wiki/M%C3%BCnsterhof) |

## Zehnte Recherche

Am 31.12.2026 sind alle Orte mit einem † noch einmal nachgesehen (Issue 675 und 680). Für diese gibt es jetzt ein Foto, die Modelle stehen in [brunnen-originale9.js](../src/world/kit/brunnen-originale9.js):

- **Gersfeld.** Bis dahin stand hier ein Trinkbrunnen mit gebogener „Nase“, von dem nur der [Typ in OpenStreetMap](https://www.openstreetmap.org/node/7129168002) bekannt ist (an der Hochstraße). Jetzt ist es der Brunnen an der Fliegerstraße: ein langer Steintrog auf zwei Blöcken, dahinter eine graublaue Säule mit Zapfen. Das Rohr zeigt am Trog entlang. Das Wasser läuft am linken Ende über, dort hängt Moos. Einen Namen nennt das Foto nicht. Bank und Büsche daneben fehlen im Spiel.
- **Borrassà.** Der große Trog, die Stufen und der Baum waren erfunden. Jetzt steht dort eine Felswand in Ocker, unten voller Farn, oben mit Efeu. Das Rohr sitzt knapp über dem Boden, das Wasser steht davor flach zwischen zwei gemauerten Bänken. Auf dem rostbraunen Schild ist auf den Fotos nur „Estudiants“ zu lesen, im Spiel sind es drei Striche. Vom Wagen aus sieht man deshalb weniger Wasser als früher.
- **Inglewood.** Die Justitia auf dem Sockel war erfunden. Am Rathaus steht „Skedans“ von Tony DeLap (1975), eine gut 15 m hohe Säule aus gestrichenem Stahl in einem gekachelten Achteck, in dem früher Wasser über die Stufen lief. OpenStreetMap führt an der Stelle einen „Pillar of Justice Fountain“. Keine Quelle nennt beide Namen zusammen, deshalb heißt er im Spiel nur „Brunnen am Rathaus“. Die Säule ist im Spiel gut 7 m hoch, damit die Kamera sie am Becken ganz zeigt, und das Wasser läuft noch. Das Achteck liegt in echt ein Stockwerk unter der Straße.
- **Langgöns.** Eine dunkelgraue Pumpe mit Zierringen und einer runden Schale um den Schaft, dahinter eine halbrunde Bruchsteinmauer mit Bank und Lehne, daneben ein Blumenkasten aus Rundhölzern. Der Strahl ist ergänzt, auf dem Foto läuft nichts. Mauer und Pumpe stehen im Spiel enger zusammen.
- **Nürburg.** Dass das Häuschen am Burgplatz der Brunnen ist, ist erschlossen: Die Koordinate der Denkmalliste liegt 2 m neben dem Steinkreuz auf dem Foto, und an der runden Holztür sitzt eine Kurbel. Ein Schild gibt es nicht. Das Wasser bleibt hinter der Tür. Der Baum auf der Rundmauer fehlt im Spiel.
- **Pohlheim.** Statt der Handpumpe, die nur in OpenStreetMap steht, jetzt die Brunnenkammer in Grüningen, eine gefasste Quelle aus der Zeit von 750 bis 800. In echt liegt sie halb in der Erde, und die Stufen führen hinab. Im Spiel steht ihr Boden auf dem Pflaster.
- **Jüchen.** Der Brunnenplatz aus OpenStreetMap liegt im Dorf Gubberath, nicht in Bedburdyck. Nur der Name ist berichtigt.
- **St. Goar.** Der lange Trog und der Sockel waren erfunden. Das Foto der Stadt zeigt eine Nische mit hellem Putzrahmen in einer Mauer aus Bruchstein, oben zwei Läden unter einem flachen Bogen, darunter ein kurzes Rohr und davor eine runde Schale auf schlankem Fuß. Es ist schwarzweiß, die Farben sind geschätzt, die zwei Stäbe über der Schale und die Zeichen auf den Läden fehlen. Die Rinne im Pflaster steht im Text der Stadt, auf dem Foto ist sie nicht zu sehen. Auch das laufende Wasser ist ergänzt.
- **Uelzen.** Vom Friedrich-Ebert-Brunnen ist nur der Name belegt. Jetzt steht dort der Brunnen am Schnellenmarkt von 1980, ein Bündel aus Edelstahlrohren von Georg Münchbach, das dreimal breit und wieder schmal wird. Das Wasser quillt oben heraus und fällt von Kranz zu Kranz. Auf dem Pflasterrand stehen Kegel aus Stahl und Poller aus Waschbeton, ihre Zahl ist auf den Fotos nicht ganz zu sehen. Maße geschätzt. Dass er seit April 2026 [Geschichten erzählt](https://kts-uelzen.de/schnellenmarkt/fluesterbrunnen/), sobald man sich setzt, kommt nur in den Texten vor, von der Bank gibt es kein freies Foto. Achtung: Das Bild auf der [Seite der Stadt](https://www.hansestadt-uelzen.de/aktuell/aktuelles-aus-uelzen/fl-sterbrunnen-in-uelzen-erz-hlt-ein-wasserspiel-geschichten) ist laut Unterschrift von einer KI erzeugt.
- **Callenberg** bleibt beim †. Achtung: Die Bilder „Callenberg130910“ bei Wikimedia Commons zeigen Schloss Callenberg bei Coburg, nicht den Ort in Sachsen.

## Neunte Recherche

„Wäre es möglich mehrere Threads oder Subagents dazu zu beauftragen mehr originale Brunnen zu bauen?“ (der Eigentümer, 29.12.2026). Alle Orte, die noch kein Foto in ihrer Zeile hatten, sind am selben Tag bei Wikimedia Commons, auf Seiten der Städte und in Zeitungen nachgesehen. 138 Brunnen sind danach neu gebaut ([brunnen-originale3.js](../src/world/kit/brunnen-originale3.js) bis [brunnen-originale8.js](../src/world/kit/brunnen-originale8.js)), bei 23 passte das Modell schon und nur das Foto kam dazu. Die Fotos stehen in den Ortszeilen. Maße sind geschätzt, Figurengruppen und Ornamente vereinfacht.

- In Friedrichshafen gehörte das alte Vorbild zu einem Kriegerdenkmal ohne Brunnen. Jetzt steht dort der Buchhornbrunnen mit Buche, Horn, Fabelpferd, Zeppelin und Seehase. Die Nixe mit den zwei Schwänzen fehlt im Spiel.
- In San Francisco wird der Vaillancourt Fountain seit April 2026 abgebaut. Im Spiel bleibt er stehen.
- In Bacharach saß das Rohr vorher in einer gemauerten Nische, die es dort nicht gibt. Jetzt steht links der Pfeiler mit der Deckplatte, daneben der gusseiserne Trog mit Holzrand, Blättern und neun Öffnungen am Fuß, so wie auf dem [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_Rheinb%C3%B6llerh%C3%BCtte_Neurath_%28Bacharach%29.jpg) vor dem Backes. Die Bretter, die auf dem Foto über dem Trog liegen, fehlen im Spiel, damit man das Wasser sieht. Die Inschrift auf dem kleinen Schild ist nicht zu lesen und fehlt.
- Auf dem Foto läuft kein Wasser, oder es ist nicht zu erkennen, woher es kommt: In Bad Vilbel, Bensheim, Dublin, Graz, Helsinki, Kuopio, Lahnstein, Mainz, Montpellier, Prien, Stade, Warschau und Wetzlar sind Strahlen oder Ausläufe ergänzt, in Cuxhaven der zweite Speier, in Turku das Becken.
- Damit der Fahrer beim Ankommen Wasser sieht, sind seit dem 30.12.2026 Teile ergänzt, die keine Quelle zeigt: ein kleiner Trog mit Auslauf vor dem Schacht in Dassow, Hammersbach und Haunetal (alle drei sind ohnehin nur teilweise belegt), Trog und Rohr am Schachtlüfter in Kirchheim und an der Anlage in Haverslev, das Becken am Boden in Grindelwald, der überlaufende Rand in Borken, Burghaun, Calella, Dautphetal, Diemelsee, Halhjem, Hellesylt, Hodenhagen, Kiel und Köckern. Wo der ganze Brunnen nach einem Vorbild gebaut ist (Brenham, Kehrig, Kappeln, Bispingen, Lappland), kam nichts dazu, auch wenn man vom Wagen aus kein Wasser sieht. Höher als vorher springt das Wasser in Bochum-Wattenscheid, Clausthal-Zellerfeld, Großpösna, Hameln, Hirtshals und Kajaani. ([brunnen-ankunft.js](../src/world/kit/brunnen-ankunft.js))
- Teile, die kein Foto zeigt, sind ergänzt oder geschätzt in Adeje, Alsdorf (auch das Becken), Baunatal, Büsingen, Eichenzell, Fränkisch-Crumbach, Gründau, Hemmoor, Königsbrunn, Rendsburg, Reutte (Becken und Stock), Rüdersdorf, Rust, São Vicente, Soest, Vohenstrauß, Volkmarsen, Witzenhausen, Wüstenrot und Wyk. In Bad Windsheim, Frankfurt (Oder), Göteborg, Innsbruck und Krakau sind einzelne Figuren und Zierteile weggelassen. Am Markgrafenbrunnen in Bayreuth fehlt mit Absicht die unterworfene Figur unter dem Pferd. Osterschmuck auf den Fotos ist weggelassen.
- Einen überlieferten Namen gibt es nicht überall. „Kinderbrunnen“ (Wüstenrot), „Musikantenbrunnen“ (Jettingen), „Trogbrunnen mit Steinwürfeln“ (Büsingen), „Parkfontäne“ (Zgorzelec), „Dorfplatzbrunnen in Lieblos“ (Gründau) und „Granitbrunnen am Marktplatz“ (Vohenstrauß) beschreiben, was zu sehen ist.

Ohne brauchbares Foto, also nicht noch einmal suchen:

- Der Aufbau ist beschrieben, ein Foto fehlt: Eltville, Flörsheim (`Brunnen-Floersheim.JPG` zeigt den Ort in Rheinland-Pfalz), Arona, Santa Monica, Aschaffenburg und Rüdesheim.
- Weiter mit †: Bröllin, Callenberg, Dassow, Dettenheim, Diemelsee, Grindelwald, Halhjem, Halsskov, Hammersbach, Haunetal, Haverslev, Hirtshals, Hodenhagen, Jämsän seutukunta, Jüchen, Kirchheim, Laboe, Lahnau, Lutterberg, Neuhausen am Rheinfall, Neustadt-Glewe, Pfungstadt, Pont-de-l'Isère, Riedstadt, Roßhaupt, Santo Domingo Este, Sinsheim-Reihen, St. Goarshausen, Stor-Elvdal, Waldbreitbach, Warder, Wieda, Wurster Nordseeküste und Zinnwald-Georgenfeld. In Hellesylt und Röttle zeigen die Fotos nur Wasserfälle, in Köckern nur den Marktbrunnen von Sandersdorf-Brehna.
- Nicht angefasst: Seesen, Rex und Sisä-Savon.

Beim Ankommen als Brunnen zu erkennen (Durchsicht aller Orte, 30.12.2026, L bis Z). Der Wagen kommt von links, 60 bis 50 Grad neben der Vorderseite. [brunnen-ankunft.js](../src/world/kit/brunnen-ankunft.js) dreht manche ein Stück zu ihm und lässt das Wasser kräftiger laufen:

- Bei freien Entwürfen ist ein Auslauf ergänzt: in Lutterberg und Neustadt-Glewe ein Rohr mit Trog und in Lahnau eine Holzrinne aus dem Schacht in einen Trog.
- In St. Goarshausen, Traben-Trarbach und Sisä-Savon hängt ein Eimer über dem Schacht. In Volkmarsen sind zwei statt einer Seite des Häuschens offen, die Hähne sitzen etwas höher.
- Trocken bleiben Nürburg, Prora, Sirmione, Stuer und Wacken: Dort zeigt auch das Vorbild kein laufendes Wasser.

Gefrorenes Wasser hängt an steilen Flächen seitdem als Eisvorhang mit Zapfen, und ist der Brunnen aus oder leer, läuft dort auch kein Wasserfall mehr ([brunnen-zustand.js](../src/world/kit/brunnen-zustand.js)). Modelle, die kein Ort mehr nutzt, sind entfernt.

## Achte Recherche

Am 29.12.2026 sind die Einträge mit † bei Wikimedia Commons nachgesehen. Zu 21 Orten gibt es dort Fotos, die zeigen, wie der Brunnen wirklich aussieht. 19 davon sind danach neu gebaut ([brunnen-originale3.js](../src/world/kit/brunnen-originale3.js)), in Petra und Kapstadt passte das Modell schon. Die Fotos stehen in den Ortszeilen.

- In Eschborn schwingt sich jetzt der Bogen von 1970 über das Becken, vorher standen dort zwei erfundene Tröge unter einer Esche. In Davos stürzen die Skifahrer in den Waben unter dem Zeltdach. In Timmendorfer Strand sind es drei Seepferdchen, in Scharbeutz drei Klingen aus Stein statt eines Fischs. Die Eheringe in Soltau und die Schellen am Beckenrand in Landshut waren erfunden und sind weg.
- In Saarbrücken steht der heutige Brunnen von 1759 und 1760 mit Schmiedegitter, Obelisk und vier Schalen. Sein Vorgänger von 1602 ist nur noch im Text erwähnt. In Bad Meinberg ist der runde Tempel im Kurpark das Vorbild, das achteckige Haus von 1768 bleibt als Geschichte.
- Ergänzt sind die Becken vor dem Denkmal in Bad Arolsen und um das Quellglas in Bad Meinberg sowie das Wasser am Fuß der Klingen in Scharbeutz. Auf den Fotos ist dort keins zu erkennen. Amman folgt dem Modell vor Ort, von der Wand stehen heute nur Teile. Das Ostergrün auf dem Foto aus Landshut ist weggelassen.
- Zu vielen Orten gab es bei Wikimedia Commons keinen Treffer. Ein Teil davon ließ sich am selben Tag auf Seiten der Städte und in Zeitungen finden, siehe [Neunte Recherche](#neunte-recherche).

## Siebte Recherche

„Wie das Original wäre immer besser“ (der Eigentümer, 28.12.2026, zu Seesen). Am 29.12.2026 sind die letzten 41 Paare aus der [Liste der Doppelgänger](../tools/lib/doppelgaenger-liste.mjs) aufgelöst, sie ist jetzt leer. Dafür sind 44 Brunnen nach Fotos, Bildern der Planer und Beschreibungen neu gebaut ([brunnen-originale.js](../src/world/kit/brunnen-originale.js) und [brunnen-originale2.js](../src/world/kit/brunnen-originale2.js)). Becken, Stock, Figur, Speier und Wasserbild folgen jeweils dem Vorbild. Maße und kleiner Zierrat sind geschätzt oder vereinfacht.

- In Braunschweig sitzt Till Eulenspiegel jetzt aus Bronze auf einem Block hinter dem Becken, dazu zwei Eulen und drei Meerkatzen. In Bamberg hält der Gabelmann eine eiserne Gabel, in Danzig steht Neptun schräg im Schritt. Aachen bekommt die große Bronzeschale mit den Löwenköpfen, London die flache Schale mit Delfinen und Meerwesen, Erfurt die Säule mit Maske und Trog ohne großes Becken.
- In Bad Salzig waren die blauen Glasblasen erfunden. Die Leonorenquelle folgt jetzt den [Bildern der Architekten](https://www.architekten-nrh.de/project/leonorenquelle/): Dach auf dünnen Stützen, Schiefer und Basalt. Der Bau begann am 12. März 2025. Ob er fertig ist, war nicht zu klären.
- In Warstein war die Marktfrau erfunden. Dort steht der [Wasserlauftisch](https://wplusf.de/project/marktplatz-dr-segin-platz-warstein-2/) aus bronzefarbenem Edelstahl auf zwei Ebenen, mit 15 Düsen laut der [Stadt](https://warstein.de/rathaus-politik/pressemeldungen/pressemeldung-detail/belebter-marktplatz-zum-verweilen-und-erleben-stadt-warstein-gestaltet-ab-dem-spaetsommer-den-marktplatz-in-warstein-neu). Ein Foto aus der Nähe war nicht zu finden, die Kanten sind deshalb geschätzt.
- In Sondrio hatte die Säule erfundene Gesichter, jetzt sind es kleine Hähne an einer glatten Säule. In Bad Mergentheim und Staufen stehen die Blumen am Fuß des Pfeilers. Schlitz ist nach dem [Foto bei Komoot](https://www.komoot.com/highlight/6435757) gebaut.
- Ein † bleibt, wo die Suche nichts ergab: Leuna hat bei Wikimedia Commons kein Foto des Brunnens.

Weitere Fotos, nach denen gebaut wurde: [Aachen](https://commons.wikimedia.org/wiki/File:Aachen_-_Karlsbrunnen_%2849464742302%29.jpg) · [Bad Mergentheim](https://commons.wikimedia.org/wiki/File:Osterbrunnen_Milchlingsbrunnen_Bad_Mergentheim_2021_03.jpg) · [Bamberg](https://commons.wikimedia.org/wiki/File:Bamberg_Gabelmann_1.jpg) · [Berchtesgaden](https://commons.wikimedia.org/wiki/File:BGD_Marktplatz_03.jpg) · [Bern](https://commons.wikimedia.org/wiki/File:Bern_Gerechtigkeitsbrunnen_2023.jpg) · [Braunschweig](https://commons.wikimedia.org/wiki/File:Braunschweig_Brunswick_Eulenspiegelbrunnen_%282006%29.jpg) · [Coburg](https://commons.wikimedia.org/wiki/File:Coburg-Marktplatz-Spenglersbrunnen.jpg) · [Céret](https://commons.wikimedia.org/wiki/File:C%C3%A9ret-Fontaine_des_neuf_jets_%282013%29.jpg) · [Danzig](https://commons.wikimedia.org/wiki/File:Fontanna_Neptuna_Gdansk.jpg) · [Darmstadt](https://commons.wikimedia.org/wiki/File:Darmstadt,_Marktplatz,_Marktbrunnen_und_Schloss.jpg) · [Dresden](https://commons.wikimedia.org/wiki/File:Friedensbrunnen_J%C3%BCdenhof_Dresden.jpg) · [Erfurt](https://commons.wikimedia.org/wiki/File:Domplatz,_Minervabrunnen_Erfurt_20200909_0049.jpg) · [Flensburg](https://commons.wikimedia.org/wiki/File:Neptunbrunnen_%28Nordermarkt_Flensburg%29.jpg) · [Frankfurt am Main](https://commons.wikimedia.org/wiki/File:Frankfurt_R%C3%B6merberg_Gerechtigkeitsbrunnen_100-h.jpg) · [Görlitz](https://commons.wikimedia.org/wiki/File:G%C3%B6rlitz_-_Untermarkt_-_Neptunbrunnen_02_ies.jpg) · [Hamburg](https://commons.wikimedia.org/wiki/File:Hamburg_-_Alsterfont%C3%A4ne_03.jpg) · [Hannover](https://commons.wikimedia.org/wiki/File:Gro%C3%9Fe_Font%C3%A4ne_%28Herrenhausen%29.JPG) · [Heidelberg](https://commons.wikimedia.org/wiki/File:Herkulesbrunnen_-_Marktplatz_-_Heidelberg_-_Germany_2017.jpg) · [Illertissen](https://commons.wikimedia.org/wiki/File:Illertissen,_Marktplatz,_Brunnen,_001.jpg) · [Koblenz](https://commons.wikimedia.org/wiki/File:Koblenz_im_Buga-Jahr_2011_-_Rathaus_05.jpg) · [Landsberg am Lech](https://commons.wikimedia.org/wiki/File:Marienbrunnen_Landsberg_01.jpg) · [Leipzig](https://commons.wikimedia.org/wiki/File:Mendebrunnen_%28Leipzig%29_%285%29.jpg) · [London](https://commons.wikimedia.org/wiki/File:London,_Trafalgar_Square_--_2016_--_4856.jpg) · [Lüneburg](https://commons.wikimedia.org/wiki/File:L%C3%BCneburg_-_Am_Markt_-_Luna-Brunnen_01_ies.jpg) · [Sondrio](https://commons.wikimedia.org/wiki/File:Fontana_Quadrivio.jpg) · [Speyer](https://commons.wikimedia.org/wiki/File:Brezelbrunnen_Speyer.jpg) · [Stuttgart](https://commons.wikimedia.org/wiki/File:Galateabrunnen-Stuttgart.jpg) · [Wuppertal](https://commons.wikimedia.org/wiki/File:Wuppertal_-_Rathaus_Elberfeld_mit_Jubil%C3%A4umsbrunnen_%281900%29_%2832776047111%29.jpg) · [Wurzen](https://commons.wikimedia.org/wiki/File:Wurzen_Ringelnatzbrunnen-01.jpg) · [Würzburg](https://commons.wikimedia.org/wiki/File:Frankoniabrunnen_Wurzburg_01.jpg)

## Sechste Recherche

„jeder Ort sollte seinen eigenen Brunnen haben“ (der Eigentümer, 24.12.2026). Wo zwei Orte denselben Bauplan in anderen Farben zeigen, bekommt einer ein eigenes Vorbild. Welche Paare noch offen waren, stand in der Liste der Doppelgänger, `node tools/brunnengleich-test.mjs --liste` zeigt dazu, wie ähnlich sie sich sehen. Die Belege stehen in den Ortszeilen weiter unten.

- Perth hatte denselben Trinkbrunnen wie Gersfeld, nur mit Hut und goldenen Ringen. Jetzt steht dort der Weavers Well, eine Quelle am Rand der Stadt mit einer niedrigen Mauer rundum. Das Foto zeigt die runden Decksteine mit weißen Flechten, den Durchgang hinten, die Steinbank und die helle Platte mit den gekreuzten Linien über dem Auslauf. Sie erinnern an das Zeichen der Weberzunft von Perth mit seinen [drei Weberschiffchen](https://www.psns.org.uk/wp-content/uploads/2024/04/Fothergill-Whats-in-a-name_.pdf). Die schwache waagrechte Linie unten fehlt im Spiel, mit ihr sah das Zeichen von weitem aus wie ein Stern. Die Mauer ist im Spiel niedriger, damit man vom Wagen hineinsieht. Auf dem Foto verdeckt sie den Fuß der Quelle, der Trog ist deshalb ergänzt.
- In Gersfeld bestand das Rohr des Brunnens aus zwei Stücken mit einem klaffenden Knick („Bei diesem Brunnen ist das Rohr kaputt.“, der Eigentümer am selben Tag). Seit der zehnten Recherche steht dort ein anderer Brunnen.
- In Seesen steht der Euro-Trinkbrunnen wie auf den [Fotos der Stadt](https://stadtverwaltung-seesen.de/index.php?FID=3000.29781.1&ModID=7&object=tx%2C3000.5): eine schlanke Säule aus gebürstetem Edelstahl, oben schräg abgeschnitten. Das Wasser kommt in einem dünnen Bogen aus der Schräge und verschwindet vorn in einem Abfluss, an der Seite läuft dunkle Schrift nach oben. Vorher stand dort eine Säule mit Becken, darauf eine weiße Kugel mit schwarzen Noppen als Fußball („Eher nach Eiscreme mit Schokosplittern drauf.“ und „Wie das Original wäre immer besser“, der Eigentümer, 28.12.2026). Das Becken ist weg. Ein richtiger Fußball mit zwölf schwarzen Fünfecken, zwanzig weißen Sechsecken und Nähten liegt jetzt neben der Säule, so groß wie ein echter. Am Original gibt es keinen, der Eigentümer hat ihn sich am selben Tag ausgesucht („Mit Fußball daneben“, „Mach den Fußball aber kleiner“). Von der Schrift ist auf den Fotos nur ein Stück zu lesen, „TRINKWASSER“ ist ergänzt. Der Ball erinnert an die EM 2024: Für jedes der 51 Spiele gab es einen Trinkbrunnen, einen davon hat Seesen gewonnen ([Liste der Gewinner](https://atiptap.org/files/240321-liste-gewinner-handout.pdf)).

## Fünfte Recherche

16 Modelle, die bisher vor allem auf einzelnen Motiven oder Erinnerungen an BrunnenTV beruhten, sind durch Miniaturen nach Ortsfotos ersetzt. Für Röttle und Warder ersetzen eine genutzte Quelle und eine ausgeführte Bohrung zwei bloße Planungen. Beide bleiben Teilvorlagen. Die Belege stehen in den jeweiligen Ortszeilen weiter unten. Die BrunnenTV-Folgen aus dem Archiv können andere Brunnen im selben Ort zeigen.

- In Hanau ersetzt der Nachbau des Ziehbrunnens vor dem Neustädter Rathaus das Märchenmotiv. In Berchtesgaden steht der Wappenlöwe über den vier Ausläufen. Der Kaiserbrunnen in Konstanz zeigt Pferd, Seehasen und den dreiköpfigen Pfau. Die Büsten der Kaiser sind angedeutet.
- In Augsburg behalten der Name „Der Ursprung“ und die Tafel ihre Bedeutung im Spiel. Der Augustusbrunnen mit seinen vier Flussfiguren ist das bauliche Vorbild. Welche Anlage 2017 zuerst im Stream zu sehen war, bleibt offen. In Kassel sind die Wasserspiele unter dem Herkules auf drei Zwischenbecken, zwei Treppenläufe und das untere Becken verkürzt.
- Der Ravensburger Rutenbrunnen hat zwei Tröge und Kinder, die Zweige hochhalten. Der Kanal aus Folge fünf bleibt als Erinnerung im Chat. In Magdeburg steht der runde Brunnen am Ulrichplatz, in Wilhelmshaven das Wasserspiel vom Theaterplatz. Die Bögen zeigen jeweils nur eine Einstellung der Düsen.
- In Funchal trägt der dunkle Obelisk eine durchbrochene Kugel. Monaco bekommt die zwei Schalen an der Place d’Armes, Miami die drei am Bayside Marketplace. Die Bekrönungen der beiden Schalenbrunnen und das Becken in Miami sind vereinfacht.
- Die Bilder aus Zürich zeigen Rosen in beiden Schalen am Münsterhof vor Ostern (siehe [Festschmuck](#festschmuck)). In Santa Monica dient die Aufnahme der blauen Trinkstation am Pier von 2013 als Vorlage. In Mailand folgt der Aufbau der „Hochzeitstorte“ vor dem Castello Sforzesco. In Arona und Los Angeles zeigen die Miniaturen jeweils eine Momentaufnahme der Wasserspiele am Safari Centre und bei The Grove.

## Vierte Recherche

Diese Runde ersetzt 220 freie Entwürfe. Bei 149 Anlagen geben Fotos, Pläne oder Texte die Form genauer vor. In Wolfsburg liegt das Rad des Pfaus als Mosaik auf dem Boden. In Meldorf tragen beide Pumpen die bunten Strickhüllen vom Foto. Für die übrigen 71 gibt es Teilvorlagen. In Suonenjoki ist zum Beispiel das Dach des früheren öffentlichen Brunnens erhalten. Der Schacht darunter ist im Spiel ergänzt. Der Lagunenbrunnen in Krausnick vereint die Hütten, Felsen und Wasserfälle eines Badebeckens auf einer Verkehrsinsel.

Die [Erinnerungen aus Zilshausen](https://www.zilshausen.de/seite/469627/erinnerungen.html) nennen zwei oder drei steinerne Tröge am alten Backhaus. Die Miniatur zeigt die beiden mit überlieferter Funktion. Eimer und Rübenkorb ergänzen die Szene.

Zwei historische Fotografien zeigen Details bis hin zum Verlauf der Fliesen und der Neigung der Wasserrinne. Für Netzschkau diente die Aufnahme von Siegfried Bregulla vom Februar 1998 als Vorlage. Die Farben der Fliesen sind frei gewählt. Für das Kartenziel Lappland steht der Ziehbrunnen in Lokka in der Gemeinde Sodankylä. Samuli Paulaharju fotografierte ihn 1937 vor dem Stall (Finnish Heritage Agency, KK3490:7130).

### Die letzten 29 Orte

Zwölf Anlagen lassen sich anhand von Bildern oder Beschreibungen genauer gestalten. Für 16 weitere belegen die Quellen einzelne Merkmale, eine Nutzung oder den Standort. Rex übernimmt einen Brunnen aus dem Kernort derselben Gemeinde. Die Spielorte zeigen die Modelle auf der jeweiligen Verkehrsinsel. Das ist keine Wegbeschreibung zum Original.

- **Rex und Petersberg.** Der Pavillon mit Sitzbank, Steinsäulen und hellen Pflasterbändern steht an der Straße An der Blumenmauer in Petersberg. Für Rex selbst ist kein öffentlicher Brunnen belegt. In der normalen Folge fragt OMI deshalb „Was macht denn dieser Brunnen in Rex? Der steht doch sonst in Petersberg!“ Der Chat verrät die Pointe vorher nicht. Petersberg selbst bekommt die dunkle Stele des Petrusbrunnens auf dem rund gepflasterten Platz. Beide Miniaturen beruhen auf Ortsfotos und Luftbildern.
- **Dorfplätze.** In Auerswalde trägt der Osterbrunnen vom Wanderweg zu Ostern bunte Eier und rosa Ketten. Dinxperlo bekommt die Bodendüsen am Prins Clausplein. In Fuldabrück zeigt das Gemeindefoto die Figurengruppe am Rathaus teilweise verdeckt. Das Luftbild ergänzt die Beckenform. In Großarl liegen die Holzrinnen des Almbrunnens über Felsen. In Kehrig sitzt das spitze Schieferdach auf einem runden Schacht. In Hemmoor ist der längliche Umriss im Luftbild erkennbar, seit der neunten Recherche auch auf einem Foto.
- **Quellen und Speicher.** Bei Elend liegen Kies und Moos im Quellbett, in Torfhaus führt der Bohlensteg um den Radauborn. Die Vorlagen stammen aus den Steckbriefen 1 und 69 des Nationalparks Harz. Das [Grenna Museum](https://www.grennamuseum.se/ellen-johansson/) beschreibt, wie Ellen Johansson in Röttle einen Hausbrunnen plante. Die Brauerei bezieht dagegen Wasser aus einer örtlichen Quelle. Die Miniatur verbindet sie mit dem Hopfen vom Röttleån. Die Findlinge und die Rankstangen sind frei ergänzt. Die Regenklappe am Finnshop auf Helgoland führt Wasser am Speicher vorbei, wenn die Zisterne voll ist. In Prora ist vom stillgelegten Zwischenspeicher der verschraubte Gussdeckel zu sehen.
- **Historische Motive.** In Dassow-Vorwerk sind der Brunnen auf dem Brink, die Eiche und die Informationstafel belegt. In Wieda erinnert die Flaschenkiste an die Mineralwasserfabrik am Bohlweg. Der Sauerbrunnen ist für 1909 belegt.
- **Zapfstellen.** In Bröllin sind die Trinkwasserstellen des Festivals am Schloss ausgeschildert. Die Wasserstelle in Hodenhagen ist saisonal, die in Hellesylt gehört zum Campingplatz und ist für Gäste bestimmt. In Köckern sind an beiden Seiten der Autobahn Wasserhähne eingetragen, in Laboe einer am Hafen. Die Gemeinde nennt für Halhjem den Fährkai und beschreibt die Schlauchanschlüsse. Das Foto zeigt eine andere Pumpstation desselben Netzes. In Pont-de-l’Isère hat der Name des Rastplatzes die Weltkugel angeregt. Diese Stationen belegen die Nutzung. Die Aufbauten sind für das Spiel entworfen.
- **Wassergewinnung und Wärme.** Für Lutterberg ist die Wassergewinnungsanlage 03152026107 verzeichnet. In Warder belegt das Profil 1725/0013/W im Geologischen Landesarchiv Schleswig-Holstein eine acht Meter tiefe Grundwasserbohrung von 1949 an einem Haus. Die Bohrung liegt unter der Erde. Ob sie anschließend als Brunnen diente und wie die Anlage über Tage aussah, ist offen. Die grüne Schwengelpumpe, das Fass mit dem Rotkehlchen und die Stockrosen in zwei Backsteinbeeten sind frei gestaltet. Die Bohrung ist vom späteren [Plan am Langwedeler Weg](https://www.warder.de/fileadmin/Gemeinde_Warder/Dateien/Bauleitplanung/B-Plan_Nr._4/Begr.pdf) zu unterscheiden. Der Ortschaftsrat von Zinnwald-Georgenfeld nennt landwirtschaftlich genutzte Brunnen. In Neustadt-Glewe zeigen zwei Bohrköpfe das Prinzip der Geothermieanlage. Rohrfarben, Ventile und Instrumente sind Modellentscheidungen.

### Quellen der vierten Recherche

Die Fotos und Beschreibungen dienen als Vorlage für eigene, vereinfachte 3D-Modelle. Die Bilder selbst gehören nicht zum Spiel. Die Texte zum Original beziehen sich nur auf belegte Merkmale. Die Modellnamen können vom amtlichen Namen abweichen. Ein † kennzeichnet eine Teilvorlage. Wo nur ein Standort belegt ist, sind Form und Schmuck frei gestaltet. Die Namen in der ersten Spalte sind die Ortskennungen der Karte.

Kartennachweise © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL. Die Luftbilder dienen der Orientierung. Die Links führen zu den jeweiligen Ausschnitten.

- Fuldabrück, Petersberg und die Vorlage für Rex – Hessische Verwaltung für Bodenmanagement und Geoinformation, DOP20
- Hemmoor – LGLN (2026), [Creative Commons Namensnennung – 4.0 International](https://creativecommons.org/licenses/by/4.0/)

| Ort | Name im Spiel | Vorlage |
| --- | --- | --- |
| Adeje | Fuente de los Tres Chorros | [OpenStreetMap](https://www.openstreetmap.org/node/4042575939) · [adeje.es](https://www.adeje.es/rutadelagua/puntos-de-interes/852-la-fuente-de-los-tres-chorros) · [Foto](https://www.tripadvisor.com/Attraction_Review-g315919-d19470212-Reviews-La_Fuente_de_los_Tres_Chorros-Adeje_Tenerife_Canary_Islands.html) |
| Ahlen | Tiere des Bergmanns | [Foto](https://commons.wikimedia.org/wiki/File:Tiere_des_Bergmanns,_Ahlen_1.jpg) |
| Aldenhoven | Pumpe Dürboslar | [Foto](https://commons.wikimedia.org/wiki/File:Aldenhoven-D%C3%BCrboslar_Denkmal-Nr._10,_St.-Ursula-Stra%C3%9Fe_%2813%29.jpg) · [de.wikipedia.org](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Aldenhoven) |
| Alfeld | Alfelder Bogenbrunnen, zu Ostern Eierbogen | [urlaub.nuernberger-land.de](https://urlaub.nuernberger-land.de/detail/id=60f12cfefa700d6cb9f9eb56) |
| Alsfeld | Grabbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Alsfeld,_Grabbrunnen,_Brunnen.JPG) |
| Auerswalde | Weißer Brunnen, zu Ostern Auerswalder Osterkrone | [Foto](https://commons.wikimedia.org/wiki/File:Osterbrunnen_Auerswalde_2025_%283%29.jpg) |
| Bacharach | Neurather Laufbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_Rheinb%C3%B6llerh%C3%BCtte_Neurath_%28Bacharach%29.jpg) · [bacharach.de](https://www.bacharach.de/en/a-laufbrunnen) |
| Bad Hindelang | Salzfahrerbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:AIMG_2592_Bad_Hindelang_Salzfahrerbrunnen.jpg) |
| Bad Kreuznach | Originalebrunnen | [bad-kreuznach.de](https://www.bad-kreuznach.de/buergerservice/tourismus-kultur-sport/stadtportraet/die-stadtoriginale-des-kornmarktbrunnens/) |
| Bad Salzig | Leonorenquelle | [Architekten](https://www.architekten-nrh.de/project/leonorenquelle/) · [romantischer-rhein.de](https://www.romantischer-rhein.de/a-leonorenquelle) · [OpenStreetMap](https://www.openstreetmap.org/node/11040265184) |
| Bad Sassendorf | Bonifatius-Brunnen | [badsassendorf.de](https://www.badsassendorf.de/de/neusta-pois/bonifatius-brunnen-am-karl-volke-platz) |
| Bad Soden-Salmünster | Major Bedding | [Foto](https://commons.wikimedia.org/wiki/File:102_Major_Bedding_Brunnen_1.jpg) |
| Baunatal | Märchenbrunnen | [OpenStreetMap](https://www.openstreetmap.org/node/493588400) · [Foto](https://baunatal.blog/in-baunatal-sprudeln-wieder-die-brunnen/) |
| Bay Lake | Epcot-Spitzen | [attractionsmagazine.com](https://attractionsmagazine.com/first-look-at-the-new-epcot-entrance-fountain-spires/) |
| Beverungen | Michaelsbrunnen | [myheimat.de](https://www.myheimat.de/essen/imagepost/brunnen-9-beverungen_i889228) |
| Bingen am Rhein | Binger Marktsäule | [Foto](https://commons.wikimedia.org/wiki/File:Bingen,_the_pharmacy_%22Adler_Apotheke%22.JPG) |
| Birx | Birxer Dorfbrunnen, zu Ostern Birxer Osterbrunnen | [rhoenkanal.de](https://rhoenkanal.de/2022/04/bunte-dorfbrunnen-in-brunnhartshausen-birx-danke-fuer-eure-fotos/) |
| Bispingen | Hofbrunnen von Wilsede | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_der_Hofstelle_Wilsede_4_%28Bispingen,_2024%29.jpg) |
| Bitterfeld-Wolfen | Teichfontäne | [mz.de](https://www.mz.de/lokal/bitterfeld/30-springbrunnen-wie-in-bitterfeld-wolfen-paten-helfen-dass-sie-sprudeln-3813750) |
| Bocholt | Bocholter Europabrunnen | [komoot.com](https://www.komoot.com/de-de/highlight/6392917) · [OpenStreetMap](https://www.openstreetmap.org/node/2683925914) |
| Bochum - Wattenscheid | Szaif-Brunnen | [kunst-im-oeffentlichen-raum-bochum.de](https://www.kunst-im-oeffentlichen-raum-bochum.de/3470.htm) · [OpenStreetMap](https://www.openstreetmap.org/node/1117370068) |
| Borken (Hessen) | Hintergasse | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen,_2,_Hintergasse,_Borken,_Schwalm-Eder-Kreis.jpg) · [Foto](https://commons.wikimedia.org/wiki/File:Brunnen,_3,_Hintergasse,_Borken,_Schwalm-Eder-Kreis.jpg) |
| Borrassà | Font dels Estudiants | [Fotos bei fontsaigua.com](https://fontsaigua.com/2026/11/15/avui-destaquem-la-font-dels-estudiants-de-borrassa/) |
| Bottrop | Stadtgartenfontäne | [Foto](https://commons.wikimedia.org/wiki/File:Bottrop_-_Im_Stadtgarten_-_Stadtgarten_04_ies.jpg) |
| Branham | Toubin-Zisterne | [downtownbrenham.com](https://downtownbrenham.com/accounts/toubin-park/) |
| Bruchsal | Joß-Fritz-Brunnen | [Foto](https://commons.wikimedia.org/wiki/File:UntergrombachBrunnenganz.jpg) |
| Bröllin | Festivalbrunnen am Schloss † | [detectclassic.com](https://detectclassic.com/festival/about/faq) |
| Burghaun | Steinbacher Dorfbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Steinbach_%28Burghaun%29,_Brunnen_Dorfstra%C3%9Fe.jpg) |
| Burnhaupt-le-Haut | Fontaine pliée | [Foto](https://commons.wikimedia.org/wiki/File:Fontaine_sur_la_place_centrale_de_Burnhaup-le-Haut.jpg) |
| Büsingen am Hochrhein | Trogbrunnen mit Steinwürfeln | [OpenStreetMap](https://www.openstreetmap.org/node/3454433596) · [Foto](https://www.gettyimages.com/photos/B%C3%BCSINGEN-AM-HOCHRHEIN) |
| Büsum | Düsenpflaster | [buesum.de](https://www.buesum.de/buesum-erleben/poi/brunnenplatz) |
| Caldes de Malavella | Font de la Vaca | [Foto](https://commons.wikimedia.org/wiki/File:Caldes_de_Malavella,_Font_de_la_Vaca.JPG) |
| Calella | Font bei Rocapins | [Foto](https://commons.wikimedia.org/wiki/File:Fuente_cerca_de_Rocapins,_Calella_-_panoramio.jpg) |
| Caorle | Fontana di Piazza Pio X | [Foto](https://commons.wikimedia.org/wiki/File:PIAZZA_PIO_X_8780.jpg) · [Foto](https://commons.wikimedia.org/wiki/File:PIAZZA_PIO_X_0237.jpg) |
| Celle | Pipenposten | [Foto](https://commons.wikimedia.org/wiki/File:Pipenposten_Gro%C3%9Fer_Plan_8695.jpg) |
| Celrà | Font del Borni | [Foto](https://commons.wikimedia.org/wiki/File:Font_del_Borni,_Celr%C3%A0_%28abril_2013%29_-_panoramio.jpg) |
| Clausthal-Zellerfeld | Marktbrunnen Altenau | [wanderhoernchen.de](https://www.wanderhoernchen.de/DIA/E6_02_FallerslebenGoettingen/Scharzfeld-Altenau/index.html) |
| Comunità montana della Valtellina di Sondrio | Fontana di Piazza Quadrivio | [visitasondrio.it](https://www.visitasondrio.it/esperienza/piazza-quadrivio/) · [rete.comuni-italiani.it](https://rete.comuni-italiani.it/foto/2008/10314) |
| Corte Belluno | Fontana 1868 | [ilgazzettino.it](https://www.ilgazzettino.it/pay/belluno_pay/cortina_l_acqua_canta_di_nuovo_nel_centro_di_cortina_e_stata_riattivata-4666970.html) · [OpenStreetMap](https://www.openstreetmap.org/node/2721631662) |
| Dassow | Brunnen auf dem Brink † | [Dassower Hefte 14, S. 20–21](https://dassow-tourismus.de/wp-content/uploads/2022/10/Heft14-Bildschirm.pdf#page=22) |
| Dautphetal | Jungfernbrunnen | [dautphetal.de](https://www.dautphetal.de/leben-freizeit/sehenswertes/jungfernbrunnen-buchenau/) |
| Dettelbach | Postplatzbrunnen | [ngz-bayern.de](https://www.ngz-bayern.de/geschichtszeichen/018-%7C-die-dettelbacher-brunnen) |
| Dettenheim | Rundschacht † | [OpenStreetMap](https://www.openstreetmap.org/way/487233629) |
| Diemelsee | Florenbicker Quell † | [OpenStreetMap](https://www.openstreetmap.org/node/6535314345) |
| Dießen am Ammersee | Steinblüte | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_am_Rathaus_Die%C3%9Fen_1.jpg) |
| Dinxperlo | Prins Clausplein | [okra.nl](https://www.okra.nl/nl/nieuws/dixperlo-town-square-opening/) |
| Dithmarschen | Strickpumpen | [alamy.com](https://www.alamy.com/brunnen-am-marktplatz-in-meldorf-image385744660.html) |
| Edertal | Vogelbrunnen am Edersee | [online-destination.de](https://www.online-destination.de/deutschland/nordhessen/waldecker-land/edertal-vogelbrunnen.html) |
| Eichenzell | Köpfebrunnen am Schlösschen | [OpenStreetMap](https://www.openstreetmap.org/way/412941966) · [Foto](https://www.blutana.de/fotos/2662-Eichenzell/14062-Brunnen-Vorplatz-Eichenzell-Schloesschenjpg) |
| Elend | Elendsbergquelle | [Nationalpark Harz, Elendsbergquelle](https://www.nationalpark-harz.de/de/downloads/schriftenreihe/Band15_Quellen.pdf#page=61) |
| Ellwangen | Priestergasse | [Foto](https://commons.wikimedia.org/wiki/File:Fountain_Priestergasse,_Ellwangen,_Germany_Mar_25,_2024_12-29-20_PM.jpeg) |
| Elmshorn | Mühlsteinbrunnen | [kunstverein-elmshorn.de](https://www.kunstverein-elmshorn.de/skulptur/manfred-sihle-wissel-muehlsteinbrunnen/) |
| Enschede | Gänse auf dem Felsen | [Foto](https://commons.wikimedia.org/wiki/File:Enschede_Fontein.jpg) |
| Erkelenz | Pumpe am Kapellchen | [Foto](https://commons.wikimedia.org/wiki/File:Erkelenz-Bellinghoven_Denkmal-Nr._51,_Am_Kapellchen_%283630%29.jpg) |
| Feldkirch | Feldkircher Marktbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Feldkirch_Marktplatz_Brunnen.jpg) |
| Feucht | Feuchter Entenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:2018_Feucht_Entenbrunnen_01.jpg) |
| Frankenmuth Township | Gunzenhausen Fountain | [frankenmuth.org](https://www.frankenmuth.org/directory/gunzenhausen-platz-fountain/) |
| Fredericksburg (Texas) | Essex-Propeller | [waymarking.com](https://waymarking.com/waymarks/WM6E08) |
| Friedrichsdorf | Houiller Platz | [Foto](https://commons.wikimedia.org/wiki/File:Friedrichsdorf_Houiller_Platz_Brunnen_1.jpg) |
| Fränkisch-Crumbach | Brunnen der Steintrommeln | [OpenStreetMap](https://www.openstreetmap.org/node/727629351) · [Foto](https://www.tripadvisor.com.br/Tourism-g9583700-Fraenkisch_Crumbach_Hesse-Vacations.html) |
| Fulda | Palaisbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Fulda_-_Brunnen_vor_dem_Palais_von_der_Tann.JPG) |
| Fuldabrück | Brunnen in Dörnhagen | [fuldabrueck.de](https://www.fuldabrueck.de/aktuelles/2025/august) · [Luftbild HVBG](https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-images.ows?VERSION=1.1.1&SERVICE=WMS&REQUEST=GetMap&SRS=EPSG%3A4326&BBOX=9.49348345%2C51.23025849%2C9.49375655%2C51.23042951&WIDTH=420&HEIGHT=420&FORMAT=image%2Fjpeg&STYLES=&LAYERS=he_dop20_rgb) |
| Gelbensande | Jagdschlosspumpe | [Foto](https://commons.wikimedia.org/wiki/File:Jagdschloss_wasserpumpe.jpg) · [de.wikipedia.org](https://de.wikipedia.org/wiki/Liste_der_Baudenkmale_in_Gelbensande) |
| Gelnhausen | Höchster Frosch | [Foto](https://commons.wikimedia.org/wiki/File:Frosch-Brunnen_GN-Hoechst.jpg) |
| Gersfeld | Brunnen an der Fliegerstraße | [Foto](https://commons.wikimedia.org/wiki/File:Gersfeld_Gersfeld_Fliegerstarsse_Well_d.png) |
| Gifhorn | Gifhorner Marktbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_am_Marktplatz_Gifhorn_2.jpg) |
| Gmund am Tegernsee | Florian | [Foto](https://commons.wikimedia.org/wiki/File:Gmund_Floriansdenkmal.JPG) |
| Greifswald | Greifenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:HGW_Zenichowski_Greifenbrunnen_002.JPG) |
| Grindelwald | Trinksäule † | [OpenStreetMap](https://www.openstreetmap.org/node/9947825750) |
| Großarl | Almbrunnen am Sinnesweg | [salzburgerland.com](https://www.salzburgerland.com/de/magazin/grossarler-sinnesweg/) |
| Großpösna | Güldengossa | [Foto](https://commons.wikimedia.org/wiki/File:Gueldengossa_Schloss.jpg) |
| Gräfenhainichen | Dreisitz | [komoot.com](https://www.komoot.com/de-de/highlight/2911561) |
| Gründau | Dorfplatzbrunnen in Lieblos | [OpenStreetMap](https://www.openstreetmap.org/node/5682867362) · [Foto](https://klaus-heim.com/projekte/dorfplatz-grundau-lieblos/) |
| Hagen | Bodelschwinghbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Hagen-Wehringhausen_Bodelschwinghbrunnen.jpg) |
| Haidt | Haidter Dorfpumpe | [mainpost.de](https://www.mainpost.de/regional/kitzingen/spende-fuer-dorfbrunnen-art-10006181) |
| Halhjem | Wasserposten am Fährkai † | [bjornafjorden.kommune.no](https://www.bjornafjorden.kommune.no/veg-vatn-avlop-og-boss/vatn-og-avlop/vassforsyning/her-finn-du-tappepunkt-for-vatn/) |
| Halsskov | Halsskovs Springvand † | [OpenStreetMap](https://www.openstreetmap.org/node/13952556216) |
| Hameln | Rattenfängerbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Hameln_New_Pier_Piper_Fountain.jpg) |
| Hammersbach | Marköbeler Brunnen † | [OpenStreetMap](https://www.openstreetmap.org/way/599279529) |
| Haunetal | Haunetaler Brunnenhaus † | [OpenStreetMap](https://www.openstreetmap.org/way/471683083) |
| Haverslev | Tiefbrunnen † | [haverslevvand.dk](https://haverslevvand.dk/information) |
| Heide | St.-Georg-Brunnen | [Foto](https://commons.wikimedia.org/wiki/File:St._Georg-Brunnen_%28Heide%29_jm20773.jpg) |
| Helgoland | Regenklappe | [Düne 1, Thorsten Falke, Bild des Tages vom 25. Februar 2020](https://www.duene1.de/) |
| Hellesylt | Wasserhahn am Zeltplatz † | [drikkeposten.no](https://drikkeposten.no/sted/drikkevann-hellesylt-camping-n13957005954/) · [OpenStreetMap](https://www.openstreetmap.org/node/13957005954) |
| Hemmoor | Steinbett am Rathausplatz | [OpenStreetMap](https://www.openstreetmap.org/node/1739610148) · [Luftbild LGLN](https://opendata.lgln.niedersachsen.de/doorman/noauth/dop_wms?VERSION=1.1.1&SERVICE=WMS&REQUEST=GetMap&SRS=EPSG%3A4326&BBOX=9.15784481%2C53.68688418%2C9.15837679%2C53.68719922&WIDTH=420&HEIGHT=420&FORMAT=image%2Fjpeg&STYLES=&LAYERS=ni_dop20) · [Foto](http://www.niederelbe.de/ostemarsch/hem0411.htm) |
| Hennigsdorf | Brunnen am Havelplatz | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_Havelplatz_Hennigsdorf_02.jpg) |
| Hermeskeil | De Perdsbor | [Foto](https://commons.wikimedia.org/wiki/File:De_Perdsbor.jpg) |
| Hilpoltstein | Brunnenmännlein, zu Ostern Osterkrone | [Foto](https://commons.wikimedia.org/wiki/File:Osterbrunnen_vor_dem_Rathaus_Hilpoltstein.JPG) |
| Hirtshals | Jepsens Plads † | [skipperposten.dk](https://skipperposten.dk/Side/Artikel/1897) · [OpenStreetMap](https://www.openstreetmap.org/node/11061472207) |
| Hodenhagen | Am Volksloh † | [OpenStreetMap](https://www.openstreetmap.org/node/12513034444) |
| Illertissen | Martinsbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Illertissen_Brunnen.JPG) |
| Inglewood | Brunnen am Rathaus | [Fotos und Beschreibung bei culturenow.org](https://culturenow.org/site/skedans) · [OpenStreetMap](https://www.openstreetmap.org/way/472440479) |
| Ismaning | Schlossparkbrunnen | [ismaning.de](https://ismaning.de/kultur-freizeit/schlossanlage/schlosspark-ismaning/) |
| Jettingen | Musikantenbrunnen | [OpenStreetMap](https://www.openstreetmap.org/way/1304106784) · [Foto](https://www.hermannbigelmayr.de/1993_Scheppach_Brunnen/Brunnen.html) |
| Jämsän seutukunta | Handpumpe von Jämsä † | [OpenStreetMap](https://www.openstreetmap.org/node/14060895412) |
| Jüchen | Brunnenplatz Gubberath † | [OpenStreetMap](https://www.openstreetmap.org/node/376387972) |
| Kajaanin seutukunta | Kajaanis Wasserrechteck | [OpenStreetMap](https://www.openstreetmap.org/way/706819936) · [Foto](https://www.reijoheikkinen.fi/kajaanin-torikaupan-vaiheita/) · [Foto 2](https://foursquare.com/v/raatihuoneentori/4ca46e5da73cb60cd0d22078) |
| Kappeln | Kappelner Stadtbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Stadtbrunnen_Kappeln_1.jpg) |
| Kehrig | Kehriger Schieferdach | [eifel.info](https://www.eifel.info/pois/ortsgemeinde-kehrig) |
| Key West | Katzentränke | [Foto](https://commons.wikimedia.org/wiki/File:Hemingway-House-08.jpg) · [secretmiami.com](https://secretmiami.com/ernest-hemingway-home-and-museum-urinal-turned-garden-fountain-for-cats-key-west/) |
| Kiel | Sprottenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_%28Frauke_Wehberg_%29_02_%2853286719774%29.jpg) |
| Kirchheim | Schachtlüfter † | [OpenStreetMap](https://www.openstreetmap.org/node/1387608482) |
| Kissimmee | Wasserbaum | [kissimmee.gov](https://www.kissimmee.gov/Parks-Recreation-Events/Parks-Trails-Public-Lands/Parks/Kissimmee-Lakefront-Park) · [deltafountains.com](https://www.deltafountains.com/portfolio/kissimmee-lakefront-park/) |
| Kranenburg | Hörnerbrunnen | [kranenburg.de](https://www.kranenburg.de/rat-verwaltung/rathaus/pressemitteilungen/unser-brunnen-sucht-ein-neues-zuhause-jetzt-standort) |
| Krausnick | Lagunenbrunnen | [tropical-islands.de](https://www.tropical-islands.de/tropical-world-gebiete/tropische-gewaesser/lagune) · [de.wikipedia.org](https://de.wikipedia.org/wiki/Tropical_Islands) · [Foto](https://www.tropical-islands.de/unsere-attraktionen/attraktionen---aktivitaeten/Lagune) |
| Kreuzlingen | Klosterhofbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_im_Hof_des_ehem._Kloster_Kreuzlingen.jpg) |
| Köckern | Rasthof-Duo † | [Köckern Ost](https://www.openstreetmap.org/node/4753911025) · [Köckern West](https://www.openstreetmap.org/node/9457725101) |
| Königstein im Taunus | Dr.-Georg-Pingler-Brunnen | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%B6nigstein,_Pingler-Brunnen.JPG) |
| Laboe | Hafenzapfstelle † | [OpenStreetMap](https://www.openstreetmap.org/node/13143964350) |
| Lahden seutukunta | Vesiurut | [fi.wikipedia.org](https://fi.wikipedia.org/wiki/Vesiurut_%28suihkul%C3%A4hde%29) |
| Lahnau | Brunnen von Waldgirmes † | [de.wikipedia.org](https://de.wikipedia.org/wiki/R%C3%B6misches_Forum_Lahnau-Waldgirmes) |
| Lake Buena Vista | Wasserkrone | [Foto](https://commons.wikimedia.org/wiki/File:Disney_Springs_%2823251296616%29.jpg) |
| Lampertheim | Friedensschalen | [Foto](https://commons.wikimedia.org/wiki/File:Friedensbrunnen_Lampertheim.jpg) |
| Langgöns | Kolbenpumpe | [Foto, unten links](https://commons.wikimedia.org/wiki/File:Jakobuskirche_(Lang-G%C3%B6ns)_Au%C3%9Fen_14.JPG) · [OpenStreetMap](https://www.openstreetmap.org/node/10116012719) |
| Lappland | Ziehbrunnen von Lokka | [Finnish Heritage Agency auf Europeana](https://www.europeana.eu/de/item/2021009/_269049D61081CD390F87EA232423E9AA) |
| Lauterbrunnen | Geranienbrunnen | [OpenStreetMap](https://www.openstreetmap.org/node/473719563) · [Foto](https://www.dreamstime.com/stock-photo-colorful-summer-view-lauterbrunnen-village-beautiful-outdoor-scene-swiss-alps-bernese-oberland-canton-bern-image95202560) |
| Leuna | Keramikbrunnen | [saalekreis.im-bild.org](https://saalekreis.im-bild.org/fotos/brunnen-wasserspiele/keramikbrunnen-leunawerke) |
| Lutterberg | Wasserfassung † | [NLWKN, Wassergewinnungsanlagen](https://www.nlwkn.niedersachsen.de/download/142364/Liste_der_Wassergewinnungsanlagen_NLWKN_Stand_20.03.2019_.pdf#page=3) |
| Lügde | Lügder Ziegenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Ziegenbrunnen,_1,_L%C3%BCgde,_Landkreis_Lippe.jpg) |
| Malente | Alte-Schmiede-Brunnen | [OpenStreetMap](https://www.openstreetmap.org/way/388734303) · [Foto](https://www.kreuzfeld-oh.de/alter-schmiede-brunnen/) |
| Marburg | Mönchsbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%B6nchsbrunnen_Marburg.jpg) |
| Markkleeberg | Fontäne im agra-Park | [OpenStreetMap](https://www.openstreetmap.org/node/6556005225) · [Foto](https://stock.adobe.com/images/springbrunnen-und-weisses-haus-im-agra-park-in-markkleeberg-am-parkteich/758387912) |
| Mazara del Vallo | Fontana Mokarta | [artbonus.gov.it](https://artbonus.gov.it/3671-fontana-di-piazza-mokarta-di-pietro-consagra.html) |
| Mdina | Stufenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Malta_-_Mdina_-_Lorenzo_Calleja_ditch_-_Il-Foss_tal-Imdina_06_ies.jpg) |
| Mellieha | Fontäne am Papstplatz | [Foto](https://commons.wikimedia.org/wiki/File:Malta_-_Mellieha_-_Misrah_iz-Zjara_tal-Papa_Gwanni_Pawlu_II_03_ies.jpg) |
| Meschede | Kleines Welttheater | [Foto](https://commons.wikimedia.org/wiki/File:Meschede_-_Kleines_Welttheater_01.jpg) |
| Mittweida | Friedensengel | [Foto](https://commons.wikimedia.org/wiki/File:Mittweida_Marktbrunnen-03.jpg) |
| Mogendorf | Gussbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Mogendorf,_gusseiserner_Brunnen.JPG) |
| Molde | Rosepiken | [romsdal-sogelag.no](https://www.romsdal-sogelag.no/minnesmerke/rosepiken/37) |
| Monheim | Gänselieselbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Gaenselieselbrunnen.jpg) |
| Mülheim an der Ruhr | Reiherbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BClheim_Reiherbrunnen_%28Herbert_K%C3%BChn%29.jpg) |
| Münster | St.-Michaels-Brunnen | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Michaelisplatz,_Michaelisbrunnen_--_2022_--_0208.jpg) |
| Narbonne | Fontaine du Forum | [Foto](https://commons.wikimedia.org/wiki/File:Narbonne_-_Place_du_Forum_-_R%C3%A9plique_de_la_fontaine_du_XVII.jpg) |
| Netzschkau | Wandbrunnen der Badeanstalt | [Deutsche Fotothek](https://www.deutschefotothek.de/documents/obj/33092380) |
| Neuhausen am Rheinfall | Burgunwiese † | [OpenStreetMap](https://www.openstreetmap.org/way/1172568686) |
| Neuhof | Brunnen am Dallesplatz | [neuhof-fulda.de](https://www.neuhof-fulda.de/freizeit-vereine/freizeit/) · [OpenStreetMap](https://www.openstreetmap.org/node/8286134535) |
| Neustadt-Glewe | Erdwärme † | [tiefegeothermie.de](https://www.tiefegeothermie.de/projekte/neustadt-glewe) · [deutschlandfunk.de](https://www.deutschlandfunk.de/gruener-strom-aus-heissem-wasser-100.html) |
| Neuwied | Neuwieder Marktbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Neuwied_088.jpg) |
| Norderstedt | Reptilienbrunnen | [norderstedt.de](https://www.norderstedt.de/Politik-und-Rathaus/Rathaus-und-Verwaltung/Ansprechpartnerinnen-und-Ansprechpartner-von-A-Z/Hans-Joachim-Frielinghaus-geb-1937-Reptilienbrunnen-1997-.php?object=tx,3224.117.1&ModID=9&FID=3224.263.1&NavID=1087.93&alpha=R&kat=1%2C&sfort=1&sfplz=1) |
| Nossen | Nossener Marktbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Nossen_Rathaus_%2801-3%29.jpg) |
| Nürburg | Burgplatz (erschlossen) | [Foto](https://commons.wikimedia.org/wiki/File:Mapillary_(275552435163789,_YqNy7xTeIMbnXEcmtu4FiD)_(teddy73)_2023-06-24_12H43M15S000.jpg) · [de.wikipedia.org](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_N%C3%BCrburg) |
| Offenbach am Main | Sprudelstein | [offenbach.de](https://www.offenbach.de/gaeste/sehenswert/veranstaltungen-34/brunnen-am-marktplatz.php?loc=de) |
| Offenburg | Hexenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Offenburg_Hexenbrunnen.jpg) |
| Osaka | Utsubo-Kaskade | [Foto](https://commons.wikimedia.org/wiki/File:Fountain_Utsubo-Park1.jpg) |
| Osijek | Wasserplatz von Osijek | [Foto](https://commons.wikimedia.org/wiki/File:Osjecka_fontana.jpg) |
| Palma | Font de les Tortugues | [mapquest.com](https://www.mapquest.com/es/la-fuente-de-las-tortugas-525339729) |
| Perth (Schottland) | Weavers Well | [Foto](https://commons.wikimedia.org/wiki/File:Spring_at_Woodlands_-_geograph.org.uk_-_1228503.jpg) vom 30. März 2009 · [OpenStreetMap](https://www.openstreetmap.org/node/698800112) |
| Petersberg | Petrus im Kreis | [OpenStreetMap](https://www.openstreetmap.org/node/13955923887) · [Luftbild HVBG](https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-images.ows?VERSION=1.1.1&SERVICE=WMS&REQUEST=GetMap&SRS=EPSG%3A4326&BBOX=9.71159816%2C50.55794248%2C9.71209404%2C50.55825752&WIDTH=530&HEIGHT=530&FORMAT=image%2Fjpeg&STYLES=&LAYERS=he_dop20_rgb) |
| Petra | Nymphäum von Petra | [madainproject.com](https://madainproject.com/nymphaeum_%28petra%29) · [Foto](https://commons.wikimedia.org/wiki/File:Nymphaeum_Petra_Jordan1275.jpg) · [Foto](https://commons.wikimedia.org/wiki/File:Petra_Nymphaeum_2399.jpg) |
| Pfungstadt | Wasserzeile † | [OpenStreetMap](https://www.openstreetmap.org/way/1479813876) |
| Pohlheim | Brunnenkammer in Grüningen | [Foto](https://commons.wikimedia.org/wiki/File:Brunnenkammer_(Gr%C3%BCningen)_01.JPG) · [de.wikipedia.org](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Pohlheim) |
| Pont-de-l'Isère | Am 45. Breitengrad † | [whereitsfree.com](https://whereitsfree.com/france/pont-de-l-isere-26/eau-potable) · [OpenStreetMap](https://www.openstreetmap.org/node/4858513671) |
| Prora | Schacht am Kieköwerberg | [bodendenkmal.wordpress.com](https://bodendenkmal.wordpress.com/2020/01/28/das-wasserwerk-auf-dem-kiekowerberg-in-prora/) |
| Rex | An der Blumenmauer † | [Luftbild HVBG, An der Blumenmauer in Petersberg](https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-images.ows?VERSION=1.1.1&SERVICE=WMS&REQUEST=GetMap&SRS=EPSG%3A4326&BBOX=9.71293913%2C50.56020698%2C9.71342087%2C50.56051302&WIDTH=530&HEIGHT=530&FORMAT=image%2Fjpeg&STYLES=&LAYERS=he_dop20_rgb) |
| Riedstadt | Goller Brünchen † | [OpenStreetMap](https://www.openstreetmap.org/node/348747435) |
| Romanshorn | Wasserkugel | [Foto](https://commons.wikimedia.org/wiki/File:CHE_%E2%80%94_TG_%E2%80%94_Bezirk_Arbon_%E2%80%94_Gemeinde_Romanshorn_%E2%80%94_Romanshorn_Stadt_%E2%80%94_Seepark_%28Asco-Brunnen_%C2%B7_anim.%29_%E2%80%94_Mattes_2022-07-31.gif) |
| Rovaniemi | Fontänen im Kirkkolampi | [facebook.com](https://www.facebook.com/thisisrovaniemi/posts/suihkul%C3%A4hde-fountain-kirkkolampi-96100-rovaniemi-lapland-finland-august-2026phot/1546618137263417/) · [fi.wikipedia.org](https://fi.wikipedia.org/wiki/Kirkkolampi_%28Rovaniemi%29) |
| Roßhaupt | Fontána v Rozvadově † | [OpenStreetMap](https://www.openstreetmap.org/way/1025814160) |
| Rumia | Fontanna w Janowie | [rumia.eu](https://rumia.eu/fontanna-w-janowie-zostala-uruchomiona-po-rocznej-przerwie) |
| Rust | Figurenbrunnen Rust | [OpenStreetMap](https://www.openstreetmap.org/node/3051026242) · [Foto](https://www.rust.de/leben-in-rust/die-gemeinde) |
| Röttle | Brauereiquelle † | [Visit Småland, Röttle Bryggeri](https://www.visitsmaland.se/upptack/rottle-by-bjuder-pa-bade-natur-och-kultur/) |
| Rüdersdorf bei Berlin | Brunnen am Marktplatz | [OpenStreetMap](https://www.openstreetmap.org/way/321907894) · [Foto](https://www.ruedersdorf.de/news/2026/06-jun/brunnen-am-marktplatz/) |
| Sankt Tönis | Maart-Pomp | [toenisvorst.de](https://www.toenisvorst.de/service-portal-und-verwaltung/pressemeldungen/erster-trinkwasserbrunnen-toenisvorst-ist-eroeffnet) |
| Santo Domingo Este | Dos fuentes † | [OpenStreetMap](https://www.openstreetmap.org/way/227021100) · [OpenStreetMap](https://www.openstreetmap.org/way/227021098) |
| Scharbeutz | Ostseeplatz-Brunnen | [ostseepoints.de](https://ostseepoints.de/listing/ostseeplatz-brunnen-scharbeutz-378) · [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_Ostseeplatz_Scharbeutz_1.jpg) |
| Schlitz | Bornschorsch | [schlitz.de](https://www.schlitz.de/tourismus/historisches-erleben/historischer-stadtrundgang/9b-marktbrunnen/) |
| Schlüchtern | Distelrasen-Brunnen | [Foto](https://commons.wikimedia.org/wiki/File:Distelrasen_Brunnen_Schluechtern.jpg) |
| Schriesheim | Weinlese | [Foto](https://commons.wikimedia.org/wiki/File:Heidelberger_Stra%C3%9Fe_10_%28Schriesheim%29.JPG) |
| Schwangau | Schwan im Grünen | [Foto](https://commons.wikimedia.org/wiki/File:HohenSchwangauBrunnen2.jpg) |
| Seesen | Euro-Trinkbrunnen † | [Fotos der Stadt Seesen](https://stadtverwaltung-seesen.de/index.php?FID=3000.29781.1&ModID=7&object=tx%2C3000.5) · [OpenStreetMap](https://www.openstreetmap.org/node/12361718024) |
| Siegen | Rubensbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Rubensbrunnen_Siegen.jpg) |
| Singen (Hohentwiel) | Narrenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Singen_-_Hohgarten_-_Narrenbrunnen_01_ies.jpg) |
| Sinsheim - Reihen | Lindenbrunnen † | [OpenStreetMap](https://www.openstreetmap.org/node/2612442007) |
| Sirmione | Pozzo di Sirmione | [Foto](https://commons.wikimedia.org/wiki/File:Fontana_in_Sirmione.JPG) |
| Sisä-Savon seutukunta | Kaivokatos † | [Foto](https://commons.wikimedia.org/wiki/File:Suonenjoen_asemapuiston_huvimaja_-_entinen_yleisen_kaivon_katos,_puistoon_1887_-_Asemapuisto,_Asemakatu_%2814%29_-_Suonenjoki.jpg) |
| Slubice | Plac Przyjaźni | [pl.wikipedia.org](https://pl.wikipedia.org/wiki/Plac%20Przyja%C5%BAni%20w%20S%C5%82ubicach?uselang=en) |
| Solingen | Krötenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Solingen_Burg_-_Schloss_Burg_-_Innenhof_15_ies.jpg) |
| Sosberg | Sosberger Dorfbrunnen, im Advent Sosberger Adventsbrunnen | [sosberg.de](https://sosberg.de/advent-advent) |
| St. Goar | Hambrunnen | [Foto und Text der Stadt](https://www.stadt-st-goar.de/stadtrundgang-tafel-12/) |
| St. Goarshausen | Burgzisterne † | [OpenStreetMap](https://www.openstreetmap.org/node/13081384801) |
| St. Wendel | Steinkugel | [Foto](https://commons.wikimedia.org/wiki/File:Kugelbrunnen_St._Wendel.JPG) |
| Staufen im Breisgau | Fahnenträger | [Foto](https://commons.wikimedia.org/wiki/File:Staufen06.jpg) |
| Stor-Elvdal | Waldpumpe † | [OpenStreetMap](https://www.openstreetmap.org/node/9998043854) |
| Stralsund | Mägdebrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_F%C3%A4hrstr_26_%28Stralsund%29_M%C3%A4gdebrunnen%26G%C3%BCnter_Kaden%262003.jpg) |
| Stuer | Burgschacht | [stuer-archiv.de](https://stuer-archiv.de/die-wasserburg-stuer/stuer_brunnen/) |
| Sylt | Wilhelmine | [sylt.de](https://www.sylt.de/poi/wilhelmine) |
| São Vicente | Brunnen der Praça Nova | [OpenStreetMap](https://www.openstreetmap.org/way/557157625) · [Foto](https://www.alamy.com/stock-photo-praca-nova-in-mindelo-sao-vicente-cape-verde-islands-africa-43568168.html) |
| Teplice | Fontána Pampeliška | [Foto](https://commons.wikimedia.org/wiki/File:C%C3%ADsa%C5%99sk%C3%A9_l%C3%A1zn%C4%9B_-_font%C3%A1na.JPG) |
| The Colony | Grandscape Fountain | [grandscape.com](https://www.grandscape.com/explore-grandscape/fountain/) · [facebook.com](https://www.facebook.com/GrandscapeTexas/posts/the-fountain-its-so-much-more-than-a-beautiful-display-of-dancing-water-at-night/2071802269587762/) · [Foto](https://www.yallneedtoseethis.com/2020/08/grandscape-colony.html) |
| Thun | Wasserträgerin | [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_zur_Wassertr%C3%A4gerin_in_Thun.jpg) |
| Titisee-Neustadt | Uhrmacherbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Neustadt-_Uhrmacherbrunnen_-_LABW_-_Staatsarchiv_Freiburg_W_134_Nr._073271a.jpg) |
| Tokio | Wadakura-Brunnen | [Foto](https://commons.wikimedia.org/wiki/File:Wadakura_Fountain_park_1_2024_02.jpg) |
| Torfhaus | Radauborn | [Nationalpark Harz, Radauborn](https://www.nationalpark-harz.de/de/downloads/schriftenreihe/Band15_Quellen.pdf#page=197) |
| Trondheim | Ung mor med barn | [Foto](https://commons.wikimedia.org/wiki/File:Ung_mor_med_barn_-_Ilaparken_%28ca._1965_-_1985%29_%2816475547636%29.jpg) |
| Vaduz | Brunnen am Roten Haus | [Foto](https://commons.wikimedia.org/wiki/File:2018-10-05_Liechtenstein,_Vaduz,_Brunnen_am_Roten_Haus_%28KPFC%29_01.jpg) |
| Veitsbronn | Rathauswache | [Foto](https://commons.wikimedia.org/wiki/File:Rathausbrunnen_Veitsbronn.JPG) |
| Verwaltungsgemeinschaft Bad Mergentheim | Milchlingsbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Marktplatz,_Marktbrunnen_Bad_Mergentheim_20230104_0254.jpg) |
| Vilnius | Rathausplatzfontäne | [Foto](https://commons.wikimedia.org/wiki/File:Fountain_in_Town_hall_square1.JPG) |
| Volente (Texas) | Wasserpilz mit Krokodil | [terrafunded.com](https://terrafunded.com/wells/places/volente-tx) · [Foto](https://austinfunforkids.com/the-best-water-parks-for-families-in-austin/) · [Foto 2](https://romanticspotsaustin.com/spots/volente-beach/) |
| Volkmarsen | Sauerbrunnen | [sauerbrunnen-volkmarsen.de](https://www.sauerbrunnen-volkmarsen.de/) · [Foto](https://www.volkmarsen.de/tourismus/sauerbrunnen/) |
| VVG der Stadt Riedlingen | Riedlinger Georg | [Foto](https://commons.wikimedia.org/wiki/File:Georgsbrunnen_%28Riedlingen%29.jpg) |
| Wacken | Förderbrunnen von Wacken | [wasserwerk-wacken.de](https://wasserwerk-wacken.de/wasserinfos/) |
| Waldbreitbach | Schmiedebrunnen † | [OpenStreetMap](https://www.openstreetmap.org/node/7512703679) |
| Walldorf | Erzählbrunnen | [moerfelden-walldorf.de](https://www.moerfelden-walldorf.de/de/rathaus/daten-fakten/stadtgeschichte/walldorfer-brunnen-erzaehlt/) |
| Warder | Stockrosenpumpe † | [LfU-SH, Archivnummer 1725/0013/W](https://umweltgeodienste.schleswig-holstein.de/WFS_UWAT?service=wfs&version=2.0.0&request=GetFeature&typeNames=app:bohrpunkte&srsName=urn:ogc:def:crs:EPSG::4326&bbox=54.21400,9.88490,54.21404,9.88496,urn:ogc:def:crs:EPSG::4326) · [Bohrungen in Schleswig-Holstein](https://opendata.schleswig-holstein.de/dataset/bohrungen-in-schleswig-holstein) (LfU-SH, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) |
| Warstein | Warsteiner Marktbrunnen | [Planer](https://wplusf.de/project/marktplatz-dr-segin-platz-warstein-2/) · [OpenStreetMap](https://www.openstreetmap.org/node/3249374371) |
| Weeze | Wember Wandbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Weeze_Wemb_-_Schulstra%C3%9Fe_03_ies.jpg) |
| Weingarten | Kindlesbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Weingarten_Kindlesbrunnen_Liebfrauenstra%C3%9Fe.jpg) |
| Werl | Salinenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Salinenbrunnen_in_Werl.jpg) |
| Werne | Sprichwörterbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Werne-12-07-08_021.JPG) |
| Wieda | Sauerbrunnen am Bohlweg † | [Chronik Wieda, Sauerbrunnen](https://chronik-wieda.de/Chronik-Wieda.pdf#page=8) |
| Witzenhausen | Kump | [OpenStreetMap](https://www.openstreetmap.org/node/417311089) · [Festrede zu 800 Jahren Stadt](https://www.witzenhausen.eu/wp-content/uploads/2025/04/Muehlhausen-Witzenhausen-800-Jahre-Publikation-002.pdf) · [Foto](https://www.hna.de/lokales/witzenhausen/witzenhausen-ort44473/brunnen-auftakt-erntefest-witzenhausen-5361359.html) · [Foto 2](https://www.geneanet.org/cartes-postales/view/7732216) |
| Wolfsburg | Pfauenbrunnen | [Foto](https://commons.wikimedia.org/wiki/File:Wolfsburg_Pfauenbrunnen.jpg) |
| Wurster Nordseeküste | Ebbe und Flut † | [OpenStreetMap](https://www.openstreetmap.org/node/6335447654) |
| Wyk auf Föhr | Seehund-Brunnen | [OpenStreetMap](https://www.openstreetmap.org/way/1178285185) · [tripadvisor.com](https://www.tripadvisor.com/Attraction_Review-g1053755-d8670310-Reviews-Rathaus_Mit_Seehundbrunnen-Wyk_auf_Foehr_Foehr_North_Friesian_Islands_Schleswig_.html) · [Foto](https://www.ferienhaus-insel-foehr.de/fotos-von-wyk.html) |
| Wächtersbach | Schlossfontäne | [komoot.com](https://www.komoot.com/de-de/highlight/6686366) |
| Zernez | Trinkbrunnen von Zernez | [Foto](https://commons.wikimedia.org/wiki/File:Trinkbrunnen_in_Zernez.jpg) |
| Zilshausen | Laufbrunnen am Backes | [zilshausen.de](https://www.zilshausen.de/seite/469627/erinnerungen.html) |
| Zinnwald-Georgenfeld | Feldbrunnen † | [Stellungnahme des Ortschaftsrats](https://www.rathaus-altenberg.de/bilder/2025/10/20250828-stellungnahme-stadt-altenberg-zinnwald-lithium-gmbh-rvp.pdf#page=71) |
| Èze | Fontaine du village | [Foto](https://commons.wikimedia.org/wiki/File:France-002771B_-_Fountain_%2815796576619%29.jpg) |

## Dritte Recherche

Die folgenden 61 Miniaturen beruhen auf Denkmalverzeichnissen, Beschreibungen von Brunnen und Einträgen über die Orte. Die Quelle belegt jeweils das Vorbild. In Amsterdam sind etwa die 42 Düsen in drei Metallstreifen dokumentiert, in Bremerhaven die Anordnung der sieben Stelen und in Heftrich sogar der ausgetauschte Trog.

Nicht überall ist die gesamte Gestalt überliefert. Bei den mit † gekennzeichneten Orten waren nur Name, Standort, Material oder einzelne Motive bekannt. Das Spiel ergänzt jeweils einen eigenen Entwurf. Viele dieser Entwürfe, etwa in Davos, Soltau, Bad Arolsen und Schneverdingen, sind inzwischen nach Fotos ersetzt (siehe [Achte](#achte-recherche) und [Neunte Recherche](#neunte-recherche)). Der Brunnen in Idstein steht im Ortsteil Heftrich.

| Ort | Name im Spiel | Vorlage |
| --- | --- | --- |
| Alsdorf | Karnevalsbrunnen | [Alsdorf](https://de.wikipedia.org/wiki/Alsdorf) · [Foto](https://www.festkomitee-alsdorf.de/karnevalsbrunnen.htm) · [Foto 2](http://www.alsdorf-online.de/fotosausalsdorf/sehenswuerdigkeiten/strasse.php/Karnevalsbrunnen) |
| Altdorf bei Nürnberg | Wallensteinbrunnen | [Altdorf bei Nürnberg](https://de.wikipedia.org/wiki/Altdorf_bei_N%C3%BCrnberg) · [Foto](https://commons.wikimedia.org/wiki/File:Altdorf_bei_N%C3%BCrnberg_-_Wallensteinbrunnen_-_1.jpg) |
| Amsterdam | Fontein Haarlemmerplein | [Fontein Haarlemmerplein](https://nl.wikipedia.org/wiki/Fontein_Haarlemmerplein) · [Foto](https://commons.wikimedia.org/wiki/File:2023_Fontein_Haarlemmerplein,_Asd_%282%29.jpg) |
| Arnhem | AKU-fontein | [Willemsplein (Arnhem)](https://nl.wikipedia.org/wiki/Willemsplein_%28Arnhem%29) · [Foto](https://commons.wikimedia.org/wiki/File:Arnhem_-_AKU_Fontein_Willemsplein.JPG) |
| Bad Arolsen | Kreuslerbrunnen | [Liste der Kulturdenkmäler in Bad Arolsen](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Bad_Arolsen) · [Foto](https://commons.wikimedia.org/wiki/File:Kreuslerbrunnen_%28Bad_Arolsen%29.jpg) |
| Bad Godesberg | Draitschbrunnen an der Brunnenallee | [Draitschbrunnen](https://de.wikipedia.org/wiki/Draitschbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Brunnenausschank_wp.jpg) |
| Bad Orb | Rad am Marktbrunnen | [Bad Orb](https://de.wikipedia.org/wiki/Bad_Orb) · [Foto](https://commons.wikimedia.org/wiki/File:Bad_Orb,_Marktplatz,_Marktbrunnen-20170126-002.jpg) |
| Bad Salzschlirf | Bonifaziusbrunnen | [Bad Salzschlirf](https://de.wikipedia.org/wiki/Bad_Salzschlirf) · [Foto](https://www.badsalzschlirf.de/aktuelles/presse/sachstand-bonifaziusbrunnen-ein-schwieriger-fall-vor-der-klaerung/) |
| Bad Windsheim | Schöner Brunnen am Weinmarkt | [Liste der Baudenkmäler in Bad Windsheim](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Bad_Windsheim) · [Foto](https://commons.wikimedia.org/wiki/File:Bad_Windsheim,_Weinmarkt,_Brunnen-20160821-001.jpg) |
| Baden-Baden | Wasserkunstanlage Paradies | [Wasserkunstanlage Paradies](https://de.wikipedia.org/wiki/Wasserkunstanlage_Paradies) · [Foto](https://commons.wikimedia.org/wiki/File:Baden-Baden-Wasserkunst_Paradies-07-abwaerts-2013-gje.jpg) · [Foto der Bögen](https://commons.wikimedia.org/wiki/File:Baden-Baden-Wasserkunst_Paradies-17-aufwaerts-2013-gje.jpg) |
| Bilbao | Fuente de Doña Casilda | [Doña Casilda Iturrizar park](https://en.wikipedia.org/wiki/Do%C3%B1a_Casilda_Iturrizar_park) · [Foto](https://commons.wikimedia.org/wiki/File:Fountain_at_Do%C3%B1a_Casilda_de_Iturrizar_park,_Bilbao_%2826306515004%29.jpg) |
| Binz | Brunnen an der Normaluhr | [Binz](https://de.wikipedia.org/wiki/Binz) · [Foto](https://niessen-la.de/portfolio/hauptstrasse-binz/) |
| Bischofsheim in der Rhön | Eisenplatten am Markt | [Bischofsheim an der Rhön](https://de.wikipedia.org/wiki/Bischofsheim_an_der_Rh%C3%B6n) · [Foto](https://commons.wikimedia.org/wiki/File:Bischofsheim_an_der_Rh%C3%B6n,_Marktplatz,_Brunnen-001.jpg) · [Foto](https://commons.wikimedia.org/wiki/File:Bischofsheim_an_der_Rh%C3%B6n,_Marktplatz,_Brunnen-003.jpg) |
| Bludenz | Nepomukbrunnen | [Bludenz](https://de.wikipedia.org/wiki/Bludenz) · [Foto](https://commons.wikimedia.org/wiki/File:Bludenz_Nepomukbrunnen.JPG) |
| Bremerhaven | Großer Wagen am Stadtpark | [Liste der Brunnen der Stadt Bremerhaven](https://de.wikipedia.org/wiki/Liste_der_Brunnen_der_Stadt_Bremerhaven) · [Foto](https://commons.wikimedia.org/wiki/File:Sternbild_Gr_Wagen_Br_20250629_2.jpg) |
| Béziers | Fontaine du Titan | [Plateau des poètes (Béziers)](https://fr.wikipedia.org/wiki/Plateau_des_po%C3%A8tes_%28B%C3%A9ziers%29) · [Foto](https://commons.wikimedia.org/wiki/File:Fountain_of_Titan,_B%C3%A9ziers.jpg) |
| Bühl | Stadtgarten-Brunnen | [Bühl](https://de.wikipedia.org/wiki/B%C3%BChl) · [Foto](https://commons.wikimedia.org/wiki/File:Buehl-Stadtgarten-Brunnenanlage_und_Denkmal_f%C3%BCr_Gro%C3%9Fherzog_Friedrich_von_Baden-08-2023-gje.jpg) |
| Callenberg | Kunz von Kaufungen † | [Callenberg](https://de.wikipedia.org/wiki/Callenberg) |
| Coburg | Spenglersbrunnen | [Marktplatz (Coburg)](https://de.wikipedia.org/wiki/Marktplatz_%28Coburg%29) |
| Cuxhaven | Ziegelbrunnen an der Alten Liebe | [Liste der Brunnen in Cuxhaven](https://de.wikipedia.org/wiki/Liste_der_Brunnen_in_Cuxhaven) · [Foto im Stadtwiki](https://cuxpedia.de/index.php?title=Datei:Brunnen_alte_liebe.jpg) |
| Davos | Skistürze-Brunnen | [Davos](https://de.wikipedia.org/wiki/Davos) · [Foto](https://commons.wikimedia.org/wiki/File:Davos_%E2%80%93_Evang._%E2%80%93ref._Kirche_und_Skist%C3%BCrze-Brunnen_-_panoramio.jpg) |
| Dreieich | Schneckenbrunnen in Buchschlag | [Liste der Kulturdenkmäler in Dreieich](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Dreieich) · [Foto](https://commons.wikimedia.org/wiki/File:Buchschlag,_Schneckenbrunnen.jpg) |
| Eckernförde | Gefion-Brunnen | [Gefion (Schiff, 1844)](https://de.wikipedia.org/wiki/Gefion_%28Schiff,_1844%29) · [Foto](https://de.wikipedia.org/wiki/Gefion-Brunnen_(Eckernf%C3%B6rde)) |
| Eltville am Rhein | Ziehbrunnen in der Kirchgasse | [Liste der Kulturdenkmäler in Eltville am Rhein](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Eltville_am_Rhein) |
| Eschborn | Dorfbrunnen zur Ersterwähnung | [Eschborn](https://de.wikipedia.org/wiki/Eschborn) · [Foto](https://commons.wikimedia.org/wiki/File:Eschborn_-_Brunnen.jpg) |
| Flörsheim am Main | Berliner Brunnen am Main | [Flörsheim am Main](https://de.wikipedia.org/wiki/Fl%C3%B6rsheim_am_Main) |
| Friedrichshafen | Buchhornbrunnen | [Stadt Friedrichshafen](https://audioguide.friedrichshafen.de/eng/overview/detail/fuid/294/sight/buchhorn-fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Buchhornbrunnen_auf_dem_Adenauerplatz_in_Friedrichshafen_(2021).jpg) |
| Friedrichstadt | Brunnenhäuschen am Markt | [Friedrichstadt](https://de.wikipedia.org/wiki/Friedrichstadt) · [Foto](https://commons.wikimedia.org/wiki/File:01_Friedrichstadt_1986_%2815444827343%29.jpg) |
| Geiselwind | Johannisbrunnen | [Geiselwind](https://de.wikipedia.org/wiki/Geiselwind) · [Foto](https://de.wikipedia.org/wiki/Johannisbrunnen_(Geiselwind)) · [Foto 2](https://www.steigerwaldtourismus.com/steigerwald/orte/geiselwind) |
| Horn-Bad Meinberg | Brunnentempel im Kurpark | [Horn-Bad Meinberg](https://de.wikipedia.org/wiki/Horn-Bad_Meinberg) · [Foto](https://commons.wikimedia.org/wiki/File:Bad_Meinberg_Kurpark_Brunnenhaus.jpg) |
| Idstein | Laufbrunnen in Heftrich | [Liste der Kulturdenkmäler in Idstein](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Idstein) · [Foto](https://commons.wikimedia.org/wiki/File:Heftrich_Brunnen.JPG) |
| Jakobsbad | Jakobsbrunnen am Kronberg | [Jakobsbad](https://de.wikipedia.org/wiki/Jakobsbad) · [Foto](https://www.wandersite.ch/Tageswanderung/412_Appenzell.html) |
| Kapstadt | Adderley Street Fountain | [Adderley Street](https://en.wikipedia.org/wiki/Adderley_Street) · [Foto](https://commons.wikimedia.org/wiki/File:Adderley_Street_Fountain.jpg) |
| Kleve | Schwanenbrunnen | [Kleve](https://de.wikipedia.org/wiki/Kleve) · [Foto](https://commons.wikimedia.org/wiki/File:Kleve_Schlo%C3%9Fberg_Schwanenbrunnen_Alfred_Sabisch_PM21-01.jpg) |
| Königsbrunn | Historischer Königsbrunnen | [Königsbrunn](https://de.wikipedia.org/wiki/K%C3%B6nigsbrunn) · [Foto](https://www.koenigsbrunn.de/meine-stadt/geschichte/koenigsbrunner-brunnen/) |
| Lahnstein | Eiserner Pumpbrunnen | [Liste der Kulturdenkmäler in Lahnstein](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Lahnstein) · [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_bei_Hintermauergasse_19.jpg) |
| Landshut | Narrenbrunnen an der Altstadt | [Altstadt (Landshut)](https://de.wikipedia.org/wiki/Altstadt_%28Landshut%29) · [Foto](https://commons.wikimedia.org/wiki/File:Narrenbrunnen,_Landshut,_Alemania,_2024-03-31,_DD_33.jpg) |
| Lörrach | Marktbrunnen aus Jurakalk | [Lörracher Skulpturenweg](https://de.wikipedia.org/wiki/L%C3%B6rracher_Skulpturenweg) · [Foto](https://loerrach-stadtwege.de/station/marktbrunnen/) |
| Malmö | Fem fontäner och ett klot | [Gustav Adolfs torg, Malmö](https://sv.wikipedia.org/wiki/Gustav_Adolfs_torg,_Malm%C3%B6) · [Foto](http://sivertlindblom.se/folio/offentliga-arbeten/exteriorer/gustav-adolfs-torg-malmo-2002/) |
| Newport Beach | Iris Fountain | [Fashion Island](https://en.wikipedia.org/wiki/Fashion_Island) · [Foto](https://www.youtube.com/watch?v=rpPCZhsk80A) |
| Paderborn | Neptun am Dom | [Paderborn](https://de.wikipedia.org/wiki/Paderborn) · [Foto](https://commons.wikimedia.org/wiki/File:Neptunbrunnen_Paderborn-2.jpg) |
| Pfronten | Brunnen mit Bub und Mädchen | [Liste der Baudenkmäler in Pfronten](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Pfronten) · [Foto](https://www.fotocommunity.de/photo/brunnen-in-pfronten-torsten-b/1840481) |
| Prien am Chiemsee | Katharina am Markt | [Liste der Baudenkmäler in Prien am Chiemsee](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Prien_am_Chiemsee) · [Foto](https://commons.wikimedia.org/wiki/File:Marktbrunnen_%28Prien_a._Chiemsee%29.JPG) |
| Rastatt | Bernhardusbrunnen | [Bernhardusbrunnen](https://de.wikipedia.org/wiki/Bernhardusbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Rastatt-Bernhardusbrunnen-02-2023-gje.jpg) |
| Rattenberg | Notburgabrunnen | [Liste der denkmalgeschützten Objekte in Rattenberg (Tirol)](https://de.wikipedia.org/wiki/Liste_der_denkmalgesch%C3%BCtzten_Objekte_in_Rattenberg_%28Tirol%29) · [Foto](https://commons.wikimedia.org/wiki/File:Rattenberg_-_Notburga-Brunnen_1.jpg) |
| Rendsburg | Gerhard-Brunnen | [Rendsburg](https://de.wikipedia.org/wiki/Rendsburg) · [Foto](https://www.architektur-bildarchiv.de/image/Gerhard-Brunnen-Rendsburg-137538.html) |
| Reutte (Österreich) | Florian am Kög | [Liste der denkmalgeschützten Objekte in Reutte](https://de.wikipedia.org/wiki/Liste_der_denkmalgesch%C3%BCtzten_Objekte_in_Reutte) · [Foto](https://commons.wikimedia.org/wiki/File:Reutte,_Floriansbrunnen,_1.jpeg) |
| Rüdesheim | Säulenpumpe am Rhein | [Liste der Kulturdenkmäler in Rüdesheim am Rhein](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_R%C3%BCdesheim_am_Rhein) |
| Schneverdingen | Stadtbrunnen mit Baumstumpf | [Schneverdingen](https://de.wikipedia.org/wiki/Schneverdingen) · [Foto](https://www.mueller-belecke.de/pages/gallery/stadtbrunnen53.html) · [Foto 2](https://www.schneverdingen.de/desktopdefault.aspx/tabid-7272/13706_read-53577/) |
| Seefeld in Tirol | Maria am Dorfplatz | [Liste der denkmalgeschützten Objekte in Seefeld in Tirol](https://de.wikipedia.org/wiki/Liste_der_denkmalgesch%C3%BCtzten_Objekte_in_Seefeld_in_Tirol) · [Foto](https://commons.wikimedia.org/wiki/File:Seefeld_Dorfplatz_Brunnen_01.jpg) |
| Soest | Freiligrath-Brunnen | [Soest](https://de.wikipedia.org/wiki/Soest) · [Foto](https://commons.wikimedia.org/wiki/Category:Freiligrath_Gedenkbrunnen_(Soest)) · [Foto 2](https://wikimapia.org/30540542/de/Freiligrathbrunnen) |
| Soltau | Heiratsbrunnen | [Soltau](https://de.wikipedia.org/wiki/Soltau) · [Foto](https://commons.wikimedia.org/wiki/File:Soltau_-_Hagen_-_Heiratsbrunnen_03_ies.jpg) |
| Speyer | Brezelbrunnen | [Liste der Kulturdenkmäler in Speyer](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Speyer) |
| Timmendorfer Strand | Seepferdchenbrunnen | [Timmendorfer Strand](https://de.wikipedia.org/wiki/Timmendorfer_Strand) · [Foto](https://commons.wikimedia.org/wiki/File:Seepferdchen-Brunnen_Timmendorfer_Strand.jpg) |
| Traben-Trarbach | Ziehbrunnen von 1754 | [Liste der Kulturdenkmäler in Traben-Trarbach](https://de.wikipedia.org/wiki/Liste_der_Kulturdenkm%C3%A4ler_in_Traben-Trarbach) · [Foto](https://commons.wikimedia.org/wiki/File:Kordelstra%C3%9Fe,_Ziehbrunnen.jpg) |
| Uelzen | Brunnen am Schnellenmarkt | [Georg Münchbach](https://de.wikipedia.org/wiki/Georg_M%C3%BCnchbach) · [Foto](https://commons.wikimedia.org/wiki/File:Uelzen_-_Brunnen_am_Schnellenmarkt_NIK_6211.jpg) · [Foto 2](https://commons.wikimedia.org/wiki/File:Brunnen_am_Schnellenmarkt,_Uelzen.jpg) · [Foto 3](https://commons.wikimedia.org/wiki/File:Schnellenmarkt_Uelzen.jpg) |
| Ulrichstein | Dorfbrunnen bei den Linden | [Ulrichstein](https://de.wikipedia.org/wiki/Ulrichstein) · [Foto](https://commons.wikimedia.org/wiki/File:Ulrichstein_Marktstrasse_Pumpe.png) |
| Vohenstrauß | Granitbrunnen am Marktplatz | [Liste der Baudenkmäler in Vohenstrauß](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Vohenstrau%C3%9F) · [Foto](https://www.sehenswerter-bayerischer-wald.de/ausflugsziele-vohenstrauss-sehenswuerdigkeitenl.html) |
| Wurzen | Ringelnatz am Markt | [Foto](https://commons.wikimedia.org/wiki/File:Wurzen_Ringelnatzbrunnen-01.jpg) · [Wurzen](https://de.wikipedia.org/wiki/Wurzen) |
| Wüstenrot | Kinderbrunnen | [Wüstenrot](https://de.wikipedia.org/wiki/W%C3%BCstenrot) · [Foto](https://meine.stimme.de/wuestenrot/c-freizeit/bunt-und-detailreich_a277832) · [Foto 2](https://meine.stimme.de/wuestenrot/c-freizeit/16osterbrunnen-in-wuestenrot_a278222) |
| Zgorzelec | Parkfontäne | [Liste der Brunnen, Denkmäler und Skulpturen in Zgorzelec](https://de.wikipedia.org/wiki/Liste_der_Brunnen,_Denkm%C3%A4ler_und_Skulpturen_in_Zgorzelec) · [Foto](https://polska-org.pl/10019820,foto.html) |

## Zweite Recherche

Diese 60 Vorbilder ersetzen frühere freie Entwürfe. In Amman ist das Nymphäum als funktionierender Brunnen zu sehen. Vom Original sind heute nur Teile erhalten. Anaheim greift die farbigen Wasserreihen auf. Die Spielmodelle vereinfachen die Figurengruppen und den Verlauf der Strahlen. Die Fontäne im Breiavatnet folgt seit der neunten Recherche einem Foto.

| Ort | Name im Spiel | Vorlage |
| --- | --- | --- |
| Amman | Nymphäum von Philadelphia | [Nymphaeum (Amman)](https://en.wikipedia.org/wiki/Nymphaeum_%28Amman%29) · [Foto](https://commons.wikimedia.org/wiki/File:Model_of_the_Nymphaeum_in_Amman,_2024.jpg) |
| Anaheim | Farben der Lagune | [World of Color](https://en.wikipedia.org/wiki/World_of_Color) · [Foto](https://symphonyfountains.com/the-world-of-color-fountain-show-at-disneyland-usa/) |
| Arles | Fontaine de l’Obélisque | [Obélisque d'Arles](https://en.wikipedia.org/wiki/Ob%C3%A9lisque_d'Arles) · [Foto](https://commons.wikimedia.org/wiki/File:Ob%C3%A9lisque_de_la_fontaine_aux_lions.jpg) |
| Aschaffenburg | Ziehbrunnen im Dörfchen | [Liste der Baudenkmäler in Aschaffenburg](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Aschaffenburg) |
| Bad Hersfeld | Lullusbrunnen | [Bad Hersfeld](https://de.wikipedia.org/wiki/Bad_Hersfeld) · [Foto](https://commons.wikimedia.org/wiki/File:Lullusbrunnen_in_Bad_Hersfeld_%283%29.jpg) |
| Bad Homburg vor der Höhe | Elisabethenbrunnen | [Elisabethenbrunnen](https://de.wikipedia.org/wiki/Elisabethenbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Elisabethenbrunnen-Bad-Homburg-JR-G6-1793-2007-08-06.jpg) |
| Bergen | Fontäne im Lille Lungegårdsvann | [Lille Lungegårdsvann](https://no.wikipedia.org/wiki/Lille_Lungeg%C3%A5rdsvann) · [Foto](https://commons.wikimedia.org/wiki/File:Lille_Lungeg%C3%A5rdsvann,_Byparken,_Bergen,_Hordaland,_Norway_-_panoramio.jpg) |
| Bielefeld | Merkurbrunnen | [Alter Markt (Bielefeld)](https://de.wikipedia.org/wiki/Alter_Markt_%28Bielefeld%29) · [Foto](https://commons.wikimedia.org/wiki/File:Bielefeld_Merkurbrunnen.jpg) |
| Bochum | Lokomobile | [Liste von Brunnen in Bochum](https://de.wikipedia.org/wiki/Liste_von_Brunnen_in_Bochum) · [Foto](https://commons.wikimedia.org/wiki/File:Bochum-Dahlhausen-BrunnenLokomobile-1-Asio.jpg) |
| Bonn | Martinsbrunnen am Münster | [Martinsbrunnen (Bonn)](https://de.wikipedia.org/wiki/Martinsbrunnen_%28Bonn%29) · [Foto](https://commons.wikimedia.org/wiki/File:Martinsbrunnen-bonn-02.jpg) |
| Buxtehude | Has’-und-Igel-Brunnen | [Buxtehude](https://de.wikipedia.org/wiki/Buxtehude) · [Foto](https://commons.wikimedia.org/wiki/File:Fritz_Fleer_Has-und-Igel-Brunnen_%281968%29.JPG) |
| Chemnitz | Saxoniabrunnen | [Saxoniabrunnen](https://de.wikipedia.org/wiki/Saxoniabrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Chemnitz,_Detail_vom_Saxoniabrunnen_-_saxony.jpg) |
| Cochem | Martinsbrunnen am Markt | [Cochem](https://de.wikipedia.org/wiki/Cochem) · [Foto](https://commons.wikimedia.org/wiki/File:Cochem_marktplatz_fountain.JPG) |
| Céret | Fontaine des Neuf Jets | [Fontaine des Neuf Jets](https://fr.wikipedia.org/wiki/Fontaine_des_Neuf_Jets) |
| Dortmund | Bläserbrunnen | [Alter Markt (Dortmund)](https://de.wikipedia.org/wiki/Alter_Markt_%28Dortmund%29) · [Foto](https://commons.wikimedia.org/wiki/File:Dortmund_Bl%C3%A4serbrunnen_Gerhard_Janensch.jpg) |
| Erlangen | Hugenottenbrunnen | [Schlossgarten (Erlangen)](https://de.wikipedia.org/wiki/Schlossgarten_%28Erlangen%29) · [Foto](https://commons.wikimedia.org/wiki/File:Hugenottenbrunnen_Erlangen,_Westansicht.JPG) |
| Essen | Kugel am Kennedyplatz | [Liste von Brunnen in Essen](https://de.wikipedia.org/wiki/Liste_von_Brunnen_in_Essen) · [Foto](https://commons.wikimedia.org/wiki/File:Kennedyplatz,_Essen_01.jpg) |
| Frankfurt (Oder) | Sieben-Raben-Brunnen | [Sieben-Raben-Brunnen](https://de.wikipedia.org/wiki/Sieben-Raben-Brunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_Sieben_Raben_Frankfurt_Oder_%281%29.JPG) |
| Freising | Andreasbrunnen | [Liste der Baudenkmäler in Freising](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Freising) · [Foto](https://commons.wikimedia.org/wiki/File:Andreasbrunnen_%28Freising%29_-_2024-05_-_p04.jpg) |
| Fritzlar | Rolandsbrunnen | [Fritzlar](https://de.wikipedia.org/wiki/Fritzlar) · [Foto](https://commons.wikimedia.org/wiki/File:Fritzlar,_Marktplatz,_Rolandsbrunnen_20170922_001.jpg) |
| Gera | Simsonbrunnen | [Simsonbrunnen (Gera)](https://de.wikipedia.org/wiki/Simsonbrunnen_%28Gera%29) · [Foto](https://commons.wikimedia.org/wiki/File:Marktplatz_in_Gera_mit_Simsonbrunnen,_Th%C3%BCringen_2H1A0251WI.jpg) |
| Graz | Erzherzog-Johann-Brunnen | [Erzherzog-Johann-Denkmal (Graz)](https://de.wikipedia.org/wiki/Erzherzog-Johann-Denkmal_%28Graz%29) · [Foto](https://commons.wikimedia.org/wiki/File:Graz_Hauptplatz_Erzherzog-Johann-Brunnen-4443-3.jpg) |
| Göteborg | Poseidon am Götaplatsen | [Poseidon med brunnskar](https://sv.wikipedia.org/wiki/Poseidon_med_brunnskar) · [Foto](https://commons.wikimedia.org/wiki/File:Carl_Milles_Poseidon_01.JPG) |
| Herford | Neustädter Brunnen | [Herford](https://de.wikipedia.org/wiki/Herford) · [Foto](https://commons.wikimedia.org/wiki/File:Herford_-_Neust%C3%A4dter_Brunnen.JPG) |
| Ingolstadt | Ludwigsbrunnen | [Liste der Baudenkmäler in Ingolstadt](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Ingolstadt) · [Foto](https://commons.wikimedia.org/wiki/File:Paradeplatz_Brunnen_Kaiser_Ludwig_d._Bayer_-_Michael_Wagm%C3%BCller_1881_Ingolstadt-2.jpg) |
| Innsbruck | Leopoldsbrunnen | [Leopoldsbrunnen](https://de.wikipedia.org/wiki/Leopoldsbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Innsbruck-Rennweg-Leopoldsbrunnen.jpg) |
| Karlsruhe | Großherzog-Ludwig-Brunnen | [Marktplatz (Karlsruhe)](https://de.wikipedia.org/wiki/Marktplatz_%28Karlsruhe%29) · [Foto](https://commons.wikimedia.org/wiki/File:Gro%C3%9Fherzog_Ludwig_Brunnen.JPG) |
| Katowice | Rawa am Rynek | [Rynek w Katowicach](https://pl.wikipedia.org/wiki/Rynek_w_Katowicach) · [Foto](https://commons.wikimedia.org/wiki/File:Katowicki_rynek_02.jpg) |
| Krakau | Studzienka Żaka | [Plac Mariacki w Krakowie](https://pl.wikipedia.org/wiki/Plac_Mariacki_w_Krakowie) · [Foto](https://commons.wikimedia.org/wiki/File:Fontanna_%C5%BBaka_na_Placu_Mariackim_w_Krakowie,_20240706_1933_0594.jpg) |
| Kuopio | Veljmies | [Veljmies](https://fi.wikipedia.org/wiki/Veljmies) · [Foto](https://commons.wikimedia.org/wiki/File:Kauppahalli_ja_Veljmie-patsas.jpg) |
| Landsberg am Lech | Maria am Hauptplatz | [Liste der Baudenkmäler in Landsberg am Lech](https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Landsberg_am_Lech) |
| Langen | Vierröhrenbrunnen | [Vierröhrenbrunnen (Langen)](https://de.wikipedia.org/wiki/Vierr%C3%B6hrenbrunnen_%28Langen%29) · [Foto](https://commons.wikimedia.org/wiki/File:2020_Vierr%C3%B6hrenbrunnen_Langen.jpg) |
| Lissabon | Fonte do Rossio | [Rossio](https://en.wikipedia.org/wiki/Rossio) · [Foto](https://commons.wikimedia.org/wiki/File:Fonte_da_Pra%C3%A7a_do_Rossio_-_Lisboa,_Portugal.JPG) |
| Liverpool | Steble Fountain | [Steble Fountain](https://en.wikipedia.org/wiki/Steble_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Steble_Fountain,_Liverpool_-_2012-11-04_%281%29.JPG) |
| Ludwigshafen | Lutherbrunnen | [Lutherbrunnen (Ludwigshafen)](https://de.wikipedia.org/wiki/Lutherbrunnen_%28Ludwigshafen%29) · [Foto](https://commons.wikimedia.org/wiki/File:Ludwigshafen-Lutherbrunnen-10-2026-gje.jpg) |
| Luxemburg | Hämmelsmarsch-Brunnen | [Hämmelsmarsch-Brunnen](https://de.wikipedia.org/wiki/H%C3%A4mmelsmarsch-Brunnen) · [Figuren](https://www.atlasobscura.com/places/hammelsmarsch-fountain) · [Becken](https://commons.wikimedia.org/wiki/File:Luxembourg,_fontaine_H%C3%A4mmelsmarsch_%28101%29.jpg) |
| Lübeck | Timmermann-Brunnen | [Otto Timmermann](https://de.wikipedia.org/wiki/Otto_Timmermann) · [Foto](https://commons.wikimedia.org/wiki/File:Timmermann-Brunnen_Travemuende2007.jpg) · [Foto der Tafel](https://commons.wikimedia.org/wiki/File:Timmermann-Brunnen-02.jpg) |
| Lüneburg | Lunabrunnen | [Lüneburg](https://de.wikipedia.org/wiki/L%C3%BCneburg) |
| Marseille | Fontaine du Palais Longchamp | [Palais Longchamp](https://en.wikipedia.org/wiki/Palais_Longchamp) · [Foto](https://commons.wikimedia.org/wiki/File:Marseille_Palais_Longchamp_Face_Ouest_Cascade_5.jpg) |
| Monterrey | Fuente de Neptuno | [Fuente de Neptuno (Monterrey)](https://es.wikipedia.org/wiki/Fuente_de_Neptuno_%28Monterrey%29) · [Foto](https://commons.wikimedia.org/wiki/File:Fuente_de_Neptuno,_Macroplaza_-_panoramio.jpg) |
| Nîmes | Fontaine Pradier | [Fontaine Pradier](https://fr.wikipedia.org/wiki/Fontaine_Pradier) · [Foto](https://commons.wikimedia.org/wiki/File:N%C3%AEmes_-_Fontaine_Pradier_02.jpg) |
| Orlando | Linton E. Allen Memorial Fountain | [Lake Eola Park](https://en.wikipedia.org/wiki/Lake_Eola_Park) · [Foto](https://commons.wikimedia.org/wiki/File:Linton_E._Allen_Memorial_Fountain_in_Lake_Eola.jpg) |
| Oslo | Vigelands Fontene | [Fontenen i Vigelandsanlegget](https://no.wikipedia.org/wiki/Fontenen_i_Vigelandsanlegget) · [Foto](https://commons.wikimedia.org/wiki/File:Vigeland_Fountain.JPG) |
| Osnabrück | Haarmannsbrunnen | [Haarmannsbrunnen](https://de.wikipedia.org/wiki/Haarmannsbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:OSHaarmannsbrunnen.jpg) |
| Passau | Wittelsbacherbrunnen | [Wittelsbacherbrunnen (Passau)](https://de.wikipedia.org/wiki/Wittelsbacherbrunnen_%28Passau%29) · [Foto](https://commons.wikimedia.org/wiki/File:Wittelsbacherbrunnen_Passau.jpg) |
| Prag | Kohlova kašna | [Kohlova kašna](https://cs.wikipedia.org/wiki/Kohlova_ka%C5%A1na) · [Foto](https://commons.wikimedia.org/wiki/File:Kohlova_kasna.jpg) |
| Regensburg | Justitiabrunnen am Haidplatz | [Justitiabrunnen (Regensburg)](https://de.wikipedia.org/wiki/Justitiabrunnen_%28Regensburg%29) · [Foto](https://commons.wikimedia.org/wiki/File:Haidplatz_Justitiabrunnen_Regensburg-1.jpg) |
| Rotterdam | Hofpleinfontein | [Hofpleinfontein](https://nl.wikipedia.org/wiki/Hofpleinfontein) · [Foto](https://commons.wikimedia.org/wiki/File:Rotterdam_hofplein.jpg) |
| Saarbrücken | Marktbrunnen St. Johann | [St. Johanner Markt](https://de.wikipedia.org/wiki/St._Johanner_Markt) · [Foto](https://commons.wikimedia.org/wiki/File:Marktbrunnen_St._Johanner_Markt_Saarbruecken.jpg) · [Regionalverband Saarbrücken](https://www.regionalverband-saarbruecken.de/fileadmin/RVSBR/Kultur_Tourismus/Downloads/F%C3%BChrungen_Saarbr%C3%BCcker_Schloss/StengelProm_2019_EN.pdf) |
| Schweinfurt | Rossbändiger-Brunnen | [Denkmäler und Brunnen in Schweinfurt](https://de.wikipedia.org/wiki/Denkm%C3%A4ler_und_Brunnen_in_Schweinfurt) · [Foto](https://commons.wikimedia.org/wiki/File:Schweinfurt,_R%C3%BCfferstra%C3%9Fe,_Brunnen-001.jpg) |
| Schwetzingen | Arionbrunnen | [Schloss Schwetzingen](https://de.wikipedia.org/wiki/Schloss_Schwetzingen) · [Foto](https://commons.wikimedia.org/wiki/File:Schloss_Schwetzingen_-_Arionbrunnen_01.jpg) |
| Stade | Fischerbrunnen | [Stade](https://de.wikipedia.org/wiki/Stade) · [Foto](https://commons.wikimedia.org/wiki/File:Stade,_Germany_-_panoramio_%287%29.jpg) |
| Stavanger | Fontäne im Breiavatnet | [Breiavatnet](https://en.wikipedia.org/wiki/Breiavatnet) · [Foto](https://www.alamy.com/stock-photo/breiavatnet-is-the-small-lake-with-fountain-situated-in-the-centre-93211821.html) |
| Straßburg | Fontaine de Janus | [Fontaine de Janus](https://fr.wikipedia.org/wiki/Fontaine_de_Janus) · [Foto](https://commons.wikimedia.org/wiki/File:Fontaine_de_Janus_-_Strasbourg.jpg) |
| Turin | Fontana Angelica | [Fontana Angelica](https://it.wikipedia.org/wiki/Fontana_Angelica) · [Foto](https://commons.wikimedia.org/wiki/File:Torino_-_Fontana_Angelica.jpg) |
| Turku | Harmonia | [Harmonia (veistos)](https://fi.wikipedia.org/wiki/Harmonia_%28veistos%29) · [Foto](https://commons.wikimedia.org/wiki/File:Bore_med_g%C3%A4sthamnsstaty_och_Sigyn_2010.jpg) |
| Vancouver | Jubilee Fountain | [Lost Lagoon](https://en.wikipedia.org/wiki/Lost_Lagoon) · [Foto](https://commons.wikimedia.org/wiki/File:Jubilee_Fountain_1936.jpg) |
| Warschau | Syrenka am Altstadtmarkt | [Mermaid of Warsaw](https://en.wikipedia.org/wiki/Mermaid_of_Warsaw) · [Foto](https://commons.wikimedia.org/wiki/File:Pomnik_Syreny_i_strona_Dekerta_Rynek_Starego_Miasta_w_Warszawie_2020.jpg) |
| Wetzlar | Eisenmarktbrunnen | [Wetzlar](https://de.wikipedia.org/wiki/Wetzlar) · [Foto](https://commons.wikimedia.org/wiki/File:Eisenmarkt_Brunnen_Wetzlar_1.jpg) |
| Worms | Siegfriedbrunnen | [Siegfriedbrunnen (Worms)](https://de.wikipedia.org/wiki/Siegfriedbrunnen_%28Worms%29) · [Foto](https://commons.wikimedia.org/wiki/File:Worms_Siegfriedbrunnen_01_%28fcm%29.jpg) |
| Überlingen | Bodenseereiter | [Bodenseereiter](https://de.wikipedia.org/wiki/Bodenseereiter) · [Foto](https://commons.wikimedia.org/wiki/File:%C3%9Cberlingen,_Lenk-Brunnen_IMG_4759.JPG) |

## Erste Recherche

| Ort | Name im Spiel | Vorlage |
| --- | --- | --- |
| Arona | Wassermusik von Las Américas | [Safari Centre mit Fotos](https://www.gototene.com/attractions/light-and-music-fountain) |
| Bad Vilbel | Friedrich-Karl-Sprudel | [Bad Vilbel](https://de.wikipedia.org/wiki/Bad_Vilbel) · [Foto](https://commons.wikimedia.org/wiki/File:Friedrich-Karl-Sprudel_Bad_Vilbel_888-h.jpg) |
| Barcelona | Font Màgica | [Magic Fountain of Montjuïc](https://en.wikipedia.org/wiki/Magic_Fountain_of_Montju%C3%AFc) · [Foto](https://commons.wikimedia.org/wiki/File:Font_m%C3%A0gica_de_Montju%C3%AFc_in_2021.01.jpg) |
| Basel | Fasnachtsbrunnen | [Fasnachts-Brunnen](https://de.wikipedia.org/wiki/Fasnachts-Brunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Basel2004_img_3157.jpg) |
| Bayreuth | Markgrafenbrunnen | [Markgrafenbrunnen](https://de.wikipedia.org/wiki/Markgrafenbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Markgrafenbrunnen_Bayreuth_1.jpg) |
| Bensheim | Georg am Markt | [Marktplatz (Bensheim)](https://de.wikipedia.org/wiki/Marktplatz_%28Bensheim%29) · [Foto](https://commons.wikimedia.org/wiki/File:Bensheim,_der_Marktbrunnen.jpg) |
| Berchtesgaden | Löwe am Marktbrunnen | [Bglwiki](https://bgl.wiki/bgl/Marktbrunnen_Berchtesgaden) · [Foto](https://commons.wikimedia.org/wiki/File:Berchtesgaden,_Marktbrunnen,_8.jpeg) · [Wappenlöwe](https://commons.wikimedia.org/wiki/File:WLM_2017_L%C3%B6we_des_Markbrunnens_Berchtesgaden.jpg) |
| Bremen | Neptun am Domshof | [Neptunbrunnen (Bremen)](https://de.wikipedia.org/wiki/Neptunbrunnen_%28Bremen%29) · [Foto](https://commons.wikimedia.org/wiki/File:Neptunbrunnen_auf_dem_Domshof_in_Bremen.jpg) |
| Danzig | Neptun am Langen Markt | [Neptunbrunnen (Danzig)](https://de.wikipedia.org/wiki/Neptunbrunnen_%28Danzig%29) |
| Darmstadt | Obelisk am Markt | [Marktbrunnen (Darmstadt)](https://de.wikipedia.org/wiki/Marktbrunnen_%28Darmstadt%29) |
| Detroit | James Scott Memorial Fountain | [James Scott Memorial Fountain](https://en.wikipedia.org/wiki/James_Scott_Memorial_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:James_Scott_fountain_stone_marble.jpg) |
| Dresden | Friedensbrunnen | [Friedensbrunnen (Dresden)](https://de.wikipedia.org/wiki/Friedensbrunnen_%28Dresden%29) |
| Dublin | Anna Livia | [Anna Livia (monument)](https://en.wikipedia.org/wiki/Anna_Livia_%28monument%29) · [Foto](https://commons.wikimedia.org/wiki/File:Anna_Livia,_Croppies_Memorial_Park.jpg) |
| Düsseldorf | Radschlägerbrunnen | [Radschlägerbrunnen](https://de.wikipedia.org/wiki/Radschl%C3%A4gerbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:D%C3%BCsseldorf_-_Burgplatz_-_Radschl%C3%A4gerbrunnen_01_ies.jpg) |
| Eisenach | Georgsbrunnen | [Georgsbrunnen (Eisenach)](https://de.wikipedia.org/wiki/Georgsbrunnen_%28Eisenach%29) · [Foto](https://commons.wikimedia.org/wiki/File:Markt,_Georgsbrunnen_Eisenach_20191004_003.jpg) |
| Erfurt | Minervabrunnen | [Minervabrunnen (Erfurt)](https://de.wikipedia.org/wiki/Minervabrunnen_%28Erfurt%29) |
| Erlensee | Dorfbrunnen von 1699 | [Erlensee](https://de.wikipedia.org/wiki/Erlensee) · [Foto](https://commons.wikimedia.org/wiki/File:Brunnen_in_der_Brunnenstra%C3%9Fe_Erlensee_Langendiebach.jpg) |
| Flensburg | Neptun vom Nordermarkt | [Nordermarkt](https://de.wikipedia.org/wiki/Nordermarkt) |
| Fort Worth | Active Pool | [Fort Worth Water Gardens](https://en.wikipedia.org/wiki/Fort_Worth_Water_Gardens) · [Foto](https://commons.wikimedia.org/wiki/File:Fort_Worth_Water_Gardens_June_2016_6_%28Active_Pool%29.jpg) |
| Freiburg im Breisgau | Fischbrunnen am Münster | [Fischbrunnen (Freiburg im Breisgau)](https://de.wikipedia.org/wiki/Fischbrunnen_%28Freiburg_im_Breisgau%29) · [Foto](https://commons.wikimedia.org/wiki/File:Freiburg_im_Breisgau,_M%C3%BCnsterplatz,_Fischbrunnen_--_2025_--_8139.jpg) |
| Funchal | Chafariz da Praça do Município | [Praça do Município](https://commons.wikimedia.org/wiki/File:Chafariz_da_Pra%C3%A7a_do_Munic%C3%ADpio_durante_a_Festa_da_Flor,_Funchal,_Madeira_-_2015-04-18_-_DSC00683.jpg) · [Rathausplatz](https://commons.wikimedia.org/wiki/File:Pra%C3%A7a_do_Munic%C3%ADpio_e_edif%C3%ADcio_da_C%C3%A2mara_Municipal_do_Funchal,_Madeira_-_2014-12-31_-_DSC01412.jpg) |
| Görlitz | Neptun vom Untermarkt | [Neptunbrunnen](https://de.wikipedia.org/wiki/Neptunbrunnen) |
| Halle an der Saale | Fontäne auf der Ziegelwiese | [Fontäne Halle](https://de.wikipedia.org/wiki/Font%C3%A4ne_Halle) · [Foto](https://commons.wikimedia.org/wiki/File:HalleFont%C3%A4ne.JPG) |
| Hamburg | Alsterfontäne | [Alsterfontäne](https://de.wikipedia.org/wiki/Alsterfont%C3%A4ne) |
| Hannover | Große Fontäne Herrenhausen | [Große Fontäne (Herrenhausen)](https://de.wikipedia.org/wiki/Gro%C3%9Fe_Font%C3%A4ne_%28Herrenhausen%29) |
| Heidelberg | Herkulesbrunnen am Markt | [Herkulesbrunnen (Heidelberg)](https://de.wikipedia.org/wiki/Herkulesbrunnen_%28Heidelberg%29) |
| Helsinki | Havis Amanda | [Havis Amanda](https://en.wikipedia.org/wiki/Havis_Amanda) · [Foto](https://commons.wikimedia.org/wiki/File:The_Havis_Amanda_Fountain.jpg) |
| Houston | Waterwall | [Gerald D. Hines Waterwall Park](https://en.wikipedia.org/wiki/Gerald_D._Hines_Waterwall_Park) · [Foto](https://commons.wikimedia.org/wiki/File:Galleriawaterfall.jpg) |
| Jerewan | Singende Fontänen | [Republic Square, Yerevan](https://en.wikipedia.org/wiki/Republic_Square,_Yerevan) · [Foto](https://commons.wikimedia.org/wiki/File:Republic_Square_of_Yerevan,_the_singing_fountains.jpg) |
| Koblenz | Schängelbrunnen | [Schängelbrunnen](https://de.wikipedia.org/wiki/Sch%C3%A4ngelbrunnen) |
| Konstanz | Kaiserbrunnen | [KuLaDig](https://www.kuladig.de/Objektansicht/KLD-352164) · [Foto](https://commons.wikimedia.org/wiki/File:Kaiserbrunnen_Konstanz-1.jpg) · [Pfau](https://commons.wikimedia.org/wiki/File:Kaiserbrunnen_Konstanz_detail_01.jpg) |
| Leipzig | Mendebrunnen | [Mendebrunnen](https://de.wikipedia.org/wiki/Mendebrunnen) |
| London | Trafalgar Fountain | [Trafalgar Square](https://en.wikipedia.org/wiki/Trafalgar_Square) |
| Los Angeles | Dancing Fountain | [The Grove](https://thegrovela.com/visit/) · [Wasserbild und Brücke](https://commons.wikimedia.org/wiki/File:052707-026-TheGrove.jpg) |
| Ludwigsburg | Herzogsbrunnen | [Marktplatz (Ludwigsburg)](https://de.wikipedia.org/wiki/Marktplatz_%28Ludwigsburg%29) |
| Magdeburg | Brunnen am Ulrichplatz | [Ulrichplatz](https://commons.wikimedia.org/wiki/File:Brunnen_Ulrichplatz_Magdeburg_2024-06-28_1.jpg) · [Wasserbild](https://commons.wikimedia.org/wiki/File:A_cooling_paddle_in_a_Magdeburg_fountain_-_geo.hlipp.de_-_5465.jpg) |
| Mailand | Fontana del Castello | [Fondazione AEM](https://fondazioneaem.it/turta-di-spus-piazza-castello/) · [Public Art Around the World](https://publicartaroundtheworld.com/public-art-in-italy/public-art-in-milan/sforza-castle-fountain/) · [Foto](https://commons.wikimedia.org/wiki/File:Milano_Fontana_di_Piazza_Castello_&_Torre_Filarete_1.jpg) |
| Mannheim | Fontänen am Wasserturm | [Friedrichsplatz (Mannheim)](https://de.wikipedia.org/wiki/Friedrichsplatz_%28Mannheim%29) |
| Miami | Bayside-Brunnen | [Bayside Marketplace](https://commons.wikimedia.org/wiki/File:Bayside_Marketplace_-_panoramio_%281%29.jpg) · [Nachtansicht](https://commons.wikimedia.org/wiki/File:Bayside_-_panoramio_%283%29.jpg) |
| Monaco | Fontaine de la place d’Armes | [Place d’Armes](https://commons.wikimedia.org/wiki/File:The_Fountain,_Place_d%60Armes,_Monaco_-_panoramio.jpg) |
| Montpellier | Les Trois Grâces | [Fontaine des Trois Grâces (Montpellier)](https://fr.wikipedia.org/wiki/Fontaine_des_Trois_Gr%C3%A2ces_%28Montpellier%29) · [Foto](https://commons.wikimedia.org/wiki/File:Fontaine_des_Trois_Gr%C3%A2ces,_Montpellier,_2025.jpg) |
| New York City | Bethesda Fountain | [Bethesda Terrace and Fountain](https://en.wikipedia.org/wiki/Bethesda_Terrace_and_Fountain) |
| Nizza | Fontaine du Soleil | [Place Masséna](https://fr.wikipedia.org/wiki/Place_Mass%C3%A9na) · [Foto](https://commons.wikimedia.org/wiki/File:Fountain_at_the_Mass%C3%A9na_Square_in_Nice_%288842121856%29.jpg) · [mit Apollo](https://hekint.org/2025/04/17/the-mythology-of-the-sun-fountain-in-nice-france/) |
| Palermo | Fontana Pretoria | [Fontana Pretoria](https://en.wikipedia.org/wiki/Fontana_Pretoria) · [Foto](https://commons.wikimedia.org/wiki/File:Piazza_Pretoria_%28Palermo%29_03.jpg) |
| Paris | Wallace-Brunnen | [Wallace-Brunnen](https://de.wikipedia.org/wiki/Wallace-Brunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Fontaine_Wallace_Avenue_Lamorici%C3%A8re_-_Paris_XII_%28FR75%29_-_2021-10-18_-_1.jpg) |
| Portland | Keller Fountain | [Keller Fountain Park](https://en.wikipedia.org/wiki/Keller_Fountain_Park) · [Foto](https://commons.wikimedia.org/wiki/File:Keller_Fountain,_Portland,_Oregon_%282012%29_-_5.JPG) |
| Potsdam | Große Fontäne Sanssouci | [Park Sanssouci](https://de.wikipedia.org/wiki/Park_Sanssouci) · [Foto](https://commons.wikimedia.org/wiki/File:Sanssouci_-_Parkanlage_-Gro%C3%9Fe_Font%C3%A4ne_-_DSC4415.jpg) |
| Ravensburg | Rutenbrunnen | [Oberschwaben Tourismus](https://www.oberschwaben-tourismus.de/attraktionen/rutenbrunnen-6c3669a85c) · [Rutenkinder](https://www.online-destination.de/deutschland/bodensee/ravensburg/ravensburg-rutenbrunnen.html) · [Becken](https://commons.wikimedia.org/wiki/File:Ravensburg_Rutenfestbrunnen.jpg) |
| Rostock | Brunnen der Lebensfreude | [Brunnen der Lebensfreude (Rostock)](https://de.wikipedia.org/wiki/Brunnen_der_Lebensfreude_%28Rostock%29) · [Foto](https://commons.wikimedia.org/wiki/File:Rostock_2010_-Brunnen_der_Lebensfreude-_by-RaBoe-021.jpg) · [Foto der Mitte](https://commons.wikimedia.org/wiki/File:Rostock_Universit%C3%A4tsplatz_-_Brunnen_der_Lebensfreude_2013_%2810565524033%29.jpg) |
| San Francisco | Vaillancourt Fountain | [Vaillancourt Fountain](https://en.wikipedia.org/wiki/Vaillancourt_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Vaillancourt_Fountain,_Justin_Herman_Plaza_%28San_Francisco,_California%29.jpg) |
| Santa Monica | Trinkbrunnen am Pier | [Santa Monica Daily Press mit Foto von Brandon Wise](https://smdp.com/news/brief-new-fountain-fills-bottles/) |
| Seattle | International Fountain | [International Fountain](https://en.wikipedia.org/wiki/International_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:International_Fountain_Seattle_Center_Washington.jpg) |
| Stockholm | Sergelfontänen | [Sergels torg](https://sv.wikipedia.org/wiki/Sergels_torg) · [Foto](https://commons.wikimedia.org/wiki/File:Sergels_torg.jpg) |
| Trier | Petrusbrunnen | [Petrusbrunnen (Trier)](https://de.wikipedia.org/wiki/Petrusbrunnen_%28Trier%29) · [Foto](https://commons.wikimedia.org/wiki/File:Trier,_Petrusbrunnen_--_2015_--_7527.jpg) |
| Valencia | Fuente del Turia | [Plaza de la Virgen (Valencia)](https://es.wikipedia.org/wiki/Plaza_de_la_Virgen_%28Valencia%29) · [Foto](https://commons.wikimedia.org/wiki/File:Fuente_al_R%C3%ADo_T%C3%BAria,_Plaza_de_la_Virgen,_Valencia,_Espa%C3%B1a,_2014-06-30,_DD_161.JPG) |
| Vatikanstadt | Madernos Brunnen | [Fountains of St. Peter's Square](https://en.wikipedia.org/wiki/Fountains_of_St._Peter's_Square) · [Foto](https://commons.wikimedia.org/wiki/File:0_Place_Saint-Pierre_-_Vatican_%284%29.JPG) |
| Weimar | Fontäne am Belvedere | [Große Fontäne (Belvedere Weimar)](https://de.wikipedia.org/wiki/Gro%C3%9Fe_Font%C3%A4ne_%28Belvedere_Weimar%29) · [Foto](https://commons.wikimedia.org/wiki/File:Weimar_-_2016-09-22_-_Belvedere,_gro%C3%9Fe_Font%C3%A4ne_%28008%29.jpg) |
| Wilhelmshaven | Wasserspiel am Theaterplatz | [Theaterplatz](https://commons.wikimedia.org/wiki/File:Gro%C3%9Fer_Springbrunnen_auf_dem_Theaterplatz.jpg) |
| Wuppertal | Jubiläumsbrunnen | [Jubiläumsbrunnen (Wuppertal)](https://de.wikipedia.org/wiki/Jubil%C3%A4umsbrunnen_%28Wuppertal%29) |
| Würzburg | Frankoniabrunnen | [Frankoniabrunnen](https://de.wikipedia.org/wiki/Frankoniabrunnen) |
| Zürich | Münsterhofbrunnen, zu Ostern Rosenbrunnen | [Swiss Family Fun, Fotos vom Münsterhof](https://swissfamilyfun.com/zurich-rose-fountains/) · [Foto](https://commons.wikimedia.org/wiki/File:Fraum%C3%BCnster_-_M%C3%BCnsterhof_Brunnen_20160620_181012.jpg) |

## Bereits vorhandene Vorbilder und Motive

Bei diesen Orten gab es schon vor der ersten Recherche einen benannten Brunnen. Auch hier gelten die aktuellen Vorbilder und die Angaben zur Vereinfachung oben.

- [Aachen · Karlsbrunnen (Aachen)](https://de.wikipedia.org/wiki/Karlsbrunnen_%28Aachen%29)
- Augsburg · [Augustusbrunnen](https://de.wikipedia.org/wiki/Augustusbrunnen) · [Rathausplatz](https://commons.wikimedia.org/wiki/File:Augustusbrunnen_Augsburg-Rathausplatz.jpg) · [Säule](https://commons.wikimedia.org/wiki/File:Augsburg_Augustusbrunnen_6.JPG)
- [Bamberg · Gabelmann](https://de.wikipedia.org/wiki/Gabelmann)
- [Berlin · Neptunbrunnen (Berlin)](https://de.wikipedia.org/wiki/Neptunbrunnen_%28Berlin%29) · [Foto](https://commons.wikimedia.org/wiki/File:Neptunbrunnen-Berlin.jpg)
- [Bern · Gerechtigkeitsbrunnen (Bern)](https://de.wikipedia.org/wiki/Gerechtigkeitsbrunnen_%28Bern%29)
- [Braunschweig · Eulenspiegel-Brunnen (Braunschweig)](https://de.wikipedia.org/wiki/Eulenspiegel-Brunnen_%28Braunschweig%29)
- [Brüssel · Manneken Pis](https://en.wikipedia.org/wiki/Manneken_Pis) · [Foto](https://commons.wikimedia.org/wiki/File:Manneken_Pis_-_panoramio_%281%29.jpg)
- [Chicago · Buckingham Fountain](https://en.wikipedia.org/wiki/Buckingham_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Buckingham_Fountain_-_Chicago_%28957256405%29.jpg)
- [Frankfurt am Main · Gerechtigkeitsbrunnen (Frankfurt am Main)](https://de.wikipedia.org/wiki/Gerechtigkeitsbrunnen_%28Frankfurt_am_Main%29)
- [Genf · Jet d’eau](https://de.wikipedia.org/wiki/Jet_d%E2%80%99eau)
- Hanau · [Architektur-Bildarchiv, Marktbrunnen](https://www.architektur-bildarchiv.de/image/Marktbrunnen-Hanau-28518.html) · [Foto](https://commons.wikimedia.org/wiki/File:Hanau-Neustadt_-_Marktbrunnen_SW.png)
- Kassel · [Stadt Kassel, Kaskaden](https://www.kassel.de/buerger/kunst_und_kultur/parks_und_gaerten/wilhelmshoehe/wasserspiele/station-2-kaskaden.php) · [Herkules](https://de.wikipedia.org/wiki/Herkules_%28Kassel%29) · [Foto](https://commons.wikimedia.org/wiki/File:Wilhelmshoehe_-_Herkules_mit_Kaskaden.jpg)
- [Kopenhagen · Gefion Fountain](https://en.wikipedia.org/wiki/Gefion_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Gefion_Fountain,_Copenhagen,_Denmark_2006.jpg)
- [Köln · Heinzelmännchenbrunnen](https://de.wikipedia.org/wiki/Heinzelm%C3%A4nnchenbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:K%C3%B6ln,_Heinzelm%C3%A4nnchenbrunnen_--_2014_--_1891.jpg)
- [Mainz · Marktbrunnen (Mainz)](https://de.wikipedia.org/wiki/Marktbrunnen_%28Mainz%29) · [Foto](https://commons.wikimedia.org/wiki/File:Mainz_Marktbrunnen_BW_2012-08-18_16-08-36.JPG)
- [München · Fischbrunnen (München)](https://de.wikipedia.org/wiki/Fischbrunnen_%28M%C3%BCnchen%29) · [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnchen,_Marienplatz,_Fischbrunnen_03.JPG)
- [Nürnberg · Schöner Brunnen (Nürnberg)](https://de.wikipedia.org/wiki/Sch%C3%B6ner_Brunnen_%28N%C3%BCrnberg%29) · [Foto](https://commons.wikimedia.org/wiki/File:GER_N%C3%BCrnberg,_Hauptmarkt,_Sch%C3%B6ner_Brunnen_0005.jpg)
- [Rom · Trevi Fountain](https://en.wikipedia.org/wiki/Trevi_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Fuente_de_Trevi,_Roma,_Italia,_2022-09-15,_DD_02.jpg)
- [Salzburg · Residenzbrunnen](https://en.wikipedia.org/wiki/Residenzbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Residenzbrunnen_at_Residenzplatz,_Salzburg_%28Ank_Kumar,_Infosys_Limited%29_04.jpg)
- [Stuttgart · Galateabrunnen (Stuttgart)](https://de.wikipedia.org/wiki/Galateabrunnen_%28Stuttgart%29)
- [Valletta · Tritons’ Fountain](https://en.wikipedia.org/wiki/Tritons%E2%80%99_Fountain) · [Foto](https://commons.wikimedia.org/wiki/File:Fuente_del_Trit%C3%B3n,_La_Valeta,_isla_de_Malta,_Malta,_2021-08-25,_DD_179.jpg)
- [Wien · Hochstrahlbrunnen](https://de.wikipedia.org/wiki/Hochstrahlbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Wien_-_Schwarzenbergplatz_-_Hochstrahlbrunnen_1873_-_View_NNW.jpg)
- [Wiesbaden · Kochbrunnen](https://de.wikipedia.org/wiki/Kochbrunnen) · [Foto](https://commons.wikimedia.org/wiki/File:Kochbrunnen_fg01.jpg)

## Nach Änderungen

- `node tools/brunnen-messen.mjs` misst die fertigen Modelle erneut. Für die Abmessungen zählt die Anlage einschließlich der Zierden über dem Pflaster. Die Symmetrie wird einmal mit und einmal ohne Wasserstrahlen berechnet. Beiwerk (Kübel, Bänke, Tauben, Moos, Blumen) zählt dabei nicht mit, nur zur Größe der Anlage: Wer etwas neben einen Brunnen stellt, das nicht zu ihm gehört, baut es in `b.beiwerk(…)`. Die frei erfundene Schätzung des Moderators bleibt ein Witz im Chat.
- `node tools/citykit-test.mjs` prüft unter anderem die Namen und die Zuordnung von Figur und Bauform. `node tools/bausteine-test.mjs` vergleicht die Positionen der Bauteile aller Hauptbrunnen ohne Farben, Namenstafeln und Inselgärten.
- `npm test -- brunnentexte brunnenzier brunnensicht wertung` prüft unter anderem Ansagen, Defekte, Düsen, Materialien und die Wertung. `npm run szenen -- --nur folge,winter` zeigt nach dem Build zwei Folgen im Browser.
