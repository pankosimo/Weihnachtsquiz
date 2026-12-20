# Spielkatalog

| Modul-ID | Mechanik | Status | Demo |
| --- | --- | --- | --- |
| `freitext-quiz` | Freitextantworten mit Diashow nach der Lösung | Aktiv | Zwei Fragen mit zwei bzw. drei Bildern |
| `memory` | Zehn Paare auf zwanzig gemischten Karten | Aktiv | Zehn Wintermotive als Platzhalter |
| `fotoaufgabe` | Fotos auswählen und in der Mission privat einreichen | Aktiv | Einen Gegenstand fotografieren, der an Winter erinnert |
| `signalweiche` | Schalterrätsel mit gekoppelten Nachbarfeldern | Archivierter Prototyp | 3 × 3, 4 × 4 und 5 × 5 |
| `quiz` | Multiple Choice mit einer gültigen Antwort pro Frage | Archiviertes Referenzmodul | Zwei allgemeine Wissensfragen |

## Signalweiche

Dieser Abschnitt dokumentiert den früheren Prototyp.

Die Spielerin stellt ein unterbrochenes Signal wieder her, indem sie alle Felder zum Leuchten bringt. Ein Zug wechselt den Zustand des angetippten Felds und seiner direkten Nachbarn oben, unten, links und rechts. Wiederholtes Antippen desselben Felds hebt die Änderung auf. Leuchtende und dunkle Felder unterscheiden sich durch Farbe und Form. Das Modul unterstützt Maus, Touch und Tastatur.

**Erfolg.** Sobald alle Felder leuchten, gibt das Modul den Status `complete` und optional den konfigurierten Text zurück. Der Lab-Host zeigt diesen Text sofort. Ein Beispiel für eine Anschlussaufgabe ist der Fundort eines Umschlags.

**Hinweis und Reset.** Der Hinweis nennt eine Position auf einem kürzesten Lösungsweg vom aktuellen Brett aus. Zurücksetzen stellt das konfigurierte Startbrett und den Zugzähler wieder her. Die drei Demos brauchen mindestens drei, fünf oder zehn Züge.

| Feld | Typ und Bedeutung |
| --- | --- |
| `size` | `3\|4\|5`, Breite und Höhe |
| `scramble` | 1–25 Brettpositionen, gezählt ab 0 von links nach rechts und oben nach unten. Auf das vollständig leuchtende Brett angewandt, ergeben sie ein ungelöstes und garantiert lösbares Startbrett. |
| `instructions` | Sichtbare Spielanleitung, 1–250 Zeichen |
| `reward` | Optionaler Text bei Erfolg, bis zu 250 Zeichen |
| `allowHints` | Optionaler Schalter für Hinweise, standardmäßig aktiv |

```json
{
  "size": 3,
  "scramble": [0, 4, 8],
  "instructions": "Bringe alle Felder zum Leuchten. Ein Zug schaltet auch die direkten Nachbarn um.",
  "reward": "Suche den nächsten Umschlag bei der Kaffeetasse.",
  "allowHints": true
}
```

**Technik.** React, TypeScript und Contract v1. Die Zustandsversion 1 speichert das Brett als JSON-Array und den Zugzähler. Die Aktion `switch` enthält den nullbasierten Feldindex. Konfiguration, Aktionen und Zustandsform werden mit Zod geprüft.

**Grenzen.** Der Playground bearbeitet die Brettgröße über Demos. Für eigene Startzüge wird die Konfiguration im Code geändert. Ein Bildschirmreload setzt den Playground zurück. Abschluss und Hinweise sind für die clientseitige Spielsteuerung vorgesehen.

**Weiterentwicklung.** Je nach Rückmeldung können Hinweise zuerst die Schaltregel erklären und erst beim zweiten Aufruf eine Position nennen. Weitere Lösungsbilder und Konfigurationen für echte Schalter oder Briefmarkierungen kommen nach dem Spieltest infrage.

## Wissensquiz

Dieser Abschnitt dokumentiert das frühere Multiple-Choice-Modul.

Das Referenzquiz stellt nacheinander Fragen mit je einer richtigen Antwort. Falsche Antworten lassen einen erneuten Versuch zu. Mit der letzten richtigen Antwort liefert das Modul `complete`. Ein Reset beginnt wieder bei der ersten Frage. Die Schwierigkeit ergibt sich aus den konfigurierten Fragen und Antwortoptionen.

Die JSON-Konfiguration enthält `questions`. Jede Frage hat `prompt`, mindestens zwei unterschiedliche `options` und den nullbasierten Index `answer`. Das Modul benötigt React und Contract v1. Der Playground verwendet eine feste Demo; modulinterne Hinweise sind im Referenzquiz nicht definiert. Bilder, Freitext und zufällige Reihenfolge sind mögliche eigene Mechaniken.

```json
{
  "questions": [
    { "prompt": "Welches Jahr hat 366 Tage?", "options": ["1900", "2000", "2100"], "answer": 1 }
  ]
}
```

## Freitext-Quiz

