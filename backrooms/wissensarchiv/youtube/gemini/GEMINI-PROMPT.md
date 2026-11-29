# Gemini-Prompt für die 40 SkylineTV-Videos ohne Transkript

So geht's: In Google AI Studio (aistudio.google.com) oder in der Gemini-App für jede Zeile der Liste unten den Prompt einfügen, die vier Platzhalter {URL}, {VON}, {BIS} und {ID} ersetzen und abschicken. In AI Studio kannst du den YouTube-Link direkt als Video anhängen. Die Antwort (alles von === VIDEO bis === ENDE) einfach in eine Textdatei kopieren, mehrere Blöcke dürfen in eine Datei. Die Datei gibst du mir, ich lese sie ein.

Lange Videos sind in Stunden-Abschnitte geteilt, weil Gemini sonst kürzt. Wenn eine Antwort mit "WEITER AB" endet, schreib "weiter".

## Der Prompt

```
Du bekommst ein öffentliches YouTube-Video des deutschen IRL-Streamers Adam ("SkylineTV LIVE", Kanal @SkylineTV). Für dieses Video gibt es bei YouTube kein Transkript. Bitte sieh und höre dir den angegebenen Abschnitt vollständig an und erstelle ein wörtliches Transkript.

Video: {URL}
Abschnitt: {VON} bis {BIS}

Regeln:
1. Wörtlich auf Deutsch transkribieren, so wie gesprochen (Umgangssprache, Dialekt und Versprecher bleiben). Nichts zusammenfassen, nichts glätten, nichts weglassen.
2. Nichts erfinden. Unverständliches als [unverständlich], unsichere Wörter als [?Wort?]. Längere Pausen ohne Sprache als [Stille], Musik als [Musik], Lachen als [Lachen].
3. Zeitstempel: am Anfang jeder neuen Äußerung, mindestens alle 30 Sekunden, im Format [h:mm:ss], gerechnet ab dem Anfang des GANZEN Videos (nicht ab dem Abschnitt).
4. Sprecher: "Adam:" für Adam. Andere Personen beschreibend benennen, z. B. "Passant:", "Verkäuferin:", "Begleiter (Malte):" nur wenn der Name im Video genannt wird, sonst "Mann 1:", "Frau 2:". Vorgelesene Chatnachrichten oder Spenden als "Adam (liest Chat):" bzw. "Durchsage:" für Computerstimmen.
5. Wichtiges Bild ohne Ton (Schild, Ort, Einblendung) kurz in eckigen Klammern: [Bild: Schild "Rathaus Gifhorn"].
6. Songtexte nicht abschreiben, nur [Song läuft: Titel, falls bekannt].
7. Gib NUR den Block unten aus, ohne Einleitung oder Schlusswort. Wenn der Abschnitt zu lang für eine Antwort ist, hör an einer Äußerungsgrenze auf und schreib als letzte Zeile "WEITER AB [h:mm:ss]"; ich schicke dann "weiter".

Ausgabeformat (genau so):
=== VIDEO {ID} | {VON}-{BIS} ===
[0:00:00] Adam: ...
[0:00:07] Passant: ...
=== ENDE {ID} ===
```

## Liste (40 Videos, 138 Stunden)

Insgesamt 9 kurze Durchgänge und 157 Stunden-Abschnitte.

### Teil 1: kurze Videos (je ein Durchgang)

| ID | Abschnitt | Länge | Datum | Titel |
|---|---|---|---|---|
| jSp7epLOEaE | 0:00:00 bis 0:00:16 | 0:00:16 | 2026-04-23 | Adam hat neue Lieblings-Sportart 😁 |
| 3My6A0H9jzI | 0:00:00 bis 0:00:26 | 0:00:26 | 2025-10-09 | Die Schweizerin, die ein Föteli von Adam wollte, kann auch perfekt übersetzen 🤩 |
| 2doIEJiAIIw | 0:00:00 bis 0:01:36 | 0:01:36 | 2018-01-24 | Afrika! Ich war LIVE mit euch in Kapstadt - hier die komplette Übersicht |
| 523P3SJXhdc | 0:00:00 bis 0:01:52 | 0:01:52 | 2017-04-22 | Welche Logo-Entwürfe für SkylineTV LIVE gefallen euch? |
| HobVom6wPzI | 0:00:00 bis 0:02:43 | 0:02:43 | 2015-10-14 | Satire. Darf alles. |
| v1UBEB3r38Y | 0:00:00 bis 0:04:59 | 0:04:59 | 2019-03-17 | Adam badet splitternackt am FKK-Strand im eiskalten Wasser (Live-Stream Timmendorfer Strand) |
| 9eRBuVq8yow | 0:00:00 bis 0:08:17 | 0:08:17 | 2021-06-07 | Der geheimnisvolle Opa aus Bilbao (Stream-Zusammenfassung) |
| bXdRRSHD65k | 0:00:00 bis 0:11:14 | 0:11:14 | 2018-05-01 | 📺 TV gehackt & Porno in Bibelmuseum eingestellt 😲👴 Opa fasst es nicht |
| RcP7Pqr78vY | 0:00:00 bis 0:26:03 | 0:26:03 | 2018-01-14 | Holzklasse - Zugfahren in Polen LIVE | Bonusstream-Aufzeichnung |

