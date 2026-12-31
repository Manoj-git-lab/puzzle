# RouteRiddle

A full-stack maze and path-finding puzzle game built with React, TypeScript, Tailwind CSS, Express, and Firebase. Guide animal parents around obstacles to reunite with their babies across 31 handcrafted and procedurally verified levels featuring multiple puzzle mechanics, smart hints, mobile zoom/pan, and server-side route verification.

**Live Demo:** [Open RouteRiddle](https://ais-pre-u4zeu4q6gu6rygxk2wyqk5-366882676367.asia-southeast1.run.app)

---

## Screenshots

> Replace these placeholders with your own screenshots from the live app before publishing.

| Home Screen | Classic Grid Puzzle | Master 3D Crystal Labyrinth |
| --- | --- | --- |
| `![Home screen placeholder](docs/screenshots/home.png)` | `![Classic puzzle placeholder](docs/screenshots/gameplay-grid.png)` | `![Crystal Labyrinth placeholder](docs/screenshots/gameplay-3d.png)` |

| Mobile View (360px) | Leaderboard & Progress |
| --- | --- |
| `![Mobile layout placeholder](docs/screenshots/mobile.png)` | `![Leaderboard placeholder](docs/screenshots/leaderboard.png)` |

---

## Features

- **31 verified puzzle levels** with strict sequential level-by-level unlocking:
  - **Levels 1–20:** Animal family rescue grids across themed biomes (blocked cells, sealed bridges, increasing grid sizes).
  - **Levels 21–25 (Stage samples):** One playable sample each of Wall Maze, Concentric Ring Maze, Cat & Cheese Sneaky Maze, Colour Connect, and 3D Raised-Wall Maze.
  - **Levels 26–31 (Master samples):** Harder variants introducing ordered keys & gates, rotating rings, patrolling guards, portals, and tilted 3D layouts.
- **Real solvers & hints:** Breadth-first search (BFS) and backtracking solvers verify every level, set `parMoves`, validate submitted paths, and generate step-by-step hints (including dead-end recovery).
- **Server-side verification:** `POST /api/verify-routes` verifies Firebase ID tokens, validates request shapes with rate limiting (`60 req/min/IP`), checks strict level order, and recalculates scores and stars on the server.
- **Controls & mobile support:** Click/drag path drawing, touch zoom & pan (`BoardZoomPan`), Arrow/WASD keyboard navigation, and circular Undo, Reset, and Hint controls.
- **Accounts, offline support & leaderboard:** Play locally as a Guest or sign in with Firebase Auth to sync verified progress to Cloud Firestore and appear on the public leaderboard. Includes offline status notice and retry controls.
- **Customization & accessibility:** Light/dark frosted glass theme, Animations toggle (`Full` / `Reduced`), sound effects & ambient audio toggles, skip-to-main-content link, `aria-live` status announcements, and high-contrast node outlines.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend:** Express 4, Firebase Admin SDK (ID token verification & route validation API)
- **Database & Auth:** Firebase Authentication, Cloud Firestore (secured with `firestore.rules`)
- **Testing & CI:** Node.js built-in test runner (`node:test`) via `tsx`, ESLint Firestore security rules plugin, GitHub Actions

---

## Project Structure

```text
.
├── .github/workflows/ci.yml   # Typecheck, rules lint, unit tests & production build
├── public/assets/opt/         # Compressed WebP/PNG brand & hero assets
├── src/
│   ├── components/
│   │   ├── art/               # SVG animal characters, biomes & mode illustrations
│   │   ├── boards/            # MazeBoard, WallMazeBoard, RingMazeBoard, ColorConnectBoard, BoardZoomPan
│   │   ├── effects/           # Motion helpers, hero word animations & confetti
│   │   ├── modals/            # CinematicIntro, LevelIntroModal, PlayGateModal
│   │   ├── ErrorBoundary.tsx
│   │   ├── GameActionCircleButton.tsx
│   │   └── UI.tsx
│   ├── game/
│   │   ├── __tests__/         # Unit tests for levels, generators, solvers & validation
│   │   ├── animalStories.ts
│   │   ├── audio.ts
│   │   ├── engine.ts
│   │   ├── generators.ts
│   │   ├── levels.ts
│   │   ├── solvers.ts
│   │   ├── storage.ts
│   │   ├── types.ts
│   │   └── verifyOrder.ts
│   ├── lib/                   # Firebase client init, cloudSync, online/motion hooks
│   ├── pages/                 # Route views (Landing, Levels, Gameplay, Leaderboard, Settings, etc.)
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── firestore.rules            # Firestore security rules
├── server.ts                  # Express server + Vite dev middleware + /api/verify-routes
├── vite.config.ts
└── tsconfig.json
```

---

## Local Setup

### Prerequisites
- Node.js 20+ (CI uses Node 22)
- npm

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy the example file and adjust as needed:
```bash
cp .env.example .env
```
By default, Firebase reads from `firebase-applet-config.json`. You can optionally override values using `VITE_FIREBASE_*` and `FIREBASE_PROJECT_ID` in `.env` (see `.env.example`).

> **Note:** Firebase web API keys are public project identifiers, not private server secrets. Data access is enforced by `firestore.rules`.

### 3. Run in development
```bash
npm run dev
```
The app and API run at `http://localhost:3000`.

### Available Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server on port 3000 |
| `npm run lint` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run unit tests (`19` tests covering levels, generators, solvers & validation) |
| `npm run build` | Build production frontend into `dist/` |
| `npm start` | Start Express server (`NODE_ENV=production` serves `dist/`) |
| `npx eslint firestore.rules` | Validate Firestore security rules |

---

## Deployment Notes

Build the frontend with `npm run build`, then start the server with:
```bash
NODE_ENV=production npm start
```
The Express server serves `dist/` for all SPA routes and exposes:
- `GET /api/health` — basic health check
- `POST /api/verify-routes` — authenticated route & score verification endpoint

---

## License

This project is licensed under the [MIT License](LICENSE).
