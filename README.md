# CoachIQ

**Dein persönlicher Fitness- & Gesundheitstracker**

CoachIQ ist eine Progressive Web App zur ganzheitlichen Visualisierung deiner Trainings-, Körper- und Gesundheitsdaten. Importiere deine Workouts, tracke Körpermaße, verwalte Blutwerte und behalte alles im Blick — direkt vom Handy.

---

## ✨ Features

### 🏋️ Training
- **CSV-Import** aus GymBook (automatisches Parsing von Übungen, Sätzen, Gewichten)
- **Trainingsübersicht** mit Monatsgruppierung und Detailansicht
- **Muskel-Balance** pro Kalenderwoche (Sätze vs. MEV/MRV-Empfehlungen)
- **Fortschritts-Tracking** mit Gewichtsentwicklung pro Übung
- **Cardio-Erkennung** (automatische Trennung von Kraft- und Ausdauereinheiten)

### ⚖️ Körperdaten
- Gewicht, Körperfett, Umfangsmessungen (Brust, Bauch, Hüfte, Arme, Beine)
- **Automatische Berechnung**: BMI, FFMI, Navy-Körperfett, Waist-to-Hip-Ratio
- **Gewichtsverlauf-Chart** und Veränderungs-Tracking über Zeit
- Risiko-Einschätzung für Taille-Hüfte-Verhältnis

### 🩸 Blutwerte
- Laborergebnisse mit 20+ vordefinierten Markern (Cholesterin, Testosteron, Vitamin D, etc.)
- **Ampel-System** mit Status-Badges (Normal / Auffällig / Kritisch)
- **Visuelle Referenzskala** — Wert relativ zum Normbereich
- Foto-Upload von Laborzetteln (privater Storage)
- Eigene Marker mit individuellen Referenzbereichen

### 🤖 KI-Coach
- Chat-Interface mit Konversationsverlauf
- AI-Integration (in Entwicklung) — personalisiertes Coaching basierend auf Trainings-, Körper- und Gesundheitsdaten

### 👤 Profil & Hinweise
- Persönliche Daten (Name, Geburtsdatum, Größe)
- **Persönliche Hinweise** mit Kategorien (Verletzungen, Ziele, Allergien, Gesundheit)
- Aktivieren/Deaktivieren von Hinweisen

### 📱 PWA
- Installierbar auf iOS und Android (Add to Home Screen)
- Vollbildmodus auf iPhone (kein Safari-Chrome)
- Offline-fähig mit Service Worker

---

## 🛠 Tech Stack

| Bereich | Technologie |
|---------|-------------|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, shadcn/ui |
| Charts | Recharts |
| Backend | Supabase (PostgreSQL) |
| Auth | E-Mail/Passwort mit Verifizierung |
| Storage | Privater Bucket für Laborbilder |
| PWA | vite-plugin-pwa |

---

## 📂 Projektstruktur

```
src/
├── components/
│   ├── ui/              # shadcn/ui Komponenten
│   ├── AppLayout.tsx     # Hauptlayout mit Sidebar/Bottom-Nav
│   └── NavLink.tsx
├── pages/
│   ├── Index.tsx         # Dashboard
│   ├── Training.tsx      # Trainingsübersicht + Muskel-Balance
│   ├── TrainingDetail.tsx
│   ├── TrainingImport.tsx
│   ├── TrainingProgress.tsx
│   ├── BodyData.tsx      # Körperdaten + Berechnungen
│   ├── LabResults.tsx    # Blutwerte-Übersicht
│   ├── LabResultNew.tsx  # Neues Laborergebnis
│   ├── LabResultDetail.tsx
│   ├── Coach.tsx         # KI-Coach Chat
│   ├── Profile.tsx       # Profil + Hinweise
│   └── Auth.tsx          # Login/Registrierung
├── lib/
│   ├── auth-context.tsx  # Auth State Management
│   ├── cardio-utils.ts   # Cardio-Erkennung
│   ├── csv-parser.ts     # GymBook CSV Parser
│   └── lab-markers.ts    # Labormarker-Presets + Status
└── integrations/
    └── supabase/         # Client + Types (auto-generated)
```

---

## 🗄 Datenbank

10 Tabellen mit Row-Level Security (alle Daten sind nutzerbezogen):

- `profiles` — Persönliche Daten
- `training_sessions` / `training_sets` — Trainingseinheiten + Sätze
- `body_measurements` — Körpermaße
- `lab_results` / `lab_values` / `lab_images` — Laborergebnisse
- `personal_notes` — Persönliche Hinweise
- `coach_conversations` / `coach_messages` — Chat-Verlauf

---

## 🚀 Entwicklung

```bash
npm install
npm run dev
```

Die App läuft auf `http://localhost:8080`.

---

## 📄 Lizenz

Privates Projekt.
