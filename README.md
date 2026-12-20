# GiftQuest

GiftQuest ist eine modulare Web-App für Geschenkmissionen. „Die Winterwerkstatt“ zeigt ein Quiz, ein Memory mit zehn Paaren und zwei Fotoaufgaben mit privatem Upload.

## Lokal starten

Vorausgesetzt wird Node.js 24 LTS und pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Die vom Entwicklungsserver angezeigte Adresse im Browser öffnen. Die Demo speichert ihren Fortschritt im Browser unter dieser Adresse. `pnpm build` erzeugt die statische Website in `dist/`. Mit `pnpm preview` lässt sie sich lokal prüfen.

Private Uploads und die Galerie benötigen den Node-Server und ein privates Datenverzeichnis. Für den Zugriff vom Handy eine HTTPS-Adresse mit dem Pfad `/galerie` einrichten. [Einrichtung der Fotoaufgaben](docs/private_photos.md)

Die persönliche Mission und ihre Fotos werden über ein privates Verzeichnis außerhalb des Projekts eingebunden. [Persönliche Weihnachtsmission](docs/personal_mission.md)

## GitHub Pages

`pnpm build:pages` erstellt die öffentliche Version mit Quiz und Memory in `dist-pages/`. Diese Version verwendet die Demo-Motive und läuft als statische Website. Der GitHub-Actions-Workflow veröffentlicht ausschließlich diesen Build. In den Repository-Einstellungen unter **Pages → Source** muss **GitHub Actions** ausgewählt sein.

## Tests

```sh
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Vitest prüft den Missionsgraphen und die Zustandsübergänge. Playwright spielt die Demo in Chromium mit Desktop- und mobiler Emulation. Dazu gehören Fehlversuch, Hinweise, Neuladen, Freischaltungen und Gutschein.

## Missionen und Spiele

- Missionsinhalte liegen unter [src/missions](src/missions/). Beispiele für Moduleinbindung und Abhängigkeiten stehen in [winter-werkstatt.json](src/missions/winter-werkstatt.json).
- Module verwenden den [Game Module Contract](docs/game_module_contract.md) und werden in [registry.ts](src/games/registry.ts) eingetragen.
- [Architektur](docs/architecture.md), [Entscheidungen](docs/decisions.md) und [Entwicklungsstand](docs/progress_core.md) beschreiben die Plattformgrenzen. [Konzept](docs/concept.md) und [Roadmap](docs/roadmap.md) beschreiben die geplante Weiterentwicklung.

Die Demo enthält ausschließlich Beispielinhalte. Lösungen und der Demo-Code sind im ausgelieferten Client auffindbar. Die spätere Auszahlung erfolgt manuell.
