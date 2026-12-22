# Cricket Manager – Ultimate Edition: Full Project Review

**Date:** December 22, 2026  
**League Setting:** Bharat Premier Cricket League (`BPCL`) — original fictional Indian franchise cricket ecosystem  
**Stack:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Three.js 0.188, Web Audio API, `lucide-react`, `node:test`  
**Codebase Size:** ~17,908 lines across `src/` and `index.html`

---

## 1. Executive Summary

**Cricket Manager – Ultimate Edition** is a client-side 3D cricket franchise management and broadcast match simulator. Players launch or take over an Indian franchise in the **Bharat Premier Cricket League (BPCL)**, progress through an enforced onboarding roadmap (franchise identity, commercial deals, essential coaching staff, Mega Auction, squad/XI registration, and pre-season camp), and then compete in animated 3D broadcast matches whose results reconcile directly back into the league table, player career stats, manager reputation, media feed, and franchise ledger.

### Core Strengths
- **Coherent single-source-of-truth career simulation:** Every signing, sponsor payout, staff hire, ticket sale, and match outcome flows through an idempotent central ledger (`src/game/careerEngine.ts`).
- **Immersive 3D broadcast presentation:** Procedural Three.js stadiums, dynamic lighting/weather, animated players, ball physics & trail, 11 TV camera angles, highlight replays, and a zero-asset procedural Web Audio API sound engine.
- **Zero-soft-lock playability:** Strict onboarding locks prevent starting Match 1 prematurely, while emergency domestic academy call-ups ensure a user can never get stuck even with depleted free agents or purse.
- **Broadcast-grade BPCL Mega Auction:** Full televised stage UI with jersey portrait cards, radial Clutch dial, attribute meters, live bid/hammer tickers, 8 franchise war-room purses, and a live **Auto-Auction Director** with 4 strategies and `1x / 2x / 4x` speeds.
- **Solid automated checks:** 16 passing unit & regression tests across `engine.test.ts` and `careerEngine.test.ts`, clean `tsc --noEmit`, clean Vite production build, and zero console errors in live Playwright browser runs.

---

## 2. Architecture & File Map

