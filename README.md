# Draft & Break

> **Overclocked Test Vault** — a high-contrast, top-down roguelite wave shooter built with **TypeScript + Vite + Phaser 4**, ready for **CrazyGames** (HTML5 SDK v3).

Survive escalating waves inside a dark industrial vault that heats up visually as your build spirals out of control. Draft 1-of-3 stackable overclock cards between waves, risk **Cursed** trade-offs for broken synergies, and defeat the **Core Warden** on Wave 10 to **Ascend** or push into **Endless Overdrive**.

---

## Features

- **Overclocked Test Vault Visuals (60-30-10 Palette):** Procedural matte concrete octagonal arena, brushed-steel cover blocks, central glowing monolith pillar, and strict emissive color coding (`Cyan` utility/common, `Amber` rare/shards, `Crimson` hostiles/telegraphs, `Mythic Violet` overdrive/synergies).
- **4 Dynamic Heat Phases:** The arena transforms between waves with lighting shifts, monolith veins, pulsing rim chevrons, rising floor vent sparks, and boss spotlights:
  1. **Waves 1–3 — *Cold Boot*** (slate-blue ambient)
  2. **Waves 4–6 — *Overload*** (amber warning pulses & vents)
  3. **Waves 7–9 — *Critical Mass*** (violet wash & energized veins)
  4. **Wave 10+ — *Fracture*** (crimson eclipse & central spotlight)
- **12 Stackable Cards:**
  - *Weapon Overclocks:* Rapid Cycling, Heavy Caliber, Leech Rounds, Vault Roulette
  - *Movement & Survival:* Low-G Thrust, Kinetic Shield, Overdrive Run, Phase Salvage
  - *Cursed Trade-Offs:* Glass Cannon, Double Trouble, Zero Brake, Titan Bounty
- **6 Weapon Chassis Tiers:** *Pulse Carbine → Twin Vector → Amber Rail → Tri-Breaker → Void Plasma → Nova Overdrive*
- **Enemies & Bosses:** 4 escalating archetypes (*Striker*, *Rifleman* with multi-shot laser telegraphs, *Bruiser* with heavy fan volleys, *Splicer* with dash bolts), mini-bosses on Waves 3/6, the **Core Warden** titan on Wave 9, the **Wave 10 Final Boss: Mirror Self** (crimson-violet duplicate of **your exact drafted build**!), and the optional **Wave 11: Impossible Hellstorm** (+3 ◆/s survived as the vault floods with bullet curtains!).
- **Persistent Vault Hub:** Spend **Core Shards** on 5 tiered permanent upgrades (*Aegis Plating*, *Reroll Cell*, *Armory Seed*, *Mythic Tuning*, *Shard Siphon*) and unlock flex **Aura Tiers** (Waves 10 / 13 / 16).
- **Procedural Web Audio:** Zero external audio assets — weapon pitches, dash whooshes, ascending draft chimes, wave-clear sweeps, and boss bass drops.
- **CrazyGames SDK v3 Ready:** Safe async init, loading/gameplay lifecycle hooks, `happytime()` milestones, midgame/rewarded ad integration (auto-mute + pause), cloud `SDK.data` saves with `localStorage` fallback, and responsive desktop/mobile touch controls.

---

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| **Move** | `WASD` / Arrow Keys | Left Virtual Joystick |
| **Aim & Shoot** | Mouse (or Auto-Fire toggle) | Auto-Fire / `FIRE` Button |
| **Dash** | `Space` / `Shift` / Right-Click | `DASH` Button |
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
├── main.ts                  # CrazyGames SDK bootstrap & Phaser 4 game config
├── style.css                # 60-30-10 dark frosted UI & mobile responsive styles
├── types/
│   └── crazygames.d.ts      # Global window.CrazyGames.SDK TypeScript types
├── ui/
│   └── hudController.ts     # Title, Hub Kiosk, Combat HUD, Draft Cards, Pause & Game Over
└── game/
    ├── VaultScene.ts        # Main Phaser 4 combat loop, waves, AI, boss & VFX
    ├── arenaRenderer.ts     # Octagonal arena, 4 heat phases, monolith & draft light beams
    ├── textureFactory.ts    # High-DPI procedural Canvas textures (concrete, mechs, beams)
    ├── cardCatalog.ts       # All 12 cards, rarity weights & draft rolling logic
    ├── runStateManager.ts   # Stacked multipliers, weapon tiers & rerolls
    ├── persistenceManager.ts# Core Shards, upgrades, records & cloud/local saves
    ├── crazygames.ts        # Safe CrazyGames HTML5 SDK v3 wrapper
    ├── audio.ts             # Procedural Web Audio synthesizer
    └── types.ts             # Shared interfaces, palette tokens, weapons & upgrades
```

---

## CrazyGames Submission

See [`CRAZYGAMES_SUBMISSION.md`](./CRAZYGAMES_SUBMISSION.md) for packaging, metadata, and SDK verification steps. Build with `npm run build` and upload the contents of `dist/` (with `index.html` at the zip root).

---

## Tech Stack

- **Engine:** [Phaser 4](https://phaser.io/) (`4.3.0`)
- **Language:** TypeScript (`5.7`)
- **Bundler:** Vite (`6.x`)
- **Platform SDK:** CrazyGames HTML5 SDK v3
