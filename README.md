# Risebrick

SaaS für Roblox-Entwickler (18+): erkennt steigende Mechaniken in den Roblox-Charts, generiert daraus per Claude ein spielbares Spiel mit eigenem Theme, veröffentlicht es per Roblox OAuth und gibt wöchentlich eine Empfehlung (update / keep / kill).

Regeln und Entscheidungen stehen in [`CLAUDE.md`](./CLAUDE.md), der Plan in [`PLAN.md`](./PLAN.md), die Engine in [`engine/README.md`](./engine/README.md).

## Starten und prüfen

Das verworfene Launch-Video liegt als Referenz in [`video/`](./video/README.md) (eigenes `package.json`).

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # Produktions-Build
npm run lint

bash scripts/setup-tools.sh   # einmal: Rojo, Selene, Lune, luau-lsp, Roblox-Typen, Pakete
npm run check:all             # alle Prüfungen gleichzeitig, am Ende nur die Ergebnisse
npm run check:all -- engine   # nur die Engine, oder: site
```

| Route | Inhalt |
| --- | --- |
| `/` | Landingpage: Hero mit Warteliste, Trend-Ticker, So funktioniert's, Themes, Trend oder Idee, Montags-Ansage, Preise, FAQ |
| `/login`, `/signup`, `/password` | Konto, Registrierung mit 18+-Pflicht |
| `/dashboard` | Start mit den zwei Wegen und den eigenen Spielen |
| `/dashboard/trends` | Aufsteiger mit Mechanik-Tag und „Daraus bauen“ |
| `/dashboard/generate` | Aus einem Trend bauen, eigener Dreh ist Pflicht |
| `/dashboard/idea` | Aus einer eigenen Idee bauen |
| `/dashboard/publish` | Geprüften Bau in ein Roblox-Spiel laden |
| `/dashboard/costs` | Kosten je Spiel, nur für Admins |
| `/dashboard/games` | Spiele mit CCU-Chart, Status, Wochenempfehlung |
| `/dashboard/billing` | Plan, Nutzung, Checkout mit 18+-Pflicht |

Alle Seiten liegen unter `/en` und `/de`.

## Konten, Bau-Aufträge und Abos

Ohne die Werte aus `.env.example` bleibt das Dashboard die gekennzeichnete Demo und speichert nichts. Mit ihnen läuft es gegen Supabase:

1. Supabase-Projekt anlegen und die Dateien aus `supabase/migrations` in ihrer Reihenfolge anwenden.
2. In Supabase unter Auth die `SITE_URL` eintragen, `<SITE_URL>/api/auth/callback` als Weiterleitung erlauben und Google einrichten. Die Mail-Vorlagen „Confirm signup“ und „Reset password“ verlinken auf `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email` bzw. `&type=recovery`, dann funktionieren sie auch auf einem anderen Gerät.
3. Die Umgebungsvariablen setzen und neu bauen. Eine Demo und die verbundene Seite sind zwei verschiedene Builds.
4. In der Tabelle `plan_limits` festlegen, wie viele Spiele ein Plan im Monat bauen darf. Solange dort nichts steht, lehnt die Datenbank Aufträge ab.
5. Auf dem Rechner mit der Engine `npm run remote` starten (`RISEBRICK_SITE`, `RISEBRICK_WORKER_TOKEN`). Er holt Aufträge ab, braucht keinen offenen Port und keinen Datenbank-Schlüssel.
6. In Stripe Preise mit den Namen `risebrick_<plan>_<month|year>` (Lookup Key) anlegen, für Credit-Pakete `risebrick_pack_<id>`. Webhook auf `/api/stripe/webhook` mit `customer.subscription.*`, `invoice.paid`, `charge.refunded` und `charge.dispute.*`, API-Version ab `2025-03-31.basil`. Im Kundenportal Planwechsel sofort abrechnen (`always_invoice`).
7. Im Roblox Creator Dashboard eine OAuth-App anlegen (Weiterleitung `<SITE_URL>/api/roblox/callback`, Scopes `openid`, `profile`, `universe:publish`). Der Besitzer muss bei Roblox verifiziert sein. Bis zur Freigabe durch Roblox können höchstens zehn Personen die App nutzen.
8. `CRON_TOKEN` setzen. Danach fragt `netlify/functions/clock.mts` alle zehn Minuten, was fällig ist: Charts und Spielerzahlen alle drei Stunden, montags um 9 Uhr (Berlin) die Ansage samt Mail, dazu offene Uploads.

### Credits

100 Credits stehen für 1 € geplante KI-Kosten. Alles steht in Tabellen, am Code ändert sich dafür nichts:

| Tabelle | Was sie regelt |
|---|---|
| `plan_credits` | Credits und Preis je Plan. Ein Plan gilt erst mit `active = true`. Eingetragen, aber aus: Starter 1.000 für 29 €, Creator 2.000 für 49 €, Studio 3.500 für 79 € |
| `credit_packs` | Pakete zum Nachkaufen, leer |
| `credit_policy` | Grenzen für alle: `day_max_micro`, `month_max_micro`, `job_max_micro` (Millionstel Dollar), Wechselkurs, Aufschlag, Reserve für unsere Fehler (`user_reserve_ppm`), Steuer auf den Einkauf (`purchase_tax_ppm`), `stopped` hält sofort alles an |

**Tag und Monat stehen auf 0. Bis dort eine Zahl steht, verlässt keine bezahlte Anfrage das Haus**, dazu braucht der Rechner der Engine `RISEBRICK_JOB_USD`. Die Preise auf der Website stammen vom 14.12. und sind andere: erst angleichen, dann einschalten.

**20 € von 29 € (Vorschlag, aus):** Mit 450 Credits und höchstens 1 € Reserve bleiben 20,067 €, auch wenn alles schiefgeht: `update plan_credits set credits = 450 where plan = 'starter'; update credit_policy set user_reserve_ppm = 222222, purchase_tax_ppm = 190000;` Mit 1.000 Credits wie eingetragen bleiben es nicht. Annahmen zu Gebühren, Steuer und Server stehen in `engine/research/tariffs.json`, `npm run month` rechnet nach. Ob 350 Credits für ein ganzes erstes Spiel reichen, weiß niemand, solange kein Bau bezahlt wurde.

Wie viel ein Kunde uns höchstens kosten darf, zählt je Monat seines Plans: seine Credits plus Reserve. Zurückgegebene Credits holen kein Geld zurück, das schon beim Anbieter ist.

Vor jeder Anfrage an das Modell reserviert die Datenbank deren höchsten Preis, danach zählt die echte Rechnung und der Rest geht zurück. Eine Anfrage ohne Antwort bleibt als ungeklärt stehen und zählt voll, bis `/dashboard/costs` oder `GET /api/costs` sie nennt und jemand sie mit der Anthropic-Rechnung abgleicht. Fehler von uns zahlt der Kunde nicht. Prüfen: `node --test scripts/credits.test.mjs`.

**Scheitern Bauten durch uns** (Migration `20270104000000_our_faults.sql`, nur lokal geprüft), hat ein Kunde noch Credits und stößt trotzdem an unsere Monatsgrenze. Dafür gibt es einen eigenen Topf: `fault_user_max_micro` je Kunde und Monat, `fault_month_max_micro` für alle zusammen, in Millionstel Dollar. **Beide stehen auf 0**, der Owner setzt sie. Der Topf zahlt erst, wenn es an uns lag, und zählt in Tages- und Monatsgrenze mit, die bleiben hart. Ist er leer, liest der Kunde unter Abo den Grund und wählt Gutschrift, Verlängerung oder Rückzahlung. Die Fälle stehen unter `/dashboard/costs`: Ein Mensch prüft, überweist oder schreibt selbst gut (nichts davon macht der Code) und trägt den Beleg ein. Erst dann ist der Fall zu.

**Testlauf mit 450 Credits** (`npm run trial`): mehrere Bestellungen, echte Kosten, blindes Urteil. Beschreibung in `engine/README.md`, startet bezahlt nur mit der Freigabe des Owners.

**Eigene Seite mit echten Credits, ohne Stripe** (nur für den Owner, eigene Netlify-Seite, nicht risebrick.com):

1. Supabase-Projekt mit allen Migrationen, unter Auth die Adresse der Seite eintragen.
2. Netlify-Seite von diesem Branch mit `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SITE_URL`, `WORKER_TOKEN` (selbst ausgedacht, ab 32 Zeichen) und `ENGINE_ASKS=1`. Kein `CRON_TOKEN`, kein Stripe.
3. Dort registrieren, dann einmal im SQL-Fenster von Supabase: `select open_test('<eigene E-Mail>', 450, 5.52, 'erster');`. Das gibt 450 Credits und setzt die harte Grenze für Tag und Monat auf 5,52 $. Derselbe Schlüssel (`erster`) gibt nie zweimal. Auf einer Seite, die etwas verkauft, lehnt die Funktion ab.
4. Auf GitHub unter Settings, Secrets and variables, Actions: Secrets `RISEBRICK_API_KEY` und `RISEBRICK_WORKER_TOKEN` (gleich wie `WORKER_TOKEN`), Variable `RISEBRICK_SITE`.
5. `start` in `engine/worker-job.json` ändern und pushen, oder den letzten Lauf „Engine worker“ noch einmal starten. Der Rechner nimmt drei Stunden lang Aufträge an (`scripts/own-worker.mjs`). Läuft er nicht, warten sie. Der Schlüssel geht nicht in einer Cloud-Sitzung von Claude, deshalb GitHub.

Geprüft mit Skript statt Modell: `node --test scripts/own-worker.test.mjs`. Noch nie mit echten Diensten gelaufen.

Veröffentlicht wird über die Assets API, weil die Place-Publishing-API kein OAuth annimmt. Vor dem Upload vergleicht der Server den Namen des Spiels mit den Charts (`lib/backend/similar.ts`). Bilder und Aufbau vergleicht er nicht. Die Montags-Ansage rechnet nur mit gemessenen Zahlen (`lib/backend/verdict.ts`), ein Modell ist nicht beteiligt.

Prüfen: `node --test scripts/db.test.mjs scripts/monday.test.mjs scripts/backend.test.mjs`. Der erste und der letzte Test starten ein eigenes Postgres mit den echten Migrationen. `backend.test.mjs` baut die Seite und klickt sie im Browser durch, Supabase, Stripe, Roblox und Resend sind dabei nachgebaut.

## Struktur

```
app/                    Routen (App Router)
components/landing/     Sektionen der Landingpage
components/dashboard/   Dashboard-Komponenten
components/pipeline/    PromptToGame, PipelineSteps, RobloxWindow, BlockScene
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

- `media.heroGameplayClip` / `heroGameplayPoster`: echte Roblox-Studio-Aufnahme eines generierten Spiels für das Spielfenster.
- `art`: Renders in `public/art/`, auf der Seite immer als „Illustration“ markiert.

Solange Werte `null` sind, stehen dort klar markierte Platzhalter.

## Animation & Performance

- Framer Motion (`LazyMotion` + `m.*`) für UI-Animationen, Lenis für Smooth Scrolling.
- Nur `transform` und `opacity`. Ausnahme: die Höhenanimation im FAQ-Accordion (laut Spec gewünscht).
- Der sichtbare Hero-Einstieg (Headline, Text, CTAs) läuft per CSS-Keyframes, damit er vor der Hydration startet und den LCP nicht verzögert.
- `prefers-reduced-motion`: Framer über `MotionConfig reducedMotion="user"`, Lenis über `respectReducedMotion`, die Hero-Animation zeigt dann den fertigen Endzustand.
- Lighthouse gegen die Netlify-URL messen. Mit dem Hero-Foto liegt Performance mobil bei 80 bis 83, Ziel ist 90. Barrierefreiheit 100.
