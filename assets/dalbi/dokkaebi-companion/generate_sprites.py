#!/usr/bin/env python3
"""
Dalbi (달비) — Original Dokkaebi-Inspired Supernatural Broadcaster Pixel Art Generator.

Produces:
  - 40 individual transparent 48x48 PNG sprites (10 animations x 4 frames)
  - 10 horizontal per-animation sprite sheets (192x48 PNG)
  - 1 master sprite sheet (192x480 PNG, 4 cols x 10 rows)
  - 1 Aseprite-compatible JSON metadata manifest (dalbi_spritesheet.json)
  - Visual review PNGs (base design showcase, dark/light sprite sheet preview,
    1x silhouette & halo verification strip, and animated GIF preview strictly
    for quick motion inspection — production assets remain lossless PNGs).

All assets use a strict 20-color hue-shifted palette with 1-bit hard transparency
(no anti-aliasing halos, uniform 48x48 frame dimensions).
"""

import json
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

# ---------------------------------------------------------------------------
# Strict 20-color hue-shifted palette (+ transparent '.')
# ---------------------------------------------------------------------------
PALETTE = {
    '.': None,                  # Transparent
    'K': (14, 13, 28, 255),     # #0E0D1C Shared Outline (deep midnight ink)

    # Dark indigo fur/body ramp (cool shadows, lifted top-left highlights)
    'd': (27, 29, 59, 255),     # #1B1D3B Body Deep Shadow
    'b': (41, 46, 87, 255),     # #292E57 Body Base
    'h': (65, 74, 125, 255),    # #414A7D Body Highlight
    'r': (96, 108, 163, 255),   # #606CA3 Body Top Rim Light

    # Pale mist face mask & belly ramp
    'm': (133, 145, 184, 255),  # #8591B8 Mist Shadow
    'w': (195, 206, 232, 255),  # #C3CEE8 Mist Base
    'W': (237, 242, 252, 255),  # #EDF2FC Mist Highlight / Ivory Fang

    # Plum-crimson broadcaster scarf ramp
    's': (97, 28, 56, 255),     # #611C38 Scarf Shadow
    'c': (163, 50, 82, 255),    # #A33252 Scarf Base
    'C': (219, 88, 118, 255),   # #DB5876 Scarf Highlight

    # Jade horns & glowing spirit-fire magic ramp
    't': (29, 79, 92, 255),     # #1D4F5C Jade Horn Shadow
    'j': (46, 148, 150, 255),   # #2E9496 Jade Mid
    'g': (108, 224, 194, 255),  # #6CE0C2 Glowing Cyan-Mint
    'G': (191, 255, 240, 255),  # #BFFFF0 Bright Core Glow

    # Antique gold accessories ramp
    'o': (158, 99, 34, 255),    # #9E6322 Gold Shadow
    'a': (224, 163, 63, 255),   # #E0A33F Gold Base
    'A': (255, 230, 143, 255),  # #FFE68F Gold Highlight

    # Mouth / blush / anger accent
    'p': (66, 19, 41, 255),     # #421329 Deep Mouth Interior
    'P': (242, 124, 143, 255),  # #F27C8F Blush / Tongue / Anger Mark
}

PALETTE_INFO = [
    ('Outline', [('K', 'Midnight Ink')]),
    ('Body (Indigo)', [('d', 'Shadow'), ('b', 'Base'), ('h', 'Highlight'), ('r', 'Rim')]),
    ('Face & Belly', [('m', 'Shadow'), ('w', 'Base'), ('W', 'Ivory/Hi')]),
    ('Scarf (Plum)', [('s', 'Shadow'), ('c', 'Base'), ('C', 'Highlight')]),
    ('Horns & Glow', [('t', 'Shadow'), ('j', 'Jade'), ('g', 'Mint'), ('G', 'Core')]),
    ('Gold Trim', [('o', 'Shadow'), ('a', 'Gold'), ('A', 'Shine')]),
    ('Accent', [('p', 'Mouth'), ('P', 'Blush')]),
]

FRAME_W = 48
FRAME_H = 48

OUT_ROOT = Path('/home/enderman/dokkaebi-companion')
SPRITES_DIR = OUT_ROOT / 'sprites'
SHEETS_DIR = OUT_ROOT / 'sheets'
PREVIEWS_DIR = OUT_ROOT / 'previews'


# ---------------------------------------------------------------------------
# Tiny 48x48 Canvas Helper (character-grid precision, zero anti-aliasing)
# ---------------------------------------------------------------------------
class PixelCanvas:
    def __init__(self, w=FRAME_W, h=FRAME_H):
        self.w = w
        self.h = h
        self.grid = [['.' for _ in range(w)] for _ in range(h)]

    def px(self, x, y, ch):
        if ch == '.' or ch is None:
            return
        ix, iy = int(x), int(y)
        if 0 <= ix < self.w and 0 <= iy < self.h:
            self.grid[iy][ix] = ch

    def stamp(self, x, y, rows, transparent='.'):
        for r_idx, row in enumerate(rows):
            for c_idx, ch in enumerate(row):
                if ch != transparent and ch != ' ':
                    self.px(x + c_idx, y + r_idx, ch)

    def add_outline(self, color='K', skip=None):
        """Add strict 4-neighbor 1px outline around all opaque pixels not in skip."""
        skip = skip or set()
        to_mark = []
        for y in range(self.h):
            for x in range(self.w):
                if self.grid[y][x] != '.':
                    continue
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < self.w and 0 <= ny < self.h:
                        nc = self.grid[ny][nx]
                        if nc != '.' and nc != color and nc not in skip:
                            to_mark.append((x, y))
                            break
        for x, y in to_mark:
            self.grid[y][x] = color

    def overlay_canvas(self, other, dx=0, dy=0):
        for y in range(other.h):
            for x in range(other.w):
                ch = other.grid[y][x]
                if ch != '.':
                    self.px(x + dx, y + dy, ch)

    def to_image(self):
        img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        pixels = img.load()
        for y in range(self.h):
            for x in range(self.w):
                col = PALETTE[self.grid[y][x]]
                if col is not None:
                    pixels[x, y] = col
        return img


# ---------------------------------------------------------------------------
# Hand-crafted pixel clusters for Dalbi (달비)
# Anchor coordinate: top-left of body template aligns cleanly inside 48x48
# with room for ±3px bob, horns, fluttering tails, lantern mic, & icons.
# ---------------------------------------------------------------------------