### Teil 2: Komplett-Aufzeichnungen 2017/18 (in Stunden-Abschnitten)

Jede Zeile ist ein eigener Durchgang mit dem gleichen Video-Link und dem angegebenen Abschnitt. Die Reihenfolge ist egal; schick mir auch Teilergebnisse.

**LIVE-Aufzeichnung | Erfurt | 6.4.17 | Frühlingsfest und Tom von Zentrum TV** (2017-04-07, 3:45:54) · Video https://youtu.be/nDh92KoOLdU · ID `nDh92KoOLdU`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 3:45:54

**LIVE-Tour | Mo. 23.1.17 | Coburg | Tag 2** (2017-01-24, 3:45:56) · Video https://youtu.be/9W-j7EIyuj4 · ID `9W-j7EIyuj4`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 3:45:56

**LIVE-Aufzeichnung | Augsburg | 4.5.17 | Regen und Donner** (2017-05-05, 4:01:10) · Video https://youtu.be/EX5z_mABKS4 · ID `EX5z_mABKS4`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:01:10

**LIVE-Tour | Fr. 3.2.17 | Hamburg | Tag 6** (2017-02-21, 4:03:38) · Video https://youtu.be/AMnB8bdbpdM · ID `AMnB8bdbpdM`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:03:38

**Emskirchen | 6.7.17 | Aufzeichnung** (2017-07-09, 4:04:21) · Video https://youtu.be/YKOWUZebxEw · ID `YKOWUZebxEw`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:04:21

**Braunschweig (Oker-Floßfahrt mit Konfetti) | 24.8.17 | komplette Aufzeichnung** (2017-09-14, 4:05:26) · Video https://youtu.be/puFlEtgZFv4 · ID `puFlEtgZFv4`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:05:26

**Lahnstein (Lost Place Schwimmbad, Innenstadt) | 30.11.17 | komplette Aufzeichnung** (2018-01-08, 4:07:17) · Video https://youtu.be/Z273llf3ERk · ID `Z273llf3ERk`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:07:17

**Hannover mit imp | 22.6.17 | Unwetter Deluxe | Aufzeichnung** (2017-06-25, 4:09:09) · Video https://youtu.be/Z_VXgDzcmUY · ID `Z_VXgDzcmUY`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:09:09

**Torfhaus am Brocken | 7.12.17 | komplette Aufzeichnung** (2018-01-10, 4:09:49) · Video https://youtu.be/qZpPanLJ5TY · ID `qZpPanLJ5TY`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:09:49

**Gifhorn (Wasserturm, famila, Polizei) | 28.9.17 | Komplette Aufzeichnung** (2017-11-07, 4:11:28) · Video https://youtu.be/XsAC2aZgJEk · ID `XsAC2aZgJEk`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:11:28

**Köln (mit Julian Schlichting) | 9.11.17 | komplette Aufzeichnung** (2018-01-01, 4:12:56) · Video https://youtu.be/JntdW7LG-h4 · ID `JntdW7LG-h4`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:12:56

**London (Camden Town) | 8.3.18 | komplette Aufzeichnung** (2018-04-06, 4:16:21) · Video https://youtu.be/u8sHNWmPoNY · ID `u8sHNWmPoNY`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:16:21

**LIVE-Tour | Do. 26.1.17 | Dortmund | Tag 3** (2017-01-27, 4:16:51) · Video https://youtu.be/ul7OBS7nqoM · ID `ul7OBS7nqoM`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:16:51

**Danzig | 16.11.17 | komplette Aufzeichnung** (2018-01-05, 4:17:24) · Video https://youtu.be/dEbgyKT-xbo · ID `dEbgyKT-xbo`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:17:24

