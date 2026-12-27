# Draft & Break

> **Overclocked Test Vault** — a fast, high-contrast, top-down roguelite wave shooter built with **TypeScript + Vite + Phaser 4**, ready for **CrazyGames** (HTML5 SDK v3). Made for quick runs between lobby queues.

Survive escalating waves inside a dark industrial vault that heats up visually as your build spirals out of control. Draft 1-of-3 stackable overclock cards, unlock **2-card Synergies**, pop your **Overclock Ultimate**, dodge sweeping monolith lasers, defeat the **Core Warden** (Wave 9) and your own **Mirror Self** (Wave 10), then **Ascend** or enter the **Wave 11 Impossible Hellstorm**.

---

## Live Demo

- **GitHub Pages:** `https://jainmilind.github.io/draft-and-break/` *(auto-deploys on push to `main`)*

---

## Features

- **Overclocked Test Vault Visuals (60-30-10 Palette):** Procedural matte concrete octagonal arena, brushed-steel cover blocks, central glowing monolith pillar, volumetric draft light beams, and strict emissive color coding (`Cyan` utility/common, `Amber` rare/shards, `Crimson` hostiles/telegraphs, `Mythic Violet` overdrive/synergies).
- **4 Dynamic Heat Phases:** The arena transforms between waves with lighting shifts, monolith veins, pulsing rim chevrons, rising floor vent sparks, and boss spotlights:
  1. **Waves 1–3 — *Cold Boot*** (slate-blue ambient)
  2. **Waves 4–6 — *Overload*** (amber warning pulses, vents & sweeping monolith beam)
  3. **Waves 7–9 — *Critical Mass*** (violet wash, energized veins & dual beams)
  4. **Wave 10+ — *Fracture*** (crimson eclipse & central spotlight)
- **20 Stackable Cards + 3 Synergies:**
  - *Weapon Overclocks:* Rapid Cycling, Heavy Caliber, Leech Rounds, Vault Roulette
  - *Movement & Survival:* Low-G Thrust, Kinetic Shield, Overdrive Run, Phase Salvage
  - *Game-Breaker Mechanics:* **Chain Arc** (lightning jumps), **Volatile Kills** (chain explosions), **Ricochet** (wall bounces + dmg ramp), **Orbital Saw** (spinning blades that cut bullets), **Split Shot**, **Dash Nova** (pulse mines + stun), **Singularity** (gravity wells every 6th shot)
  - *Cursed Trade-Offs:* Glass Cannon, Double Trouble, Zero Brake, Titan Bounty, **Blood Pact**
  - *2-Card Synergies:* **EMP Detonation** (explosions arc lightning), **Pinball Protocol** (bounces split bolts), **Storm Blades** (dashing supercharges orbital saws)
- **Overclock Ultimate (`Q` / `E` / HUD Button):** Charges from kills, **Graze** skims, and **Perfect Dashes**; unleashes `4.6s` of bullet-clear shockwave, `2.1×` fire rate, `+35%` move speed, and enemy stun.
- **Draft Risk-Reward:** `Reroll [R]`, **`SKIP (+◆)`** to bank shards, and **`BLOOD DEAL (-30 HP → MYTHIC)`** on odd waves (W3/5/7/9).
- **6 Distinct Weapon Chassis Tiers:** *Pulse Carbine → Twin Vector (parallel barrels) → Amber Rail (piercing) → Disc Ripper (bouncing) → Void Plasma (splash) → Nova Overdrive (pierce + bounce + splash)*
- **Alive Arena & Mid-Wave Events:**
  - **Explosive Fuel Cells** (chain-detonating barrels) & **EMP Pylons** (arena-wide stun + bullet clear)
  - **Sweeping Monolith Hazard Beams** (Waves 4+, telegraphed amber → active crimson; dash through safely)
  - **Golden Loot Drone** (`+50 ◆` + `+1` Reroll if destroyed before escaping)
  - **Overcharge Zone** (capture ring for guaranteed **Mythic next draft** + full shield)
- **8 Enemy Archetypes + Boss Gauntlet:**
  - *Striker*, *Rifleman* (laser telegraph + multi-shot escalation), *Bruiser* (heavy amber fans), *Splicer* (dash bolts)
  - **Shieldbearer** (blocks frontal hits — flank/ricochet/zap), **Splitter** (pops into 3 minis), **Kamikaze** (damages other enemies on blast), **Link Medic** (heals wounded allies via tether)
  - Mini-bosses on **Waves 3 & 6**, **Core Warden** titan on **Wave 9**, **Wave 10 Final Boss: Mirror Self** (copies **your exact drafted build** with a slightly wider hitbox!), and **Wave 11: Impossible Hellstorm** (`+3 ◆/s` survived as bullet curtains flood the vault)
