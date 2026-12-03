# Robotik-Workshop – micro:bit Vorlagenimport

Prototyp v0.2.1. Eine mobile, statische Kursseite, die das unveränderte MakeCode-Universal-HEX der Vorlage Sonar + DFRobot bereitstellt. Keine Anmeldung, kein Backend, keine externen Skripte oder Tracking. MakeCode und die App benötigen ggf. eine Internetverbindung.

## Lokal starten

Python 3 installieren, im entpackten Ordner ein Terminal öffnen:

```sh
python -m http.server 8000
```

Dann `http://localhost:8000/` öffnen. Die Betriebsart kann manuell umgeschaltet werden. Für den realen Smartphone-Test ist eine öffentliche HTTPS-Seite empfohlen; eine lokale Desktop-Vorschau testet die native App nicht.

## Im vorhandenen GitHub-Repository veröffentlichen

Ziel: https://github.com/SophieCharlotteK/vorlage_sonardfrobot (Branch `master`).

1. Den vollständigen Ordner `workshop/` aus dem Archiv in das Stammverzeichnis des bestehenden Repositorys kopieren. Die vorhandenen MakeCode-Dateien, README.md und _config.yml bleiben unverändert.
2. Änderungen committen und auf `master` pushen. Alternativ auf GitHub: Add file → Upload files; den Ordner `workshop` in die Upload-Fläche ziehen.
3. GitHub → Settings → Pages: sofern noch nicht konfiguriert, Deploy from a branch → `master` → `/ (root)` → Save. Die bestehende Jekyll-Konfiguration nicht deaktivieren.
4. Erwartete Projektadresse: https://sophiecharlottek.github.io/vorlage_sonardfrobot/workshop/?projekt=sonar-dfrobot
5. Die Seite auf einem Smartphone öffnen und die untenstehende Testmatrix durchführen. Erst danach den enthaltenen QR-Code verteilen. Die URL wurde noch nicht live verifiziert.

QR-Codes erneut erzeugen (optional):

```sh
python -m pip install 'qrcode[pil]'
python tools/generate_qr.py https://sophiecharlottek.github.io/vorlage_sonardfrobot/workshop/
```

## Übergabe je Plattform

- **iOS/iPadOS:** Die Seite lädt die HEX-Datei vorab, prüft die Dateigröße sowie SHA-256 (wenn Web Crypto verfügbar ist) und erzeugt einen Link `microbithex://?data:application/x-microbit-hex;base64,...` entsprechend MakeCode. Der Nutzer klickt den Link selbst (keine automatische Weiterleitung, kein iframe). Der Link enthält die komplette Datei und ist ungefähr 1,75 Mio. Zeichen lang. Browser/OS können ihn blockieren. Der Erfolg kann von JavaScript nicht festgestellt werden. Fallback: Datei über Chrome herunterladen und in der micro:bit-App öffnen, oder MakeCode in Chrome öffnen und Download → Download → Öffnen wählen.
- **Android:** Unveränderte `.hex` herunterladen, in Downloads öffnen und die micro:bit-App auswählen. Falls nötig das Dateimenü „Öffnen mit“ oder „Teilen“ verwenden. Die Android-App registriert Intent-Filter für HEX-Dateien; normale HTTPS-Projektlinks sind kein App-Einstieg. Chrome erlaubt `.hex` nicht über Web Share, weshalb kein JavaScript-Dateifreigabeversuch eingebaut ist. Es gibt keinen garantierten direkten App-Start vom Browser.
- **Desktop:** MakeCode-Webeditor oder Datei-Download; Übertragung über USB.
- **Option 2 – Link-Import in der App:** Auf der Kursseite den Vorlagenlink kopieren, die micro:bit-App öffnen, Create Code / Code erstellen wählen und ggf. über das Haus-Symbol zur MakeCode-Startseite wechseln. Importieren → URL importieren auswählen, Link einfügen und bestätigen. Anschließend die Blöcke bearbeiten und über Download per Bluetooth übertragen. Beide Kopierbuttons verwenden die URL des jeweils gewählten Projekts und bieten ein manuelles Kopierfeld als Fallback. Falls der URL-Import in der installierten App-Version nicht verfügbar ist, Option 1 verwenden. Ein nativer Gerätetest steht weiterhin aus.

Die Vorlage bleibt beim Download unverändert. Der Import sollte die Blöcke einschließlich Erweiterungen wiederherstellen, muss aber auf realen Geräten geprüft werden. Je nach App-Version kann ein erneutes Laden der Erweiterungen nötig sein.

