# Entwicklungsstand Core

## 18. Dezember 2026

Das Repository hatte bei Arbeitsbeginn weder Dateien noch Commits. Die erste Implementierung enthält die Projektstruktur, den Modulvertrag v1, die Registry und ein Referenzquiz. Die JSON-basierte Demo „Die Winterwerkstatt“ zeigt Levelübersicht, Hinweise, verzweigte Freischaltungen, lokale Wiederherstellung und einen Demo-Gutschein.

Tests für Konfigurationsfehler, Zustandsübergänge und Wiederherstellung liegen beim Core-Code. Der Playwright-Test deckt den vollständigen Ablauf im Desktop- und mobilen Chromium-Profil ab. Das separat entwickelte Modul „Signalweiche“ verwendet den Vertrag v1 und ist über dieselbe Registry eingebunden.

Offen sind weitere Game-Lab-Module, Medien und Themes, Aufgaben vor Ort, Zeitmessung und der Ablauf der manuellen Auszahlungsanfrage. Die Demo ist pro Browser und Origin lokal. Eine Synchronisierung zwischen Geräten oder Tabs ist nicht enthalten.

## Private Fotoaufgaben

Die Winterwerkstatt bietet eine optionale Fotoaufgabe mit zwei Bildern. Die Game-Lab-Vorschau bleibt lokal. In der Mission speichert der Node-Server die Fotos privat mit Missions- und Levelzuordnung. Fehlversuche lassen sich wiederholen. Die Galerie ist mobil bedienbar und prüft den separaten Galerie-Zugang auch beim Öffnen einzelner Bilder. Für die persönliche Nutzung sind ein dauerhafter Speicher und eine HTTPS-Adresse noch einzurichten. [Einrichtung](private_photos.md)

## Auswahl für die Weihnachtsmission

In der Mission und im Game Lab sind Quiz, Memory und Fotoaufgabe aktiv. Die Demo schaltet nach Quiz und Memory zwei Fotoaufgaben frei. Das Memory speichert Kartendeck und gefundene Paare beim Unterbrechen. Die private Missionsdatei kommt vom Server und nutzt den Missionscode auch für ihre Referenzbilder. [Persönliche Weihnachtsmission](personal_mission.md)

## Version für GitHub Pages

Der GitHub-Pages-Build zeigt Quiz und Memory und schließt nach zehn gefundenen Paaren ab. Die statische Version verwendet Demo-Daten aus dem Repository. Die Upload- und Galeriefunktionen bleiben für die Serverversion verfügbar.
