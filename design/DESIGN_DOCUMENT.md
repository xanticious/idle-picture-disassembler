# Idle Picture Disassembler — Design Document

> Version 1.0 | Last updated: 2026-04-09

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Core Concepts & Vocabulary](#3-core-concepts--vocabulary)
4. [Game Loop](#4-game-loop)
5. [Screen Layout](#5-screen-layout)
6. [Image Loading (Lorem Picsum)](#6-image-loading-lorem-picsum)
7. [Pixel Disassembly Pipeline](#7-pixel-disassembly-pipeline)
8. [Color Experience System](#8-color-experience-system)
9. [Color Wheel Visualization](#9-color-wheel-visualization)
10. [Persistence](#10-persistence)
11. [Visual Style & Theme](#11-visual-style--theme)
12. [Animation Spec](#12-animation-spec)
13. [Component Architecture](#13-component-architecture)
14. [State Management](#14-state-management)
15. [Data Structures](#15-data-structures)
16. [Testing Strategy](#16-testing-strategy)
17. [Project Structure](#17-project-structure)
18. [Roadmap & Future Features](#18-roadmap--future-features)

---

## 1. Project Overview

**Idle Picture Disassembler** is a browser-based idle game built as a static web app. The player watches (and eventually upgrades) an automated machine that loads random images and destroys them one pixel at a time — analyzing each pixel's RGBA color as it goes. Over time, the machine gains experience with colors it has seen before, making future analysis of those colors faster. A central color wheel fills up as new unique colors are discovered across all images ever processed.

The game has no lose state. It is contemplative, visually satisfying, and incrementally rewarding.

---

## 2. Tech Stack

| Concern      | Technology                                     |
| ------------ | ---------------------------------------------- |
| Language     | TypeScript                                     |
| Renderer     | PixiJS v8                                      |
| Build Tool   | Vite                                           |
| Test Runner  | Vitest                                         |
| Styling      | CSS Modules                                    |
| Formatter    | oxfmt (Oxc Formatter)                          |
| Linter       | oxlint                                         |
| Image Source | Lorem Picsum (`https://picsum.photos/{w}/{h}`) |
| Persistence  | `localStorage`                                 |
| Deployment   | Static hosting (no backend)                    |

---

## 3. Core Concepts & Vocabulary

| Term                 | Definition                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| **Image**            | A random photo fetched from Lorem Picsum and rendered on the canvas                             |
| **Pixel**            | A single RGBA sample taken from the image canvas at a specific coordinate                       |
| **Disassembly**      | The act of removing a pixel from the image, animating it to the analysis bay, and destroying it |
| **Analysis**         | The timed process of determining a pixel's RGBA value                                           |
| **Analysis Bay**     | The bottom-center UI zone where the enlarged pixel sits while being analysed                    |
| **Color Experience** | The per-RGBA-color counter that drives diminishing-returns speed bonuses                        |
| **Color Wheel**      | The HSB-based circular visualization that fills up as unique colors are discovered              |
| **Mastered Color**   | A color whose analysis time has been reduced to the minimum floor via experience                |

---

## 4. Game Loop

```
START
  │
  ▼
Load random image (Picsum) ──► Render image top-center of canvas
  │
  ▼
Pick next pixel (bottom-left of remaining pixels)
  │
  ▼
Animate pixel: image → analysis bay
  │
  ▼
Run timed analysis
  (duration = f(colorExperience))
  │
  ▼
Increment colorExperience[rgba]
  │
  ├─ First time seen? → insert into Color Wheel, update "Found" counter
  │
  ▼
Play destroy animation (fade-out)
  │
  ▼
More pixels remaining?
  ├── YES → pick next pixel
  └── NO  → load new random image ──► repeat
```

---

## 5. Screen Layout

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│          [ IMAGE — top-center, full width ]             │
│                                                         │
├─────────────────────────────────┬───────────────────────┤
│                                 │                       │
│   [ ANALYSIS BAY — bottom-     │  [ COLOR WHEEL +      │
│     center, main area ]        │    PROGRESS — right   │
│                                 │    panel ]            │
└─────────────────────────────────┴───────────────────────┘
```

### Regions

| Region                                 | Description                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Image Panel** (top, center)          | Displays the current image. Pixels are visually "punched out" as they are removed. Occupies ~60% of vertical height.                                   |
| **Analysis Bay** (bottom, center-left) | Shows the current pixel enlarged to a large square (~100–150px). Displays RGBA values being "calculated" character-by-character as analysis completes. |
| **Color Wheel Panel** (bottom, right)  | Shows the HSB color wheel and the "Found: X% (Y of Z)" progress indicator.                                                                             |

---

## 6. Image Loading (Lorem Picsum)

### Size Tiers

Images are chosen randomly from three size tiers per session:

| Tier   | Width | Height | Approx. Pixel Count |
| ------ | ----- | ------ | ------------------- |
| Small  | 80    | 60     | ~4,800              |
| Medium | 320   | 240    | ~76,800             |
| Large  | 640   | 480    | ~307,200            |

Tier is chosen randomly (equal probability) at the start of each image cycle.

### Fetch Strategy

```
URL: https://picsum.photos/{width}/{height}?random={seed}
```

- Append a random integer seed to bust Picsum's cache and guarantee variety.
- The image is drawn onto an **off-screen `<canvas>`** using a `CanvasRenderingContext2D` to allow pixel-level `getImageData()` access.
- Because Picsum images are cross-origin, the `<img>` element must be fetched with `crossOrigin = "anonymous"` and Picsum must return appropriate CORS headers (it does).
- Once drawn to the off-screen canvas, pixel data is read into a `Uint8ClampedArray`.

---

## 7. Pixel Disassembly Pipeline

### Selection Order

Pixels are removed **left-to-right, bottom-to-top**. The "current pixel" is always the bottom-left-most remaining pixel. Specifically:

- Start at row `height - 1`, column `0`.
- Advance left-to-right along a row; when the row is exhausted, move up one row.
- This creates a sweep-up-from-bottom visual effect.

### Animation Sequence (per pixel)

All animations run via PixiJS `Ticker` / tween helper.

| Step           | Description                                                                                                                                                                    | Duration                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| **1. Extract** | A colored square sprite is spawned at the pixel's position in the image. The image pixel is made transparent (punched out).                                                    | ~100 ms                     |
| **2. Travel**  | The sprite moves from the image to the analysis bay (bottom-center) and simultaneously scales up from 1px to the large analysis square size (~120px).                          | ~300 ms                     |
| **3. Analyze** | The sprite sits in the bay. A scan-line or shimmer effect plays over it. RGBA digits reveal character-by-character. Timer ticks down at a rate determined by color experience. | `analysisDuration(rgba)` ms |
| **4. Destroy** | The sprite fades out (alpha 1 → 0) over ~400 ms, then is removed from the stage.                                                                                               | ~400 ms                     |

### Analysis Duration Formula

```
baseDuration = 500 ms
floorDuration = 50 ms   (10× faster cap)

experience = colorExperience[rgba] ?? 0

analysisDuration = max(
  floorDuration,
  baseDuration * (1 / (1 + k * ln(experience + 1)))
)
```

Where `k` is a tuning constant (suggested starting value: `k = 0.35`) that controls how quickly the curve reaches the floor. This gives diminishing returns: early encounters shave off the most time; later ones provide smaller gains.

---

## 8. Color Experience System

### Storage

`colorExperience` is a `Map<string, number>` keyed by a normalized RGBA string `"r,g,b,a"`.

### Incrementing

Every time a pixel finishes analysis, `colorExperience[rgba]++`.

### Speed Effect

See the formula in §7. Experience never decreases. The floor is hard-capped at `50 ms`.

### First-Seen Detection

If `colorExperience[rgba]` was `0` (or absent) before this increment, the color is "newly discovered" and must be inserted into the Color Wheel.

---

## 9. Color Wheel Visualization

### Visual Design

- A circular disc rendered in PixiJS using a shader or pre-computed texture.
- Organized as an **HSB wheel**: hue varies around the circumference (0°–360°), **saturation** varies from center (0) to edge (1), and **brightness** is represented by the inner rings being darker.
- The wheel **starts completely black**.
- When a unique color is discovered, the corresponding cell on the wheel "lights up" to that color with a brief pulse/glow animation (PixiJS `GlowFilter` flash).

### Discretization

The full 24-bit RGB space (~16.7 M colors) is too large to represent 1:1. The wheel is discretized:

- **Hue**: 360 segments (1° each).
- **Saturation**: 10 rings.
- **Brightness**: Encoded as the luminance of the lit cell (exact value).

Each discovered color maps to its nearest `(hue °, saturation ring)` cell. Multiple source colors may map to the same cell; the cell is considered "found" as soon as any mapping color is discovered.

### Progress Counter

Displayed below (or beside) the wheel:

```
Found: 12.4%  (2,480 of 20,000 cells)
```

- Total cells = 360 hue × 10 saturation rings = **3,600 discrete cells**.
- Percentage = discovered cells / 3,600.
- Raw counts shown in parentheses.

---

## 10. Persistence

All persistent state is serialized to `localStorage` under the key `idle-picture-disassembler`.

### Persisted State Shape

```ts
interface PersistedState {
  version: number; // schema version for migrations
  colorExperience: Record<string, number>; // "r,g,b,a" -> encounter count
  discoveredCells: number[]; // flat indices of lit wheel cells
}
```

### Save Strategy

- **Auto-save**: debounced 2 s after any state mutation.
- **On unload**: save synchronously on `window.beforeunload`.

### Reset

A small "Reset Progress" button (hidden in a settings panel or corner menu) clears `localStorage` and reloads the page.

---

## 11. Visual Style & Theme

**Dark lab / sci-fi aesthetic.**

| Element             | Style                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| Background          | Near-black `#0a0a0f`                                                                                   |
| Accent color        | Cyan/teal glow `#00e5ff`                                                                               |
| Secondary accent    | Magenta `#ff00c8` for highlights                                                                       |
| Panel borders       | Subtle `1px` glow lines using CSS `box-shadow` or PixiJS `Graphics`                                    |
| Fonts               | Monospace (e.g., `JetBrains Mono` or system `monospace`) for RGBA readout; clean sans-serif for labels |
| Pixel sprite in bay | Solid color square with a thin white `1px` border and outer glow matching the pixel color              |
| Image display       | Rendered on the PixiJS stage; disassembled pixels leave dark transparent holes                         |
| Color Wheel         | Rendered on a dark circular background; undiscovered cells are very dark grey `#111`                   |

---

## 12. Animation Spec

### Pixel Travel (Step 2)

- Use a cubic ease-in-out curve.
- Simultaneously interpolate: position (image coords → bay center), scale (1px → 120px).
- Total duration: 300 ms.

### Analysis Shimmer (Step 3)

- A horizontal scan-line (semi-transparent white stripe) sweeps top-to-bottom over the enlarged pixel square, looping for the duration of analysis.
- RGBA label digits reveal left-to-right at 25%, 50%, 75%, and 100% of `analysisDuration`.

### Destroy Fade (Step 4)

- Alpha fades from 1 → 0 over 400 ms with ease-out.
- Optional: a brief scatter of 4–6 tiny particle squares (same color, 3–5 px) that drift outward and also fade — can be toggled via a `FX_PARTICLES` feature flag.

### Color Wheel Pulse

- On cell discovery: cell brightness flashes to 200% for 150 ms then settles to 100%.
- Implemented via PixiJS `ColorMatrixFilter` brightness tween.

### Image Punch-Out

- When a pixel is extracted, its position in the PixiJS image sprite is made transparent.
- Implementation: maintain the image as a `RenderTexture`; each frame before extraction, draw a 1×1 transparent rectangle at the pixel position using `Graphics`.

---

## 13. Component Architecture

```
App (PixiJS Application root)
├── ImagePanel
│   ├── ImageSprite          — renders current Picsum image as RenderTexture
│   └── PixelExtractEffect   — spawns travelling pixel sprite
├── AnalysisBay
│   ├── PixelSquare          — enlarged colored square
│   ├── ScanLineEffect       — shimmer animation
│   ├── RGBAReadout          — monospace label, digit-by-digit reveal
│   └── DestroyEffect        — fade + optional particles
├── ColorWheelPanel
│   ├── ColorWheelRenderer   — HSB disc with 3,600 cells
│   ├── DiscoveryPulse       — glow flash on new cell
│   └── ProgressLabel        — "Found: X% (Y of Z)"
└── HUD (CSS overlay, not PixiJS)
    ├── ImageCounter         — "Image #42"
    ├── PixelCounter         — "Pixels remaining: 1,234"
    └── SettingsMenu         — Reset Progress button
```

CSS Modules are used exclusively for the HUD overlay. All game visuals are rendered in PixiJS.

---

## 14. State Management

No external state library. State lives in plain TypeScript objects/classes with explicit update functions.

```
GameState (singleton)
├── currentImage: ImageData | null
├── pixelQueue: PixelCoord[]        — remaining pixels in order
├── activePixel: ActivePixel | null — pixel currently in the bay
├── colorExperience: Map<string, number>
├── discoveredCells: Set<number>
└── totalCells: 3600
```

`GameState` is the single source of truth. UI components read from it and are updated via event callbacks or a simple pub/sub bus (`EventEmitter`).

---

## 15. Data Structures

### PixelCoord

```ts
interface PixelCoord {
  x: number;
  y: number;
}
```

### ActivePixel

```ts
interface ActivePixel {
  coord: PixelCoord;
  rgba: [number, number, number, number];
  analysisDuration: number; // ms
  elapsedAnalysis: number; // ms
}
```

### ColorKey

`"r,g,b,a"` — a comma-joined string of the four 0–255 RGBA values.

### WheelCell Index

```ts
// Map RGBA → HSB → (hueIndex, satIndex)
function rgbaToWheelCellIndex(r, g, b, a): number {
  const [h, s, v] = rgbToHsv(r, g, b);
  const hueIdx = Math.floor(h * 360) % 360; // 0–359
  const satIdx = Math.min(9, Math.floor(s * 10)); // 0–9
  return hueIdx * 10 + satIdx; // 0–3599
}
```

---

## 16. Testing Strategy

### Unit Tests (Vitest)

- `analysisDuration(experience)` formula — verify base case, floor cap, diminishing returns shape.
- `rgbaToWheelCellIndex()` — boundary values (pure black, pure white, fully saturated hues).
- `colorKey(r,g,b,a)` — string format.
- `PersistedState` serialization / deserialization and version migration.
- Pixel queue ordering — verify bottom-left-first sequence.

### Integration Tests (Vitest + jsdom)

- Save/load cycle: mutate state, save to mock localStorage, reload, verify restored state.
- `colorExperience` increment pipeline.

### Manual / Visual QA

- Pixel travel animation feels smooth at 60 fps.
- Color wheel populates correctly for known colors.
- Progress label updates correctly.

### Test File Location

```
src/
  __tests__/
    analysisDuration.test.ts
    colorWheel.test.ts
    persistence.test.ts
    pixelQueue.test.ts
```

---

## 17. Project Structure

```
idle-picture-disassembler/
├── design/
│   └── DESIGN_DOCUMENT.md
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── src/
│   ├── main.tsx                  — app entry point
│   ├── App.tsx                   — root component, mounts PixiJS app
│   ├── index.css                 — global resets
│   ├── vite-env.d.ts
│   ├── game/
│   │   ├── GameState.ts          — singleton state
│   │   ├── GameLoop.ts           — main ticker logic
│   │   ├── constants.ts          — BASE_DURATION, FLOOR_DURATION, K_CURVE, etc.
│   │   ├── analysisDuration.ts   — formula fn
│   │   ├── pixelQueue.ts         — queue builder
│   │   └── colorKey.ts           — rgba → string key
│   ├── image/
│   │   ├── PicsumLoader.ts       — fetch + draw to offscreen canvas
│   │   └── PixelExtractor.ts     — reads ImageData, punches out pixels
│   ├── pixi/
│   │   ├── ImagePanel.ts
│   │   ├── AnalysisBay.ts
│   │   ├── ScanLineEffect.ts
│   │   ├── RGBAReadout.ts
│   │   ├── DestroyEffect.ts
│   │   ├── ColorWheelRenderer.ts
│   │   └── DiscoveryPulse.ts
│   ├── hud/
│   │   ├── HUD.tsx               — React overlay for counters + settings
│   │   ├── HUD.module.css
│   │   └── SettingsMenu.tsx
│   ├── persistence/
│   │   ├── Storage.ts            — save/load to localStorage
│   │   └── migrations.ts         — schema version upgrades
│   ├── wheel/
│   │   ├── rgbaToHsv.ts
│   │   └── rgbaToWheelCellIndex.ts
│   └── __tests__/
│       ├── analysisDuration.test.ts
│       ├── colorWheel.test.ts
│       ├── persistence.test.ts
│       └── pixelQueue.test.ts
```

---

## 18. Roadmap & Future Features

### v1.0 (MVP — current scope)

- [x] Random image loading from Lorem Picsum
- [x] Bottom-left-first pixel disassembly
- [x] Analysis bay with timed RGBA reveal
- [x] Diminishing-returns color experience system
- [x] HSB color wheel filling with discovered colors
- [x] Found-colors progress label
- [x] localStorage persistence
- [x] Dark sci-fi theme
- [x] Fade destroy animation

### v1.1

- [ ] Particle scatter FX on destroy (`FX_PARTICLES` flag)
- [ ] Image info tooltip (Picsum photo author/ID)
- [ ] Sound design (soft ambient hum, tick on pixel extract, chime on new color)

### v2.0 — Upgrades Shop

- [ ] In-game currency earned per pixel analyzed (scaled by rarity / experience)
- [ ] Upgrades purchasable:
  - **Faster Extractor** — reduce travel animation duration
  - **Multi-Bay** — unlock parallel analysis slots (2, then 3, etc.)
  - **Color Scanner** — displays known experience level in bay before analysis starts
  - **Pixel Magnet** — pixels travel to bay faster based on distance
- [ ] Persistent currency and upgrade state in localStorage

### v3.0+ (Backlog)

- [ ] Image category filter (nature, architecture, people, etc. via Picsum tags)
- [ ] Shareable color wheel snapshot (PNG export)
- [ ] Statistics panel (total pixels analyzed, rarest color found, fastest analysis)
- [ ] Accessibility: reduced-motion mode (skip animations, instant analysis)
