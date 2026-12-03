# HABITGRID — Habit Tracking Dashboard

A modern, local-first personal productivity and habit-tracking dashboard built with React, TypeScript, Tailwind CSS, and Recharts. HABITGRID helps you establish daily and weekly routines, track streaks accurately, inspect historical progress, and visualize year-round consistency through an interactive GitHub-style contribution heatmap—running entirely in your browser with zero backend or account requirements.

**Live Demo:** [https://habitgrid-habit-tracking-dashboard.vercel.app/](https://habitgrid-habit-tracking-dashboard.vercel.app/)

---

## Key Features

### Fresh-Start Onboarding
- **Clean Workspace for New Users:** Every first-time visitor starts with an empty routine, neutral greeting, and a focused onboarding screen—never pre-filled with someone else's profile, history, or empty `0%` charts.
- **Optional Personalization & Preview Mode:** Optionally enter your display name right on the welcome screen, create your first habit immediately, or toggle **Preview Sample Data** (removable in one click) to explore the full dashboard first.

### Dashboard Overview
- **Live Summary Metrics:** Displays active habits, daily completions (`completed / total`), overall consistency streak, and today's completion rate with real-time updates once your first habit is added.
- **Today's Habits Checklist:** Lists scheduled daily routines and active weekly targets with one-click completion, instant undo, inline streak indicators, and a completion banner when all daily goals are met.
- **Daily Progress Indicator:** Circular SVG progress gauge tracking completed vs. remaining scheduled habits for the current day.
- **Weekly Overview Chart:** Interactive Monday–Sunday (or Sunday–Saturday) bar chart powered by Recharts with week-to-week navigation and weekly average completion rate.

### Habit & Category Management
- **Daily & Weekly Goal Types:** Configure daily habits with custom scheduled weekdays, or weekly habits with flexible targets (`1–7` times per Monday–Sunday week).
- **Create, Edit & Delete:** Full modal workflow with emoji/icon selection, optional descriptions, start dates, validation, history preservation on edit, and confirmation dialogs on deletion.
- **Filtering & Search:** Filter by All, Daily, Weekly, Completed Today, Pending Today, or Category, plus instant search by habit name or description.
- **Custom Categories:** Add, rename, and recolor categories with safe habit reassignment before deleting in-use categories.

### GitHub-Style Annual Contribution Heatmap
- **Full Calendar Year View:** Renders all 365 days (or 366 in leap years) arranged in GitHub-style weekly columns with weekday and month axes.
- **Accurate Intensity Levels:** Shades days across 4 green intensity levels (`1–25%`, `26–50%`, `51–75%`, `76–100%`), while distinctly styling `0%` scheduled days, unscheduled days, and locked future dates.
- **Interactive Inspection:** Hover any cell for date, completion ratio, and consistency percentage; click any past or current day to inspect or toggle completions in a detail modal; navigate across calendar years.

### Calendar, History & Analytics
- **Monthly Calendar:** Interactive month grid with completion progress indicators and a side panel to inspect or update historical completions while locking future dates.
- **Habit History:** Dedicated log with filters by habit and date, plus switchable Daily, Weekly, and Monthly summary views.
- **Statistics & Analytics:** Recharts weekly comparison and monthly consistency trend area charts, top-performing habit highlights, and a full per-habit performance breakdown table.

### Personalization & Data Portability
- **Themes & Preferences:** Switch between Light, Dark, and System themes, configure week start day (Monday or Sunday), select date formats, toggle compact layout density, and customize your display name.
- **Local-First Persistence:** Automatically saves all habits, categories, completion logs, and preferences to browser `localStorage` (`habitgrid_data_v1`) with cross-tab synchronization.
- **JSON Backup & Restore:** Export your complete dataset as a `.json` file, validate and import backups with confirmation, or reset local storage cleanly at any time.

---

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Charts:** Recharts
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (no backend, database, or external API calls)

---

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Root layout, navigation state, modals & dialogs
    ├── index.css                     # Tailwind CSS v4 theme & custom-variant dark config
    ├── main.tsx                      # Application entry point
    ├── assets/images/                # Local UI image assets
    ├── context/
    │   └── HabitContext.tsx          # Global state, LocalStorage sync, theme & toast actions
    ├── types/
    │   └── habit.ts                  # TypeScript interfaces for habits, categories & analytics
    ├── utils/
    │   ├── dateUtils.ts              # Local calendar math, leap years, week & grid helpers
    │   ├── habitEngine.ts            # Scheduling, streak engine, heatmap & chart analytics
    │   └── storage.ts                # LocalStorage persistence, JSON validation & sample data
    └── components/
        ├── CalendarView.tsx          # Monthly calendar & day history panel
        ├── CategoryManager.tsx       # Category CRUD & safe habit reassignment
        ├── CircularProgress.tsx      # SVG daily progress ring
        ├── ConfirmationDialog.tsx    # Accessible destructive-action modal
        ├── ContributionHeatmap.tsx   # Annual GitHub-style contribution grid
        ├── DashboardView.tsx         # Main overview dashboard
        ├── DayDetailModal.tsx        # Historical day inspection modal from heatmap
        ├── HabitCard.tsx             # Habit row with toggle, weekly progress & streaks
        ├── HabitFormModal.tsx        # Create & edit habit modal with validation
        ├── HabitsView.tsx            # Filterable habit management page
        ├── Header.tsx                # Greeting, search, pending-today popover & profile
        ├── HistoryPanel.tsx          # Completion logs & daily/weekly/monthly summaries
        ├── ProgressBar.tsx           # Linear progress indicator
        ├── SettingsPanel.tsx         # Theme, preferences, JSON import/export & reset
        ├── Sidebar.tsx               # Collapsible desktop sidebar & mobile drawer
        ├── StatCard.tsx              # Dashboard metric card
        ├── StatisticsView.tsx        # Weekly/monthly analytics & performance table
        ├── ToastNotification.tsx     # Notification toast stack
        └── WeeklyChart.tsx           # Recharts weekly completion bar chart
```

---

## Local Development

### Prerequisites

- Node.js 18+ (or 20+ recommended)
- npm (or bun/pnpm)

### Setup & Commands

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on http://localhost:3000)
npm run dev

# 3. Run TypeScript type checking
npm run lint

# 4. Build for production
npm run build

# 5. Preview the production build locally
npm run preview
```

---

## Data Storage & Privacy

All user data stays strictly on your device under the `localStorage` key `habitgrid_data_v1`. No telemetry, external APIs, authentication servers, or cloud databases are used. Use **Settings → Export Data (JSON)** to create portable backups at any time.

---

## Deployment

HABITGRID builds to static assets in `dist/` via `npm run build` and can be deployed directly to static hosting platforms such as Vercel:

- **Live Deployment:** [https://habitgrid-habit-tracking-dashboard.vercel.app/](https://habitgrid-habit-tracking-dashboard.vercel.app/)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