# Base character body + head + jade horns + gold cuff + dangling feet.
# Strictly top-left 45-degree directional lighting, NO pillow shading.
# Columns: 0..25 (placed at x=10 -> covers x=10..35, center x=22..23)
# Rows:    0..34 (placed at y=6  -> covers y=6..40)

HORN_LEFT = [
    ".G.....",
    "gG.....",
    "jG.....",
    ".jG....",
    ".tjg...",
    "..tj...",
    ".AaA...",  # Golden ring cuff on viewer's left horn (distinct asymmetry!)
    ".oaa...",
    "...tj..",
    "...bt..",
]

HORN_RIGHT = [
    ".....G.",
    ".....Gg",
    ".....Gj",
    "....Gj.",
    "...gjt.",
    "...jt..",
    "...jt..",
    "..tjb..",
    "..tb...",
]

# Rounded sprite head & dark indigo fur with side cheek tufts & forehead spirit mark
# Width 24 (placed at x=11, y=13 -> x=11..34, center x=22.5)
HEAD = [
    "......rrrrhhhhbbbb......",
    "....rrhhhhhbbhbbbbb.....",
    "...rhhhhhhgGghbbbbbd....",
    "..rhhhhhhbmgGmbbbbbbd...",
    "..hhhbwwwwwwwwwwwwbbd...",
    ".rhhbwwwwwwwwwwwwwwbd...",
    ".hhbwwWWWWWWWWwwwwwwbd..",
    "rhhbwwWWWWWWWWwwwwwwbd..",
    "hhbbwWWWWWWWWWWwwwwwbb..",
    ".hbbwWWWWWWWWWWwwwwwbd..",
    "hbbbwWWWWWWWWWWwwwwwbbd.",
    ".bbbwWWWWWWWWWWwwwwmbd..",
    "..bbmwWWWWWWWWwwwwmbbd..",
    "...dbmmwwwwwwwwwwmbdd...",
    "....ddbmwwwwwwwwmbdd....",
]

# Compact rounded torso underneath the scarf (placed at x=15, y=31 -> x=15..30)
TORSO = [
    "..hbbwwwwwwwbb..",
    ".hbbbwwWWwwwbbd.",
    ".hbbbwWWwwwwbbd.",
    ".hbbbwwwwwwwbbd.",
    "..bbbmmwwwmmbd..",
    "..dbbbmmmmmbbd..",
    "...ddbbbbbbdd...",
]

# Feet variants (placed at x=16, y=38)
FEET_NEUTRAL = [
    ".hb.....bd..",
    "hbb.....bbd.",
    "dbd.....ddd.",
]
FEET_UP = [
    ".hb.....bd..",
    "dbd.....ddd.",
]
FEET_TUCK = [
    "..hb...bd...",
    "..dbd.ddd...",
]
FEET_WIDE = [
    "hb.......bd.",
    "dbb.....bbd.",
    "ddd.....ddd.",
]

# Layered plum-crimson broadcaster scarf + golden collar clasp (placed at x=12, y=26)
SCARF_COLLAR = [
    "..CCcccccccccsss....",
    ".CCccCCcccaAcsscss..",
    ".CcccccccaAAAccscss.",
    "..sccccccoAaoccsss..",
    "...sssccccoosccss...",
    ".....ssssssscss.....",
]

# Fluttering twin scarf tails (attached at x=29, y=28)
TAIL_FRAMES = [
    [
        "Cc...",
        "ccc..",
        ".ccs.",
        ".cccs",
        "..css",
        ".sc.s",
        ".s...",
    ],
    [
        "CCc..",
        ".ccc.",
        "..ccs",
        "..ccc",
        "...cs",
        "..scs",
        "...s.",
    ],
    [
        "Cc...",
        ".ccc.",
        "..cc.",
        ".cccs",
        "..css",
        "..s.s",
        ".s...",
    ],
    [
        "Ccc..",
        "ccc..",
        ".cc..",
        ".ccs.",
        "..css",
        ".s.s.",
        "s....",
    ],
]

# Small rounded mitten-paw arms (4x4)
ARM_DOWN_L = [
    ".hb.",
    "hbb.",
    "db..",
]
ARM_DOWN_R = [
    ".bb.",
    ".bbd",
    "..dd",
]
ARM_UP_L = [
    "hbb.",
    "hbb.",
    ".bd.",
]
ARM_UP_R = [
    ".hbb",
    ".bbd",
    ".bd.",
]
ARM_WIDE_L = [
    "hbh.",
    "bbb.",
    ".dd.",
]
ARM_WIDE_R = [
    ".bbb",
    ".bbd",
    ".dd.",
]
ARM_CHIN_L = [
    "hbb",
    ".bb",
    ".bd",
]
ARM_WAVE_L_HIGH = [
    "hb..",
    "hbb.",
    ".bbd",
]
ARM_WAVE_R_HIGH = [
    "..bb",
    ".bbd",
    "bdd.",
]
ARM_CROSSED = [
    "..KKKKKKKKKKKK..",
    ".KhbbKbbbbbbbdK.",
    ".KdbbKhbbbbbbdK.",
    "..KKKddKdddddK..",
]

# Floating Dokkaebi-Bul (Spirit Lantern / Broadcast Mic Orb)
LANTERN_NORMAL = [
    "..oAa..",
    ".oAAao.",
    "..jGg..",
    ".jgGGg.",
    ".jgGgg.",
    "..jjg..",
    "..oao..",
]
LANTERN_BRIGHT = [
    "..A.A..",
    "..oAa..",
    ".oAAao.",
    ".jGGGg.",
    "jgGGGgg",
    ".jgGGg.",
    "..jGg..",
    "..oao..",
]
LANTERN_DIM = [
    "..oao..",
    ".otao..",
    "..tjt..",
    ".tjgjt.",
    "..tjt..",
    "..ooo..",
]