- **Unlockable Level Selector (`LEVELS`):** Clear a wave to permanently unlock the next (`1–11`). Jumping into higher waves spawns you with matched starter weapon tiers.
- **Auto-Aim / Manual Aim & Settings:** Highlighted top-right segmented toggle (`AUTO` / `MANUAL`), in-world cyan target-lock brackets or amber precision crosshair, plus `⚙` settings for **target priority** (*Closest / Lowest HP / Boss*), **range**, **sensitivity/snap**, **lead prediction**, and **reticle toggle**.
- **Live Combat Metrics Rail:** Left-edge icon rail showing `DPS`, `DMG`, `ROF`, `SPD`, `DASH`, `SHD` multiplier, `PRC`, and `KO` count, plus full active card & synergy badges.
- **Persistent Vault Hub:** Spend **Core Shards** on 5 tiered permanent upgrades (*Aegis Plating*, *Reroll Cell*, *Armory Seed*, *Mythic Tuning*, *Shard Siphon*) and unlock flex **Aura Tiers** (Waves 10 / 13 / 16).
- **Procedural Web Audio:** Zero external audio assets — weapon pitches, lightning zaps, ricochet pings, explosions, graze sparks, Overclock synth sweep, dash whooshes, ascending draft chimes, and boss bass drops.
- **CrazyGames SDK v3 Ready:** Safe async init, loading/gameplay lifecycle hooks, `happytime()` milestones, midgame/rewarded ad integration (auto-mute + pause), cloud `SDK.data` saves with `localStorage` fallback, and responsive desktop/mobile touch controls.

---

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| **Move** | `WASD` / Arrow Keys | Left Virtual Joystick |
| **Aim & Shoot** | Mouse or Auto-Aim (`AUTO`/`MANUAL` toggle) | Auto-Aim / `FIRE` Button |
| **Aim Settings** | Top-Right `⚙` Button | Top-Right `⚙` Button |
| **Dash / Perfect Dash** | `Space` / `Shift` / Right-Click | `DASH` Button |
| **Overclock Ultimate** | `Q` / `E` / Click Ult Bar | `ULT` Button |
| **Draft Card** | Click or `1` / `2` / `3` | Tap Card |
| **Reroll Draft** | `R` | Tap Reroll Button |
| **Pause** | `P` / `Esc` | Top-Right `II` Button |

---

## Getting Started

```bash
npm install
npm run dev       # Start local Vite dev server
npm run build     # Typecheck (tsc) + production build to dist/
npm run preview   # Preview production build locally
```

---

## Project Structure

```text
src/
├── main.ts                   # CrazyGames SDK bootstrap & Phaser 4 game config
├── style.css                 # 60-30-10 dark frosted UI, metrics rail & mobile styles
├── types/
│   └── crazygames.d.ts       # Global window.CrazyGames.SDK TypeScript types
├── ui/
│   └── hudController.ts      # Title, Hub, Combat HUD, Ult bar, Draft, Levels & Aim Settings
└── game/
    ├── VaultScene.ts         # Combat loop, synergies, Overclock, hazards, events, AI & bosses
    ├── arenaRenderer.ts      # Octagonal arena, 4 heat phases, monolith & draft light beams
    ├── textureFactory.ts     # Procedural Canvas textures (concrete, enemies, props, blades)
    ├── cardCatalog.ts        # All 20 cards, rarity weights & draft rolling logic
    ├── runStateManager.ts    # Stacked multipliers, synergy detection, weapons & rerolls
    ├── persistenceManager.ts # Core Shards, upgrades, wave unlocks, aim settings & saves
    ├── crazygames.ts         # Safe CrazyGames HTML5 SDK v3 wrapper
    ├── audio.ts              # Procedural Web Audio synthesizer
    └── types.ts              # Shared interfaces, palette tokens, synergies & weapons
```

---

## CrazyGames Submission

See [`CRAZYGAMES_SUBMISSION.md`](./CRAZYGAMES_SUBMISSION.md) for packaging, metadata, and SDK verification steps. Build with `npm run build` and upload the contents of `dist/` (with `index.html` at the zip root, forward-slash entry paths).

---

## Tech Stack

- **Engine:** [Phaser 4](https://phaser.io/) (`4.3.0`)
- **Language:** TypeScript (`5.7`)
- **Bundler:** Vite (`6.x`)
- **Platform SDK:** CrazyGames HTML5 SDK v3
