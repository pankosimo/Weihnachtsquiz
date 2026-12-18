# GiftQuest

- Vor Änderungen README und die relevanten Dokumente unter `docs/` lesen. Eigene Änderungen mit dem Git-Status abgleichen und Arbeit anderer Threads erhalten.
- Core verantwortet die Missionslogik, den Fortschrittsspeicher, die Plattform-UI und den öffentlichen Modulvertrag. Game Lab implementiert eigenständige Module unter `src/games/<modul-id>/`.
- Neue Module importieren nur den öffentlichen Modulvertrag aus dem Core. Die Plattform bindet Module in `src/games/registry.ts` ein.
- Vertragsänderungen versionieren, dokumentieren und mit vorhandenen Modulen und deren Tests abgleichen. Relevante Entscheidungen und den Stand in den Projektdokumenten nachtragen.
- Im gemeinsamen Repository ausschließlich Demo-Inhalte, keine Zugangsdaten, Zahlungsinformationen oder persönlichen Medien ablegen.
- Vor Abschluss `pnpm test`, `pnpm build` und bei Änderungen am Spielfluss `pnpm test:e2e` ausführen.