def draw_eyes_and_mouth(c, ox, oy, expr, frame):
    """
    Draw crisp expressive facial features directly onto the pale face mask.
    Face mask interior spans roughly x = ox+15..ox+29, y = oy+17..oy+25.
    """
    lx = ox + 17  # left eye start x
    rx = ox + 25  # right eye start x
    ey = oy + 18  # eye top y
    mx = ox + 21  # mouth center area x
    my = oy + 24  # mouth y

    if expr == 'idle':
        # Large luminous glowing crescent-framed eyes
        eye = [
            ".KK.",
            "KgGK",
            "KgGK",
            "KgjK",
            ".KK.",
        ]
        c.stamp(lx, ey, eye)
        c.stamp(rx, ey, eye)
        # Subtle eye glint shift on frame 2 for liveliness
        if frame == 2:
            c.px(lx + 1, ey + 1, 'G')
            c.px(rx + 1, ey + 1, 'G')
        else:
            c.px(lx + 2, ey + 1, 'G')
            c.px(rx + 2, ey + 1, 'G')
        # Soft mischievous little grin with hint of tiny fang
        c.stamp(mx - 1, my, [
            "K..K..",
            ".KKK..",
        ])
        c.px(mx + 1, my, 'W')

    elif expr == 'blink':
        if frame == 0:
            # Open (matches idle F0 pixel-for-pixel for seamless transition)
            eye = [".KK.", "KgGK", "KgGK", "KgjK", ".KK."]
            c.stamp(lx, ey, eye)
            c.stamp(rx, ey, eye)
            c.px(lx + 2, ey + 1, 'G')
            c.px(rx + 2, ey + 1, 'G')
        elif frame == 1:
            # Half-closed
            eye = ["....", "KKKK", "KgGK", "KggK", ".KK."]
            c.stamp(lx, ey, eye)
            c.stamp(rx, ey, eye)
        elif frame == 2:
            # Fully closed relaxed arc
            eye = ["....", "....", "K..K", ".KK.", "...."]
            c.stamp(lx, ey, eye)
            c.stamp(rx, ey, eye)
        else:
            # Half-open reopening
            eye = ["....", "KKKK", "KgGK", ".KK.", "...."]
            c.stamp(lx, ey, eye)
            c.stamp(rx, ey, eye)
        c.stamp(mx - 1, my, [
            "K..K..",
            ".KKK..",
        ])
        c.px(mx + 1, my, 'W')

    elif expr == 'happy':
        # Crisp joyful arched ^ ^ eyes with dark contour + mint inner glow
        eye = [
            ".KK.",
            "KgGK",
            "K..K",
            "....",
        ]
        by_off = 1 if frame % 2 else 0
        c.stamp(lx, ey + 1 + by_off, eye)
        c.stamp(rx, ey + 1 + by_off, eye)
        # Rosy blush
        c.stamp(lx - 2, ey + 4, ["PP"])
        c.stamp(rx + 4, ey + 4, ["PP"])
        # Big happy smile
        if frame % 2 == 0:
            c.stamp(mx - 1, my - 1, [
                "KKKKK",
                "KpPPK",
                ".KKK.",
            ])
        else:
            c.stamp(mx - 1, my - 1, [
                "KKKKK",
                "KppPK",
                ".KKK.",
            ])

    elif expr == 'curious':
        # Head-tilt illusion: left eye slightly higher & wider, right slightly narrowed
        eye_big = [
            ".KK.",
            "KGGK",
            "KgGK",
            "KgjK",
            ".KK.",
        ]
        eye_tilt = [
            "....",
            "KKKK",
            "KgGK",
            "KgjK",
            ".KK.",
        ]
        c.stamp(lx, ey - 1, eye_big)
        c.stamp(rx, ey + 1, eye_tilt)
        # One raised brow
        c.stamp(lx, ey - 2, ["KKK"])
        c.stamp(rx + 1, ey, ["KK"])
        # Tiny 'o' mouth
        if frame in (0, 2):
            c.stamp(mx, my, [
                ".K.",
                "KpK",
                ".K.",
            ])
        else:
            c.stamp(mx, my, [
                "KK",
                "KK",
            ])

    elif expr == 'mischievous':
        # Half-lidded smug glowing eyes angled slyly
        eye_l = [
            "KK..",
            "jKKK",
            "KgGK",
            ".KK.",
        ]
        eye_r = [
            "..KK",
            "KKKj",
            "KGgK",
            ".KK.",
        ]
        c.stamp(lx, ey + 1, eye_l)
        c.stamp(rx, ey + 1, eye_r)
        # Wide asymmetric cat-grin + single sharp ivory tusk
        if frame in (1, 3):
            c.stamp(mx - 1, my - 1, [
                "K...K.",
                ".KKWK.",
                "..KK..",
            ])
        else:
            c.stamp(mx - 1, my - 1, [
                "K....K",
                ".KKKK.",
            ])
            c.px(mx + 2, my, 'W')
        # Subtle smirk blush
        c.px(lx - 1, ey + 4, 'P')
        c.px(rx + 4, ey + 4, 'P')

    elif expr == 'surprised':
        # Wide rounded glowing eyes with crisp pinpoint pupils!
        eye_wide = [
            ".KK.",
            "KgGK",
            "KGKK",
            "KjgK",
            ".KK.",
        ]
        if frame == 1:
            eye_wide = [
                ".KKK.",
                "KgGGK",
                "KGKGK",
                "KjjgK",
                ".KKK.",
            ]
            c.stamp(lx - 1, ey - 1, eye_wide)
            c.stamp(rx, ey - 1, eye_wide)
        else:
            c.stamp(lx, ey - 1, eye_wide)
            c.stamp(rx, ey - 1, eye_wide)
        # High arched brows
        c.stamp(lx, ey - 3, ["KK."])
        c.stamp(rx + 1, ey - 3, [".KK"])
        # Tall vertical 'O' mouth
        c.stamp(mx, my - 1, [
            ".KK.",
            "KppK",
            "KPPK",
            ".KK.",
        ])

    elif expr == 'talking':
        # Expressive broadcaster eyes (subtle wink-energy blink on frame 3)
        if frame == 3:
            eye_l = [".KK.", "KgGK", "KggK", ".KK."]
            eye_r = [".KK.", "KgGK", "K..K", "...."]
            c.stamp(lx, ey + 1, eye_l)
            c.stamp(rx, ey + 1, eye_r)
        else:
            eye = [".KK.", "KgGK", "KgGK", "KgjK", ".KK."]
            c.stamp(lx, ey, eye)
            c.stamp(rx, ey, eye)
            c.px(lx + 1, ey + 1, 'G')
            c.px(rx + 1, ey + 1, 'G')
        # Energetic talking mouth cycle
        mouths = [
            ["KKKK", "KppK", ".KK."],      # medium open
            ["KKKKK", "KppPK", "KppPK", ".KKK."],  # wide open speaking
            ["KKKK", "KPPK", ".KK."],      # half open
            [".KKKK", "KppK."],            # quick smirk syllable
        ]
        m = mouths[frame]
        c.stamp(mx - 1, my - 1, m)
        if frame == 1:
            c.px(mx, my, 'W')  # tiny tooth flash while speaking!

    elif expr == 'annoyed':
        # Furrowed sharp V-brows & side-glaring narrowed eyes
        c.stamp(lx, ey - 1, ["KK.."])
        c.stamp(lx + 2, ey, ["KK"])
        c.stamp(rx + 2, ey - 1, ["KK"])
        c.stamp(rx, ey, ["KK"])
        shift = 1 if frame in (1, 2) else 0
        eye = [
            "KKKK",
            "KjgK",
            ".KK.",
        ]
        c.stamp(lx + shift, ey + 1, eye)
        c.stamp(rx + shift, ey + 1, eye)
        # Pouty flat / zigzag frown
        if frame % 2 == 0:
            c.stamp(mx - 1, my, [
                ".KKK.",
                "K...K",
            ])
        else:
            c.stamp(mx - 1, my, [
                "K.K.K",
                ".K.K.",
            ])

    elif expr == 'excited':
        # High-contrast dark-framed starry sparkling cyan-gold eyes!
        if frame % 2 == 0:
            eye = [
                ".KKK.",
                "KtAtK",
                "KAGAK",
                "KtGtK",
                ".KKK.",
            ]
        else:
            eye = [
                ".KKK.",
                "KtGtK",
                "KGGAK",
                "KtAtK",
                ".KKK.",
            ]
        c.stamp(lx, ey, eye)
        c.stamp(rx, ey, eye)
        # Strong rosy blush
        c.stamp(lx - 2, ey + 4, ["PP"])
        c.stamp(rx + 4, ey + 4, ["PP"])
        # Wide beaming fang smile
        c.stamp(mx - 1, my - 1, [
            "KKKKK",
            "KWpWK",
            "KpPPK",
            ".KKK.",
        ])

    elif expr == 'sleeping':
        # Peaceful closed curved sleeping eyes
        c.stamp(lx, ey + 2, [
            "K..K",
            ".KK.",
        ])
        c.stamp(rx, ey + 2, [
            "K..K",
            ".KK.",
        ])
        # Tiny cozy blush
        c.px(lx - 1, ey + 4, 'P')
        c.px(rx + 4, ey + 4, 'P')
        # Gentle breathing 'o' mouth / tiny sleep bubble on frame 2-3
        if frame in (0, 1):
            c.stamp(mx + 1, my, ["KK"])
        else:
            c.stamp(mx + 1, my, [".K.", "KgK", ".K."])
            if frame == 3:
                c.px(mx + 4, my - 1, 'G')
                c.px(mx + 4, my, 'g')