```text
/
├── index.html                        # Entry HTML (21 lines)
├── metadata.json                     # App metadata & capabilities
├── package.json                      # Dependencies & scripts
├── tsconfig.json                     # TypeScript config
├── vite.config.ts                    # Vite + React + Tailwind v4 config
├── favicon.ico                       # Root favicon (public/favicon.ico also present)
└── src/
    ├── main.tsx                      # React root mount (5 lines)
    ├── index.css                     # Tailwind CSS v4 + broadcast styling (102 lines)
    ├── App.tsx                       # Top-level screen router & scene/audio orchestrator (1,156 lines)
    ├── audio/
    │   └── StadiumAudioEngine.ts     # Procedural Web Audio API sound engine (526 lines)
    ├── game/                         # Pure simulation, career rules, persistence & tests
    │   ├── types.ts                  # Match, player, camera, audio & sponsor types (472 lines)
    │   ├── data.ts                   # 6 stadiums, 6 base teams, format metadata & overrides (475 lines)
    │   ├── formatters.ts             # Indian numbering, ₹ Lakh/Cr, metric units, bid math (50 lines)
    │   ├── engine.ts                 # Ball-by-ball simulation, tactics, stamina, highlights (1,447 lines)
    │   ├── manager.ts                # Legacy standalone auction/sponsor helpers (365 lines)
    │   ├── media.ts                  # Dynamic press & social feed generator (160 lines)
    │   ├── storage.ts                # User preferences & highlight archive (localStorage) (70 lines)
    │   ├── careerTypes.ts            # BPCL career schema types (481 lines)
    │   ├── careerData.ts             # BPCL rules, 7 AI franchises, staff, 9 sponsor slots (343 lines)
    │   ├── careerEngine.ts           # Full career logic, ledger, auction, auto-auction, NRR (1,815 lines)
    │   ├── saveManager.ts            # 3-slot career save/load with schema v2 migration (111 lines)
    │   ├── engine.test.ts            # Match engine & playability regression tests (307 lines)
    │   └── careerEngine.test.ts      # Career, ledger, tie, soft-lock & auto-auction tests (358 lines)
    ├── three/                        # Isolated Three.js 3D stadium engine
    │   ├── MatchScene.ts             # Main 3D scene controller & animation loop (830 lines)
    │   ├── Stadium3D.ts              # Multi-tier stadium geometry & pitch (552 lines)
    │   ├── Player3D.ts               # Detailed 3D players & batting/bowling/fielding anims (541 lines)
    │   ├── textures.ts               # Procedural canvas textures (grass, pitch, ads, boards) (418 lines)
    │   ├── LightingAndWeather.ts     # Time-of-day presets, floodlights & rain (257 lines)
    │   ├── Crowd3D.ts                # Instanced dynamic crowd & wave/celebration reactions (224 lines)
    │   ├── BallAndTrail.ts           # 3D cricket ball & trajectory ribbon (159 lines)
    │   ├── BallPhysics.ts            # Ball flight, bounce & deflection math (114 lines)
    │   └── BroadcastCamera.ts        # 10 concrete camera angles + Auto TV director (87 lines)
    └── components/                   # React UI layer
        ├── TitleScreen.tsx           # Full-viewport 3D home + 5-step BPCL Roadmap (271 lines)
        ├── CareerHub.tsx             # Sidebar shell & section router for Franchise HQ (447 lines)
        ├── FranchiseSetupView.tsx    # Manager identity, city, colors, kit & stadium setup (420 lines)
        ├── BpclAuctionView.tsx       # Televised Mega Auction stage & Auto-Auction Director (990 lines)
        ├── SquadAndPreSeasonViews.tsx# Squad, XI, leadership, contracts, tactics, staff, camp (551 lines)
        ├── CommercialAndFinanceViews.tsx # Ledger, 9 sponsors, endorsements, kit, ops (585 lines)
        ├── WorldAndCareerViews.tsx   # Dashboard, fixtures, table, scouting, analytics, press (563 lines)
        ├── PreMatchSequence.tsx      # Toss coin flip & full 11-player XI reveal (204 lines)
        ├── BroadcastHUD.tsx          # Live TV scorebug, telemetry, tactics, controls (540 lines)
        ├── ManagementDrawer.tsx      # In-match drawer (tactics, scorecard, replays, settings) (703 lines)
        ├── SelectionModal.tsx        # Next batter / next bowler manual picker (156 lines)
        ├── MatchEndModal.tsx         # Result, POTM, scorecard link & highlight replays (133 lines)
        ├── PauseModal.tsx            # Resume / restart / return modal (54 lines)
        ├── SaveLoadModal.tsx         # 3-slot career save/load manager (177 lines)
        ├── AnalyticsCharts.tsx       # Match charts (worm/run-rate visualizations) (99 lines)
        ├── MediaFeed.tsx             # Newspaper & social buzz cards (76 lines)
        ├── AuctionHub.tsx            # Legacy standalone auction modal (333 lines)
        └── SponsorshipPanel.tsx      # Legacy/in-match sponsor modal (160 lines)
```

---

## 3. Core Gameplay Loop & Onboarding Gate

The **match creator was removed from the home screen** and replaced with an interactive **5-step Season 1 Roadmap** over the unobstructed 3D stadium:

1. **Establish Franchise** — Manager identity, franchise name, city, colors, emblem, home stadium.
2. **Sponsors & Staff** — Sign Main Jersey Front & Kit Manufacturer sponsors, and hire 4 essential staff (`Head Coach`, `Batting Coach`, `Bowling Coach`, `Physiotherapist`).
3. **Mega Auction** — Live manual bidding or live **Auto-Auction Director** (with `Skip to End`).
4. **Squad & Contracts** — Meet role/size/overseas limits, pick Playing XI + Captain/VC, confirm salary commitments within the `₹100 Cr` cap, and register.
5. **Pre-Season → Match** — Complete at least 5 of 7 pre-season camp drills to unlock Competitive Match 1.

