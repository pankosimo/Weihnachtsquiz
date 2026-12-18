# Architektur

| Bereich | Verantwortung |
| --- | --- |
| `src/core/game-module.ts` | Öffentlicher Vertrag, Version und Adapter für die Registry |
| `src/core/mission.ts` | Laufzeitvalidierung der JSON-Mission und Regeln für den Levelgraphen |
| `src/core/progress.ts` | Zugelassene Zustandsübergänge und Wiederherstellung von Spielständen |
| `src/core/storage.ts` | Speicherport und Adapter für den Browser |
| `src/games/` | Unabhängige Spielmodule und explizite Registry |
| `src/missions/` | Missionsinhalte, getrennt von Spiellogik und Plattform |
| `src/ui/` | Startseite, Levelübersicht, Spielrahmen und Gutschein |
| `server/` | Privater Fotospeicher, Upload-API, Galeriezugang und Auslieferung der gebauten App |
| `tests/` | Browser-Akzeptanztests. Unit-Tests liegen beim getesteten Code. |

Die Mission verweist auf Module über stabile IDs und enthält je Level die Spielkonfiguration. Beim Laden prüft der Core Schema, Modulverweise und Graph. Voraussetzungen sind UND-Verknüpfungen. Mehrere gleichzeitig verfügbare Level erlauben freie Reihenfolge. Die für den Gutschein erforderlichen Level stehen explizit in der Mission. Duplikate, unbekannte IDs und Zyklen sind Konfigurationsfehler.

Die Spielansicht sendet Aktionen. Der Core prüft die Freischaltung, ruft die Übergangsfunktion des Moduls auf und übernimmt dessen validierten Zustand und Ergebnis. Ein abgeschlossener Level bleibt abgeschlossen. Freischaltungen und Gutscheinstatus werden aus dem aktuellen Stand abgeleitet.

Der Browser speichert einen Snapshot pro Missions-ID. Formatversion und Missionsrevision trennen inkompatible Stände. Module versionieren ihren Zustand zusätzlich. Bei einer inkompatiblen Modulversion wird der betroffene Level samt abhängigen Leveln zurückgesetzt. Der synchrone Speicherport reicht für lokale Speicherung. Bei einem Backend wird das Laden und Schreiben am Port asynchron, während Graph und Spiellogik unverändert weiterverwendet werden können.

Die Fotoaufgabe erhält vom Host einen asynchronen Upload-Dienst. Er bindet die Missions-ID, Revision und Level-ID an die Anfrage. Erst die bestätigte SQLite-Transaktion führt zur Abschlussaktion des Moduls. Die Galerie prüft die Anmeldung bei jeder Listen- und Bildanfrage. [Einrichtung und Betriebsgrenzen](private_photos.md)