def draw_reaction_fx(c, expr, frame, ox, oy):
    """Hard-pixel reaction FX icons & spirit sparks (zero semi-transparency!)."""
    if expr == 'idle':
        # Subtle floating dokkaebi-bul sparkle ticks
        sparks = [
            [(36, 13, 'g'), (8, 22, 'G')],
            [(37, 11, 'G'), (7, 21, 'g')],
            [(38, 12, 'A'), (8, 20, 'g')],
            [(36, 14, 'g'), (9, 23, 'A')],
        ]
        for x, y, col in sparks[frame]:
            c.px(x, y, col)

    elif expr == 'happy':
        # Alternating golden & mint sparkle diamonds
        diamond = [".A.", "AGA", ".A."]
        if frame % 2 == 0:
            c.stamp(5, 11 + oy, diamond)
            c.stamp(38, 8 + oy, ["G"])
            c.px(7, 23, 'g')
        else:
            c.stamp(6, 9 + oy, ["A"])
            c.stamp(37, 9 + oy, diamond)
            c.px(8, 19, 'G')

    elif expr == 'curious':
        # Crisp outlined floating cyan '?' mark cleared right of horn
        q_y = 2 + (0 if frame % 2 == 0 else 1)
        q_mark = [
            ".KKK.",
            "KgGgK",
            ".K.gK",
            "..gK.",
            "..K..",
            ".KAK.",
            "..K..",
        ]
        c.stamp(38, q_y, q_mark)
        if frame in (1, 3):
            c.px(36, q_y + 1, 'G')

    elif expr == 'mischievous':
        # Glint sparkle right beside the golden horn cuff!
        if frame in (0, 2):
            c.stamp(5, 9 + oy, [
                ".A.",
                "AGA",
                ".A.",
            ])
            c.px(36, 12, 'g')
        else:
            c.px(6, 10 + oy, 'G')
            c.stamp(35, 10 + oy, [".g.", "gGg", ".g."])

    elif expr == 'surprised':
        # Bold outlined gold/crimson '!' icon cleared cleanly above lantern
        bang_y = 1 if frame == 1 else 2
        bang = [
            "KKK",
            "KAK",
            "KCK",
            "KCK",
            ".K.",
            "KAK",
            ".K.",
        ]
        c.stamp(39, bang_y, bang)
        # Sharp mint shock ticks around left side of head
        if frame in (0, 1, 2):
            c.stamp(5, 10, ["G.", ".g"])
            c.stamp(5, 19, ["g."])
            c.stamp(3, 15, ["GG"])

    elif expr == 'talking':
        # Crisp broadcaster soundwave arcs ')' pulsing from the lantern mic!
        wx, wy = 43, 15
        if frame in (0, 2):
            c.stamp(wx, wy + 1, ["g", ".", "g"])
            c.px(wx + 1, wy + 2, 'G')
        else:
            c.stamp(wx, wy, ["g.", ".G", ".G", "g."])
            c.stamp(wx + 2, wy - 1, ["A.", ".a", ".a", ".a", "A."])
        c.px(6, 14 + (frame % 2), 'g')

    elif expr == 'annoyed':
        # Classic crimson manga anger vein '#' mark with crisp outline!
        ax, ay = 34, 8 + (0 if frame % 2 == 0 else 1)
        if frame % 2 == 0:
            vein = [
                ".PKP.",
                "KP.PK",
                ".PKP.",
            ]
        else:
            vein = [
                "CK.KC",
                ".PCP.",
                "CK.KC",
            ]
        c.stamp(ax, ay, vein)
        # Small huff puff tick on left
        if frame in (0, 2):
            c.stamp(6, 20, ["w.", ".m"])

    elif expr == 'excited':
        # High-energy dual gold/cyan star bursts!
        star_big = [
            "..A..",
            ".AGA.",
            "AGGGA",
            ".AGA.",
            "..A..",
        ]
        star_sm = [
            ".G.",
            "GgG",
            ".G.",
        ]
        if frame % 2 == 0:
            c.stamp(3, 8, star_big)
            c.stamp(39, 6, star_sm)
            c.px(7, 25, 'A')
            c.px(42, 24, 'G')
        else:
            c.stamp(4, 13, star_sm)
            c.stamp(38, 8, star_big)
            c.px(6, 6, 'G')
            c.px(40, 26, 'A')

    elif expr == 'sleeping':
        # Crisp rising pixel 'z', 'Z' letters clearly above the head
        z_sm = ["KKK", "gGg", ".g.", "gGg"]
        z_lg = ["KKKK", "gGGg", "..g.", ".g..", "gGGg"]
        if frame == 0:
            c.stamp(35, 11, z_sm)
        elif frame == 1:
            c.stamp(37, 8, z_lg)
        elif frame == 2:
            c.stamp(39, 4, z_lg)
            c.stamp(33, 12, ["jj", ".j", "jj"])
        else:
            c.stamp(40, 2, z_sm)
            c.stamp(34, 9, z_sm)


