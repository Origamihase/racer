# Acht Kirchen von der Straße aus

Vorschläge für [#532](https://github.com/Origamihase/racer/issues/532) nach dem Fotovergleich aus [#548](https://github.com/Origamihase/racer/issues/548). Die Bilder zeigen den Stand **vor** einer Änderung. Für die ersten sechs Orte schlage ich einzelne Fassadendetails vor. Bei Flörsheim und Ellwangen weicht die Turmform so stark ab, dass ich diese beiden Orte zuerst mit [#680](https://github.com/Origamihase/racer/issues/680) abstimmen würde.

Die linke Spielansicht blickt in Fahrtrichtung. Rechts blickt dieselbe Kamera mit engerem Bildwinkel zur Kirche. Der Link unter jedem Bildpaar führt zum Foto des Originals auf Wikimedia Commons. Die Fotos dienen nur als Beleg.

| Ort | Auffällig im Spiel | Foto |
| --- | --- | --- |
| [Wien](#wien) | Wand über dem Riesentor | [Original](https://commons.wikimedia.org/wiki/File:Wien_-_Stephansdom_%283%29.JPG) |
| [Mainz](#mainz) | Westchor ohne Bogenreihe | [Original](https://commons.wikimedia.org/wiki/File:Cathedral_%28Mainz%29_2.jpg) |
| [Siegen](#siegen) | Turmfront unter dem Krönchen | [Original](https://commons.wikimedia.org/wiki/File:Nikolaikirche_in_der_Altstadt_von_Siegen.jpg) |
| [Arnhem](#arnhem) | Turm hinter dem Markt | [Original](https://commons.wikimedia.org/wiki/File:Arnhem,_de_Eusebiuskerk_RM8336_IMG_3889_2024-07-15_14.41.jpg) |
| [Zürich](#zuerich) | Seite am Doppelturm | [Original](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_Grossm%C3%BCnster_IMG_0237.jpg) |
| [Helsinki](#helsinki) | Fassade über der Freitreppe | [Original](https://commons.wikimedia.org/wiki/File:Helsinki_July_2013-27a.jpg) |
| [Flörsheim am Main](#floersheim) | Turm aus glattem Putz | [Original](https://commons.wikimedia.org/wiki/File:Floersheim-Kirche2.jpg) |
| [Ellwangen](#ellwangen) | Turmpaar und Längsseite | [Original](https://commons.wikimedia.org/wiki/File:1682-1695_wurde_die_Wallfahrtskirche_Sch%C3%B6nenberg_erbaut._07.jpg) |

<a id="wien"></a>

## 1. Wien · Stephansdom, Westfront

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Wien in Fahrtrichtung](wien-fahrt.png)](wien-fahrt.png) | [![Stephansdom, Westfront im Spiel](wien.png)](wien.png) |

**Im Spiel** · Zwischen den Türmen ist nur ein dunkler Spitzbogen zu sehen.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Wien_-_Stephansdom_%283%29.JPG)** · Am Riesentor den vorspringenden Rahmen und den runden Torbogen herausarbeiten. Direkt darüber gehört das hohe Spitzbogenfenster zwischen die beiden Heidentürme. Rundfenster und gestaffelte Bogenöffnungen der Türme ergänzen. Das gemusterte Dach bleibt.

Modell in `src/world/kit/ausland-wien-rom-amerika.js` · stephansdom · Kamera 951 m nach Beginn des 1200 m langen Ortsabschnitts.

<a id="mainz"></a>

## 2. Mainz · Dom St. Martin, Westchor vom Leichhof

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Mainz in Fahrtrichtung](mainz-fahrt.png)](mainz-fahrt.png) | [![Dom St. Martin, Westchor vom Leichhof im Spiel](mainz.png)](mainz.png) |

**Im Spiel** · Der rote Chor unter dem gestuften Westturm erscheint über seine ganze Höhe als geschlossene Rundung. Das Mauerwerk und die Nachbarfenster sind schon da.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Cathedral_%28Mainz%29_2.jpg)** · Unter der Dachkante des Westchors die Reihe kleiner gekuppelter Rundbögen mit schlanken Stützen ergänzen. Das Foto zeigt oben außerdem die Rosette im Giebel. Den unten durch Häuser verdeckten Bereich aussparen. Westturm und Ostchor mit ihren bestehenden Details bleiben unberührt.

Modell in `src/world/kit/wahrzeichen-kassel-bis-wiesbaden.js` · mainzerDom, Westchor bei wx − 8 · Kamera 576 m nach Beginn des 800 m langen Ortsabschnitts.

<a id="siegen"></a>

## 3. Siegen · Nikolaikirche, Turm zur Platzseite

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Siegen in Fahrtrichtung](siegen-fahrt.png)](siegen-fahrt.png) | [![Nikolaikirche, Turm zur Platzseite im Spiel](siegen.png)](siegen.png) |

**Im Spiel** · Unter der großen hellen Uhr ist der Turm rotbraun mit kleinen rechteckigen Schlitzen.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Nikolaikirche_in_der_Altstadt_von_Siegen.jpg)** · Den Eingang des Turms mit einem Bogen einfassen. Darüber drei Geschosse in helle Felder mit ockerfarbenen Wandstreifen und Gesimsen teilen. Mittig Bogenfenster und eine kleinere dunkle Uhr. Das Krönchen bleibt. Nur die belegte Turmfront anfassen.