Under the hood, `evaluateProgressionChecks` (`src/game/careerEngine.ts`) enforces **8 real mandatory checks**:
1. `chk-franchise` — Create Manager & Franchise Identity
2. `chk-sponsors` — Sign Core Sponsorships (Main Jersey + Kit Manufacturer)
3. `chk-staff` — Hire Essential Coaching Staff (4 required roles)
4. `chk-auction` — Complete Mega Auction
5. `chk-squad-size` — Valid squad (`13–18` players, min `1 WK / 4 BAT / 4 BWL`, max `6` overseas)
6. `chk-leadership-xi` — Playing XI (`11` starters, max `4` overseas, `2+` reserves, active Captain)
7. `chk-contracts` — Finalise contracts & stay within `₹100 Cr` salary cap
8. `chk-preseason` — Complete Pre-Season Camp (`5/7` drills)

---

## 4. Systems Deep Dive

### A. BPCL League & Franchises
- **Rules (`BPCL_DEFAULT_RULES`):** `13–18` squad size, `11` playing XI, `6` max overseas in squad, `4` max overseas in XI, `₹100.00 Cr` purse/salary cap, `10` overs per playable 3D broadcast match.
- **8-Team League:** User franchise (default *Deccan Royals*) + 7 AI franchises with distinct recruitment philosophies (`star-power`, `balanced-value`, `bowling-depth`, etc.):
  - Mumbai Mariners (`MUM`)
  - Chennai Monarchs (`CHE`)
  - Bengaluru Strikers (`BLR`)
  - Kolkata Chargers (`KOL`)
  - Ahmedabad Titans (`AHM`)
  - Delhi Mavericks (`DEL`)
  - Hyderabad Blasters (`HYD`)
- **6 Stadiums (`src/game/data.ts`):** Sardar Grand Bowl (`ahmedabad`), Hooghly Gardens (`eden`), Marine Drive Arena (`wankhede`), St. John's Pavilion (`lords`), Yarra Mega Oval (`mcg`), Garden City Park (`chinnaswamy`).

### B. Televised BPCL Mega Auction & Auto-Auction Director
- **Visual Stage (`BpclAuctionView.tsx`):**
  - Midnight-navy spotlight header with live lot progress bar and inline `SOLD! / UNSOLD` status ticker.
  - Stylized SVG player jersey portrait badge with nationality indicator (`IND` / `OS`), jersey number, and initials.
  - Radial SVG **Clutch Index Dial** (reflects non-linear valuation premium computed in `formatters.ts`).
  - Attribute bars for **Batting**, **Power**, **Bowling**, and **Form** plus scouted weaknesses and career stats.
  - Live Bid Console showing Base Price, Est. Market Value, Current Highest Bid, and Leading Paddle crest.
  - Bidding desk with exact-increment `Place Bid (₹...)`, `Jump +₹1 Cr`, `Rival Counter`, `Hammer / Next`, and clear disabled reasons (prevents self-overbidding and unaffordable clicks).
  - Live Bid Feed, Recent Hammer Results, and 8-Franchise War Room purse bars visible cleanly on `1440×900`.
- **Auto-Auction Engine (`stepAutoAuction` in `src/game/careerEngine.ts`):**
  - 4 strategies: **Balanced Value**, **Star Galacticos**, **Youth & Domestic**, **Bowling First**.
  - Broadcast speeds: `1x` (1050 ms), `2x` (480 ms), `4x` (190 ms).
  - Role-aware throttling avoids buying excess batters/keepers while bowlers or keepers are still needed.
  - Supports **Pause / Resume** for manual takeover on any marquee lot, plus instant **Skip to End**.
  - Reserves a purse cushion so the AI director doesn't burn 100% of the budget too early.

