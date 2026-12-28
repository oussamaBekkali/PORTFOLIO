# Credits and material notes

## Picture and design

- Original motion design, backgrounds, system overlays, compositing, masks, and edit timing: `create_film.py`.
- Dalbi: unchanged frames from the user-supplied `assets/dalbi-master-sheet.png`; timing and frame locations are from the supplied `assets/dalbi-spritesheet.json`. Nearest-neighbor integer scaling only.
- Portfolio interface: genuine full-page screenshot copied unchanged from `.impeccable/review/1440x900-full.png` into `assets/portfolio-desktop-capture.png`. Scene 05 is explicitly labeled as the portfolio itself because the inspected portfolio supplied no separate project samples.
- Display, interface, and monospaced fonts: unchanged WOFF2 copies of the original portfolio's self-hosted Oxanium, Chakra Petch, and Noto Sans Mono files in `assets/`.

The portfolio supplied no separate font license files in the inspected assets. The copied font binaries are included unchanged for this editable project; verify and preserve the original font-provider license notices before redistributing this package beyond the portfolio owner.

## Audio

- Original 48 kHz stereo score and all cues: synthesized by `make_audio()` in `create_film.py` from mathematical oscillators. There are no sampled instruments, stock tracks, sound effects, or speech recordings.
- AAC track: encoded from the included `output/original-score-and-effects.wav`.
- No anime, manhwa, or other franchise soundtrack is used.

## External sources and limitations

No third-party stock image, generated image/video, music recording, sound effect, or voice is used. There is no separate music license or attribution to claim. Dalbi and site assets are portfolio-provided; the film package does not transfer rights to those assets.