def build_frame(expr, frame):
    """Assemble one crisp 48x48 PixelCanvas for (expr, frame)."""
    body = PixelCanvas(FRAME_W, FRAME_H)

    # Vertical bob & horizontal shift per animation/frame
    ox, oy = 0, 0
    lantern_dx, lantern_dy = 0, 0

    if expr == 'idle':
        oy = [0, -1, -2, -1][frame]
        lantern_dy = [0, -2, -1, 1][frame]
    elif expr == 'blink':
        oy = [0, 0, -1, 0][frame]
        lantern_dy = [0, -1, -1, 0][frame]
    elif expr == 'happy':
        oy = [0, -2, 0, -1][frame]
        lantern_dy = [-1, -3, -1, -2][frame]
    elif expr == 'curious':
        ox = [0, -1, -1, 0][frame]
        oy = [0, -1, 0, -1][frame]
        lantern_dy = [-2, -1, -2, 0][frame]
    elif expr == 'mischievous':
        oy = [0, -1, 0, -1][frame]
        lantern_dy = [0, 1, -1, 0][frame]
    elif expr == 'surprised':
        oy = [-1, -3, -2, 0][frame]
        lantern_dx = [1, 2, 1, 0][frame]
        lantern_dy = [-2, -4, -3, -1][frame]
    elif expr == 'talking':
        oy = [0, -1, 0, -1][frame]
        lantern_dy = [-2, -3, -1, -2][frame]
    elif expr == 'annoyed':
        ox = [0, -1, 0, 1][frame]
        oy = [1, 1, 0, 1][frame]
        lantern_dy = [1, 2, 1, 2][frame]
    elif expr == 'excited':
        oy = [0, -3, -1, -2][frame]
        lantern_dy = [-2, -5, -2, -4][frame]
    elif expr == 'sleeping':
        oy = [2, 3, 3, 2][frame]
        lantern_dy = [4, 5, 5, 4][frame]

    # Base anchor inside 48x48
    bx = 10 + ox
    by = 6 + oy

    # 1. Rear fluttering scarf tails (drawn behind body edge)
    body.stamp(bx + 19, by + 22, TAIL_FRAMES[frame])

    # 2. Small dangling feet
    if expr == 'sleeping':
        body.stamp(bx + 6, by + 32, FEET_TUCK)
    elif expr in ('excited', 'surprised') and oy <= -2:
        body.stamp(bx + 6, by + 32, FEET_WIDE)
    elif frame in (1, 2) and expr in ('idle', 'happy'):
        body.stamp(bx + 6, by + 32, FEET_UP)
    else:
        body.stamp(bx + 6, by + 32, FEET_NEUTRAL)

    # 3. Torso
    body.stamp(bx + 5, by + 25, TORSO)

    # 4. Head & cheek silhouette
    body.stamp(bx + 1, by + 7, HEAD)

    # 5. Swept-back curved ribbed jade horns (with golden cuff on viewer's left)
    body.stamp(bx + 1, by - 1, HORN_LEFT)
    body.stamp(bx + 18, by + 0, HORN_RIGHT)

    # 6. Layered plum-crimson broadcaster scarf + golden clasp
    body.stamp(bx + 2, by + 20, SCARF_COLLAR)

    # 7. Small rounded arms (posed by mood!)
    if expr == 'happy':
        if frame % 2 == 0:
            body.stamp(bx - 1, by + 21, ARM_UP_L)
            body.stamp(bx + 21, by + 21, ARM_UP_R)
        else:
            body.stamp(bx - 1, by + 20, ARM_WAVE_L_HIGH)
            body.stamp(bx + 21, by + 20, ARM_WAVE_R_HIGH)
    elif expr == 'excited':
        if frame % 2 == 0:
            body.stamp(bx - 1, by + 19, ARM_WAVE_L_HIGH)
            body.stamp(bx + 21, by + 19, ARM_WAVE_R_HIGH)
        else:
            body.stamp(bx - 1, by + 22, ARM_UP_L)
            body.stamp(bx + 21, by + 22, ARM_UP_R)
    elif expr == 'surprised':
        body.stamp(bx - 2, by + 21, ARM_WIDE_L)
        body.stamp(bx + 22, by + 21, ARM_WIDE_R)
    elif expr == 'curious':
        body.stamp(bx + 2, by + 20, ARM_CHIN_L)   # left paw raised near chin
        body.stamp(bx + 21, by + 24, ARM_DOWN_R)
    elif expr == 'mischievous':
        body.stamp(bx + 1, by + 20, ARM_CHIN_L)
        body.stamp(bx + 21, by + 23, ARM_UP_R if frame % 2 else ARM_DOWN_R)
    elif expr == 'talking':
        if frame % 2 == 0:
            body.stamp(bx - 1, by + 22, ARM_UP_L)
            body.stamp(bx + 21, by + 24, ARM_DOWN_R)
        else:
            body.stamp(bx - 1, by + 24, ARM_DOWN_L)
            body.stamp(bx + 21, by + 21, ARM_UP_R)
    elif expr == 'annoyed':
        # Arms crossed firmly over scarf
        body.stamp(bx + 4, by + 25, ARM_CROSSED)
    elif expr == 'sleeping':
        # Cozy tucked paws
        body.stamp(bx + 3, by + 25, ARM_DOWN_L)
        body.stamp(bx + 18, by + 25, ARM_DOWN_R)
    else:  # idle / blink
        body.stamp(bx - 1, by + 24 + (1 if frame == 2 else 0), ARM_DOWN_L)
        body.stamp(bx + 21, by + 24 + (1 if frame == 1 else 0), ARM_DOWN_R)

    # 8. Add clean 1px outer silhouette outline to the character body
    body.add_outline('K')

    # 9. Draw expressive eyes, brows, blush & mouth onto the face mask
    draw_eyes_and_mouth(body, ox, oy, expr, frame)

    # 10. Floating Dokkaebi-Bul (Spirit Lantern Mic Orb) with its own clean 1px outline
    lantern = PixelCanvas(FRAME_W, FRAME_H)
    lx = 36 + lantern_dx
    ly = 16 + lantern_dy
    if expr in ('excited', 'talking') and frame % 2 == 1:
        lantern.stamp(lx - 1, ly - 1, LANTERN_BRIGHT)
    elif expr == 'sleeping':
        lantern.stamp(lx, ly + 1, LANTERN_DIM)
    else:
        lantern.stamp(lx, ly, LANTERN_NORMAL)
    lantern.add_outline('K')

    body.overlay_canvas(lantern)

    # 11. Hard-pixel reaction FX & floating magic sparks
    draw_reaction_fx(body, expr, frame, ox, oy)

    return body.to_image()