### C. Match Engine & 3D Broadcast Presentation
- **Simulation (`src/game/engine.ts`):** Seeded RNG, crowd attendance scaling (rivalry, format, ticket price), real-time batter/bowler stamina drain, clutch triggers, dynamic player weaknesses, tactical intent/line/field controls, commentary generation, POTM calculation, and highlight clip extraction.
- **3D Engine (`src/three/`):** Isolated from React re-renders via `MatchSceneController`; supports 10 manual angles (`broadcast`, `bowler`, `batter`, `slip`, `boundary`, `wicket`, `drone`, `closeup`, `crowd`, `dugout`) + `auto` context-aware camera director; quality toggle (`LOW` / `MEDIUM` / `HIGH`); dynamic rain, sky, and floodlight presets.
- **Audio (`src/audio/StadiumAudioEngine.ts`):** Synthesizes crowd beds, chant swells, wind, rain, bat crack, edge snick, pad thud, stump rattle, footsteps, pitch bounce, clutch heartbeat, auction gavel, bid/cash chimes, and news alerts via Web Audio API — zero external MP3 dependencies or 404s.

### D. Commercial, Finance & Ledger
- **Idempotent Central Ledger:** Every entry requires a unique `id` tracked in `recordedIds`; duplicate IDs are ignored so match bonuses, salaries, and signings can never double-count.
- **9 Sponsor Slots:** `main-jersey`, `kit-manufacturer`, `sleeve`, `equipment`, `training`, `stadium`, `digital`, `travel`, and `hospitality` — 12 catalog deals in `careerData.ts`.
- **Indian Currency & Metric Formatting:** Exact `en-IN` grouping (`₹75 Lakh`, `₹12.50 Cr`, `₹14 Cr`, `1,32,000`, `84.3 m`, `142.3 km/h`).
- **Season Rollover:** Advancing past the final round records season history, credits prize money, resets league standings cleanly, and preserves ledger reconciliation.

### E. Persistence
- **Career Saves (`src/game/saveManager.ts`):** 3 `localStorage` slots (`cricket_manager_career_slot_v2_*`) with `CAREER_SCHEMA_VERSION = 2` forward migration.
- **Preferences & Highlights (`src/game/storage.ts`):** Separate `localStorage` keys for graphics quality, camera mode, audio settings, and last 8 match highlight archives.

---

## 5. Playability Bugs Resolved

| # | Severity | Issue | Resolution |
|---|---|---|---|
| 1 | Critical | Wicket on ball 6 swapped dismissed batter into `nonStrikerId`, causing `selectNextBatter` to overwrite the surviving batter and skip next-bowler selection | `selectNextBatter` now replaces whichever slot is dismissed and transitions `pendingSelection` to `'next-bowler'` when an over just ended |
| 2 | Critical | Match End highlight replay left player stuck on finished match (`screen === 'playing'`, all controls disabled) | `onDeliveryComplete` returns cleanly to `'gameover'` when `wasReplay && phase === 'complete'` |
| 3 | Critical | Duplicate players could appear on both user and AI teams when padding `< 11` AI squads | `buildOpponentTeamDataForMatch` now excludes `state.rosterIds` |
| 4 | Critical | Tied matches were scored as losses (+2 pts to opponent, 0 to user) | `applyMatchOutcomeToCareer` handles `winnerTeamId === null` explicitly (+1 pt each, neutral manager impact) |
| 5 | Critical | Auction/free-agent soft-lock possible when purse or pool depleted; bid buttons lacked exact increment checks | Added exact `nextBidAmount` / `jumpBidAmount` checks, self-overbid lock + hint text, and emergency domestic academy call-ups in `autoCompleteValidSquad` |
| 6 | High | Benching the captain left the Playing XI without a captain | `togglePlayerInXI` auto-reassigns captaincy to VC or highest-clutch XI player; `setLeadershipGroup` enforces distinct captain/VC |
| 7 | High | Innings break scorebug showed stale `Need X (0b) · RRR 0.00` | `BroadcastHUD` now only shows chase equation in innings 2 outside `'innings-break'` |
| 8 | High | Wrong tournament/format labels (`T20I`, truncated 6-player XI in pre-match, `Champions:` on league games) | `PreMatchSequence` shows real `tournamentName` & all 11 players; `BroadcastHUD` shows `BPCL`; `MatchEndModal` uses `Winner:` for non-finals |
| 9 | Medium | `simulateAiRoundFixtures` used hardcoded `10` overs for NRR | Now uses `state.rules.oversPerMatch` |
| 10 | Medium | Legacy Title buttons opened disconnected modals; team overrides leaked back to Title; save slot switch kept stale `activeCareerFixtureId` | Routed Title buttons into Career Hub, cleared overrides on `handleReturnToTitle`, reset `activeCareerFixtureId` on slot load/new career, and wired `Space` to start 2nd innings during innings break |
| 11 | Medium | `lastMatchSummary.playerOfMatch` stored raw player ID instead of display name | Resolved against `state.playerPool` |

