# Private Fotoaufgaben

Die Demo zeigt eine Fotoaufgabe mit genau einem Bild und eine Fotoaufgabe mit mehreren Bildern. In der Mission wählt die Spielerin die Fotos aus und bestätigt. In der öffentlichen Demo wird dabei der Upload-Code abgefragt. Für die persönliche Mission gilt die Anmeldung auch für Uploads. Die Dateiauswahl bleibt nach einem Uploadfehler erhalten, solange die Aufgabe geöffnet ist. Die Aufgabe gilt nach Bestätigung durch den Server als abgeschlossen.

Die Galerie unter `/galerie` zeigt Fotos nach Aufgabe gruppiert. Dafür ist der Galerie-Code erforderlich. Der Upload-Code öffnet bei eingerichteter persönlicher Mission zusätzlich die Spieleransicht. Die Galerieanmeldung gilt in diesem Browser acht Stunden und lässt sich über „Abmelden“ beenden.

## Einrichten

Node.js 24 LTS und ein dauerhafter Datenträger sind erforderlich. Zwei unabhängige Zufallscodes erzeugen, etwa durch zweimaliges Ausführen von:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

| Servervariable | Wert |
| --- | --- |
| `GIFTQUEST_UPLOAD_CODE` | Zufallscode für die Spielerin |
| `GIFTQUEST_GALLERY_CODE` | Separater Zufallscode für den Gastgeber |
| `GIFTQUEST_PHOTO_DIR` | Absoluter Pfad zu einem privaten, dauerhaften Verzeichnis außerhalb des Projekts |
| `PORT` | Port des Node-Servers. Standard ist 4173. |
| `GIFTQUEST_HOST` | Bind-Adresse, standardmäßig `127.0.0.1`. Für verwaltetes Hosting kann der interne Proxy `0.0.0.0` erfordern. |
| `GIFTQUEST_REQUIRE_PRIVATE_MISSION` | Bei `1` bricht der Serverstart ab, wenn keine private Missionsdatei konfiguriert ist. Für das private Deployment auf `1` setzen. |

Die Variablen als Server-Secrets oder in einer geschützten Umgebungsdatei außerhalb des Repositories hinterlegen. Unter Windows braucht das Fotoverzeichnis eine passende ACL für das Serverkonto. Unter Linux wird ein Verzeichnis mit Modus `0700` erwartet.

```sh
pnpm build
node --env-file=/pfad/ausserhalb/giftquest.env server/start.mjs
```

Sind die Variablen bereits in der Serverumgebung gesetzt, genügt `pnpm start`. Standardmäßig lauscht der Node-Server auf Loopback. Für den Zugriff vom Handy leitet ein HTTPS-Reverse-Proxy die App und `/api/` unter derselben Domain an den Node-Server weiter. Bei verwaltetem Hosting nur den HTTPS-Proxy nach außen zugänglich machen. `GET /healthz` kann der Host zur Startprüfung verwenden. Für den Proxy ein Uploadlimit von mindestens 41 MiB und genügend Zeit für Mobilfunk-Uploads einplanen. Die Mission liegt an der Hauptadresse, die Galerie unter `/galerie`. Beide sind auch im PC-Browser nutzbar. Die statische Quiz-Demo bleibt separat verfügbar.

## Speicherung und Grenzen

- Pro Missions-ID, Revision und Level-ID gibt es genau eine Einreichung. Die Aufgabe kann eine feste Anzahl oder einen erlaubten Bereich angeben, bis zu 20 Fotos. Ein erneuter Versuch nach einer unterbrochenen Antwort bestätigt die gespeicherte Einreichung. Der Server legt keine Duplikate an.
- Der Server prüft Anzahl, Dateigröße und decodierbares Format. JPG, PNG und WebP werden als verkleinerte JPEGs ohne Originaldateinamen oder EXIF-Metadaten gespeichert. HEIC und animierte Bilder werden abgewiesen. Das Limit beträgt 20 MiB pro Foto und 40 MiB pro Einreichung.
- SQLite speichert Fotos und Zuordnung gemeinsam in einer Transaktion. Für Sicherungen den Server anhalten und das Fotoverzeichnis gesichert kopieren. Fotos und Sicherungen unterliegen den Zugriffsrechten des Hosts. Eine automatische Löschung und eine Löschfunktion in der Galerie sind noch offen.
- Diese Version hat einen Gastgeber und einen Upload-Code pro Installation. Der Server akzeptiert Fotoaufgaben aus der aktiven Missionsdatei. Der übrige Missionsfortschritt liegt weiterhin im Browser.

Die serverseitige Prüfung, Neucodierung und getrennte Speicherung folgen den einschlägigen Leitlinien. [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