Modell in `src/world/kit/ortsbilder.js` · platz Siegen, turm krone · Kamera 468 m nach Beginn des 800 m langen Ortsabschnitts.

<a id="arnhem"></a>

## 4. Arnhem · Eusebiuskerk, Turm am Markt

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Arnhem in Fahrtrichtung](arnhem-fahrt.png)](arnhem-fahrt.png) | [![Eusebiuskerk, Turm am Markt im Spiel](arnhem.png)](arnhem.png) |

**Im Spiel** · Der große graue Turm hat auf der Marktseite nur eine Reihe schmaler Schlitze. Auf dem Foto steht der Turm ebenfalls links vom Langhaus.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Arnhem,_de_Eusebiuskerk_RM8336_IMG_3889_2024-07-15_14.41.jpg)** · Den sichtbaren Turm mit senkrechten Steinrippen gliedern, das mittlere Geschoss mit drei hohen Bogenfeldern öffnen und die dunkle Uhr mit goldenen Zeigern darüber setzen. Für den auf dem Foto verdeckten Turmfuß keine neuen Öffnungen vorsehen.

Modell in `src/world/kit/ortsbilder.js` · platz Arnhem, turm flach · Kamera 468 m nach Beginn des 800 m langen Ortsabschnitts.

<a id="zuerich"></a>

## 5. Zürich · Grossmünster, Doppelturm

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Zürich in Fahrtrichtung](zuerich-fahrt.png)](zuerich-fahrt.png) | [![Grossmünster, Doppelturm im Spiel](zuerich.png)](zuerich.png) |

**Im Spiel** · Über den Dächern ist eine Seite des Turms ganz glatt. Vorn tragen beide Türme große Uhren.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_Grossm%C3%BCnster_IMG_0237.jpg)** · Auf der Doppelturmfront die beiden großen Uhren durch die hohen Bogenfenster auf dem Foto ersetzen. Die Geschosse durch Gesimse trennen und die schmalen Öffnungen auf der sichtbaren Turmseite fortführen. Die hellen Turmhauben sind auf dem Bild gut zu erkennen. Das Basler Münster nutzt denselben Baukasten und bleibt unverändert.

Modell in `src/world/kit/ausland-alpen-sueden.js` · muenster mit helm dome · Kamera 793 m nach Beginn des 1200 m langen Ortsabschnitts.

<a id="helsinki"></a>

## 6. Helsinki · Dom am Senatsplatz, Front über der Freitreppe

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Helsinki in Fahrtrichtung](helsinki-fahrt.png)](helsinki-fahrt.png) | [![Dom am Senatsplatz, Front über der Freitreppe im Spiel](helsinki.png)](helsinki.png) |