Die Spielerin beantwortet die Fragen nacheinander. Falsche Antworten lassen einen erneuten Versuch zu. Jede Frage hat einen Text in `prompt` und mindestens eine gültige Antwort in `answers`. Der Playground übernimmt bearbeitete Varianten mit **Spiel starten**. Jede Zeile steht für eine akzeptierte Antwort. Antworten können bis zu 120 Zeichen lang sein.

Die Prüfung vergleicht die vollständige Eingabe mit jeder hinterlegten Variante. Groß- und Kleinschreibung, zusätzliche Leerzeichen und ein führender deutscher Artikel werden ignoriert. Pro Antwort ist ein eingefügter, fehlender, ersetzter oder mit dem Nachbarn vertauschter Buchstabe erlaubt. Das betroffene Lösungswort muss mindestens fünf Buchstaben haben. Kurze Wörter und Ziffern werden nach der Normalisierung exakt verglichen. Mit `allowTypos: false` lässt sich die Tippfehlertoleranz pro Frage abschalten.

Nach einer richtigen Antwort startet die Diashow der Frage. Jedes Bild bleibt nach dem Laden etwa 3,5 Sekunden sichtbar. Die Spielerin kann pausieren und vor- oder zurückblättern. Beim letzten Bild kann sie zur nächsten Frage wechseln oder das Quiz abschließen. Bei reduzierter Bewegung startet die Diashow pausiert. Fragen mit leerer oder fehlender Bilderliste wechseln direkt weiter.

```json
{
  "questions": [
    {
      "prompt": "Welches kleine Nagetier aus der Familie der Bilche ist für sein goldbraunes Fell bekannt und hält Winterschlaf?",
      "answers": ["Haselmaus", "Maus"],
      "slides": [
        { "src": "/bilder/haselmaus/01-haselzweig.jpg", "alt": "Haselzweig mit Blättern" }
      ]
    }
  ]
}
```

### Bilderordner

Die Demo ordnet ihren Fragen die Ordner `src/games/freitext-quiz/bilder/01-haselmaus/` und `02-mars/` zu. Vite übernimmt daraus alle JPG-, JPEG-, PNG-, WebP-, AVIF- und GIF-Dateien mit kleingeschriebener Endung. Namen wie `01-Haselzweig.jpg` legen Reihenfolge und Alternativtext fest. Beim nächsten Build werden hinzugefügte und entfernte Dateien automatisch berücksichtigt. Die fertige HTML-Datei enthält die Bilder des jeweiligen Builds. Persönliche Bilder werden außerhalb des gemeinsamen Repositories gepflegt.

**Technik.** React, TypeScript und Contract v1. Der Spielstand enthält den Index der aktuellen Frage und merkt sich, ob ihre Diashow noch offen ist. Beim Fortsetzen beginnt eine offene Diashow am ersten Bild. Der zuletzt eingegebene Text bleibt bei einem Fehlversuch im Feld. Der Quizabschluss wird nach der letzten richtigen Antwort und ihrer Diashow gemeldet.

**Grenzen.** Synonyme und alternative Formulierungen gehören in `answers`. Ähnlich geschriebene Wörter können bei aktivierter Tippfehlertoleranz zählen. Für Fragen, bei denen ein Buchstabe die Bedeutung entscheidet, lässt sich die Toleranz deshalb pro Frage abschalten.

## Fotoaufgabe

Die Spielerin bekommt einen Fotoauftrag, wählt Bilder auf ihrem Gerät aus und kontrolliert sie in der Vorschau. Sie kann ein Bild vor dem Bestätigen entfernen und ersetzen. Der Abschluss wird verfügbar, sobald sich die geforderte Anzahl Bilder im Browser öffnen lässt. Die Dateigröße ist auf 20 MiB pro Bild begrenzt.

```json
{
  "prompt": "Fotografiere einen Gegenstand, der dich an Winter erinnert.",
  "requiredPhotos": 1
}
```

Der Text kann bis zu 400 Zeichen lang sein. Die Anzahl kann zwischen eins und zwanzig liegen. `requiredPhotos` legt die genaue Anzahl fest. Bei zusätzlichem `maxPhotos` gibt `requiredPhotos` das Minimum an. Im Playground übernimmt **Spiel starten** die bearbeitete Konfiguration.

**Technik.** Das Modul verwendet Contract v1. Der Spielstand enthält nur die Bestätigung des Auftrags. Bilddateien und Vorschauen leben im geöffneten Tab, solange die Spielansicht eingebunden ist. Beim Zurücksetzen wird die Bildauswahl verworfen.

Im Playground bleiben die Dateien als Vorschau im Tab. In der Mission schließt die Aufgabe erst nach dem privaten Upload ab. Die Spielerin beurteilt das Motiv anhand des Auftrags. [Private Fotoaufgaben](private_photos.md)

## Memory

Zehn Motive werden verdoppelt, gemischt und verdeckt ausgelegt. Bei einem passenden Paar bleiben die Karten offen. Zwei unterschiedliche Karten drehen sich nach einer Sekunde zurück. Der Spielstand enthält das gemischte Deck, die aufgedeckten Positionen und die gefundenen Paare.