# ---------------------------------------------------------------------------
# Animation specification (all 10 required animations)
# ---------------------------------------------------------------------------
ANIMATIONS = [
    {'name': 'idle',        'label': 'Idle Float',    'durations': [260, 260, 260, 260], 'repeat': -1},
    {'name': 'blink',       'label': 'Blink',         'durations': [220, 80, 90, 120],   'repeat': 0},
    {'name': 'happy',       'label': 'Happy',         'durations': [180, 180, 180, 180], 'repeat': -1},
    {'name': 'curious',     'label': 'Curious',       'durations': [240, 240, 240, 240], 'repeat': -1},
    {'name': 'mischievous', 'label': 'Mischievous',   'durations': [220, 220, 220, 220], 'repeat': -1},
    {'name': 'surprised',   'label': 'Surprised',     'durations': [90, 110, 180, 160],  'repeat': 0},
    {'name': 'talking',     'label': 'Talking',       'durations': [130, 130, 130, 130], 'repeat': -1},
    {'name': 'annoyed',     'label': 'Annoyed',       'durations': [240, 240, 240, 240], 'repeat': -1},
    {'name': 'excited',     'label': 'Excited',       'durations': [110, 110, 110, 110], 'repeat': -1},
    {'name': 'sleeping',    'label': 'Sleeping',      'durations': [420, 420, 420, 420], 'repeat': -1},
]


