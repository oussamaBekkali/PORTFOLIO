#!/usr/bin/env python3
"""Decode the final MP4 and build a review contact sheet from its picture."""

from __future__ import annotations

import argparse
import math
import subprocess
from tempfile import TemporaryDirectory
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
DEFAULT_MOVIE = ROOT / "output" / "the-developer-system-oussama-bekkali.mp4"
DEFAULT_SHEET = ROOT / "output" / "contact-sheet-decoded.png"
SAMPLE_SECONDS = (3, 5, 8, 12, 14, 17, 20, 26, 29, 34, 38, 41)


def decode_review_frames(movie: Path, work: Path) -> list[Path]:
    pattern = work / "review-decoded-%02d.png"
    expected = [work / f"review-decoded-{second:02d}.png" for second in range(42)]
    pipeline = [
        "gst-launch-1.0", "-e", "-q",
        "filesrc", f"location={movie}", "!", "qtdemux", "name=d",
        "d.video_0", "!", "h264parse", "!", "openh264dec", "!",
        "videorate", "drop-only=true", "!", "videoconvert", "!",
        "video/x-raw,format=RGB,framerate=1/1", "!",
        "pngenc", "!", "multifilesink", f"location={pattern}",
        "sync=false", "async=false",
        "d.audio_0", "!", "aacparse", "!", "avdec_aac", "!",
        "fakesink", "sync=false", "async=false",
    ]
    result = subprocess.run(pipeline, capture_output=True, text=True, timeout=300)
    if result.returncode:
        raise RuntimeError(f"GStreamer decode failed:\n{result.stderr}")
    missing = [path.name for path in expected if not path.is_file()]
    if missing:
        raise RuntimeError(f"Expected 42 one-second decoded frames; missing {missing[:5]}")
    return expected


def build_sheet(frames: list[Path], destination: Path) -> None:
    thumb_w, thumb_h = 640, 360
    columns = 3
    rows = math.ceil(len(SAMPLE_SECONDS) / columns)
    label_h = 34
    sheet = Image.new("RGB", (columns * thumb_w, rows * (thumb_h + label_h)), (2, 8, 20))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(str(ROOT / "assets" / "noto-sans-mono-latin.woff2"), 16)

    for index, seconds in enumerate(SAMPLE_SECONDS):
        frame = Image.open(frames[seconds]).convert("RGB")
        frame = frame.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        x = (index % columns) * thumb_w
        y = (index // columns) * (thumb_h + label_h)
        sheet.paste(frame, (x, y))
        draw.text(
            (x + 12, y + thumb_h + 7),
            f"{seconds:02d}s // frame {seconds * 60:04d}",
            font=font,
            fill=(178, 246, 255),
        )

    destination.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(destination, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--movie", type=Path, default=DEFAULT_MOVIE)
    parser.add_argument("--sheet", type=Path, default=DEFAULT_SHEET)
    args = parser.parse_args()
    if not args.movie.is_file():
        raise FileNotFoundError(args.movie)
    with TemporaryDirectory(prefix="cinematic-film-review-") as temporary_directory:
        frames = decode_review_frames(args.movie.resolve(), Path(temporary_directory))
        build_sheet(frames, args.sheet.resolve())
    print(f"Decoded {len(frames)} one-second frames and wrote {args.sheet.resolve()}")


if __name__ == "__main__":
    main()
