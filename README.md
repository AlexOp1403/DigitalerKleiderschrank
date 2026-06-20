# Digitaler Kleiderschrank

Eine persönliche Expo-App für einen digitalen Kleiderschrank. Die App hilft, wenn die Nutzerin nicht weiß, was sie anziehen soll: Sie beschreibt ihren Wunsch, und die KI erstellt aus den vorhandenen Kleidungsstücken ein übersichtliches Outfit.

## MVP

Der erste Stand ist eine mobile Expo-App mit TypeScript, Supabase und direkter OpenAI-Anbindung.

- **Schrank:** Kleidungsstücke anzeigen und nach Kategorie filtern.
- **Teil erfassen:** Foto direkt mit der Kamera aufnehmen oder aus der Galerie wählen; Name, Kategorie, Farbe, Saison, Anlass und Notizen speichern.
- **Foto-Upload:** Kleidungsfotos werden in Supabase Storage gespeichert.
- **Hintergrundentfernung:** Kleidungsfotos können per OpenAI Images API als transparentes PNG freigestellt werden.
- **Automatische Erkennung:** Nach Fotoauswahl, Kameraaufnahme oder Freistellung kann OpenAI Name, Kategorie, Farbe, Saison, Anlass und Notizen vorschlagen.
- **KI Outfit:** Freitext wie `Sommerlich, bequem, für ein Café-Date` eingeben und ein Outfit aus gespeicherten Teilen erhalten.
- **Vorschläge:** Presets für Sommer Outfit, Date Night, Büro, Regen und Gemütlich.
- **Favoriten:** Gute KI-Outfits speichern und später wiederfinden.
- **Outfit-Ansicht:** Ausgewählte oder KI-generierte Outfits werden als bildbasierte Outfit-Leinwand angezeigt.
- **Startseite:** Wetterkarte, Schrank-Hinweise, Quick Actions und ein automatisch generiertes Outfit des Tages.
- **Wetter-Outfit:** Die App nutzt den iPhone-Standort nur für Open-Meteo, berücksichtigt Temperatur, Regen, Wind und Abendabkühlung und cached den Tagesvorschlag lokal.
- **Outfit-Kalender:** Outfits können als `getragen` gespeichert werden. Die KI berücksichtigt kürzlich getragene Teile, damit Looks nicht zu oft wiederholt werden.
- **Reise-Packliste:** Aus einem Wunsch wie `5 Tage Italien im Sommer` erstellt die KI eine Packliste mit vorhandenen Teilen und fehlenden Ergänzungen.
- **Schrank-Verwaltung:** Kleidungsstücke im Schrank bearbeiten oder entfernen.
- **Personen-Vorbereitung:** Kleidungsstücke, Outfits und Fotos werden bereits einer `owner_id` zugeordnet, damit später Login ergänzt werden kann.
- **Feedback:** Jede wichtige Aktion zeigt direkt gedrückte Zustände, Ladeanzeigen oder kurze Statusmeldungen.
- **Fehler- und Leerzustände:** Hinweise bei fehlender Konfiguration, leerem Schrank, zu wenigen Teilen oder API-Problemen.

## Noch Offener Feature-Katalog

- Material, Marke, Größe, Passform und Pflegehinweise als eigene Felder.
- Erweiterte KI-Outfits nach Stimmung, Stil, Komfort und Dresscode.
- Mehr Vorschläge wie Urlaub, Party, Hochzeit, Sport oder Zuhause.
- Persönliche Outfit-Sammlungen neben einfachen Favoriten.
- Capsule-Wardrobe-Analyse: welche Teile oft oder selten kombinierbar sind.
- Fehlende-Teile-Erkennung, z.B. passende Schuhe oder neutrale Basics.
- Stil-Lernen über Likes, Dislikes und Feedback.
- Farbharmonie und Kombinationsregeln.
- Teilen mit Partner, Freundinnen oder als Bild.
- Voller Login mit Supabase Auth, Cloud-Sync und mehreren Kleiderschränken.

## Setup

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. Supabase-Projekt erstellen und `supabase/schema.sql` im SQL Editor ausführen. Bei bestehenden Projekten das Schema erneut ausführen, damit `outfit_calendar` und `travel_packing_lists` angelegt werden.

