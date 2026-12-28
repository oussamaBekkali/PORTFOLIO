# THE DEVELOPER SYSTEM — OUSSAMA BEKKALI

Self-contained 42-second cinematic portfolio film. The renderer and copied production inputs live here, separate from the portfolio's HTML/CSS/JavaScript application.

## Deliverables

- `output/the-developer-system-oussama-bekkali.mp4` — final 1920 × 1080, 60 fps H.264/AAC film.
- `output/original-score-and-effects.wav` — editable 48 kHz stereo original synth score and sound cues.
- `output/contact-sheet-decoded.png` — 12 representative frames extracted from the final MP4.
- `output/contact-sheet.png` — renderer-generated frame proof across all scenes.
- `output/render-manifest.json` — scene timings and export settings.
- `create_film.py` — Pillow/GStreamer renderer and original audio synthesizer.
- `review_export.py` — decodes both MP4 tracks and rebuilds the final-export contact sheet.
- `assets/` — genuine portfolio screenshot, Dalbi master sprite sheet and metadata, and the original portfolio's bundled font assets.
- `preproduction.md`, `creative-brief.md`, `script.md`, `storyboard.md`, `beat-sheet.md`, `visual-direction.md` — treatment and directing documents.
- `credits.md` — asset, music, and sound credits and limitations.
- `output/quality-control.md` — export and visual-review record, including unavailable measurements.

## Rebuild

From the repository root, with Python 3 and Pillow plus GStreamer (OpenH264, AAC/libav, MP4 muxer plugins) installed:

```sh
python3 cinematic-film/create_film.py
python3 cinematic-film/review_export.py
```

The renderer writes its MP4, WAV, and source contact sheet into `cinematic-film/output/`. The review step decodes the rendered MP4 and recreates the decoded contact sheet. To rebuild only the storyboard proof:

```sh
python3 cinematic-film/create_film.py --proof-only
```

The original portfolio source is not used as a build target. The screenshot and sprites in `assets/` are local copies of the genuine supplied project media.

## Source truth

No separate portfolio projects or project screenshots were present in the inspected site content. Scene 05 therefore presents the real Character Status portfolio as the sole verified work sample; it does not invent a project portfolio. The final card uses the actual GitHub and LinkedIn links found in the site.

## Review

The decoded contact sheet is generated from the final MP4 at representative points across the complete 42-second timeline. The final QC record is in `output/quality-control.md`; any encoder or audio-analysis limitations are called out there rather than inferred.
