#!/usr/bin/env python3
"""Render the 42-second Dalbi portfolio film with Pillow and GStreamer."""

from __future__ import annotations

import argparse
from functools import lru_cache
import json
import math
import random
import struct
import subprocess
import sys
import wave
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "output"
FPS = 60
DURATION = 42
FRAME_COUNT = FPS * DURATION
WIDTH = 1280
HEIGHT = 720
FINAL_WIDTH = 1920
FINAL_HEIGHT = 1080
BG = (2, 8, 20)
NAVY = (4, 18, 43)
PANEL = (6, 30, 71)
BLUE = (43, 168, 255)
CYAN = (70, 224, 255)
PALE = (178, 246, 255)
WHITE = (242, 251, 255)
SOFT = (182, 217, 245)
MUTED = (119, 162, 199)

SCENES = (0, 6, 13, 19, 27, 36, 42)
SPRITE_ROWS = {
    "idle": 0,
    "blink": 48,
    "happy": 96,
    "curious": 144,
    "mischievous": 192,
    "surprised": 240,
    "talking": 288,
    "annoyed": 336,
    "excited": 384,
    "sleeping": 432,
}
FRAME_DURATIONS = {
    "idle": (260, 260, 260, 260),
    "blink": (220, 80, 90, 120),
    "happy": (180, 180, 180, 180),
    "curious": (240, 240, 240, 240),
    "mischievous": (220, 220, 220, 220),
    "surprised": (90, 110, 180, 160),
    "talking": (130, 130, 130, 130),
    "annoyed": (240, 240, 240, 240),
    "excited": (110, 110, 110, 110),
    "sleeping": (420, 420, 420, 420),
}


@lru_cache(maxsize=32)
def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(ASSETS / path), size)


FONT_DISPLAY = load_font("oxanium-latin.woff2", 58)
FONT_DISPLAY_SMALL = load_font("oxanium-latin.woff2", 36)
FONT_UI = load_font("chakra-petch-600-latin.woff2", 24)
FONT_UI_SMALL = load_font("chakra-petch-400-latin.woff2", 19)
FONT_MONO = load_font("noto-sans-mono-latin.woff2", 17)
FONT_MONO_SMALL = load_font("noto-sans-mono-latin.woff2", 13)


def clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def smooth(value: float) -> float:
    value = clamp(value)
    return value * value * (3 - 2 * value)


def ease_out(value: float) -> float:
    value = clamp(value)
    return 1 - (1 - value) ** 3


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def alpha_color(color: tuple[int, int, int], alpha: int) -> tuple[int, int, int, int]:
    return (*color, max(0, min(255, alpha)))


def make_background() -> Image.Image:
    image = Image.new("RGB", (WIDTH, HEIGHT))
    pixels = image.load()
    for y in range(HEIGHT):
        vertical = y / HEIGHT
        for x in range(WIDTH):
            glow = max(0.0, 1 - math.sqrt(((x - 840) / 760) ** 2 + ((y - 330) / 630) ** 2))
            pixels[x, y] = (
                int(2 + 5 * glow + 1 * vertical),
                int(8 + 18 * glow + 3 * vertical),
                int(20 + 43 * glow + 6 * vertical),
            )
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for x in range(0, WIDTH, 64):
        draw.line((x, 0, x, HEIGHT), fill=(42, 133, 188, 12), width=1)
    for y in range(0, HEIGHT, 64):
        draw.line((0, y, WIDTH, y), fill=(42, 133, 188, 10), width=1)
    image = Image.alpha_composite(image.convert("RGBA"), layer)
    return image.convert("RGB")


BACKGROUND = make_background()
RNG = random.Random(20261228)
PARTICLES = [
    (RNG.randrange(30, WIDTH - 30), RNG.randrange(25, HEIGHT - 25),
     RNG.choice((1, 1, 2)), RNG.random() * math.tau, RNG.randrange(30, 170))
    for _ in range(120)
]
MASTER_SHEET = Image.open(ASSETS / "dalbi-master-sheet.png").convert("RGBA")
PORTFOLIO_CAPTURE = Image.open(ASSETS / "portfolio-desktop-capture.png").convert("RGB")


def draw_text(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int] = WHITE,
    anchor: str = "lt",
    stroke: int = 0,
) -> None:
    draw.text(
        (round(xy[0]), round(xy[1])),
        text,
        font=font,
        fill=fill,
        anchor=anchor,
        stroke_width=stroke,
        stroke_fill=(0, 5, 14),
    )


def centered_text(
    draw: ImageDraw.ImageDraw,
    center: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int] = WHITE,
) -> None:
    draw_text(draw, center, text, font, fill, anchor="mm")


