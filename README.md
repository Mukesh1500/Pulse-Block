# G0352: Pulse Blocks

A dark futuristic neon 2D rhythm puzzle game built with **HTML5 Canvas**, **CSS**, and **vanilla ES-module JavaScript** — zero external dependencies, zero build step.

## Setup & Running Locally

Because the game uses native ES modules (`type="module"`), serve the project directory over a local HTTP server:

```bash
# Option 1: Node.js
npx serve .

# Option 2: Python
python -m http.server 8000
```

Then open the displayed `localhost` URL in any modern browser.

## Controls

| Action | Desktop | Mobile Touch |
| :--- | :--- | :--- |
| Move | `WASD` or `Arrow Keys` | On-screen D-pad or swipe |
| Break Block / Hit Core | `Space` | Circular **`BREAK`** button |
| Pause / Resume | `P` or `Esc` | Top-right `❚❚` button |
| Restart Level | `R` | Pause / Complete / Game Over menu |
| Confirm (Menu/Complete) | `Enter` | On-screen button |

## Core Mechanics

- **Authoritative Web Audio Rhythm Engine**: Synthesizes an original electronic beat loop (kick, snare, hi-hat, bass) timed directly against `AudioContext.currentTime`.
- **Timing Windows**:
  - Standard Levels (1–3): `PERFECT` **±70ms**, `GOOD` **±150ms**
  - Tighter Levels (4–5): `PERFECT` **±70ms**, `GOOD` **±100ms**
  - Final Resonance Core: `PERFECT` **±45ms**, `GOOD` **±80ms**
- **Rhythm Patterns**:
  - `●` Every Beat (1, 2, 3, 4)
  - `◆` Every Second Beat (1 & 3)
  - `▲` Offbeat Eighth Notes (`+`)
  - `1`–`4` Single assigned beat in a 4-beat bar
- **Environmental Puzzles**: Toggle (`T`) and Pressure (`P`) switches, linked barriers, ordered/beat-sensitive switches (`1` → `2`), timed barriers, locked pulse blocks, and beat-activated laser/floor hazards.
- **Combo & Grading**: Chain hits for up to a **`4x` score multiplier** and earn **`S / A / B / C / D`** grades based on accuracy.
- **Progress Persistence**: Unlocks, high scores, best accuracy, max combo, and volume settings are validated and saved in `localStorage`.

## Levels

1. **Pulse Awakening** (`80 BPM`, `9x7`) — Guided tutorial stage with 8 pulse blocks and unlimited attempts.
2. **Switch Synchronization** (`100 BPM`, `10x7`) — 12 target blocks, 3 switches, 3 linked barriers, locked blocks, and **15 attack charges**.
3. **Rhythm Rush** (`120 BPM`, `11x7`) — 16 target blocks (12 static + 4 moving), multiple rhythm patterns, laser/floor hazards, **3 HP**, and combo multipliers.
4. **Pulse Chaos** (`120 → 140 → 150 BPM`, `12x7`) — 20 required targets, **6 decoy blocks (`×`)**, tighter **±100ms** `GOOD` window, ordered beat-sensitive switches, and timed barriers.
5. **Final Resonance** (`140 → 150 → 160 BPM`, `13x7`) — 24 target blocks, 4 decoys, ordered/timed switches, locked blocks, hazards, **40 attack charges**, and the **Resonance Core** finale (8 hits, alternating patterns, mid-fight shield, **±45ms / ±80ms** timing).
