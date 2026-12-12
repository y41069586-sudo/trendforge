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

## Struktur

```
app/                    Routen (App Router)
components/landing/     Sektionen der Landingpage
components/dashboard/   Dashboard-Komponenten
components/pipeline/    PromptToGame, PipelineSteps, RobloxWindow (Hero + Generieren)
components/ui/          Buttons, GlowCard, Reveal, Charts, Badges, AgeCheckbox
components/providers/   LazyMotion/MotionConfig + Lenis
lib/types.ts            Datentypen 1:1 nach dem Supabase-Datenmodell + View-Models
lib/mock/               Mock-Daten und Mock-API (wird ab Phase 3 ersetzt)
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
