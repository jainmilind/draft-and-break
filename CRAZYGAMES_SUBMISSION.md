# Draft & Break — CrazyGames Submission Checklist

## Build Command
```bash
npm install
npm run build
```
Upload the **contents** of the `dist/` folder (with `index.html` at the zip root, not nested inside a parent folder).

## Already Wired in This Project
- **SDK v3 Script Tag:** Loaded in `index.html` (`https://sdk.crazygames.com/crazygames-sdk-v3.js`).
- **Safe Async Init:** `src/game/crazygames.ts` awaits `window.CrazyGames.SDK.init()` with offline/adblock fallbacks.
- **Lifecycle Hooks:**
  - `loadingStart()` / `loadingStop()` around boot and texture generation.
  - `gameplayStart()` on wave start & resume; `gameplayStop()` on pause, boss choice, prep hub, and game over.
  - `happytime()` on Wave 10 Core Warden victory and new highest wave.
- **Ads (Audio Auto-Muted & Logic Paused):**
  - `midgame` ad on **RUN AGAIN** / **UPGRADES** from game over.
  - `rewarded` ad for **+1 REVIVE** per run (game over) and **+1 FREE REROLL** when reroll tokens hit 0 (draft).
- **Persistence:** `src/game/persistenceManager.ts` uses `CrazyGames.SDK.data` with `localStorage` fallback for Core Shards, high wave, fastest Wave 10 time, 5 tiered hub upgrades, and unlocked Aura tiers.
- **Responsive Desktop & Mobile:** Auto-scaling octagonal vault camera + touch joystick/fire/dash controls automatically revealed on touch devices.

## Portal Metadata Suggestions
- **Title:** Draft & Break
- **Genre:** Action / Roguelite / Top-Down Arena Shooter
- **Orientation:** Both (best in Landscape 16:9)
- **Controls:**
  - **Desktop:** `WASD` / Arrows to move · Mouse to aim & click to shoot (or Auto-Fire) · `Space` / `Shift` to Dash · `1/2/3` to draft cards · `R` to reroll · `P`/`Esc` to pause.
  - **Mobile:** Left thumbstick to move · `FIRE` / `DASH` buttons (Auto-Fire enabled by default).
- **Cover Shots to Capture:**
  - Center the vault during a Wave 7–9 *Critical Mass* draft moment with the 3 glowing rarity beacons (`#00E5FF`, `#FFB020`, `#B54CFF`) behind the player.
  - Capture Wave 10 *Fracture* against the **Core Warden** under the spotlight.
