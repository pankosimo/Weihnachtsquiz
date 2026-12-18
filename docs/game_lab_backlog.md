# Game-Lab-Backlog

## Playground

Der Playground hat einen eigenen Einstieg unter `/game-lab/`. Er bindet jedes angebotene Spiel über dieselbe Registry wie die Missionsplattform und hält dafür einen flüchtigen, lokalen Spielstand. Eine Lab-Demo ergänzt den Modulvertrag um die Vorschau-Konfiguration.

| Bereich | Aktuelle Fassung | Nächster Ausbauschritt |
| --- | --- | --- |
| Modulauswahl | Signalweiche, Wissensquiz, Freitext-Quiz und Fotoaufgabe mit Kategorie und Dauer | Demo-Metadaten an einem Ort pflegen, sobald weitere Module hinzukommen |
| Parameter | Signalweiche-Startbretter, Text und Hinweise. Antwortvarianten im Freitext-Quiz sowie Auftrag und Anzahl für die Fotoaufgabe. | Einfache Eingabefelder für medienspezifische Parameter und Validierungsfeedback |
| Steuerung | Start übernimmt die gewählten Parameter. Reset startet das aktive Brett in seiner bisherigen Konfiguration neu. | Konfiguration einer geprüften Demo als Missions-JSON übernehmen |
| Zustand | Spielstatus, aktive Felder, Züge und zuletzt angezeigter Hinweis | Optional den JSON-Spielstand und letzten Vertragsstatus einblenden |
| Abschluss | Die reguläre Lösung löst über den Vertrag den sichtbaren Abschluss aus | Bei späteren mehrstufigen Spielen früh erreichbare Abschluss-Fixtures für Entwicklungstests ergänzen |
| Vorschau | Breite Ansicht und auf 390 px begrenzte Mobilansicht. Die Oberfläche passt sich der tatsächlichen Fensterbreite an. | Foto- und Audio-Spiele auf echten Handys einschließlich Querformat testen |

## Reihenfolge der nächsten Iterationen

| Priorität | Arbeit | Abnahmekriterium |
| ---: | --- | --- |
| 1 | Signalweiche gemeinsam spielen | Mittleres Brett einmal ohne und einmal mit Hinweis testen. Verständlichkeit der Nachbarregel, Dauer und Hinweiszeitpunkt besprechen. |
| 2 | Analog-Digital-Brief entwerfen | Mit einer druckbaren Demo-Karte, einem Umschlag und einem eingetippten Code in einem Durchgang spielbar. |
| 3 | Foto-Detektiv skizzieren | Drei Fundstellen auf einem Demo-Foto bleiben in Hoch- und Querformat erreichbar. Tastatur und Screenreader erhalten einen alternativen Suchweg. |
| 4 | Zeitleiste skizzieren | Karten lassen sich per Touch und Tastatur umsortieren. Eine Testkonfiguration enthält vier Ereignisse. |
| 5 | Klangpostkarte skizzieren | Eine hörbare und eine visuell zugängliche Demo-Spur führen zur gleichen Lösung. |

Die Punkte 2–5 sind Vorschläge für die gemeinsame Auswahl nach dem ersten Spieltest. Die vollständige Bewertung steht im [Ideenkatalog](game_ideas.md).
