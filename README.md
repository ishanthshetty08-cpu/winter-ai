# ClearWinter

A GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution by generating tailored low-emission daily routines, indoor air quality (IAQ) protocols, and sustainable alternatives—while clearly explaining the measurable direct impact of every choice.

## Features

- **Location & Winter Inversion Monitor**: Search any city or switch between winter smog benchmarks (Salt Lake City, New Delhi, Milan, Kraków, Fairbanks) to view live US AQI, PM2.5, PM10, NO₂, surface temperature, wind speed, thermal inversion risk, and a 24-hour dispersion chart highlighting the cleanest daily window for brief air exchange and errands.
- **Tailored Daily Action Plans (Gemini)**: Uses `@google/genai` (`gemini-4-hydrogen`) on the server to generate routines, indoor air hacks, and commute/heating alternatives customized to household size, health sensitivity (young children, asthma/seniors, pregnancy), home type, heating source, and commute mode.
- **Direct Impact & Community Multiplier Lab**: Calculates personal inhaled PM2.5 reduction, estimated indoor PM2.5 concentration, daily grams of PM2.5 avoided, weekly CO₂e prevented, and simulates neighborhood-scale impact across 10–1,000 households during a 5-day winter inversion.
- **Indoor Air Quality Guide**: Step-by-step DIY MERV-13 Corsi-Rosenthal box-fan filter build instructions, indoor vs. outdoor PM2.5 comparison bars, and a precision ventilation schedule.
- **Multi-Turn ClearWinter Assistant Chatbot**: Accessible via both the floating **Ask Assistant** drawer and the **Ask Advisor** view with persistent conversation history, role-specific system instructions (**Family Health Guide**, **Indoor Air Specialist**, **Community Organizer**), and **Standard** (`gemini-4-hydrogen`) / **Fast** (`gemini-3.1-flash-lite`) model routing.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express, `@google/genai` SDK, Vite middleware (dev) / static `dist/` (prod)
- **Telemetry**: Open-Meteo Geocoding, Air Quality, and Weather APIs (with offline benchmark fallbacks)
- **Testing**: `node:test` + `tsx`

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and set your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

### 3. Run in development

```bash
npm run dev
```

The Express + Vite server runs on `http://localhost:3000`.

### 4. Run tests, typecheck, and production build

```bash
# Run pure logic unit tests
npx tsx --test src/utils/impactMath.test.ts
npx tsx --test src/utils/chatHelpers.test.ts

# TypeScript check
npm run lint

# Build client bundle and run production server
npm run build
npm start
```

## Project Structure

```text
├── server.ts                    # Express API (/api/air-quality, /api/plan, /api/ask) & Vite middleware
├── index.html                   # App metadata & Google Fonts (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── src/
│   ├── App.tsx                  # Workspace shell, state persistence, and tab routing
│   ├── types/air.ts             # Shared TypeScript interfaces
│   ├── data/presets.ts          # Winter city presets & baseline action plan
│   ├── utils/
│   │   ├── impactMath.ts        # AQI classification, inversion risk, ventilation windows, impact math
│   │   ├── impactMath.test.ts   # Unit tests for impact & AQI math
│   │   ├── chatHelpers.ts       # Chatbot role personas, model routing, multi-turn history builder
│   │   └── chatHelpers.test.ts  # Unit tests for chat helpers
│   └── components/
│       ├── TopBar.tsx           # Primary navigation & profile trigger
│       ├── LocationSidebar.tsx  # City search, live telemetry, and household summary
│       ├── HourlyChart.tsx      # 24-hour PM2.5 dispersion bar chart
│       ├── DailyPlanView.tsx    # Tailored actions, filters, and direct-impact cards
│       ├── IndoorHacksView.tsx  # DIY purifier guide & indoor PM2.5 exposure comparison
│       ├── ImpactLabView.tsx    # Community multiplier simulator & action ledger
│       ├── AskAdvisorView.tsx   # Full-page advisor workspace
│       ├── ChatbotWidget.tsx    # Persistent floating multi-turn Gemini chatbot drawer
│       └── ProfileModal.tsx     # Household & lifestyle profile editor
└── .env.example                 # Environment variable template
```

## License

Apache-2.0
