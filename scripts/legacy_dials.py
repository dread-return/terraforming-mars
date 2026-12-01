"""
Builds the track images ("dials") for the Legacy of Mars boards from the standard board images.

The standard board images (assets/board/mars*.png) are the dial with Mars in the middle. For the
Legacy boards the planet is cut out, so the board's own planet picture can go underneath, and the
temperature track is changed for glaciers: the ocean bonus at 0 °C is removed, the steps from 0 °C to
+8 °C get a light blue haze, and a "MELT" arrow runs alongside them, as on the printed Legacy boards.
On Mission 1 (Mars) oxygen starts at 2%, so the 0% and 1% steps are dimmed.

Run from the repository root: python3 scripts/legacy_dials.py
It writes assets/board/legacy-dial-*.png. The client layers them over assets/board/legacy-<planet>.png
(see src/styles/legacy.less).
"""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# The dial circle on the standard images (see the .pin-at-angle notes in src/styles/globs.less):
# centre (317, 314.2), radius 267.4. The planet disc is centred at (317, 310), radius 224.
DIAL_CX, DIAL_CY, DIAL_R = 317.0, 314.2, 267.4
PLANET_CX, PLANET_CY, PLANET_R = 317.0, 310.0, 225.5
# The temperature steps 0..+8 sit at these angles (degrees, clockwise from the right).
MELT_FROM, MELT_TO = -16.6, -42.0
# Oxygen 0% and 1%.
OXYGEN_DIM_FROM, OXYGEN_DIM_TO = 124.3, 136.4
# The ocean bonus icon printed outside the temperature track at 0 °C.
OCEAN_ICON = (607, 209, 17)
SUPERSAMPLE = 4
FONT = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'


def arc_band(size, cx, cy, r_inner, r_outer, a_from, a_to, fill):
    """An anti-aliased ring segment between two angles."""
    s = SUPERSAMPLE
    layer = Image.new('RGBA', (size[0] * s, size[1] * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    pts = []
    steps = 60
    lo, hi = min(a_from, a_to), max(a_from, a_to)
    for i in range(steps + 1):
        a = math.radians(lo + (hi - lo) * i / steps)
        pts.append(((cx + r_outer * math.cos(a)) * s, (cy + r_outer * math.sin(a)) * s))
    for i in range(steps, -1, -1):
        a = math.radians(lo + (hi - lo) * i / steps)
        pts.append(((cx + r_inner * math.cos(a)) * s, (cy + r_inner * math.sin(a)) * s))
    d.polygon(pts, fill=fill)
    return layer.resize(size, Image.LANCZOS)


def cut_planet(im):
    s = SUPERSAMPLE
    mask = Image.new('L', (im.width * s, im.height * s), 255)
    ImageDraw.Draw(mask).ellipse(
        ((PLANET_CX - PLANET_R) * s, (PLANET_CY - PLANET_R) * s, (PLANET_CX + PLANET_R) * s, (PLANET_CY + PLANET_R) * s), fill=0)
    mask = mask.resize(im.size, Image.LANCZOS)
    alpha = im.getchannel('A')
    alpha = Image.composite(alpha, Image.new('L', im.size, 0), mask)
    im.putalpha(alpha)


def remove_ocean_icon(im):
    x, y, r = OCEAN_ICON
    d = ImageDraw.Draw(im)
    d.ellipse((x - r, y - r, x + r, y + r), fill=(0, 0, 0, 0))
    # And the little grey pointer between it and the track.
    clear = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R + 15, DIAL_R + 40, -12, -28, (255, 255, 255, 255)).getchannel('A')
    alpha = im.getchannel('A')
    im.putalpha(Image.composite(Image.new('L', im.size, 0), alpha, clear.point(lambda v: 255 if v > 0 else 0)))


def melt_haze(im):
    # Light blue over the track steps 0..+8, only where the track is drawn.
    haze = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 17, DIAL_R + 17, MELT_FROM, MELT_TO, (120, 195, 255, 115))
    haze = haze.filter(ImageFilter.GaussianBlur(2.5))
    track_alpha = im.getchannel('A')
    haze_alpha = Image.composite(haze.getchannel('A'), Image.new('L', im.size, 0), track_alpha.point(lambda v: 255 if v > 40 else 0))
    haze.putalpha(haze_alpha)
    im.alpha_composite(haze)
    # A soft glow just outside the track, like the printed haze.
    glow = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R + 14, DIAL_R + 22, MELT_FROM, MELT_TO, (160, 215, 255, 110))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(3)))


def melt_arrow(im):
    # A light blue arrow outside the track from 0 °C to +8 °C, with MELT written along it.
    r = DIAL_R + 31
    band = arc_band(im.size, DIAL_CX, DIAL_CY, r - 6, r + 6, MELT_FROM + 1, MELT_TO + 4, (70, 160, 235, 235))
    im.alpha_composite(band)
    s = SUPERSAMPLE
    head = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(head)
    tip_a = math.radians(MELT_TO - 1.5)
    base_a = math.radians(MELT_TO + 4)

    def point(a, rr):
        return ((DIAL_CX + rr * math.cos(a)) * s, (DIAL_CY + rr * math.sin(a)) * s)
    d.polygon([point(tip_a, r), point(base_a, r - 11), point(base_a, r + 11)], fill=(70, 160, 235, 235))
    im.alpha_composite(head.resize(im.size, Image.LANCZOS))

    # The word, rotated to follow the arc (reading upwards).
    font = ImageFont.truetype(FONT, 10 * s)
    text = 'MELT'
    bbox = font.getbbox(text)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    label = Image.new('RGBA', (tw + 8 * s, th + 8 * s), (0, 0, 0, 0))
    ImageDraw.Draw(label).text((4 * s - bbox[0], 4 * s - bbox[1]), text, font=font, fill=(255, 255, 255, 255))
    mid = (MELT_FROM + MELT_TO) / 2 + 1
    label = label.rotate(-(mid + 90), resample=Image.BICUBIC, expand=True)
    label = label.resize((label.width // s, label.height // s), Image.LANCZOS)
    cx = DIAL_CX + r * math.cos(math.radians(mid))
    cy = DIAL_CY + r * math.sin(math.radians(mid))
    im.alpha_composite(label, (int(round(cx - label.width / 2)), int(round(cy - label.height / 2))))


def dim_oxygen_start(im):
    shade = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 16, DIAL_R + 16, OXYGEN_DIM_FROM, OXYGEN_DIM_TO, (10, 14, 20, 170))
    track_alpha = im.getchannel('A')
    alpha = Image.composite(shade.getchannel('A'), Image.new('L', im.size, 0), track_alpha.point(lambda v: 255 if v > 40 else 0))
    shade.putalpha(alpha)
    im.alpha_composite(shade)


VARIANTS = {
    'venus': 'mars.png',
    'no-venus': 'mars-without-venus.png',
    'no-venus-track': 'mars-without-venus-track.png',
    'venus2': 'mars-venus2.png',
}

if __name__ == '__main__':
    for variant, source in VARIANTS.items():
        im = Image.open('assets/board/' + source).convert('RGBA')
        cut_planet(im)
        remove_ocean_icon(im)
        melt_haze(im)
        melt_arrow(im)
        dim_oxygen_start(im)
        im.save(f'assets/board/legacy-dial-mars-{variant}.png', optimize=True)
    # Mission 1's planet: the standard board's Mars, at the size it has on the dial.
    mars = Image.open('assets/board/mars-without-venus-track.png').convert('RGBA').crop((93, 86, 541, 534))
    mars.save('assets/board/legacy-mars.png', optimize=True)
