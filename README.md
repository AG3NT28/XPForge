# ⚔️ XPForge — 16-Bit Realm Companion

[![React](https://img.shields.io/badge/React-19.2-2E5DD6?style=flat-square&logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.2-E2522E?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-2F6E4F?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline--First-D9A441?style=flat-square)](https://web.dev/progressive-web-apps/)
[![Supabase](https://img.shields.io/badge/Supabase-Cloud--Sync-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![License](https://img.shields.io/badge/License-MIT-161310?style=flat-square)](LICENSE)

**XPForge** is a personal life operating system and gamified habit companion styled with a retro **16-bit cartographic RPG and parchment aesthetic**. It combines task management, deep work concentration, hydration logging, strength training, personal finance, goal tracking, and periodic chronicles into a unified **XP leveling system and streak engine**.

---

## 🏰 Realm Stations (Active Modules)

| Module | Route | Description |
| :--- | :--- | :--- |
| **Realm HQ** | `/` | Central command dashboard with Guildmaster rank, XP stamina gauge, 2×2 Bento activity stations, today's bounty checklist, and merchant summary. |
| **Quest Bounties** | `/tasks` | Task board featuring timeframe scopes (*Today, Week, Month, Year, All*), priority scaling (`+10` to `+25 XP`), subtasks, and recurring cadence rules. |
| **Focus Sanctuary** | `/focus` | Concentration chamber with configurable Pomodoro timers (25m, 50m, 15m, 5m), live 16-bit segmented essence loading bar, quest binding, Web Audio ambient synth, and fanfare. |
| **The Well of Life** | `/water` | Reservoir capacity tracker in milliliters with 1-tap quick draughts (`+250ml`, `+500ml`), custom input, 7-day stepped hydration chart, and hydration streaks. |
| **Training Grounds** | `/workouts` | Combat workout planner and live session logger with set-by-set weight/rep tracking, rest timer countdown, auto-saved in-progress session persistence, and PR records. |
| **Merchant's Ledger** | `/finances` | Treasury manager strictly denominated in Indian Rupees (`₹`), income inflows (`+₹`), expense outflows (`-₹`), monthly budget ceilings, and categorized expense breakdowns. |
| **Realm Chronicle** | `/review` | Periodic weekly and monthly review summaries auditing total harvested XP, fulfilled bounties, focus minutes, training volume, and financial balance. |
| **Realm Settings** | `/settings` | Adventurer title preferences, device notifications, manual JSON backup/restore with schema validation, Supabase cloud sync, and account management. |

---

## 🛡️ Data Resilience & Storage Architecture

XPForge operates on a **local-first** foundation where IndexedDB serves as the instant, non-blocking source of truth.

- **Asynchronous IndexedDB Persistence**: High-capacity local storage powered by `idb-keyval` under the `lifeos:data` key, with automatic one-time migration fallback from legacy `localStorage`.
- **Debounced Storage Engine**: React state updates immediately in memory, while disk persistence is debounced by `400ms` to prevent write bottlenecks during rapid inputs.
- **Unload & Visibility Flush**: Pending debounced writes immediately flush to IndexedDB on `beforeunload` or when backgrounding the tab.
- **Numbered Migration Chain**: Versioned schema upgrades (`v1 → v2`) guarantee that future schema additions or structural changes migrate safely without silent data loss.
- **Strict Validation Engine**: JSON backup files are verified for type consistency, required objects/arrays, and supported schema versions before importing.
- **14-Day Resilience Reminders**: Dismissible in-app banner reminds users to export an archive scroll if more than 14 days have elapsed without a backup.

---

## ☁️ Optional Multi-Device Cloud Sync (Supabase)

Cloud synchronization is an **additive, optional layer** behind passwordless authentication. If Supabase credentials are not provided, the app operates 100% offline with zero console warnings.

### **1. Setup Environment Variables**
Create a `.env` file in the project root:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### **2. Database Schema & RLS**
Run the following SQL in your **Supabase SQL Editor**:
```sql
create table if not exists life_os_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 2,
  updated_at timestamptz not null default now()
);

alter table life_os_state enable row level security;

drop policy if exists "Users manage their own state" on life_os_state;
create policy "Users manage their own state"
  on life_os_state for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

### **3. Sync & Security Features**
- **Passwordless Magic Link & 6-Digit OTP**: Simple email sign-in without passwords.
- **Interactive Conflict Resolution**: If local and remote data diverge, users receive an interactive comparison modal (`KEEP LOCAL` vs `KEEP CLOUD`).
- **Realtime Remote Updates**: Subscribes to database changes to synchronize updates across open devices.
- **Shared-Device Safety Guard**: Prevents overwriting local device data if a different account signs in on a shared browser.
- **Self-Service Account Deletion**: Deletes database records and auth users via server-side Edge Function ([`supabase/functions/delete-account/`](supabase/functions/delete-account/index.ts)).

---

## ⚡ Deploying to Vercel (100% Free)

XPForge is fully optimized for **Vercel** with zero configuration needed. Client-side routing is pre-configured in [`vercel.json`](vercel.json) to prevent 404 errors on page reloads.

### **Method 1: Deploy via Vercel Web Dashboard (Recommended)**

1. **Push your code to GitHub**:
   ```bash
   git add .
   git commit -m "feat: complete XPForge setup with Supabase and IndexedDB"
   git push origin main
   ```
2. Go to **[vercel.com/new](https://vercel.com/new)** and log in with your GitHub account.
3. Click **Import** next to your `life-os` (or `xpforge`) repository.
4. Vercel will automatically configure the build settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Expand the **Environment Variables** section and add:
   - **`VITE_SUPABASE_URL`**: `https://your-project-id.supabase.co`
   - **`VITE_SUPABASE_ANON_KEY`**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
6. Click **Deploy**. Within 60 seconds, you'll receive your live `https://xpforge-xxx.vercel.app` URL!

---

### **Method 2: Deploy via Vercel CLI**

```bash
# Deploy directly from your terminal
npx vercel

# For production deployment with environment variables
npx vercel --prod
```

---

## 📱 Mobile Installation (Free PWA from Vercel)

Once your application is live on Vercel:

### **Android (Google Chrome)**
1. Open your live `https://your-app.vercel.app` link in **Google Chrome**.
2. A prompt **"Add XPForge to Home screen"** will appear at the bottom (or tap the **⋮ 3 dots menu** in the top right).
3. Tap **"Install App"**.
4. The XPForge retro icon will appear on your phone's home screen and app drawer. It opens full-screen without any browser address bars!

### **iOS (Apple Safari)**
1. Open your live `https://your-app.vercel.app` link in **Safari**.
2. Tap the **Share button** (square with an upward arrow) at the bottom.
3. Scroll down and tap **"Add to Home Screen"**.
4. Tap **Add**.

---

### **Standalone Android `.apk` (Optional)**
If you want an installer file (`.apk`) to distribute:
1. Go to **[PWABuilder.com](https://www.pwabuilder.com)**.
2. Enter your live Vercel URL (`https://your-app.vercel.app`) and click **Start**.
3. Click **Package for Android** → **Download APK**.

---

## 🎨 Design System & Visual Guidelines

- **Color Tokens**:
  - `bone` (`#FFFAEF`): Antique card parchment background
  - `parchment` (`#F5EFE0`): Main app canvas background
  - `ink` (`#161310`): Deep iron borders and primary text
  - `sky-cobalt` (`#2E5DD6`): Guildmaster status, quests, and primary accents
  - `pine-moss` (`#2F6E4F`): Physical training, health, and success states
  - `sunset-vermillion` (`#E2522E`): Concentration, streaks, and warning states
  - `gold-sand` (`#D9A441`): Merchant coinage, XP stars, and treasury metrics
  - `potion-cyan` (`#0EA5E9`): Hydration reservoir and water draughts
- **Typography**:
  - `font-pixel` (*Pixelify Sans*): 16-bit headers, titles, and card banners
  - `font-hud` (*VT323*): Condensed retro terminal labels, metadata, and stamps
  - `font-mono` (*IBM Plex Mono*): High-legibility tabular numerals, currency, and timestamps
  - `font-body` (*Space Grotesk*): Clean body text
- **Retro Geometry**: 2px solid ink borders, hard offset drop shadows (`shadow-retro-sm`, `shadow-retro-md`, `shadow-retro-lg`), and custom pixel sword cursors.

---

## 🛠️ Development & Testing

### **Prerequisites**
- Node.js `18+` or `20+`
- npm `9+`

### **Commands**

```bash
# Clone the repository
git clone https://github.com/your-username/life-os.git
cd life-os

# Install dependencies
npm install

# Start local Vite development server
npm run dev

# Run automated storage, migration & validation tests
npm test

# Build production bundle & PWA service worker
npm run build

# Preview production build locally
npm run preview
```

---

## 📂 Codebase Structure

```
src/
├── lib/                     # Pure logic, math, audio & storage helpers
│   ├── storage.js           # IndexedDB persistence, migrations & validation
│   ├── supabase.js          # Cloud sync, auth, conflict detection & realtime
│   ├── finance.js           # Budget summaries & ₹ currency formatters
│   ├── water.js             # Hydration calculations & logging
│   ├── workouts.js          # Exercise routines, rest timer & PR records
│   ├── xp.js                # Level formulas & experience awards
│   ├── streaks.js           # Daily streak tracking engine
│   ├── audio.js             # Web Audio oscillator synth (focus & fanfare)
│   └── notifications.js     # Web Notifications courier engine
├── context/
│   └── AppContext.jsx       # Single source of truth (React Context + IndexedDB)
├── components/
│   ├── pixel/               # Retro QuestCards, PixelButtons, Bento HUD stats
│   ├── tasks/               # Bounty form and checklist items
│   ├── workouts/            # Routine builder, live workout session & PR history
│   ├── finance/             # Ledger transactions & budget ceiling modals
│   ├── layout/              # TopBar navigation, Dock & BackupReminderBanner
│   └── ui/                  # 16-Bit Modals & dialog overlays
├── pages/
│   ├── Dashboard.jsx        # Realm HQ & 2x2 Bento activity stations
│   ├── Tasks.jsx            # Quest Bounty board with timeframe scopes
│   ├── Focus.jsx            # Focus Sanctuary & Pomodoro essence bar
│   ├── Water.jsx            # The Well of Life hydration dashboard
│   ├── Workouts.jsx         # Training Grounds & active workout logger
│   ├── Finances.jsx         # Merchant's Ledger & coin analytics
│   ├── Review.jsx           # Realm Chronicle weekly/monthly audits
│   └── Settings.jsx         # Guildmaster Identity, Backups & Cloud Sync
supabase/
├── schema.sql               # Single-table SQL definition & RLS policies
└── functions/
    └── delete-account/      # Edge Function for server-side user deletion
```

---

## 📜 License

Distributed under the **MIT License**. Free to fork, customize, and self-host for your personal journey!