def text_width(text: str, font: ImageFont.FreeTypeFont) -> float:
    return font.getlength(text)


def draw_chamfered(
    draw: ImageDraw.ImageDraw,
    box: tuple[int, int, int, int],
    fill: tuple[int, int, int, int] | tuple[int, int, int],
    outline: tuple[int, int, int] = CYAN,
    width: int = 2,
    cut: int = 18,
) -> None:
    x1, y1, x2, y2 = box
    points = [
        (x1 + cut, y1), (x2 - cut, y1), (x2, y1 + cut),
        (x2, y2 - cut), (x2 - cut, y2), (x1 + cut, y2),
        (x1, y2 - cut), (x1, y1 + cut),
    ]
    draw.polygon(points, fill=fill)
    draw.line(points + [points[0]], fill=outline, width=width, joint="curve")
    inner = [(x + (3 if x < (x1 + x2) / 2 else -3), y + (3 if y < (y1 + y2) / 2 else -3))
             for x, y in points]
    draw.line(inner + [inner[0]], fill=(40, 139, 218), width=1, joint="curve")


def draw_corner_marks(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    c = 22
    color = (94, 219, 255)
    for sx, sy, dx, dy in (
        (x, y, 1, 1), (x + w, y, -1, 1),
        (x, y + h, 1, -1), (x + w, y + h, -1, -1),
    ):
        draw.line((sx, sy + dy * c, sx, sy, sx + dx * c, sy), fill=color, width=2)


def draw_particles(image: Image.Image, time_s: float, intensity: float = 1.0) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    for index, (x, y, radius, phase, speed) in enumerate(PARTICLES):
        drift_y = (y - time_s * (4 + index % 8)) % HEIGHT
        pulse = (math.sin(time_s * (0.8 + (index % 5) * 0.12) + phase) + 1) * 0.5
        a = int((18 + 74 * pulse) * intensity)
        dx = math.sin(time_s * 0.4 + phase) * 5
        draw.ellipse(
            (x + dx - radius, drift_y - radius, x + dx + radius, drift_y + radius),
            fill=(87, 190, 255, a),
        )
        if index % 11 == 0:
            draw.line((x + dx, drift_y + 5, x + dx, drift_y + 15), fill=(65, 171, 235, a // 2), width=1)


def draw_scan(draw: ImageDraw.ImageDraw, local_t: float, duration: float, phase: float = 0.0) -> int:
    x = int(lerp(-50, WIDTH + 50, smooth(local_t / duration)))
    draw.rectangle((x - 3, 0, x + 3, HEIGHT), fill=(49, 166, 255, 24))
    draw.line((x, 0, x, HEIGHT), fill=(84, 214, 255, 190), width=2)
    draw.line((x + 5, 0, x + 5, HEIGHT), fill=(84, 214, 255, 45), width=1)
    return x


def partial(text: str, amount: float) -> str:
    count = max(0, min(len(text), int(round(len(text) * clamp(amount)))))
    return text[:count]


def draw_sprite(
    image: Image.Image,
    animation: str,
    time_in_animation: float,
    x: int,
    y: int,
    scale: int = 4,
    single_frame: int | None = None,
    aperture_radius: int | None = None,
) -> tuple[int, int, int, int]:
    durations = FRAME_DURATIONS[animation]
    total_ms = sum(durations)
    if single_frame is not None:
        frame_index = max(0, min(3, single_frame))
    elif animation in ("surprised", "blink"):
        remaining = max(0.0, time_in_animation * 1000)
        acc = 0
        frame_index = 3
        for i, duration in enumerate(durations):
            acc += duration
            if remaining < acc:
                frame_index = i
                break
    else:
        point = int((time_in_animation * 1000) % total_ms)
        acc = 0
        frame_index = 0
        for i, duration in enumerate(durations):
            acc += duration
            if point < acc:
                frame_index = i
                break

    left = frame_index * 48
    top = SPRITE_ROWS[animation]
    sprite = MASTER_SHEET.crop((left, top, left + 48, top + 48))
    sprite = sprite.resize((48 * scale, 48 * scale), Image.Resampling.NEAREST)
    if aperture_radius is not None:
        mask = Image.new("L", sprite.size, 0)
        mask_draw = ImageDraw.Draw(mask)
        center = (sprite.width // 2, sprite.height // 2)
        for py in range(0, sprite.height, scale):
            for px in range(0, sprite.width, scale):
                if math.hypot(px + scale / 2 - center[0], py + scale / 2 - center[1]) <= aperture_radius:
                    mask_draw.rectangle((px, py, px + scale - 1, py + scale - 1), fill=255)
        sprite.putalpha(ImageChops.multiply(sprite.getchannel("A"), mask))
    px = int(x - sprite.width / 2)
    py = int(y - sprite.height / 2)
    # Pixel art remains unfiltered; the offset varies only by whole pixels.
    shadow = Image.new("RGBA", sprite.size, (1, 7, 23, 0))
    shadow.putalpha(sprite.getchannel("A").point(lambda a: a * 95 // 255))
    image.alpha_composite(shadow, (px + 6, py + 9))
    image.alpha_composite(sprite, (px, py))
    return px, py, sprite.width, sprite.height


def draw_speech_bubble(
    image: Image.Image,
    box: tuple[int, int, int, int],
    lines: list[str],
    font: ImageFont.FreeTypeFont = FONT_UI,
    accent: tuple[int, int, int] = WHITE,
) -> None:
    x1, y1, x2, y2 = box
    draw = ImageDraw.Draw(image, "RGBA")
    cut = 12
    points = [
        (x1 + cut, y1), (x2 - cut, y1), (x2, y1 + cut),
        (x2, y2 - 18), (x2 - cut, y2 - 18), (x2 - 54, y2 + 6),
        (x2 - 62, y2 - 18), (x1, y2 - 18), (x1, y1 + cut),
    ]
    draw.polygon(points, fill=(0, 4, 12, 245))
    draw.line(points + [points[0]], fill=(245, 251, 255), width=2, joint="curve")
    centered_x = (x1 + x2) // 2
    line_y = y1 + (y2 - y1 - 20) // 2
    gap = 30
    first_y = line_y - ((len(lines) - 1) * gap) // 2
    for i, line in enumerate(lines):
        centered_text(draw, (centered_x, first_y + i * gap), line, font, accent)


def draw_status_frame(image: Image.Image, local: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    x, y, w, h = 104, 116, 1072, 488
    alpha = int(220 * ease_out(local / 0.38))
    draw_chamfered(draw, (x, y, x + w, y + h), (5, 27, 67, 210), CYAN, 2, 24)
    draw_corner_marks(draw, x + 9, y + 9, w - 18, h - 18)
    draw.rectangle((x + 3, y + 58, x + w - 3, y + 59), fill=(70, 224, 255, alpha))
    draw.rectangle((x + 3, y + h - 54, x + w - 3, y + h - 53), fill=(70, 224, 255, 88))
    draw_text(draw, (x + 32, y + 20), "[ CHARACTER STATUS ]", FONT_UI, PALE)
    draw_text(draw, (x + w - 260, y + 23), "ID // DEV-OB-001", FONT_MONO_SMALL, MUTED)
    draw_text(draw, (x + 31, y + h - 38), "ATTRIBUTE ARCHIVE // 5 CATEGORIES REGISTERED", FONT_MONO_SMALL, MUTED)
    # The moving line draws the inner pane, rather than fading to a finished box.
    draw.line((x + 30, y + 66, int(lerp(x + 30, x + w - 30, ease_out(local / 0.56))), y + 66),
              fill=(79, 181, 255, 170), width=1)


def scene_01(image: Image.Image, t: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    # Long, calm search beats; each system line is revealed by the scan itself.
    scan_x = draw_scan(draw, t, 3.25)
    center_x = 640
    draw_text(draw, (center_x, 254), partial("SYSTEM INITIALIZING...", (t - 0.2) / 1.05),
              FONT_MONO, PALE, anchor="mm")
    if t >= 1.4:
        draw_text(draw, (center_x, 318), partial("SEARCHING FOR DEVELOPER PROFILE...", (t - 1.4) / 1.1),
                  FONT_MONO, SOFT, anchor="mm")
    if t >= 3.55:
        draw_text(draw, (center_x, 404), "PROFILE FOUND.", FONT_DISPLAY, WHITE, anchor="mm")
        draw.line((center_x - 168, 447, center_x + 168, 447), fill=(70, 224, 255, 180), width=2)
        draw_chamfered(draw, (center_x - 242, 467, center_x + 242, 511),
                       (5, 30, 69, 220), CYAN, 1, 12)
        centered_text(draw, (center_x, 489), "DEV-OB-001 // ACTIVE", FONT_MONO_SMALL, PALE)
    # Two cropped corner glyphs frame the system, leaving the center readable.
    draw_corner_marks(draw, 206, 166, 868, 418)
    if t > 4.9:
        draw.rectangle((int(lerp(0, WIDTH, (t - 4.9) / 1.1)), 0, WIDTH, HEIGHT),
                       fill=(3, 10, 23, 255))


def scene_02(image: Image.Image, t: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    draw_status_frame(image, t)
    # Scan inherited from the search passes across the completed name, then stops.
    if t < 2.4:
        draw_scan(draw, t / 1.2, 1.2)
    x0 = 162
    if t >= 0.3:
        draw_text(draw, (x0, 212), "CHARACTER DETECTED", FONT_MONO, CYAN)
    if t >= 0.8:
        name = "OUSSAMA BEKKALI"
        size = 60
        font = load_font("oxanium-latin.woff2", size)
        draw_text(draw, (x0, 280), "NAME:", FONT_MONO_SMALL, MUTED)
        draw_text(draw, (x0 + 92, 267), partial(name, (t - 0.8) / 0.55), font, WHITE)
    if t >= 1.65:
        draw_text(draw, (x0, 370), "CLASS", FONT_MONO_SMALL, MUTED)
        draw_text(draw, (x0 + 100, 362), "FULL STACK DEVELOPER", FONT_UI, WHITE)
        draw_text(draw, (x0, 426), "SPECIALIZATION", FONT_MONO_SMALL, MUTED)
        draw_text(draw, (x0 + 185, 418), "WEB & MOBILE DEVELOPMENT", FONT_UI, PALE)
    if t >= 3.4:
        # Two measured side panels reproduce the real site's fact layout.
        draw_chamfered(draw, (795, 208, 1092, 330), (5, 25, 60, 220), (55, 164, 244), 1, 12)
        draw_text(draw, (817, 231), "CURRENT OBJECTIVE", FONT_MONO_SMALL, MUTED)
        draw_text(draw, (817, 269), "BUILDING DIGITAL", FONT_UI_SMALL, PALE)
        draw_text(draw, (817, 295), "EXPERIENCES", FONT_UI_SMALL, PALE)
        draw_chamfered(draw, (795, 352, 1092, 452), (5, 25, 60, 220), (55, 164, 244), 1, 12)
        draw_text(draw, (817, 373), "STATUS", FONT_MONO_SMALL, MUTED)
        draw_text(draw, (817, 411), "ACTIVE", FONT_UI, WHITE)
        draw.ellipse((944, 418, 954, 428), fill=CYAN)


def scene_03(image: Image.Image, t: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    draw_text(draw, (102, 132), "ORIGINAL COMPANION // DALBI", FONT_MONO, CYAN)
    draw_text(draw, (102, 172), "BROADCASTING FROM THE SYSTEM EDGE", FONT_MONO_SMALL, MUTED)

    # Pixel aperture expands around the exact supplied sprite; no transform is applied.
    entrance = ease_out(t / 0.9)
    center = (786, 410)
    radius = int(lerp(8, 186, entrance))
    draw.ellipse((center[0] - radius - 7, center[1] - radius - 7,
                  center[0] + radius + 7, center[1] + radius + 7),
                 fill=(11, 45, 93, 220), outline=(70, 224, 255, 220), width=2)
    draw.ellipse((center[0] - 141, center[1] - 141, center[0] + 141, center[1] + 141),
                 outline=(82, 170, 239, 90), width=1)
    float_y = int(math.sin(max(0, t - 0.9) * 2.8) * 5)

    if t < 1.2:
        expression, anim_t = "surprised", t
    elif t < 2.5:
        expression, anim_t = "idle", t - 1.2
    elif t < 4.35:
        expression, anim_t = "talking", t - 2.5
    else:
        expression, anim_t = "curious", t - 4.35

    draw_sprite(image, expression, anim_t, center[0], center[1] + float_y, 4,
                aperture_radius=radius)
    draw_chamfered(draw, (114, 546, 676, 592), (5, 28, 68, 205), (50, 152, 231), 1, 12)
    centered_text(draw, (395, 570), "ORIGINAL PIXEL-ART COMPANION", FONT_MONO_SMALL, PALE)
    if 2.2 <= t < 5.2:
        draw_speech_bubble(image, (488, 178, 1060, 282),
                           ["WHOA! YOU FOUND THIS", "HUMAN'S TERRITORY!"], FONT_UI, WHITE)
    elif t >= 5.2:
        draw_speech_bubble(image, (480, 178, 1050, 282),
                           ["A NEW DEVELOPER,", "A NEW ADVENTURE."], FONT_UI, PALE)


EQUIPPED = (
    "PHP", "LARAVEL", "WORDPRESS", "MYSQL",
    "JAVASCRIPT", "HTML5", "CSS3", "TAILWIND CSS",
    "GIT", "GITHUB", "AI PROMPT ENGINEERING", "AI AGENTS",
)
IN_PROGRESS = ("TYPESCRIPT", "ADVANCED LARAVEL", "MOBILE APPLICATION DEVELOPMENT")


def scene_04(image: Image.Image, t: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    draw_text(draw, (78, 70), "ATTRIBUTE ARCHIVE", FONT_DISPLAY_SMALL, WHITE)
    draw_text(draw, (80, 119), "EQUIPPED // PORTFOLIO SKILLS", FONT_MONO_SMALL, CYAN)

    panel_y = 150
    col_x = (84, 656)
    col_w = 540
    col_h = 300
    for col in range(2):
        draw_chamfered(draw, (col_x[col], panel_y, col_x[col] + col_w, panel_y + col_h),
                       (4, 22, 56, 205), (65, 162, 231), 1, 16)
        draw_corner_marks(draw, col_x[col] + 10, panel_y + 10, col_w - 20, col_h - 20)
    left = EQUIPPED[:6]
    right = EQUIPPED[6:]
    reveal = clamp((t - 0.2) / 2.3)
    count = int(math.ceil(len(EQUIPPED) * reveal))
    for index, label in enumerate(left + right):
        if index >= count:
            continue
        col = 0 if index < len(left) else 1
        row = index if col == 0 else index - len(left)
        y = panel_y + 35 + row * 42
        x = col_x[col] + 30
        draw.ellipse((x, y + 12, x + 8, y + 20), fill=CYAN)
        draw_text(draw, (x + 21, y + 4), label, FONT_UI_SMALL, WHITE)
        # The status is textual and non-numeric, matching the source portfolio.
        draw_text(draw, (col_x[col] + col_w - 122, y + 8), "[ EQUIPPED ]", FONT_MONO_SMALL, PALE)
        if row < 5:
            draw.line((x, y + 33, col_x[col] + col_w - 28, y + 33), fill=(49, 112, 167, 95), width=1)

    if t >= 6.2:
        draw_text(draw, (82, 480), "IN PROGRESS", FONT_MONO_SMALL, CYAN)
        draw.line((82, 505, 1000, 505), fill=(55, 153, 217, 150), width=1)
        for i, skill in enumerate(IN_PROGRESS):
            x = 82 + i * 314
            draw_chamfered(draw, (x, 518, x + 298, 568), (5, 23, 54, 220),
                           (49, 136, 197), 1, 10)
            font = FONT_MONO_SMALL if len(skill) < 21 else load_font("noto-sans-mono-latin.woff2", 10)
            centered_text(draw, (x + 149, 543), skill, font, SOFT)
    dalbi_animation = "curious" if t < 5.3 else "excited"
    draw_sprite(image, dalbi_animation, t, 1158, 585, 3)
    if 5.35 <= t < 7.7:
        draw_speech_bubble(image, (780, 449, 1118, 516),
                           ["HMM... INTERESTING", "ABILITIES DETECTED!"], FONT_MONO_SMALL, PALE)


def make_capture_viewport() -> Image.Image:
    # Preserve the original website capture and its actual proportions.
    target_width = 900
    target_height = round(target_width * PORTFOLIO_CAPTURE.height / PORTFOLIO_CAPTURE.width)
    return PORTFOLIO_CAPTURE.resize((target_width, target_height), Image.Resampling.LANCZOS)


CAPTURE_VIEWPORT = make_capture_viewport()


def scene_05(image: Image.Image, t: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    draw_text(draw, (88, 52), "VERIFIED WORK // THE PORTFOLIO ITSELF", FONT_MONO_SMALL, CYAN)
    draw_text(draw, (88, 86), "CHARACTER STATUS", FONT_DISPLAY_SMALL, WHITE)
    draw_text(draw, (88, 127), "SKILLS, STORY, ALL IN ONE PLACE.", FONT_UI_SMALL, SOFT)

    viewport = (190, 176, 1090, 628)
    vx1, vy1, vx2, vy2 = viewport
    draw_chamfered(draw, (vx1 - 9, vy1 - 9, vx2 + 9, vy2 + 9),
                   (3, 17, 44, 230), CYAN, 2, 18)
    draw_corner_marks(draw, vx1 + 4, vy1 + 4, vx2 - vx1 - 8, vy2 - vy1 - 8)

    image_layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    scroll_max = max(0, CAPTURE_VIEWPORT.height - (vy2 - vy1))
    scroll = int(lerp(0, scroll_max, smooth((t - 1.0) / 7.1)))
    crop = CAPTURE_VIEWPORT.crop((0, scroll, CAPTURE_VIEWPORT.width, scroll + (vy2 - vy1)))
    if crop.width != vx2 - vx1:
        crop = crop.resize((vx2 - vx1, vy2 - vy1), Image.Resampling.LANCZOS)
    mask = Image.new("L", (vx2 - vx1, vy2 - vy1), 0)
    mask_draw = ImageDraw.Draw(mask)
    reveal = int((vx2 - vx1) * ease_out(t / 0.85))
    mask_draw.rectangle((0, 0, reveal, vy2 - vy1), fill=255)
    image_layer.paste(crop.convert("RGBA"), (vx1, vy1), mask)
    image.alpha_composite(image_layer)
    draw = ImageDraw.Draw(image, "RGBA")

    if t > 2.2:
        # Dalbi inhabits the negative space beside the captured page.
        draw_sprite(image, "excited", t - 2.2, 1163, 541, 3)
    if 3.1 < t < 7.1:
        draw_speech_bubble(image, (830, 478, 1146, 541),
                           ["WAIT! THESE ARE ACTUALLY", "HIS CREATIONS?!"], FONT_MONO_SMALL, WHITE)
    draw_text(draw, (1128, 222), "REAL SITE CAPTURE", FONT_MONO_SMALL, MUTED)
    draw.line((1128, 252, 1216, 252), fill=(70, 224, 255, 155), width=1)


def scene_06(image: Image.Image, t: float) -> None:
    draw = ImageDraw.Draw(image, "RGBA")
    draw_corner_marks(draw, 142, 113, 996, 500)
    scan_x = draw_scan(draw, t, 1.6)
    if t >= 0.15:
        centered_text(draw, (640, 151), "THE DEVELOPER SYSTEM", FONT_MONO_SMALL, PALE)
    if t >= 0.35:
        draw_text(draw, (640, 205), "SYSTEM MISSION: COLLABORATION", FONT_MONO, CYAN, anchor="mm")
    if t >= 0.95:
        draw_text(draw, (640, 282), "FULL STACK DEVELOPER", FONT_UI, SOFT, anchor="mm")
    if t >= 1.25:
        name_font = load_font("oxanium-latin.woff2", 64)
        draw_text(draw, (640, 364), "OUSSAMA BEKKALI", name_font, WHITE, anchor="mm")
        draw.line((370, 409, 910, 409), fill=(65, 203, 255, 170), width=2)
    if t >= 2.1:
        draw_text(draw, (640, 458), "LET'S BUILD SOMETHING GREAT TOGETHER.",
                  FONT_UI, PALE, anchor="mm")
    if t >= 2.55:
        draw_text(draw, (640, 516), "GITHUB.COM/OUSSAMABEKKALI", FONT_MONO_SMALL, MUTED, anchor="mm")
        draw_text(draw, (640, 541), "LINKEDIN.COM/IN/OUSSAMA-BEKKALI-427254416",
                  load_font("noto-sans-mono-latin.woff2", 11), MUTED, anchor="mm")
    # Last 1.2 seconds are a clean, still name card with the score resolved.
    if t >= 4.8:
        draw.rectangle((0, 0, WIDTH, HEIGHT), fill=(2, 8, 20, 255))
        draw_corner_marks(draw, 142, 113, 996, 500)
        centered_text(draw, (640, 151), "THE DEVELOPER SYSTEM", FONT_MONO_SMALL, PALE)
        draw_text(draw, (640, 204), "SYSTEM MISSION: COLLABORATION", FONT_MONO, CYAN, anchor="mm")
        draw_text(draw, (640, 282), "FULL STACK DEVELOPER", FONT_UI, SOFT, anchor="mm")
        draw_text(draw, (640, 364), "OUSSAMA BEKKALI", load_font("oxanium-latin.woff2", 64),
                  WHITE, anchor="mm")
        draw.line((370, 409, 910, 409), fill=(65, 203, 255, 170), width=2)
        draw_text(draw, (640, 458), "LET'S BUILD SOMETHING GREAT TOGETHER.",
                  FONT_UI, PALE, anchor="mm")
        draw_text(draw, (640, 516), "GITHUB.COM/OUSSAMABEKKALI", FONT_MONO_SMALL, MUTED, anchor="mm")
        draw_text(draw, (640, 541), "LINKEDIN.COM/IN/OUSSAMA-BEKKALI-427254416",
                  load_font("noto-sans-mono-latin.woff2", 11), MUTED, anchor="mm")


def render_frame(frame_number: int) -> Image.Image:
    if frame_number < 0 or frame_number >= FRAME_COUNT:
        raise ValueError(f"Frame out of range: {frame_number}")
    t = frame_number / FPS
    scene_index = next(i for i in range(len(SCENES) - 1) if SCENES[i] <= t < SCENES[i + 1])
    start = SCENES[scene_index]
    local = t - start
    image = BACKGROUND.convert("RGBA")
    draw_particles(image, t, 0.64 if scene_index == 0 else 0.88)

    if scene_index == 0:
        scene_01(image, local)
    elif scene_index == 1:
        scene_02(image, local)
    elif scene_index == 2:
        scene_03(image, local)
    elif scene_index == 3:
        scene_04(image, local)
    elif scene_index == 4:
        scene_05(image, local)
    else:
        scene_06(image, local)

    # Subtle top and bottom metadata anchors the composition to the real interface.
    draw = ImageDraw.Draw(image, "RGBA")
    draw_text(draw, (42, 25), "THE DEVELOPER SYSTEM", FONT_MONO_SMALL, MUTED)
    draw_text(draw, (WIDTH - 42, 25), "OUSSAMA BEKKALI // DEV-OB-001",
              FONT_MONO_SMALL, MUTED, anchor="rt")
    return image.convert("RGB")


def make_audio(path: Path) -> None:
    sample_rate = 48_000
    sample_count = sample_rate * DURATION
    # These are original oscillator layers and short synthetic cues, not sampled audio.
    impacts = (5.82, 6.00, 13.00, 19.00, 27.00, 36.00, 38.50)
    ticks = (1.42, 2.35, 3.55, 4.75, 7.18, 8.65, 10.1, 11.6,
             14.0, 16.2, 19.7, 20.25, 20.8, 21.35, 21.9, 22.45,
             23.0, 23.55, 24.1, 25.25, 27.1, 29.5, 32.4, 35.2,
             38.55, 40.0)
    bells = (13.18, 14.65, 15.1, 17.45, 18.1, 25.3, 33.65, 40.8)
    pcm = bytearray()
    for i in range(sample_count):
        t = i / sample_rate
        fade_in = min(1.0, t / 1.6)
        fade_out = min(1.0, max(0.0, (DURATION - t) / 1.25))
        # A low, restrained pulse and four-note airy chord.
        pulse = 0.018 * math.sin(math.tau * 55 * t)
        slow_breath = 0.5 + 0.5 * math.sin(math.tau * 0.08 * t)
        pad = (
            0.022 * math.sin(math.tau * 110.0 * t)
            + 0.017 * math.sin(math.tau * 164.81 * t + 0.4)
            + 0.013 * math.sin(math.tau * 220.0 * t + 1.2)
            + 0.009 * math.sin(math.tau * 329.63 * t + 0.9)
        ) * (0.48 + 0.52 * slow_breath)
        # More harmonic definition arrives with the identity and stays calm underneath type.
        build = clamp((t - 5.8) / 7.5)
        pad += build * (0.008 * math.sin(math.tau * 440.0 * t) + 0.006 * math.sin(math.tau * 587.33 * t))
        music = (pulse + pad) * fade_in * fade_out * 4.8

        cue = 0.0
        for event in impacts:
            dt = t - event
            if 0 <= dt < 0.8:
                cue += 0.19 * math.sin(math.tau * (48 + 30 * math.exp(-8 * dt)) * dt) * math.exp(-7 * dt)
                cue += 0.05 * math.sin(math.tau * 115 * dt) * math.exp(-15 * dt)
        for event in ticks:
            dt = t - event
            if 0 <= dt < 0.045:
                cue += 0.034 * math.sin(math.tau * (1700 - 750 * dt) * dt) * math.exp(-68 * dt)
        for event in bells:
            dt = t - event
            if 0 <= dt < 0.85:
                cue += 0.032 * math.sin(math.tau * 880 * dt) * math.exp(-4.4 * dt)
                cue += 0.018 * math.sin(math.tau * 1320 * dt) * math.exp(-6 * dt)

        value = max(-0.88, min(0.88, (music + cue) * 1.6))
        # A small stereo width on pads; the impacts remain centered and mono-compatible.
        side = 0.004 * math.sin(math.tau * 329.63 * t + 1.7)
        left = int((value + side) * 32767)
        right = int((value - side) * 32767)
        pcm.extend(struct.pack("<hh", left, right))

    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(pcm)


def sample_frames() -> list[int]:
    times = (0.6, 2.4, 4.4, 6.4, 9.8, 12.2, 13.5, 15.7, 18.1,
             19.4, 22.2, 25.5, 27.5, 30.0, 33.2, 35.0, 36.3, 39.1, 41.3)
    return [int(t * FPS) for t in times]


def write_contact_sheet() -> Path:
    frames = sample_frames()
    thumb_w, thumb_h = 480, 270
    cols = 4
    rows = math.ceil(len(frames) / cols)
    sheet = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 30)), (2, 8, 20))
    draw = ImageDraw.Draw(sheet)
    for i, frame_number in enumerate(frames):
        frame = render_frame(frame_number).resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        x = (i % cols) * thumb_w
        y = (i // cols) * (thumb_h + 30)
        sheet.paste(frame, (x, y))
        draw.text((x + 10, y + thumb_h + 6), f"{frame_number / FPS:05.2f}s // frame {frame_number}",
                  font=FONT_MONO_SMALL, fill=PALE)
    path = OUTPUT / "contact-sheet.png"
    sheet.save(path, optimize=True)
    return path


def encode_video(destination: Path, audio_path: Path, frame_count: int = FRAME_COUNT) -> None:
    pipeline = [
        "gst-launch-1.0", "-e", "-q",
        "fdsrc", "fd=0", "blocksize=2764800", "!",
        "rawvideoparse", "format=rgb", f"width={WIDTH}", f"height={HEIGHT}",
        f"framerate={FPS}/1", "!",
        "videoconvert", "!", "videoscale", "method=lanczos", "!",
        "video/x-raw,width=1920,height=1080,format=I420,framerate=60/1", "!",
        "openh264enc", "bitrate=12000000", "complexity=high", "gop-size=120", "!",
        "h264parse", "!", "queue", "!", "mux.",
        "filesrc", f"location={audio_path}", "!", "wavparse", "!",
        "audioconvert", "!", "audioresample", "!",
        "audio/x-raw,rate=48000,channels=2", "!",
        "avenc_aac", "bitrate=192000", "!", "aacparse", "!", "queue", "!", "mux.",
        "mp4mux", "name=mux", "faststart=true", "!",
        "filesink", f"location={destination}",
    ]
    proc = subprocess.Popen(pipeline, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None
    try:
        for frame_number in range(frame_count):
            image = render_frame(frame_number)
            proc.stdin.write(image.tobytes())
            if frame_number % 300 == 0:
                print(f"Rendered {frame_number}/{frame_count} frames", flush=True)
        proc.stdin.close()
        stderr = proc.stderr.read() if proc.stderr else b""
        result = proc.wait()
    except BrokenPipeError:
        stderr = proc.stderr.read() if proc.stderr else b""
        proc.wait()
        raise RuntimeError(f"GStreamer stopped while receiving frames:\n{stderr.decode(errors='replace')}")
    if result != 0:
        raise RuntimeError(f"GStreamer encode failed ({result}):\n{stderr.decode(errors='replace')}")
    if not destination.exists() or destination.stat().st_size < 200_000:
        raise RuntimeError("The encoder exited without producing a plausible MP4.")


def write_manifest() -> None:
    manifest = {
        "title": "THE DEVELOPER SYSTEM — OUSSAMA BEKKALI",
        "duration_seconds": DURATION,
        "frame_rate": FPS,
        "frame_count": FRAME_COUNT,
        "resolution": f"{FINAL_WIDTH}x{FINAL_HEIGHT}",
        "audio": "48 kHz stereo AAC, 192 kb/s encode; original synthesized score and effects",
        "video": "H.264 / AVC via GStreamer OpenH264",
        "shots": [
            {"start": SCENES[i], "end": SCENES[i + 1], "title": title}
            for i, title in enumerate((
                "System initialization", "Character reveal", "Dalbi arrives",
                "Skill attributes", "Portfolio showcase", "Final transmission",
            ))
        ],
    }
    (OUTPUT / "render-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--proof-only", action="store_true", help="Render and inspect a contact sheet only.")
    parser.add_argument("--skip-audio", action="store_true", help="Reuse an existing WAV instead of synthesizing it.")
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    contact = write_contact_sheet()
    print(f"Contact sheet: {contact}")
    if args.proof_only:
        return
    audio_path = OUTPUT / "original-score-and-effects.wav"
    if not args.skip_audio or not audio_path.exists():
        print("Synthesizing original score and cues...", flush=True)
        make_audio(audio_path)
    destination = OUTPUT / "the-developer-system-oussama-bekkali.mp4"
    print(f"Rendering {FRAME_COUNT} frames at {WIDTH}x{HEIGHT}, encoding {FINAL_WIDTH}x{FINAL_HEIGHT}...", flush=True)
    encode_video(destination, audio_path)
    write_manifest()
    print(f"Completed: {destination} ({destination.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
