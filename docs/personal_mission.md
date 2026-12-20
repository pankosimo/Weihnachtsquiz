# Persönliche Weihnachtsmission

Die aktuelle persönliche Mission besteht aus vier Freitextfragen und einem Memory mit zehn Paaren. Das Quiz schaltet das Memory frei. Alle gefundenen Paare schalten den Abschluss frei. Die zwei Fotoaufgaben können später in der Serverversion wieder hinzugefügt werden.

## Private Missionsdatei

Die persönliche Konfiguration liegt in einer separaten JSON-Datei nach dem Format von [winter-werkstatt.json](../src/missions/winter-werkstatt.json). Der absolute Pfad außerhalb des Projekts wird als `GIFTQUEST_MISSION_FILE` gesetzt. Dazu kommen die drei Variablen aus [Einrichtung der Fotoaufgaben](private_photos.md). Nach Änderungen an der Konfiguration den Server neu starten.

Mit konfigurierter privater Mission fragt die Startseite nach dem Missionscode. Dafür gilt derselbe Code wie für den Upload. Die separate Galerie bleibt unter `/galerie` erreichbar. Der Server liefert Missionsdaten und Referenzbilder nur in der angemeldeten Sitzung aus. Die Demo bleibt ohne private Konfiguration verfügbar.

## Fotos ergänzen

1. Neben der Missionsdatei ein Verzeichnis `fotos` anlegen. JPEG, PNG und WebP verwenden. Die Dateinamen bestehen aus Kleinbuchstaben, Zahlen, Bindestrichen oder Unterstrichen.
2. Im Memory jedem der zehn Einträge unter `config.cards` ein individuelles `src` mit dem Pfad `/api/mission/media/<dateiname>` und eine passende Beschreibung in `alt` geben. Das Spiel erzeugt aus jedem Eintrag zwei Karten. Ohne `src` zeigt es die Kartenbeschriftung als Platzhalter.
3. Im Quiz pro Frage optional ein `slides`-Array mit Objekten aus `src` und `alt` ergänzen. Diese Bilder werden nach der richtigen Antwort auf die jeweilige Frage gezeigt.

Wird die Weihnachtsbaum-Aufgabe wieder aufgenommen, akzeptiert sie standardmäßig zwischen einem und zwanzig Bildern. Für eine genaue Anzahl `requiredPhotos` auf die gewünschte Zahl setzen und `maxPhotos` weglassen.
