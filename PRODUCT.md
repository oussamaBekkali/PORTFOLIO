# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static HTML/CSS/vanilla JS with no build step — the workspace is empty (no existing framework, package manifest, or portfolio source), and a dependency-free site is immediately runnable and hostable anywhere.

## Users

*Inferred from explicit brief:* visitors to Oussama Bekkali's developer portfolio — recruiters, technical leads, collaborators, and peers scanning what he builds with and what he is learning.

## Product Purpose

*Inferred from explicit brief:* present Oussama Bekkali's technical skills as an immersive, RPG-style "character status" experience instead of conventional skill cards, so visitors understand his stack and current learning trajectory at a glance.

## Positioning

*Inferred from explicit brief:* a single, system-window-driven portfolio surface modeled on the holographic interfaces of *Omniscient Reader's Viewpoint*, where skills are framed as character attributes and system messages rather than badges or proficiency charts.

## Operating Context

*Inferred from explicit brief:* viewed in desktop, laptop, tablet, and mobile browsers; must respect reduced-motion preferences and remain readable without horizontal overflow.

## Capabilities and Constraints

- Character identity (explicit brief): Name `Oussama Bekkali`, Class `FULL STACK DEVELOPER`, Specialization `WEB & MOBILE DEVELOPMENT`, Current Objective `BUILDING DIGITAL EXPERIENCES`, Status `ACTIVE`.
- Skill categories and items (explicit brief): Frontend (HTML5, CSS3, JavaScript, Tailwind CSS); Backend (PHP, Laravel, WordPress); Database (MySQL); Development Tools (AI Prompt Engineering, AI Agents, Git, GitHub, VS Code); Skills in Progress (TypeScript, Advanced Laravel, Mobile Application Development).
- Decorative system messages (explicit brief): `[ SYSTEM INITIALIZED ]`, `DEVELOPER PROFILE DETECTED`, `[ CHARACTER INFORMATION LOADED ]`, `NEW SKILLS ARE BEING ACQUIRED...`, `[ SYSTEM ] SKILL DATABASE LOADED`, `[ SYSTEM ] NEW KNOWLEDGE DETECTED`, `[ SYSTEM ] DEVELOPMENT MODE ACTIVE`, plus finale framing `[ SYSTEM MESSAGE ]`, `CHARACTER DETECTED`, `CLASS: FULL STACK DEVELOPER`.
- *Hard constraint:* do not invent proficiency levels, years of experience, percentages, or achievements; do not use manhwa characters or copyrighted illustrations.
- *Open decision (resolved):* optional numeric attribute bars are omitted in favor of non-numeric `[ EQUIPPED ]` / `[ ACQUIRING ]` status tags and decorative signal dashes; hovering, focusing, or tapping a skill row reveals a short factual description and brightens its parent panel's cyan glow. Click pins a description open; `Escape` dismisses it.
- *Runtime constraint:* dependency-free classic scripts (`window.Portfolio`) so the page works both from a web server (`http://`) and opened directly from disk (`file://`). Pre-rendered static fallback markup inside `index.html` keeps all 16 skills, descriptions, and links visible when JavaScript is disabled; `scripts/sync-static-html.mjs` regenerates that fallback.
- *Unavailable in this environment:* `ui-ux-pro-max` skill is not installed; the installed `web-design-guidelines` and `impeccable` skills supply the UI/UX principles. The two supplied reference screenshots never persisted into this environment (and the active model cannot ingest image input), so design fidelity follows the brief's detailed written description of the holographic system windows pending visual review against the screenshots.

## Brand Commitments

*From explicit brief:* electric blue, cyan, deep navy/almost black, white, soft blue; angular chamfered holographic windows with layered glowing borders and bold white system typography; ORV system-window visual language, original CSS/SVG implementation.

## Evidence on Hand

No portfolio source files exist in `/home/enderman/Documents/porto` at session start. External profile facts corroborated in `/home/enderman/Projects/oussamaBekkali/README.md` and `SETUP.md`: GitHub `@oussamaBekkali`, LinkedIn `https://www.linkedin.com/in/oussama-bekkali-427254416`.

## Product Principles

- Never fabricate competence metrics or claims.
- Treat interface chrome as system fiction, clearly decorative, not achievement data.
- Prioritize legibility and contrast over decorative glow.
- Make every interactive control work with keyboard, pointer, and touch.

## Accessibility & Inclusion

*Inferred from explicit brief:* readable contrast on dark blue surfaces, semantic markup, visible focus states, touch-friendly targets, full `prefers-reduced-motion` support, and a footer motion pause/resume toggle (`#motion-toggle`).
