# Private Fotoaufgaben

Die optionale Fotoaufgabe „Ein Winterfund“ demonstriert den Ablauf. In der Mission wählt die Spielerin die vorgegebene Anzahl Fotos, gibt ihren Upload-Code ein und bestätigt. Die Datei­auswahl bleibt nach einem Uploadfehler erhalten, solange die Aufgabe geöffnet ist. Die Aufgabe gilt nach Bestätigung durch den Server als abgeschlossen.

Die Galerie unter `/galerie` zeigt Fotos nach Aufgabe gruppiert. Dafür ist der Galerie-Code erforderlich. Der Upload-Code kann ausschließlich Fotos einreichen. Die Galerieanmeldung gilt in diesem Browser acht Stunden und lässt sich über „Abmelden“ beenden.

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
| `PORT` | Optionaler Loopback-Port des Servers. Standard ist 4173. |

Die Variablen als Server-Secrets oder in einer geschützten Umgebungsdatei außerhalb des Repositories hinterlegen. Unter Windows braucht das Fotoverzeichnis eine passende ACL für das Serverkonto. Unter Linux wird ein Verzeichnis mit Modus `0700` erwartet.

```sh
pnpm build
node --env-file=/pfad/ausserhalb/giftquest.env server/start.mjs
```

Sind die Variablen bereits in der Serverumgebung gesetzt, genügt `pnpm start`. Der Node-Server lauscht auf Loopback. Für den Zugriff vom Handy leitet ein HTTPS-Reverse-Proxy auf diesem Host die App und `/api/` unter derselben Domain an den Node-Server weiter. Für den Proxy ein Uploadlimit von mindestens 41 MiB und genügend Zeit für Mobilfunk-Uploads einplanen. Auf dem Handy die HTTPS-Adresse mit dem Pfad `/galerie` öffnen. Ein reines statisches Hosting unterstützt weiterhin die Quiz-Demo. Für Fotoaufgaben braucht es den Serverprozess und den dauerhaften Datenträger.

## Speicherung und Grenzen

- Pro Missions-ID, Revision und Level-ID gibt es genau eine Einreichung mit der konfigurierten Anzahl Fotos. Ein erneuter Versuch nach einer unterbrochenen Antwort bestätigt die gespeicherte Einreichung. Der Server legt keine Duplikate an.
- Der Server prüft Anzahl, Dateigröße und decodierbares Format. JPG, PNG und WebP werden als verkleinerte JPEGs ohne Originaldateinamen oder EXIF-Metadaten gespeichert. HEIC und animierte Bilder werden abgewiesen. Das Limit beträgt 20 MiB pro Foto und 40 MiB pro Einreichung.
- SQLite speichert Fotos und Zuordnung gemeinsam in einer Transaktion. Für Sicherungen den Server anhalten und das Fotoverzeichnis gesichert kopieren. Fotos und Sicherungen unterliegen den Zugriffsrechten des Hosts. Eine automatische Löschung und eine Löschfunktion in der Galerie sind noch offen.
- Diese Version hat einen Gastgeber und einen Upload-Code pro Installation. Der Server akzeptiert Fotoaufgaben aus der mitgelieferten Missionsdatei. Der übrige Missionsfortschritt liegt weiterhin im Browser.

Die serverseitige Prüfung, Neucodierung und getrennte Speicherung folgen den einschlägigen Leitlinien. [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
