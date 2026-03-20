
Zustand jetzt (aus Logs + Code):
- Der Login scheitert serverseitig mit `invalid_credentials` (HTTP 400) – also falsche E-Mail/Passwort-Kombination, nicht primär ein UI-Fehler.
- Auth-Flow ist grundsätzlich korrekt, aber die UX hilft bei solchen Fällen zu wenig.

Plan zur Behebung (ohne DB-Änderungen):
1) Login-Fehler klarer und hilfreicher machen (`src/pages/Auth.tsx`)
- Fehlercodes sauber mappen (`invalid_credentials`, `email_not_confirmed`, Rate-Limit).
- Bei `invalid_credentials` direkt sichtbare Aktionen: „Passwort zurücksetzen“ + „Zurück zu Registrierung“.
- E-Mail im Reset-Flow vorbefüllen und nach Reset-Versand klaren nächsten Schritt anzeigen.

2) Tippfehler-Risiko reduzieren (`src/pages/Auth.tsx`)
- Passwort anzeigen/verbergen Toggle.
- Caps-Lock-Hinweis im Passwortfeld.
- Nach 3 Fehlversuchen automatisch Reset-Hinweis prominent anzeigen.

3) Auth-Ready absichern (`src/lib/auth-context.tsx`, `src/components/AppLayout.tsx`)
- `authReady`/`initialized` explizit im Context führen.
- Redirect nur nach vollständig initialisierter Session ausführen (kein Redirect während Init).
- Redirect in Layout über deklarativen Guard statt `navigate()` im Render.

4) Reset-Flow härten (`src/pages/ResetPassword.tsx`)
- Recovery-Token/State robuster prüfen.
- Nach erfolgreichem Passwortwechsel eindeutige Bestätigung + sicherer Redirect auf Login/Dashboard.

5) Validierung & QA
- E2E: falsches Passwort → Reset auslösen → neues Passwort setzen → erfolgreicher Login.
- Zusätzliche Checks: mobile Ansicht, mehrfaches schnelles Klicken, Browser-Neustart mit persistierter Session.

Technische Details:
- Betroffene Dateien: `src/pages/Auth.tsx`, `src/lib/auth-context.tsx`, `src/components/AppLayout.tsx`, `src/pages/ResetPassword.tsx`.
- Keine Migration nötig.
- Ziel: „Login fühlt sich nicht mehr kaputt an“, selbst wenn Credentials falsch sind, und keine Race-Condition-bedingten Redirects mehr.
