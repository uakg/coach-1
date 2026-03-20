# 🚀 Netlify Deployment Anleitung für FitIQ Hub

## ✅ Vorbereitung abgeschlossen

- **Build erfolgreich getestet**: `npm run build` erstellt optimierte Dateien in `dist/`
- **PWA konfiguriert**: Service Worker und Web App Manifest generiert
- **netlify.toml erstellt**: Konfiguration für SPA-Routing und Build-Einstellungen

## 📋 Deployment-Schritte auf Netlify

### 1. Netlify Account & Repository
```bash
# Falls noch nicht geschehen, Git Repository initialisieren
git init
git add .
git commit -m "Add PWA and export features

🎉 PWA optimiert für iPhone Installation
📊 CSV/JSON Export für alle Daten implementiert"

# Repository zu GitHub pushen (falls gewünscht)
# git remote add origin <your-repo-url>
# git push -u origin main
```

### 2. Environment Variablen in Netlify setzen
Folgende Variablen in den Netlify Site Settings → Environment variables konfigurieren:

```
VITE_SUPABASE_URL=https://oeubzpakdhpjdjaanssy.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ldWJ6cGFrZGhwamRqYWFuc3N5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM2OTgxNjMsImV4cCI6MjA4OTI3NDE2M30.KTj1KKQPaGpMbQKwkpoH0TjsUHxF4tXOvdkHsy2sxE8
```

### 3. Deployment-Optionen

#### Option A: Drag & Drop (Schnell)
1. Netlify.com besuchen
2. "Deploy manually" wählen
3. `dist/` Ordner nach erfolgreichem Build hochziehen

#### Option B: Git Integration (Empfohlen)
1. Repository zu GitHub/GitLab pushen
2. Netlify mit Repository verbinden
3. Build settings werden automatisch aus `netlify.toml` gelesen

#### Option C: Netlify CLI
```bash
# Netlify CLI installieren
npm install -g netlify-cli

# In Projektordner
netlify login
netlify init
netlify deploy --build --prod
```

## ⚙️ netlify.toml Konfiguration

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[build.environment]
  NODE_VERSION = "18"
```

## 🔧 Features nach Deployment

### PWA (Progressive Web App)
- ✅ Installierbar als iPhone App
- ✅ Service Worker für Offline-Funktionalität
- ✅ Optimierte Icons und Manifest

### Daten Export
- ✅ Training: Übersicht + detaillierte Sets
- ✅ Körperdaten: Alle Messungen mit BMI/Körperfett
- ✅ Blutwerte: Übersicht + Parameter mit Referenzwerten
- ✅ CSV/JSON Format Support

## 🔒 Sicherheit

⚠️ **Wichtig**: Die Supabase Keys in diesem Beispiel sind öffentliche "anon" Keys und für Frontend-Nutzung vorgesehen.

Für Produktion sollten Sie:
- Row Level Security (RLS) in Supabase aktivieren
- Authentifizierung für sensible Operationen implementieren
- API Keys regelmäßig rotieren

## 📱 Nach Deployment testen

1. **PWA Installation**: Auf iPhone in Safari öffnen → "Zum Home-Bildschirm" hinzufügen
2. **Export Features**: In jeder Sektion (Training/Körperdaten/Blutwerte) Export-Button testen
3. **Routing**: Direkte URL-Aufrufe wie `/training`, `/body`, `/lab` sollten funktionieren
4. **Responsive Design**: Auf verschiedenen Bildschirmgrößen testen