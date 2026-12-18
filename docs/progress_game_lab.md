# Stand des Game Labs

## Erste Entwicklungsphase

- Zu Beginn hatte das Repository noch keinen Commit. Während der Umsetzung stellte der Core-Thread die Architektur und den Game Module Contract v1 bereit. Signalweiche verwendet dessen öffentliche Modul-API und ist in der gemeinsamen Registry eingetragen.
- [35 Spielideen](game_ideas.md) sind in fünf Kategorien bewertet. Die fünf Vorschläge für die erste Runde stehen am Ende der Sammlung.
- [Signalweiche](game_catalog.md#signalweiche) ist mit drei Schwierigkeitsstufen umgesetzt. Die Demo-Konfiguration liegt getrennt von den Schaltregeln.
- Der [eigenständige Playground](game_lab_backlog.md#playground) lädt Signalweiche, das Referenzquiz, das Freitext-Quiz und die Fotoaufgabe ohne eine Missionskonfiguration. Er zeigt die Abschlusszustände der Module an.
- Das Freitext-Quiz erlaubt mehrere akzeptierte Antworten pro Frage und eine begrenzte Tippfehlertoleranz. Im Playground lassen sich die Antwortvarianten der Demo bearbeiten.
- Richtige Freitextantworten öffnen die Diashow ihrer Frage. Die Demo enthält zwei und drei Platzhalterbilder aus getrennten, beim Build eingelesenen Ordnern.
- Die [Fotoaufgabe](game_catalog.md#fotoaufgabe) prüft lokal, ob sich die geforderte Anzahl ausgewählter Fotos öffnen lässt. Die Fotos bleiben in der Vorschau des geöffneten Tabs.
- Die Game-Lab-Dateien liegen im gemeinsamen Checkout. Der parallel aktive Core-Branch war zu Beginn noch ohne Commit und wurde während der Umsetzung beibehalten.

## Lokal spielen

```powershell
pnpm dev
```

In der vom Dev-Server ausgegebenen Adresse den Pfad `/game-lab/` öffnen. Signalweiche startet auf dem mittleren Brett. Neue Einstellungen mit **Spiel starten** übernehmen. **Zurücksetzen** stellt den Beginn des laufenden Spiels wieder her. **Mobil** begrenzt nur die Vorschau, sodass die Konfiguration auf einem Desktop daneben sichtbar bleibt.

Für die gemeinsame Beurteilung gibt es zusätzlich eine selbstständige HTML-Datei mit den ausgelieferten Skripten und Stilen. Sie lässt sich direkt in einem modernen Browser öffnen.

Ein eigenständig statisch hostbarer Build entsteht mit:

```powershell
pnpm exec vite build --config game-lab/vite.config.mts
```

`game-lab/dist` bereitstellen und `/game-lab/` aufrufen. Der Build benötigt zur Laufzeit keinen Missionsserver.

## Prüfen

```powershell
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Die Modultests decken Brettübergänge, ungültige Startkonfigurationen, Fehlaktionen, JSON-Wiederherstellung, Hinweise, Abschluss und alle drei Demos ab. Die Browser-Szenarien prüfen den Wechsel zwischen Quiz und Schaltbrett, neue Konfiguration und Reset, Hinweise, Tastaturbedienung und den sichtbaren Erfolgstext.

Die Unit-Tests, der Core-Build und der separate Lab-Build waren erfolgreich. Mit dem lokal installierten Chrome liefen die sechs Browserfälle für Desktop und mobile Emulation erfolgreich. Die Offline-Datei wurde zusätzlich bei 1.280 px und 320 px bis zum Abschluss gespielt.

Mit der Freitext-Erweiterung waren 37 Unit-Tests und beide Builds erfolgreich. Acht Browserfälle liefen mit lokalem Chrome in Desktop- und mobiler Emulation. Das Freitext-Quiz wurde zusätzlich in der aktualisierten Offline-Datei bei 320 px bis zum Abschluss gespielt.

Mit der Diashow waren 39 Unit-Tests und beide Builds erfolgreich. Zehn Browserfälle liefen mit lokalem Chrome in Desktop- und mobiler Emulation. Sie prüfen unter anderem Pause, automatischen Bildwechsel und den Quizabschluss. Im Offline-Test bei 320 px wurden alle fünf Bilder geladen und das Quiz abgeschlossen.

Mit der Fotoaufgabe waren 42 Unit-Tests, beide Builds und zwölf Browserfälle mit lokalem Chrome erfolgreich. Der neue Browserfall prüft zwei Bilder, eine defekte Datei, die Vorschau und den Reset. Der Offline-Test bei 320 px schloss die Aufgabe ohne Netzwerkanfrage ab.

Zur gemeinsamen Beurteilung vergleichen wir zuerst, wie lange das mittlere Brett ohne Hinweis dauert und ob der Abschlusstext klar zum nächsten realen Fundort führt.