**Im Spiel** · Rechts im Spielbild erkennt man die Treppe. Über ihr wirken die hellen Wandflächen seitlich der Säulenvorhalle und unter der Kuppel fast ungegliedert.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Helsinki_July_2013-27a.jpg)** · Auf der Treppenseite die Gesimse, die zwei Reihen kleiner Sprossenfenster seitlich der Vorhalle und die Uhr unter der Kuppel absetzen. Im Foto ist das Portal unter einem rechteckigen Oberlicht zu sehen. Die Stützmauer links im Spielbild ist auf dem Frontalfoto nicht belegt und bleibt frei.

Modell in `src/world/kit/ausland-norden-osten.js` · helsinkiDom, Front zur Treppe · Kamera 770 m nach Beginn des 1200 m langen Ortsabschnitts.

<a id="floersheim"></a>

## 7. Flörsheim am Main · St. Gallus, Turm an der Längsseite

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Flörsheim am Main in Fahrtrichtung](floersheim-fahrt.png)](floersheim-fahrt.png) | [![St. Gallus, Turm an der Längsseite im Spiel](floersheim.png)](floersheim.png) |

**Im Spiel** · Große helle Zifferblätter und schmale Schlitze auf glattem Putz. Der Turm verwendet dieselbe Haube wie mehrere andere Orte.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:Floersheim-Kirche2.jpg)** · Das Bruchsteinmauerwerk und die rötlichen Ecksteine am Turm hervorheben, drei übereinanderliegende Bogenöffnungen setzen. Die dunklen Uhren mit goldenen Zeigern sitzen bereits im Schieferdach unter der Spitze. Die Turmform braucht dafür ein eigenes Modell.

Modell in `src/world/kit/ortsbilder.js` · platz Flörsheim am Main, zwiebel · Kamera 280 m nach Beginn des 500 m langen Ortsabschnitts.

<a id="ellwangen"></a>

## 8. Ellwangen · Schönenbergkirche, Längsseite mit Turmpaar

| In Fahrtrichtung | Blick zur Kirche |
| --- | --- |
| [![Ellwangen in Fahrtrichtung](ellwangen-fahrt.png)](ellwangen-fahrt.png) | [![Schönenbergkirche, Längsseite mit Turmpaar im Spiel](ellwangen.png)](ellwangen.png) |

**Im Spiel** · Die gelbe Turmwand ist bis auf eine große Uhr und Schlitze glatt. Am hellen Kirchenschiff reichen spitze Fenster bis fast an den Boden. Der Baukasten setzt je einen Turm an jedes Ende.

**Vorschlag nach dem [Originalfoto](https://commons.wikimedia.org/wiki/File:1682-1695_wurde_die_Wallfahrtskirche_Sch%C3%B6nenberg_erbaut._07.jpg)** · Beide Türme gehören an dieselbe Stirnseite. Für einen eigenen Baukörper sprechen auch die roten Hauben, die durchgehenden Gesimse, die dunklen Rundbogenfenster in gelbem Putz und die zwei Reihen Gauben. Zuerst mit der Bauwerksrunde in #680 abstimmen.

Modell in `src/world/kit/ortsbilder.js` · platz Ellwangen, zwiebel und kirche · Kamera 294 m nach Beginn des 500 m langen Ortsabschnitts.

## Auswahl und Wiederholung

In Freising und Lörrach passen die ruhigen Wandflächen zu den Vorlagen. In Rastatt und Seefeld fällt im Spiel vor allem die Wand eines Nachbarhauses auf. Die Kirche selbst hat bereits gegliederte Fenster und Mauerwerk. In Dinxperlo sieht man durchgehend Klinker und Fenster. Diese Fälle habe ich zurückgestellt.

Die Aufnahmen stammen aus dem gebauten Spiel auf `2a388805`. Die gezeigten Gebäudemodelle sind identisch mit Lauf 75 (`250ffba8`). Für den Vergleich in Chromium gelten Keim 23, 14. Juni 2027, 12 Uhr im Spiel, ohne Anzeigen, 768 × 432 Pixel. Die Kamera befindet sich bei (9, 3.3, 9.2) in der Szene und blickt zuerst mit 58° auf (9, 1, −14), dann mit 30° auf das Gebäude. Der Abstand in Metern steht unter jedem Bildpaar.
