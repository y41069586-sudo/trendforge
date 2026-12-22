# Trendforge

SaaS für Roblox-Entwickler (18+): erkennt steigende Mechaniken in den Roblox-Charts, generiert daraus per Claude ein spielbares Spiel mit eigenem Theme, veröffentlicht es per Roblox OAuth und gibt wöchentlich eine Empfehlung (update / keep / kill).

Die vollständige Build-Spec steht in [`CLAUDE.md`](./CLAUDE.md).

## Stand: Phase 1 (Frontend mit Mock-Daten) + Phase 2 (Launch-Video)

Das Remotion-Projekt für das Launch-Video liegt in [`video/`](./video/README.md) (eigenes `package.json`).

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # Produktions-Build
npm run lint
```

| Route | Inhalt |
| --- | --- |
| `/` | Landingpage: Hero mit „Prompt → Spiel“-Animation, Trend-Ticker, So funktioniert's, Showcase, Dashboard-Preview, Preise, FAQ, Warteliste |
| `/login`, `/signup` | Auth-Screens (nur UI, Signup mit 18+-Pflicht) |
| `/dashboard/trends` | Aufsteiger mit Sparklines, Mechanik-Tag, „Spiel daraus bauen“ |
| `/dashboard/generate` | Mechanik + Theme wählen, Live-Pipeline (dieselbe Animation wie im Hero) |
| `/dashboard/games` | Spiele mit CCU-Chart, Status, Wochenempfehlung |
| `/dashboard/billing` | Plan, Nutzung, Upgrade-Dialog mit 18+-Pflicht (Stripe folgt in Phase 8) |

## Konten, Bau-Aufträge und Abos

Ohne die Werte aus `.env.example` bleibt das Dashboard die gekennzeichnete Demo und speichert nichts. Mit ihnen läuft es gegen Supabase:

1. Supabase-Projekt anlegen und die Dateien aus `supabase/migrations` in ihrer Reihenfolge anwenden.
2. In Supabase unter Auth die `SITE_URL` eintragen, `<SITE_URL>/api/auth/callback` als Weiterleitung erlauben und Google einrichten. Die Mail-Vorlagen „Confirm signup“ und „Reset password“ verlinken auf `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email` bzw. `&type=recovery`, dann funktionieren sie auch auf einem anderen Gerät.
3. Die Umgebungsvariablen setzen und neu bauen. Eine Demo und die verbundene Seite sind zwei verschiedene Builds.
4. In der Tabelle `plan_limits` festlegen, wie viele Spiele ein Plan im Monat bauen darf. Solange dort nichts steht, lehnt die Datenbank Aufträge ab.
5. Auf dem Rechner mit der Engine `npm run remote` starten (`RISEBRICK_SITE`, `RISEBRICK_WORKER_TOKEN`). Er holt Aufträge ab, braucht keinen offenen Port und keinen Datenbank-Schlüssel.
6. In Stripe sechs Preise mit den Namen `risebrick_<solo|founding|studio>_<month|year>` (Lookup Key) anlegen und einen Webhook für `customer.subscription.*` auf `/api/stripe/webhook`.
7. Im Roblox Creator Dashboard eine OAuth-App anlegen (Weiterleitung `<SITE_URL>/api/roblox/callback`, Scopes `openid`, `profile`, `universe:publish`). Der Besitzer muss bei Roblox verifiziert sein. Bis zur Freigabe durch Roblox können höchstens zehn Personen die App nutzen.
8. `CRON_TOKEN` setzen. Danach fragt `netlify/functions/clock.mts` alle zehn Minuten, was fällig ist: Charts und Spielerzahlen alle drei Stunden, montags um 9 Uhr (Berlin) die Ansage samt Mail, dazu offene Uploads.

Veröffentlicht wird über die Assets API, weil die Place-Publishing-API kein OAuth annimmt. Vor dem Upload vergleicht der Server den Namen des Spiels mit den Charts (`lib/backend/similar.ts`). Bilder und Aufbau vergleicht er nicht. Die Montags-Ansage rechnet nur mit gemessenen Zahlen (`lib/backend/verdict.ts`), ein Modell ist nicht beteiligt.

Prüfen: `node --test scripts/db.test.mjs scripts/monday.test.mjs scripts/backend.test.mjs`. Der erste und der letzte Test starten ein eigenes Postgres mit den echten Migrationen. `backend.test.mjs` baut die Seite und klickt sie im Browser durch, Supabase, Stripe, Roblox und Resend sind dabei nachgebaut.

## Struktur

```
app/                    Routen (App Router)
components/landing/     Sektionen der Landingpage
components/dashboard/   Dashboard-Komponenten
components/pipeline/    PromptToGame, PipelineSteps, RobloxWindow (Hero + Generieren)
components/ui/          Buttons, GlowCard, Reveal, Charts, Badges, AgeCheckbox
components/providers/   LazyMotion/MotionConfig + Lenis
lib/types.ts            Datentypen 1:1 nach dem Supabase-Datenmodell + View-Models
lib/mock/               Beispieldaten der Demo
lib/backend/            Konten, Worker, Stripe, Montags-Ansage (nur Server)
supabase/migrations/    Tabellen, Rechte und Funktionen
lib/config.ts           Medienpfade (Launch-Video, Gameplay-Clip) – null = Platzhalter
```

## Medien einbinden

In `lib/config.ts`:

- `heroVideo` / `heroPoster`: das Remotion-Launch-Video aus Phase 2 (16:9). Sobald gesetzt, läuft es im Hero; bei `prefers-reduced-motion` und langsamer Verbindung bleibt die Code-Animation.
- `heroGameplayClip` / `heroGameplayPoster`: echte Roblox-Studio-Aufnahme eines generierten Spiels für das Fenster in der Hero-Animation.
- Showcase-Einträge in `lib/mock/showcase.ts` (`clip_src`, `poster_src`, `title`).

Solange diese Werte `null` sind, zeigen Hero und Showcase klar markierte Platzhalter.

## Animation & Performance

- Framer Motion (`LazyMotion` + `m.*`) für UI-Animationen, Lenis für Smooth Scrolling.
- Nur `transform` und `opacity`. Ausnahme: die Höhenanimation im FAQ-Accordion (laut Spec gewünscht).
- Der sichtbare Hero-Einstieg (Headline, Text, CTAs) läuft per CSS-Keyframes, damit er vor der Hydration startet und den LCP nicht verzögert.
- `prefers-reduced-motion`: Framer über `MotionConfig reducedMotion="user"`, Lenis über `respectReducedMotion`, die Hero-Animation zeigt dann den fertigen Endzustand.
- Lighthouse (lokal, `next start`): Landing Performance 92–95 mobil / 99 Desktop, Accessibility 100.
