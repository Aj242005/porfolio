# DESIGN.md — "Mission Control Terminal"

> The visual world is pinned by the owner's brief: cinematic, minimal,
> NASA-mission-control crossed with a sci-fi boot sequence. This file records
> the durable rules that world commits to.

## THESIS

The whole site is one diegetic CRT terminal aboard a lunar relay. Nothing is
"UI describing a mission" — everything IS the mission's console. The category
default this refuses: portfolio-as-dashboard with cards, gradients, and a hero
headline.

## OWN-WORLD (recognizable with all content removed)

- **Ground:** near-black with a green cast `#030604`; large fields of pure
  black during cinematic beats.
- **Primary ink:** phosphor green `#39ff6a`; dimmed variant `#7ddb96`;
  faintest readable `#8fa89a` on black. Amber `#ffb454` = caution;
  red `#ff3b3b` = alert/unvisited; cyan `#7defff` used only as thin 1px HUD
  lines and focus rings.
- **Type:** one face — JetBrains Mono (next/font). Hierarchy comes from size,
  weight, letter-spacing, and opacity steps, never a second family. Uppercase
  + tracked for system labels; sentence case for prose.
- **Surfaces:** no cards-with-shadows. Panels are 1px green-alpha borders
  (`rgba(57,255,106,.35)`) over translucent black (`rgba(2,10,4,.85)`),
  square corners or 2px. Corner brackets `[ ]` mark interactive elements.
- **Texture:** CRT scanlines overlay (repeating-linear-gradient, ~3px pitch,
  very low alpha), subtle vignette, occasional glitch (clip-path slice +
  chromatic offset) only at scene transitions. No glass/blur decoration.
- **Motion:** typewriter reveals at ~18–28ms/char; status tags land with a
  soft blink; scene cuts use white flash ≤120ms + GSAP scale burst. One
  authored moment per scene, exponential ease-out.
- **Glow:** text-shadow bloom on phosphor text is native to the world
  (CRT phosphor), kept subtle (`0 0 8px` at low alpha), never on body prose.

## Component language

- Buttons: `[ LABEL ]` bracket terminals; hover = fill green @ 12% + glow;
  active = inverted (green bg, black text).
- Secondary/self-aware options are smaller and dimmer but always findable.
- Status tags right-aligned `[ OK ]` / `[ FAIL ]`.
- HUD chrome (minimap, corner links, tilt prompt): fixed overlays at low
  visual weight, monospace 11–12px labels.

## Motion & accessibility floor

- `prefers-reduced-motion`: entire intro bypassed → `/resume`.
- All interactive elements keyboard-reachable; focus ring = 1px cyan.
- Contrast ≥ 4.5:1 for body text (dim green on black passes).

## 3D scenes

- Space: black, drei `<Stars>`, fog for depth on the moon surface.
- Moon surface: displaced plane tiled with moon baseColor/normal textures,
  hemisphere + directional key light, faint cyan rim from earthrise side.
- Markers: emissive primitives only (beacon post + ground ring + pulsing
  light), red→green lerp on dock. Labels/cards are real DOM via `<Html>`.
- Flag finale: shader-waved plane, rim-lit hero location.