3. `.env.example` nach `.env` kopieren und Werte setzen:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://dein-projekt.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=dein-supabase-anon-key
   EXPO_PUBLIC_OPENAI_API_KEY=dein-openai-api-key
   EXPO_PUBLIC_OPENAI_MODEL=gpt-4.1-mini
   EXPO_PUBLIC_OPENAI_IMAGE_MODEL=gpt-image-1
   EXPO_PUBLIC_WARDROBE_OWNER_ID=00000000-0000-0000-0000-000000000001
   ```

4. App starten:

   ```bash
   npm run start
   ```

## iPhone-Standalone-Build

Die App ist für EAS Build vorbereitet. Für eine installierbare iPhone-Version brauchst du einen Expo-Account und für Geräte/TestFlight einen Apple Developer Account.

### Direkt über Xcode

Öffne immer das Workspace:

```bash
open ios/DigitalerKleiderschrank.xcworkspace
```

Für normales Entwickeln mit dem Xcode-Play-Button muss der Packager laufen:

```bash
npm run start
```

Wenn die App ohne laufenden Packager auf dem iPhone starten soll, wähle oben in Xcode das Scheme `DigitalerKleiderschrankStandalone`. Dieses Scheme startet als `Release` und bettet das JavaScript-Bundle in die App ein. Der Fehler `No script URL provided` bedeutet, dass ein Debug-Build ohne Packager gestartet wurde.

1. Bei Expo anmelden:

   ```bash
   npx eas login
   ```

2. Projekt mit EAS verbinden, falls noch nicht geschehen:

   ```bash
   npx eas init
   ```

   Dieses Projekt ist bereits mit `@alexcoller/digitaler-kleiderschrank` verbunden.

3. Environment-Variablen für den Cloud-Build in EAS hinterlegen:

   ```bash
   npx eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value "https://dein-projekt.supabase.co"
   npx eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "dein-supabase-anon-key"
   npx eas env:create --environment production --name EXPO_PUBLIC_OPENAI_API_KEY --value "dein-openai-api-key"
   npx eas env:create --environment production --name EXPO_PUBLIC_OPENAI_MODEL --value "gpt-4.1-mini"
   npx eas env:create --environment production --name EXPO_PUBLIC_OPENAI_IMAGE_MODEL --value "gpt-image-1"
   npx eas env:create --environment production --name EXPO_PUBLIC_WARDROBE_OWNER_ID --value "00000000-0000-0000-0000-000000000001"
   ```

4. iPhone-Simulator-Build erstellen:

   ```bash
   npm run build:ios:simulator
   ```

5. Produktions-Build für echtes iPhone/TestFlight erstellen:

   ```bash
   npm run build:ios
   ```

Beim ersten echten iPhone-Build fragt EAS interaktiv nach Apple-Credentials. Wähle die Option, dass Expo die Zertifikate und Provisioning Profiles automatisch verwaltet.

Die iOS Bundle ID ist aktuell `com.alexopoku.digitalerkleiderschrank`. Wenn du die App später im App Store veröffentlichen willst, sollte diese ID dauerhaft bleiben.

## Supabase

Das MVP nutzt drei Supabase-Bausteine:

- `wardrobe_owners`: vorbereitet für die Zuordnung eines Kleiderschranks zu einer Person.
- `clothing_items`: Metadaten der Kleidungsstücke.
- `outfits`: gespeicherte KI-Outfits und Favoriten.
- Storage-Bucket `clothing-photos`: öffentliche Bilder der Kleidungsstücke.

Das Schema erlaubt im MVP anonymes Lesen und Schreiben für genau einen vorbereiteten privaten Owner. Die App nutzt dafür `EXPO_PUBLIC_WARDROBE_OWNER_ID`; standardmäßig ist das `00000000-0000-0000-0000-000000000001`. Kleidungsstücke, gespeicherte Outfits und Foto-Pfade werden bereits mit dieser Owner-ID gespeichert:

- Tabellen: `clothing_items.owner_id`, `outfits.owner_id`
- Storage: `clothing-photos/<owner_id>/items/...`

Für spätere Logins ist die Infrastruktur vorbereitet: `wardrobe_owners.auth_user_id` kann auf `auth.users.id` zeigen. Dann werden die anonymen MVP-Policies entfernt und durch `authenticated` Policies ersetzt, die nur Datensätze erlauben, deren `wardrobe_owners.auth_user_id = auth.uid()` ist. Beispiel-Policies stehen am Ende von `supabase/schema.sql`.

## Wetter-Startseite

Die Startseite nutzt `expo-location` für die aktuelle Position und lädt Wetterdaten über Open-Meteo ohne API-Key. Standortdaten werden nicht gespeichert. Das Outfit des Tages wird pro Datum und `EXPO_PUBLIC_WARDROBE_OWNER_ID` in `AsyncStorage` gecacht. `Neue Idee` ignoriert den Cache und bittet die KI um eine andere Kombination; `Wetterneutral erstellen` funktioniert, wenn Standort oder Wetter fehlschlagen.

## OpenAI

Die App sendet der KI nur eine kompakte Liste gespeicherter Kleidungsstücke und den Wunsch der Nutzerin. Die Antwort muss strukturiertes JSON enthalten:

- `title`
- `item_ids`
- `reasoning`
- `occasion`
- `season`
- `confidence`

Die App filtert die Antwort auf echte vorhandene Item-IDs, damit keine erfundenen Kleidungsstücke angezeigt werden.

Für die Hintergrundentfernung nutzt die App die OpenAI Images API mit `EXPO_PUBLIC_OPENAI_IMAGE_MODEL`. Der Default ist `gpt-image-1`, weil transparente Hintergründe für `gpt-image-2` laut OpenAI-Dokumentation aktuell nicht unterstützt werden. Das freigestellte PNG wird anschließend in Supabase Storage hochgeladen.

## Roadmap

- Supabase Auth und privater Nutzerbereich.
- Automatische Bildanalyse für Material, Marke, Größe und Pflegehinweise.
- Outfit-Kalender und Wiederholungslogik.
- Backend-Proxy für OpenAI, damit API-Keys nicht in der mobilen App liegen.
