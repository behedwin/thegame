# Säkerhetshuvuden: strikt CSP på webben, `_headers` för en framtida host

**Beslut:**
- Webbygget får en strikt CSP utan `'unsafe-inline'` (pluginen `strict-csp` i `vite.config.ts`).
  `android:sync` bygger med `--mode android` och behåller den tidigare policyn. Preciserar D14 i
  `20261114T094352Z-000-initial.md`.
- Hjälpfunktionerna `h()` och `el()` sätter `style` via `style.cssText`, eftersom policyn blockerar style-attribut.
- `index.html` anger `no-referrer`.
- `public/_headers` innehåller HSTS, X-Frame-Options, X-Content-Type-Options, COOP m.m. och tar bort
  CORS-jokertecknet. `public/404.html` gör att okända adresser inte faller tillbaka på startsidan.

**Motivering:** En extern skanning anmärkte på saknade huvuden. GitHub Pages låter oss inte sätta HTTP-huvuden,
så där har `_headers` ingen effekt. Filen börjar gälla om webbversionen flyttas till Cloudflare Pages. Bryggan i
Capacitor injicerar inline-skript på äldre WebViews, och därför kan Android inte ha samma strikta policy.

**Bortvalt:** Samma strikta CSP överallt (risk att appen slutar fungera på äldre enheter). Service worker som lägger
på huvuden (skyddar inte första laddningen och syns inte för en skanner). Att flytta hosten nu (kräver ägarens
konto, ger ny adress, och sparfilerna i webbläsaren följer inte med).