# ---------------------------------------------------------------------------
# Export helpers & review sheet generators
# ---------------------------------------------------------------------------
def get_font(size=14, bold=False):
    candidates = [
        '/usr/share/fonts/dejavu-sans-fonts/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/liberation-sans/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/liberation-sans/LiberationSans-Regular.ttf',
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def make_silhouette(img, fill=(255, 255, 255, 255)):
    sil = Image.new('RGBA', img.size, (0, 0, 0, 0))
    src = img.load()
    dst = sil.load()
    for y in range(img.height):
        for x in range(img.width):
            if src[x, y][3] > 0:
                dst[x, y] = fill
    return sil


def draw_checker(draw, x0, y0, w, h, cell=12, c1=(36, 38, 56), c2=(46, 49, 72)):
    for yy in range(y0, y0 + h, cell):
        for xx in range(x0, x0 + w, cell):
            col = c1 if ((xx - x0) // cell + (yy - y0) // cell) % 2 == 0 else c2
            draw.rectangle([xx, yy, min(xx + cell - 1, x0 + w - 1), min(yy + cell - 1, y0 + h - 1)], fill=col)


def generate_all():
    SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    SHEETS_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEWS_DIR.mkdir(parents=True, exist_ok=True)

    cols = 4
    rows = len(ANIMATIONS)
    master = Image.new('RGBA', (cols * FRAME_W, rows * FRAME_H), (0, 0, 0, 0))
    all_frames = {}

    json_frames = []
    json_tags = []
    frame_cursor = 0

    for row_idx, anim in enumerate(ANIMATIONS):
        name = anim['name']
        anim_dir = SPRITES_DIR / name
        anim_dir.mkdir(parents=True, exist_ok=True)

        strip = Image.new('RGBA', (cols * FRAME_W, FRAME_H), (0, 0, 0, 0))
        frames = []

        start_idx = frame_cursor
        for col_idx in range(cols):
            img = build_frame(name, col_idx)
            frames.append(img)

            # Save individual transparent PNG sprite
            indiv_path = anim_dir / f'{name}_{col_idx}.png'
            img.save(indiv_path, format='PNG', optimize=True)

            # Paste into horizontal strip and master sheet
            strip.paste(img, (col_idx * FRAME_W, 0))
            master.paste(img, (col_idx * FRAME_W, row_idx * FRAME_H))

            # Record Aseprite-compatible JSON entry
            json_frames.append({
                'filename': f'{name}_{col_idx}',
                'animation': name,
                'frame': {'x': col_idx * FRAME_W, 'y': row_idx * FRAME_H, 'w': FRAME_W, 'h': FRAME_H},
                'rotated': False,
                'trimmed': False,
                'spriteSourceSize': {'x': 0, 'y': 0, 'w': FRAME_W, 'h': FRAME_H},
                'sourceSize': {'w': FRAME_W, 'h': FRAME_H},
                'duration': anim['durations'][col_idx],
            })
            frame_cursor += 1

        strip.save(SHEETS_DIR / f'{name}.png', format='PNG', optimize=True)
        all_frames[name] = frames

        json_tags.append({
            'name': name,
            'label': anim['label'],
            'from': start_idx,
            'to': frame_cursor - 1,
            'direction': 'forward',
            'repeat': anim['repeat'],
        })

    # Save master sprite sheet
    master_path = SHEETS_DIR / 'dalbi_master_sheet.png'
    master.save(master_path, format='PNG', optimize=True)

    # Save Aseprite-compatible metadata JSON
    metadata = {
        'character': {
            'name': 'Dalbi',
            'hangul': '달비',
            'role': 'Original Dokkaebi-Inspired Supernatural Broadcaster Companion',
            'frameWidth': FRAME_W,
            'frameHeight': FRAME_H,
            'pixelArt': True,
            'antialias': False,
            'imageRendering': 'pixelated',
            'paletteCount': len([k for k, v in PALETTE.items() if v is not None]),
        },
        'frames': json_frames,
        'meta': {
            'app': 'dalbi-pixel-art-generator',
            'version': '1.0',
            'image': 'sheets/dalbi_master_sheet.png',
            'format': 'RGBA8888',
            'size': {'w': master.width, 'h': master.height},
            'frameWidth': FRAME_W,
            'frameHeight': FRAME_H,
            'scale': '1',
            'frameTags': json_tags,
        },
    }
    json_path = OUT_ROOT / 'dalbi_spritesheet.json'
    json_path.write_text(json.dumps(metadata, indent=2), encoding='utf-8')

    # Build review showcase images
    create_design_showcase(all_frames)
    create_preview_sheet(all_frames)
    create_light_dark_check(all_frames)

    # Run automated pixel-art quality checks
    run_validations(master, all_frames)


def create_design_showcase(all_frames):
    """High-res Base Design Review Card: 1x, 2x, 3x, 6x, Silhouette Test, & Palette."""
    W, H = 980, 680
    bg = (19, 20, 34, 255)
    card = (28, 31, 52, 255)
    border = (65, 74, 125, 255)
    text_hi = (237, 242, 252, 255)
    text_dim = (155, 168, 204, 255)
    accent = (108, 224, 194, 255)

    img = Image.new('RGBA', (W, H), bg)
    d = ImageDraw.Draw(img)

    f_title = get_font(26, bold=True)
    f_sub = get_font(14)
    f_head = get_font(15, bold=True)
    f_sm = get_font(12)

    # Header (clean ASCII glyphs supported by DejaVu Sans)
    d.text((32, 22), 'DALBI  --  Base Character Design Review', fill=text_hi, font=f_title)
    d.text((32, 56), 'Original Dokkaebi-Inspired Supernatural Broadcaster  |  48x48 Native Grid  |  20-Color Palette  |  1-bit Hard Alpha', fill=accent, font=f_sub)

    base = all_frames['idle'][0]

    # Left Card: Hero 6x view on subtle dark checker
    d.rounded_rectangle([32, 92, 372, 466], radius=12, fill=card, outline=border, width=2)
    draw_checker(d, 58, 124, 288, 288, cell=16, c1=(33, 36, 58), c2=(42, 46, 72))
    hero = base.resize((48 * 6, 48 * 6), resample=Image.NEAREST)
    img.alpha_composite(hero, (58, 124))
    d.text((58, 426), '6x Integer Scale  (288x288 px)', fill=text_dim, font=f_sm)

    # Middle Top Card: 1x Native, 2x Companion, 3x Large + Silhouette
    d.rounded_rectangle([396, 92, 948, 306], radius=12, fill=card, outline=border, width=2)
    d.text((414, 104), 'Integer Scale & Readability Check', fill=text_hi, font=f_head)

    scales = [(1, 420, 184), (2, 502, 160), (3, 636, 134)]
    for s, sx, sy in scales:
        scaled = base.resize((48 * s, 48 * s), resample=Image.NEAREST)
        d.rectangle([sx - 4, sy - 4, sx + 48 * s + 3, sy + 48 * s + 3], fill=(22, 24, 40), outline=(52, 59, 94))
        img.alpha_composite(scaled, (sx, sy))
    d.text((414, 284), '1x (48px)', fill=text_dim, font=f_sm)
    d.text((516, 284), '2x (96px)', fill=text_dim, font=f_sm)
    d.text((674, 284), '3x (144px)', fill=text_dim, font=f_sm)

    # Silhouette test cleanly framed inside the card
    sil_dark = make_silhouette(base, (237, 242, 252, 255)).resize((48 * 2, 48 * 2), resample=Image.NEAREST)
    d.rectangle([824, 160, 927, 263], fill=(14, 13, 28), outline=(52, 59, 94))
    img.alpha_composite(sil_dark, (828, 164))
    d.text((826, 284), 'Silhouette Test', fill=text_dim, font=f_sm)

    # Middle Bottom Card: Color Palette Breakdown
    d.rounded_rectangle([396, 322, 948, 466], radius=12, fill=card, outline=border, width=2)
    d.text((414, 334), 'Limited Hue-Shifted Palette (20 Colors + Transparent)', fill=text_hi, font=f_head)

    py = 362
    col_x = 414
    for idx, (group_name, swatches) in enumerate(PALETTE_INFO):
        if idx == 4:
            col_x = 684
            py = 362
        d.text((col_x, py), group_name, fill=text_dim, font=f_sm)
        sx = col_x + 102
        for code, _label in swatches:
            rgb = PALETTE[code][:3]
            d.rectangle([sx, py - 2, sx + 30, py + 17], fill=rgb, outline=(14, 13, 28), width=2)
            sx += 34
        py += 25

    # Bottom Strip: Key Expressions Highlight (6 iconic poses at 2x integer scale)
    d.rounded_rectangle([32, 486, 948, 656], radius=12, fill=card, outline=border, width=2)
    d.text((50, 498), 'Character Consistency Highlights  --  2x Integer Scale (96x96)', fill=text_hi, font=f_head)
    showcase = [
        ('idle', 0, 'Idle'),
        ('happy', 0, 'Happy'),
        ('mischievous', 1, 'Mischievous'),
        ('talking', 1, 'Talking'),
        ('excited', 1, 'Excited'),
        ('sleeping', 2, 'Sleeping'),
    ]
    sx = 48
    for anim_name, f_idx, cap in showcase:
        sp = all_frames[anim_name][f_idx].resize((48 * 2, 48 * 2), resample=Image.NEAREST)
        d.rounded_rectangle([sx, 526, sx + 122, 642], radius=8, fill=(22, 24, 40), outline=(52, 59, 94))
        img.alpha_composite(sp, (sx + 13, 528))
        d.text((sx + 14, 624), cap, fill=text_dim, font=f_sm)
        sx += 150

    img.save(PREVIEWS_DIR / 'dalbi_base_design.png', format='PNG', optimize=True)


def create_preview_sheet(all_frames):
    """Full 10-animation x 4-frame review sprite sheet at 2x integer scale."""
    scale = 2
    fw, fh = FRAME_W * scale, FRAME_H * scale  # 96x96 per cell
    left_label_w = 210
    pad_x = 18
    pad_y = 12
    header_h = 84

    W = left_label_w + 4 * (fw + pad_x) + 32
    H = header_h + len(ANIMATIONS) * (fh + pad_y) + 28

    bg = (19, 20, 34, 255)
    row_bg = (28, 31, 52, 255)
    border = (60, 68, 112, 255)
    text_hi = (237, 242, 252, 255)
    text_dim = (155, 168, 204, 255)
    accent = (108, 224, 194, 255)

    img = Image.new('RGBA', (W, H), bg)
    d = ImageDraw.Draw(img)

    f_title = get_font(22, bold=True)
    f_sub = get_font(12)
    f_label = get_font(16, bold=True)
    f_sm = get_font(12)

    d.text((28, 18), 'DALBI  --  Complete Sprite Sheet Preview (10 Animations x 4 Frames)', fill=text_hi, font=f_title)
    d.text((28, 50), 'Frame size: 48x48 native PNG  |  Shown at 2x integer scale (96x96)  |  Checkerboard verifies alpha transparency & zero edge halos', fill=accent, font=f_sub)

    for r, anim in enumerate(ANIMATIONS):
        name = anim['name']
        ry = header_h + r * (fh + pad_y)
        d.rounded_rectangle([20, ry, W - 20, ry + fh], radius=8, fill=row_bg, outline=border, width=1)

        loop_txt = 'loop' if anim['repeat'] == -1 else 'once'
        dur_txt = '/'.join(str(x) for x in anim['durations']) + 'ms'
        d.text((34, ry + 18), f"{r + 1}. {anim['label']}", fill=text_hi, font=f_label)
        d.text((34, ry + 42), f"{name}.png  ({loop_txt})", fill=accent, font=f_sm)
        d.text((34, ry + 60), dur_txt, fill=text_dim, font=f_sm)

        for c in range(4):
            cx = left_label_w + c * (fw + pad_x)
            draw_checker(d, cx, ry, fw, fh, cell=12, c1=(35, 38, 58), c2=(44, 48, 72))
            frame_img = all_frames[name][c].resize((fw, fh), resample=Image.NEAREST)
            img.alpha_composite(frame_img, (cx, ry))
            d.text((cx + 4, ry + 2), f"F{c}", fill=(120, 132, 168), font=f_sm)

    img.save(PREVIEWS_DIR / 'dalbi_spritesheet_preview.png', format='PNG', optimize=True)


def create_light_dark_check(all_frames):
    """Side-by-side light-bg vs dark-bg halo verification image."""
    W, H = 760, 260
    img = Image.new('RGBA', (W, H), (24, 26, 42, 255))
    d = ImageDraw.Draw(img)
    f_head = get_font(15, bold=True)
    f_sm = get_font(12)

    # Dark half
    d.rectangle([0, 0, W // 2, H], fill=(18, 19, 32, 255))
    d.text((24, 16), 'Dark Website Background (#121320)', fill=(237, 242, 252), font=f_head)
    # Light half
    d.rectangle([W // 2, 0, W, H], fill=(244, 246, 250, 255))
    d.text((W // 2 + 24, 16), 'Light Website Background (#F4F6FA)', fill=(24, 26, 44), font=f_head)

    picks = [('idle', 0, 'Idle'), ('mischievous', 1, 'Smirk'), ('talking', 1, 'Talk')]
    for idx, (an, fi, lbl) in enumerate(picks):
        sp = all_frames[an][fi].resize((96, 96), resample=Image.NEAREST)
        x_d = 24 + idx * 116
        x_l = W // 2 + 24 + idx * 116
        img.alpha_composite(sp, (x_d, 72))
        d.text((x_d + 28, 182), lbl, fill=(170, 182, 214), font=f_sm)
        img.alpha_composite(sp, (x_l, 72))
        d.text((x_l + 28, 182), lbl, fill=(65, 74, 125), font=f_sm)

    d.text((24, 224), 'Hard 1-bit outline -- zero white or gray halos on either surface.', fill=(108, 224, 194), font=f_sm)
    d.text((W // 2 + 24, 224), 'Crisp silhouette & high readability at 2x integer scale.', fill=(46, 148, 150), font=f_sm)
    img.save(PREVIEWS_DIR / 'dalbi_bg_contrast_check.png', format='PNG', optimize=True)


def run_validations(master, all_frames):
    """Verify pixel-art hygiene: palette limit, 1-bit alpha, frame uniformity."""
    colors = set()
    semi_alpha = 0
    px = master.load()
    for y in range(master.height):
        for x in range(master.width):
            r, g, b, a = px[x, y]
            if 0 < a < 255:
                semi_alpha += 1
            if a == 255:
                colors.add((r, g, b))

    total_frames = sum(len(v) for v in all_frames.values())
    print(f'[OK] Generated {total_frames} individual sprites across {len(all_frames)} animations')
    print(f'[OK] Master sheet size: {master.width}x{master.height} px (4 cols x 10 rows of {FRAME_W}x{FRAME_H})')
    print(f'[OK] Unique opaque colors used: {len(colors)} (palette limit: 20)')
    print(f'[OK] Semi-transparent halo pixels: {semi_alpha} (must be 0)')
    assert semi_alpha == 0, 'Found semi-transparent halo pixels!'
    assert len(colors) <= 20, f'Palette exceeded 20 colors: {len(colors)}'


if __name__ == '__main__':
    generate_all()