---

## 6. Verification Snapshot

- **Unit & Regression Tests:** `npx --yes tsx --test src/game/engine.test.ts src/game/careerEngine.test.ts` → **16 / 16 passing**
  - Includes coverage for: onboarding match lock, idempotent ledger, full flow to match unlock, outcome reconciliation & rollover, save migration, emergency academy anti-soft-lock, captaincy reassignment, distinct leadership, zero opponent duplicates, tied matches, `stepAutoAuction` strategy completion & caps, ball-6 wicket swap + next-bowler transition, Indian formatters, clutch valuation scaling, and camera director.
- **Type Check:** `npm run lint` (`tsc --noEmit`) → **Clean (0 errors)**
- **Production Build:** `npm run build` (`vite build`) → **Succeeded**
- **Browser Verification (Playwright, `1440×900`):** Home roadmap screen (0 `<select>` dropdowns, unobstructed 3D stadium), Mega Auction broadcast stage, live `4x` Auto-Auction bidding war, and instant Skip to End completion verified visually with **0 console errors / 0 warnings**.

---

## 7. Known Gaps, Tech Debt & Recommended Next Steps

1. **Legacy Code Cleanup:** `src/components/AuctionHub.tsx`, `src/components/SponsorshipPanel.tsx` (modal mode), `src/game/manager.ts`, and `handleOpenAuction` / unused Title match-creator state in `src/App.tsx` remain from an earlier iteration. Pruning or archiving unused state/handlers will shrink `App.tsx` and prevent accidental drift.
2. **Large File Modularization:** `src/game/careerEngine.ts` (1,815 lines), `src/game/engine.ts` (1,447 lines), `src/App.tsx` (1,156 lines), and `src/components/BpclAuctionView.tsx` (990 lines) are prime candidates to split into focused modules (e.g., `auctionEngine.ts`, `financeEngine.ts`, `progressionEngine.ts`, and reusable auction sub-components).
3. **Favicon & Build Output:** `/dist/favicon.ico` was manually deleted during cleanup; running `npm run build` will regenerate `dist/` from `public/favicon.ico` if needed for deployment. Note: verify `public/favicon.ico` is valid and linked in `index.html`.
4. **Full End-to-End Persistence Scope:** All saves live in browser `localStorage` (3 slots). If cross-device sync, user accounts, or shared leaderboards are wanted later, migrate persistence to Firebase Firestore (or Cloud SQL).
5. **Gameplay Depth Ideas:**
   - Super Over mini-game for tied matches (currently ties split 1 point each).
   - Multi-season player aging, retirements, and fresh domestic U19 draft intake batches.
   - Mid-season injury replacements and trading window between BPCL franchises.
   - Post-auction squad summary card with role balance radar and purse efficiency grade.
   - International call-up / ICC-style tournament progression after winning BPCL titles.
   - `server.ts` / backend integration is not currently present; if AI commentary or dynamic news via `@google/genai` is desired later, route it server-side (never expose keys client-side). Note that `package.json` includes `@google/genai`, `express`, and `dotenv` from the starter template, though gameplay runs 100% locally today.
6. **Responsive / Mobile Audit:** Desktop `1440×900` is verified and tight; add a dedicated `390×844` mobile & tablet pass for `CareerHub`'s left sidebar (collapsible mobile drawer) and `BpclAuctionView` stage stacking.

---

## 8. Commands Reference

```bash
# Development server (port 3000)
npm run dev

# Type check
npm run lint

# Production build
npm run build

# Run unit & regression test suite
npx --yes tsx --test src/game/engine.test.ts src/game/careerEngine.test.ts
```
