# Game Module Contract v1

`src/core/game-module.ts` ist die typisierte Referenz. `src/games/freitext-quiz/` enthält ein vollständiges Beispiel.

| Element | Zusage |
| --- | --- |
| `id`, `contractVersion`, `stateVersion` | Stabile Modul-ID im kebab-case, aktuell Vertragsversion `1`, positive ganzzahlige Zustandsversion |
| `configSchema`, `stateSchema`, `actionSchema` | Zod-Schemas für Laufzeitvalidierung. Konfiguration, Zustand und Aktionen bestehen aus JSON-Werten. |
| `initialize(config)` | Liefert den Startzustand. Die Funktion läuft bei einem neuen oder zurückgesetzten Level. |
| `update(config, state, action)` | Liefert einen neuen Zustand und einen Status. Die Funktion muss rein und deterministisch sein. |
| `View` | React-Komponente mit `config`, `state` und `dispatch`. Nach erneuter Einbindung muss die Ansicht aus dem erhaltenen Stand rekonstruierbar sein. |
| `getHints(config, state)` | Optionale, reine Funktion für zusätzliche zustandsabhängige Hinweise. Die Plattform zeigt diese zusammen mit den Missionshinweisen an. |

## Erweiterung 1.1 · Optionale Host-Dienste

Die Spielansicht kann zusätzlich `services` erhalten. Der Core stellt seiner Fotoaufgabe `uploadPhotos(files, accessCode)` bereit. Das Promise wird nach bestätigter Speicherung erfüllt. Die Ansicht sendet erst danach ihre reguläre Abschlussaktion. Bei einer abgelehnten Anfrage behält sie die Auswahl für einen erneuten Versuch. Dateien und Zugangscodes werden über den Dienst übergeben und gehören weder in Aktionen noch in den serialisierten Zustand. Der Game-Lab-Host lässt den optionalen Dienst aus und verwendet weiterhin die lokale Vorschau. Die Vertragskennung bleibt für bestehende Module bei `1`.

Die Erweiterung 1.2 ergänzt `uploadRequiresCode: false`, wenn der Host bereits eine authentifizierte Spielersitzung für den Upload verwendet.

## Status und Wiederherstellung

- `progress` akzeptiert einen Zwischenstand. `failure` steht für einen fehlgeschlagenen Versuch, nach dem weitere Aktionen möglich sind. Beide können einen Fortschrittswert zwischen 0 und 1 liefern.
- `complete` signalisiert, dass die Erfolgsbedingungen des Moduls erfüllt sind. Der Core setzt den Level auf abgeschlossen und ignoriert weitere Aktionen für diesen Level.
- `message` kann bei jedem Status eine kurze Rückmeldung für die Spielerin enthalten.
- Erfolgsregeln liegen in `update`. Die Ansicht meldet Benutzeraktionen mit `dispatch` und verändert den Spielzustand ausschließlich über diese Schnittstelle. Fehler beim Rendern werden im Spielrahmen angezeigt. Fehler bei Aktionen verwerfen den fehlgeschlagenen Übergang und erhalten den vorherigen Stand.
- Der Core speichert den Zustand als JSON mit der Modulzustandsversion. Zustandsschemas müssen vor und nach einer JSON-Runde denselben Wert akzeptieren. Bei einer inkompatiblen Änderung `stateVersion` erhöhen. Der Host setzt den Level und seine abhängigen Level zurück. Automatische Migrationen sind in v1 nicht vorgesehen.
- Für Eingaben, die aus Sicht des Spiels falsch sind, `failure` verwenden. Ausnahmen sind für unerwartete technische Fehler vorgesehen.

## Entwicklung und Integration

1. Eigenes Verzeichnis in `src/games/` anlegen und ein Modul mit `defineGame(...)` exportieren. Die drei Schemas bestimmen automatisch die Typen von Initialisierung, Übergang und Ansicht.
2. Mobile Layouts, Tastaturbedienung, sichtbaren Fokus und verständliche Eingabebeschriftungen unterstützen. Die Plattform stellt Leveltitel, Navigation und Hinweise bereit. Flüchtiger UI-Zustand bleibt im Spiel, dauerhafter Spielfortschritt gehört in den Modulzustand.
3. Initialisierung, Fehlversuch, Abschluss und JSON-Wiederherstellung mit Vitest prüfen. Für einen isolierten Modultest genügt `game.bind(demoConfig)`. Das Ergebnis bietet `initialize()`, `update(state, action)`, `restore(snapshot)` und `getHints(state)`. Fixtures dürfen ausschließlich Demo-Daten enthalten.
4. Modul in `src/games/registry.ts` registrieren und mit einer Demo-Levelkonfiguration ausprobieren. Der Core bleibt bei der Integration unverändert.

Bei Vertragsänderungen die Dokumentation und `docs/decisions.md` aktualisieren, vorhandene Module samt Tests prüfen und inkompatible Änderungen über eine neue Vertragsversion mit Game Lab abstimmen.
