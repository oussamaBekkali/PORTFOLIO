---
name: Oussama Bekkali // Character Status
description: Holographic RPG system-window portfolio interface inspired by Omniscient Reader's Viewpoint.
colors:
  void: "#020814"
  navy-deep: "#04122b"
  navy-panel: "#061e47"
  electric-blue: "#0d55c4"
  blue-bright: "#2ba8ff"
  cyan: "#46e0ff"
  cyan-bright: "#b2f6ff"
  white: "#f2fbff"
  soft-blue: "#b6d9f5"
  muted-blue: "#9ac6ea"
typography:
  display:
    fontFamily: "Oxanium, Montserrat, sans-serif"
    fontSize: "3.2rem"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Oxanium, Montserrat, sans-serif"
    fontSize: "1.24rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.07em"
  body:
    fontFamily: "Chakra Petch, Noto Sans, sans-serif"
    fontSize: "0.96rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "Noto Sans Mono, Liberation Mono, monospace"
    fontSize: "0.7rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.06em"
spacing:
  sm: "8px"
  md: "16px"
  lg: "22px"
  xl: "34px"
components:
  system-button:
    backgroundColor: "#0d55c4"
    textColor: "#f2fbff"
    padding: "12px 24px"
  skill-trigger:
    backgroundColor: "#061e47"
    textColor: "#f2fbff"
    padding: "10px 14px"
---

## Overview

Single-surface portfolio presenting Oussama Bekkali's skills as an RPG character status window, drawn in CSS, HTML, and authored SVG: electric-blue glass, nested chamfered cyan outlines, window controls, HUD marks, boot logs, and system notifications. Original art only.

## Colors

Void `#020814`, electric blue, cyan outlines; white `#f2fbff` text, soft/muted blue (`#b6d9f5`, `#9ac6ea`) labels ≥4.8:1. Glow on borders and titles only.

## Typography

Self-hosted Oxanium (titles), Chakra Petch (body/skills), Noto Sans Mono (labels). Text ≥11px.

## Layout

1120px centered stage; archive 7/5, 4/8, 12 desktop, pairs tablet, stack mobile. Notes dock at hero corners >1180px, inline below hero on phones so the CTA stays above the fold. Overflow-free at 280–1920px.

## Elevation & Depth

Two-part `drop-shadow` (cyan glow + dark lift); `.is-skill-active` brightens active panels. WAAPI blur/bloom/translate entrance over `opacity: 1` base CSS. No rounded cards.

## Shapes

45° chamfers (26/18/10px, compact 16/14/8px); stacked clipped outlines; no panel `border-radius`.

## Components

- **Window** (`components/system.js` `createHoloWindow`): borders, scanline, title bar, controls.
- **Character** (`createCharacterWindow`): name, `CLASS:`, SVG seal, stats, `[ OPEN STATUS WINDOW ]` (`<a href="#attributes">` without JS).
- **Skill** (`createSkillItem`): icon, `[ EQUIPPED ]`/`[ ACQUIRING ]`, detail on hover/focus/tap (`Escape` closes).
- **Messages** (`createBootLog`, `createNotification`): `aria-hidden`; `#system-announcer` speaks actions.
- **Motion toggle** (`#motion-toggle`): `aria-pressed` pause of `.motion-enabled`; honors `prefers-reduced-motion`.

## Do's and Don'ts

- Do limit claims to supplied data and skills; pips are decoration, never proficiency metrics.
- Do preserve reduced motion, focus rings, and touch targets.
- Do not add badges, circular percentage charts, or rounded card grids.
- Do not trade text contrast for glow or hide content without JS.
