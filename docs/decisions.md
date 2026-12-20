# Architekturentscheidungen

## 001 · React, TypeScript und Vite

React stellt die Komponenten-Schnittstelle für Game Lab bereit. TypeScript typisiert den Modulvertrag. Vite liefert die Demo als statische Website aus. Vitest prüft die Logik im selben Tooling, Playwright prüft Freischaltungen und Wiederherstellung im Browser. Node 24 ist die Referenzumgebung. pnpm hält die aufgelösten Abhängigkeiten im Lockfile fest und ist in der Entwicklungsumgebung verfügbar. [Vite](https://vite.dev/guide/) · [Vitest](https://vitest.dev/guide/) · [Playwright](https://playwright.dev/docs/intro)

## 002 · Validierung am Übergang von JSON zu TypeScript

Zod prüft Missionsdaten, Modulkonfigurationen und gespeicherte Spielstände zur Laufzeit. Die Module verwenden dieselben Schemas zur Typinferenz. Eine explizite Registry hält Integrationen nachvollziehbar.

## 003 · Lokaler Speicher und manuelle Auszahlung

LocalStorage genügt für den Stand einer Demo auf einem Gerät und unter derselben Web-Origin. Browserdaten können gelöscht werden und parallel geöffnete Tabs können einander überschreiben. Ausgelieferte Rätsellösungen und Gutscheincodes sind auffindbar. Lokale Spielstände sind veränderbar. Geldansprüche und eine spätere Prüfung benötigen eine vom Client unabhängige Grundlage. Die Demo zeigt einen Gutschein ohne Geldwert. Die spätere Auszahlung erfolgt manuell ohne PayPal-Zugangsdaten oder Zahlungs-API in der App.

## 004 · Privater Fotospeicher und getrennte Zugänge

Der optionale Node-Server speichert Fotos und Aufgabenzuordnung transaktional in SQLite außerhalb des Webroots. Das verhindert halbe Einreichungen und macht Wiederholungen nach verlorenen Antworten eindeutig. Ein separater Galerie-Code und eine befristete Cookie-Anmeldung schützen die Liste und jede Bilddatei. Der bestehende Fortschrittsspeicher behält nur den Abschlussstatus. [Ablauf und Einrichtung](private_photos.md)

## 005 · Persönliche Mission als Serverkonfiguration

Die gebaute App enthält die Demo. Die persönliche Missionsdatei und ihre Referenzbilder liegen außerhalb des Repositories und werden erst nach Eingabe des Missionscodes ausgeliefert. Für Foto-Uploads verwendet der Server dieselbe aktive Mission zur Aufgabenzuordnung. [Konfiguration](personal_mission.md)