Der Button „In MakeCode öffnen (Browser, nicht App)“ öffnet ausschließlich den Webeditor. Für die Bluetooth-Übertragung in der nativen App bitte Option 1 oder Option 2 verwenden.

## Weitere Vorlagen

Eine regulär aus MakeCode exportierte HEX-Datei unter `projects/<ordner>/` ablegen und einen Eintrag in `projects.json` hinzufügen. Felder: `id` (eindeutig), `number`, `title`, `description`, `extensions`, `hex` (relativer Pfad), `filename`, `shareUrl`, `editorUrl`, `sizeBytes`, `sha256` (optional; z.B. mit `sha256sum` oder `Get-FileHash`). Die Oberfläche und QR-Skript lesen diese Liste automatisch. Die Startseite verwendet ohne Projektparameter den ersten Eintrag.

## Testmatrix vor dem Kurs

| Test | iOS Safari | iOS Chrome | Android Chrome |
|---|---|---|---|
| QR führt zur korrekten Vorlage | offen | offen | offen |
| Betriebssystem automatisch erkannt | offen | offen | offen |
| Direktaufruf (iOS) / Datei öffnen (Android) | offen | offen | offen |
| Fallback über Downloads bzw. Chrome | offen | offen | offen |
| Option 2: Link kopieren und in der App über URL importieren | offen | offen | offen |
| Sonar und Motor-Blöcke im Editor vorhanden | offen | offen | offen |
| Projekt ändern, Editor verlassen und unter My Programs wiederfinden | offen | offen | offen |
| Änderung per Bluetooth übertragen | offen | offen | offen |
| Vorlage erneut unverändert importieren | offen | offen | offen |

Kein Live-Test auf Android/iOS durchgeführt. Testcode für statische Dateien und simulierte Browser-Modi befindet sich unter `tests/`. Insbesondere das Vorhandensein in „My Programs“ sowie die echte BLE-Übertragung sind noch nicht bestätigt.

## Technische Quellen

- [MakeCode pxtarget.json](https://github.com/microsoft/pxt-microbit/blob/master/pxtarget.json) – `mobileSafariDownloadProtocol`.
- [MakeCode browserutils.ts](https://github.com/microsoft/pxt/blob/5323fb948c4fb482e51e989002351b11db4d4f69/pxtlib/browserutils.ts#L399) – Format des Data-URI.
- [MakeCode Issue 5059](https://github.com/microsoft/pxt-microbit/issues/5059) – Safari/Chrome-Unterschiede.
- [AndroidManifest.xml](https://github.com/microbit-foundation/microbit-android/blob/main/app/src/main/AndroidManifest.xml) – registrierte Dateitypen.
- [Chromium Web Share – erlaubte Dateitypen](https://chromium.googlesource.com/chromium/src/+/HEAD/third_party/blink/renderer/modules/webshare/FILE_TYPES.md).
- [iOS MakeCode-App Anleitung](https://support.microbit.org/support/solutions/articles/19000117215-micro-bit-ios-app-creating-and-sending-programs-on-an-apple-ipad-or-iphone).

## Ergebnis der Entwicklungsprüfung

- Original-HEX: 1.313.292 Bytes, 17.451 gültige Datensätze; unverändert übernommen. Eingebetteter LZMA-Quellcode (MakeCode 9.0.12) mit `main.blocks`, `main.ts`, `pxt.json` und Paketdaten extrahiert und geprüft.
- `node --check app.js` und `node tests/test_logic.cjs`: erfolgreich. Die Node-Tests simulieren DOM, Browser-API und Netzwerk, testen Plattformwahl, Fallbacks, Zwischenablage und Base64-Rundlauf der vollständigen HEX-Datei. Der Deep Link umfasst 1.751.110 Zeichen.
- QR-Generator: PNG- und SVG-Ausgabe mit einer Testadresse erfolgreich erzeugt. Die Test-QR-Codes werden nicht mitgeliefert.
- Ein zusätzlicher Playwright-Browsertest (`python tests/test_prototype.py`) wurde vorbereitet, konnte in der Entwicklungsumgebung wegen gesperrter localhost-Navigation nicht ausgeführt werden. Auf einem eigenen Rechner ist er unabhängig ausführbar.
- Native App-Übergabe, Speicherung unter „My Programs“ und BLE-Übertragung: offen. Die Version 0.1 wurde bereits über GitHub Pages veröffentlicht; Version 0.2 ergänzt Option 2 und muss noch hochgeladen werden.
