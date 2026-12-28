# Oussama Bekkali // Character Status

A portfolio Skills interface inspired by the holographic RPG system windows of *Omniscient Reader's Viewpoint*. Built with plain HTML, CSS, SVG, and vanilla JavaScript — zero npm dependencies and no build step.

## Run it

- **Open directly:** open `index.html` in any modern browser (`file://` works because scripts are classic scripts, not ES modules).
- **Serve locally:**
  ```sh
  python3 -m http.server 4173
  # then open http://127.0.0.1:4173/index.html
  ```

JavaScript-enabled browsers get the full interactive version. With JavaScript disabled (or before scripts execute), `index.html` ships pre-rendered fallback markup showing all five panels, all 16 skills with their descriptions, and working links.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Semantic page shell, pre-rendered static fallback, classic `<script>` tags |
| `data/portfolio.js` | Character data, 5 attribute groups (16 skills), boot messages, notifications, external links |
| `components/icons.js` | Authored SVG skill icon, identity-seal, and window-control builders |
| `components/system.js` | Reusable window, character, skill, boot-log, and notification DOM builders |
| `app.js` | Mounting, materialization, hover/focus/tap skill details, Escape handling, status button |
| `styles/tokens.css` | Self-hosted `@font-face` rules and design tokens |
| `styles/system.css` | Holographic surfaces, chamfered layered borders, motion, and responsive rules |
| `assets/fonts/` | Self-hosted Oxanium, Chakra Petch, and Noto Sans Mono `.woff2` files |

## Editing content

Edit `data/portfolio.js` and run:

```sh
node scripts/sync-static-html.mjs
```

That script renders the page in headless Chromium/Brave (override binary with `BROWSER_BIN=/path/to/browser`) and refreshes the pre-rendered non-JS fallback inside `index.html` so it never drifts from the data file.

## Accessibility & motion

- All skill rows are keyboard-focusable buttons with `aria-expanded` / `aria-controls`; tap/click pins a detail, `Escape` dismisses it.
- Real interactions are announced through a polite `aria-live` status region; decorative system messages and floating notes are `aria-hidden="true"`.
- `prefers-reduced-motion: reduce` disables reveal, scan, drift, pulse, and flicker animations and shows content immediately.
- A footer `[ SYSTEM MOTION: ON ]` button lets any visitor pause or resume decorative animations on demand (WCAG 2.2.2 pause/stop/hide for loops longer than 5 seconds).
- Base CSS keeps all content at `opacity: 1` at rest; entrance materialization runs through the Web Animations API (blur/brightness bloom + rise) so nothing stays hidden before first paint, on suspended timelines, or without JavaScript.

## Detector notes

`.impeccable/config.json` records one narrow detector exception: `dark-glow` is ignored for `styles/system.css` and `index.html` because the brief explicitly mandates bright cyan glowing outlines, cyan border glow, and stronger panel cyan glow on skill hover. All other `impeccable detect` checks run unmodified (only advisory-level token notes remain).