**Ingolstadt | 15.3.18 | komplette Aufzeichnung** (2018-04-12, 4:18:17) · Video https://youtu.be/iFPh4Q1aXaY · ID `iFPh4Q1aXaY`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:18:17

**Social-Eating-Bonusstream von vorletzten Sonntag mit !CF** (2017-07-06, 4:18:51) · Video https://youtu.be/wJGwctgE_lU · ID `wJGwctgE_lU`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:18:51

**19.10.17 - Endlich Donnerstag - von euch gewünschtes Talk-Format als Abwechslung zwischendurch** (2017-12-02, 4:19:22) · Video https://youtu.be/uBEI3SSfbCA · ID `uBEI3SSfbCA`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:19:22

**Nürnberg (LEGO, U-Bahn und Kaiserburg) | 1.2.18 | komplette Aufzeichnung** (2018-02-02, 4:19:29) · Video https://youtu.be/15dMc9rcCLo · ID `15dMc9rcCLo`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:19:29

**Potsdam | 22.3.18 | komplette Aufzeichnung** (2018-04-20, 4:22:15) · Video https://youtu.be/f1jqNVUH5Co · ID `f1jqNVUH5Co`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:22:15

**Graz mit Shakegirl und Georg | 14.9.17 | Aufzeichnung mit Shakegirls Kameraperspektive** (2017-10-04, 4:25:03) · Video https://youtu.be/8L9Rw61VUUk · ID `8L9Rw61VUUk`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:25:03

**Graz mit Shakegirl und Georg | 14.9.17 | Aufzeichnung ohne Shakegirls Kameraperspektive** (2017-10-04, 4:25:04) · Video https://youtu.be/Hy8dqfKvJkU · ID `Hy8dqfKvJkU`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:25:04

**Unwetter-Ersatzstream (Osthessen) | 5.10.17 | komplette Aufzeichnung** (2017-11-08, 4:28:50) · Video https://youtu.be/9gUbPeF9DaI · ID `9gUbPeF9DaI`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:28:50

**Saarbrücken (Rumgefresse und Neujahrsempfang) | 4.1.18 | komplette Aufzeichnung** (2018-03-06, 4:28:58) · Video https://youtu.be/uhSYD9Nwb7w · ID `uhSYD9Nwb7w`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:28:58

**Jadebusen (mit Marco von ehrlichesessen) | 7.9.17 | komplette Aufzeichnung** (2017-09-22, 4:41:02) · Video https://youtu.be/AFPJAWJTuzs · ID `AFPJAWJTuzs`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:41:02

**Magdeburg | 3.5.18 | komplette Aufzeichnung** (2018-05-20, 4:45:51) · Video https://youtu.be/CcC1Kzms8r4 · ID `CcC1Kzms8r4`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:45:51

**LIVE-Aufzeichnung | Buxtehude mit Vivi | 15.6.17** (2017-06-18, 4:49:26) · Video https://youtu.be/xiTq20NvYaM · ID `xiTq20NvYaM`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:49:26

**Bielefeld | 15.2.18 | komplette Aufzeichnung** (2018-03-30, 4:54:19) · Video https://youtu.be/R3Z_xuWR_9w · ID `R3Z_xuWR_9w`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:54:19

**Berchtesgaden (Lost Place Hotel, Obersalzberg) | 26.10.17 | komplette Aufzeichnung** (2017-12-02, 4:59:03) · Video https://youtu.be/jn-wmgW15JA · ID `jn-wmgW15JA`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 4:59:03

**Hamburg (Miniatur Wunderland und Elbphilharmonie) | 29.3.18 | komplette Aufzeichnung** (2018-04-02, 5:09:07) · Video https://youtu.be/s-PawEX72hw · ID `s-PawEX72hw`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 5:00:00
- 5:00:00 bis 5:09:07

**Malta | 7.6.18 | komplette Aufzeichnung** (2018-07-01, 5:10:28) · Video https://youtu.be/XuR-yL3Ily0 · ID `XuR-yL3Ily0`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 5:00:00
- 5:00:00 bis 5:10:28

**Augsburg (Sauf-Tour mit Malte) | 2.11.17 | komplette Aufzeichnung** (2017-12-24, 6:08:03) · Video https://youtu.be/hVvaesQ4uh0 · ID `hVvaesQ4uh0`
- 0:00:00 bis 1:00:00
- 1:00:00 bis 2:00:00
- 2:00:00 bis 3:00:00
- 3:00:00 bis 4:00:00
- 4:00:00 bis 5:00:00
- 5:00:00 bis 6:00:00
- 6:00:00 bis 6:08:03
