"""
Builds the track images ("dials") for the Legacy of Mars boards from the standard board images.

The standard board images (assets/board/mars*.png) are the dial with Mars in the middle. For the
Legacy boards the planet is cut out, so the board's own planet picture can go underneath, and the
temperature track is changed for glaciers: the ocean bonus at 0 °C is removed, the steps from 0 °C to
+8 °C get a light blue haze, and a "MELT" arrow runs alongside them, as on the printed Legacy boards.
On Mission 1 (Mars) oxygen starts at 2%, so the 0% and 1% steps are dimmed.

Run from the repository root: python3 scripts/legacy_dials.py
It writes assets/board/legacy-dial-*.png, which the client layers over assets/board/legacy-<planet>.png
(see src/styles/legacy.less), and src/styles/legacy-dials.less with the marker positions of the tracks
that differ from the standard ones.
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



# ---------------------------------------------------------------------------------------------------
# Mission 2, Ganymede: a 47-value temperature track (-150 to +2 °C) replaces the standard one. It runs
# further down the right side than the standard track (Ganymede has no ocean count to make room for),
# with small cells. Its bonuses are drawn beside it, as on the printed board. Oxygen starts at 1%.
# The cell angles are also written to src/styles/legacy-dials.less for the client's markers.
# ---------------------------------------------------------------------------------------------------
GANYMEDE_TEMPERATURES = (
    [-150, -145, -140, -135, -130, -125, -120, -115, -110, -105, -100] +
    [-96, -92, -88, -84, -80, -76, -72, -68, -64] +
    [-60, -57, -54, -51, -48, -45, -42, -39, -36, -33, -30] +
    list(range(-28, 3, 2)))
GANYMEDE_START, GANYMEDE_END = 75.0, -40.5  # the angles of -150 and +2
GANYMEDE_BONUSES = {
    -130: 'card', -115: 'heat-production', -100: 'tr', -96: 'steel', -76: 'heat-production',
    -64: 'steel', -48: 'tr', -42: 'titanium', -24: 'heat4', -20: 'heat4',
}
GANYMEDE_OXYGEN_BONUSES = {4: ('heat-production', 152.5), 12: ('temperature', 203.9)}
GANYMEDE_WIDTH, GANYMEDE_HEIGHT = 680, 625  # bigger than the standard image, so the icons beside the track fit
OXYGEN_0_FROM, OXYGEN_0_TO = 124.3, 130.3


def ganymede_angle(index):
    return GANYMEDE_START + (GANYMEDE_END - GANYMEDE_START) * index / (len(GANYMEDE_TEMPERATURES) - 1)


def clear_ring(im, r_inner, r_outer, a_from, a_to):
    clear = arc_band(im.size, DIAL_CX, DIAL_CY, r_inner, r_outer, a_from, a_to, (255, 255, 255, 255)).getchannel('A')
    alpha = im.getchannel('A')
    im.putalpha(Image.composite(Image.new('L', im.size, 0), alpha, clear.point(lambda v: 255 if v > 0 else 0)))


def clear_box(im, box):
    ImageDraw.Draw(im).rectangle(box, fill=(0, 0, 0, 0))


def lerp(c1, c2, t):
    return tuple(int(round(a + (b - a) * t)) for a, b in zip(c1, c2))


def ganymede_cell_colour(value):
    # Cold blue up to -30 °C, then the warm orange of the printed board up to +2 °C.
    if value <= -30:
        t = (value + 150) / 120
        return lerp((24, 52, 96), (66, 130, 190), t)
    t = (value + 28) / 30
    return lerp((178, 92, 44), (196, 58, 40), t)


def icon_image(name, size):
    def load(path, w, h):
        return Image.open(path).convert('RGBA').resize((w, h), Image.LANCZOS)
    canvas = Image.new('RGBA', (size + 8, size + 8), (0, 0, 0, 0))
    off = 4
    if name == 'heat-production':
        canvas.alpha_composite(load('assets/misc/production.png', size, size), (off, off))
        inner = int(size * 0.68)
        canvas.alpha_composite(load('assets/resources/heat.png', inner, inner), (off + (size - inner) // 2, off + (size - inner) // 2))
    elif name == 'card':
        w, h = int(size * 0.72), size
        card = load('assets/resources/card.png', w - 4, h - 4)
        frame = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(frame).rounded_rectangle((0, 0, w - 1, h - 1), radius=3, fill=(238, 238, 238, 255))
        frame.alpha_composite(card, (2, 2))
        canvas.alpha_composite(frame, (off + (size - w) // 2, off))
    elif name == 'tr':
        canvas.alpha_composite(load('assets/resources/tr.png', size, size), (off, off))
    elif name == 'steel':
        canvas.alpha_composite(load('assets/resources/steel.png', size, size), (off, off))
    elif name == 'titanium':
        canvas.alpha_composite(load('assets/resources/titanium.png', size, size), (off, off))
    elif name == 'temperature':
        canvas.alpha_composite(load('assets/global-parameters/temperature.png', int(size * 0.5), size), (off + size // 4, off))
    elif name == 'heat4':
        # House style: from 4 up, one icon with the number.
        canvas.alpha_composite(load('assets/resources/heat.png', size, size), (off, off))
        font = ImageFont.truetype(FONT, int(size * 0.62))
        d = ImageDraw.Draw(canvas)
        bbox = d.textbbox((0, 0), '4', font=font)
        tx = off + size / 2 - (bbox[2] - bbox[0]) / 2 - bbox[0]
        ty = off + size / 2 - (bbox[3] - bbox[1]) / 2 - bbox[1]
        d.text((tx, ty), '4', font=font, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(60, 20, 0, 255))
    shadow = canvas.getchannel('A').filter(ImageFilter.GaussianBlur(1.5))
    out = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    out.paste((0, 0, 0, 160), (0, 0), shadow)
    out.alpha_composite(canvas)
    return out


def pointer(im, angle, radius):
    """A small grey triangle pointing at the track, like the standard dial's."""
    s = SUPERSAMPLE
    layer = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    a = math.radians(angle)
    tip = ((DIAL_CX + (radius - 5) * math.cos(a)) * s, (DIAL_CY + (radius - 5) * math.sin(a)) * s)
    side = 5
    ta = a + math.pi / 2
    base_c = (DIAL_CX + (radius + 4) * math.cos(a), DIAL_CY + (radius + 4) * math.sin(a))
    b1 = ((base_c[0] + side * math.cos(ta)) * s, (base_c[1] + side * math.sin(ta)) * s)
    b2 = ((base_c[0] - side * math.cos(ta)) * s, (base_c[1] - side * math.sin(ta)) * s)
    d.polygon([tip, b1, b2], fill=(154, 154, 154, 255))
    im.alpha_composite(layer.resize(im.size, Image.LANCZOS))


def place_icon(im, name, angle, radius, size=20):
    icon = icon_image(name, size)
    a = math.radians(angle)
    x = DIAL_CX + radius * math.cos(a) - icon.width / 2
    y = DIAL_CY + radius * math.sin(a) - icon.height / 2
    im.alpha_composite(icon, (int(round(x)), int(round(y))))


def ganymede_track(im):
    n = len(GANYMEDE_TEMPERATURES)
    half = abs(GANYMEDE_END - GANYMEDE_START) / (n - 1) / 2
    r_in, r_out = DIAL_R - 15, DIAL_R + 15
    # A dark rim under the cells.
    im.alpha_composite(arc_band(im.size, DIAL_CX, DIAL_CY, r_in - 2, r_out + 2, GANYMEDE_START + half + 0.6, GANYMEDE_END - half - 0.6, (10, 18, 30, 235)))
    for i, value in enumerate(GANYMEDE_TEMPERATURES):
        a = ganymede_angle(i)
        colour = ganymede_cell_colour(value)
        # Lighter towards the outside edge, like the standard track's sheen.
        inner = arc_band(im.size, DIAL_CX, DIAL_CY, r_in, (r_in + r_out) / 2, a + half - 0.12, a - half + 0.12, colour + (255,))
        outer = arc_band(im.size, DIAL_CX, DIAL_CY, (r_in + r_out) / 2, r_out, a + half - 0.12, a - half + 0.12, lerp(colour, (255, 255, 255), 0.18) + (255,))
        im.alpha_composite(inner)
        im.alpha_composite(outer)
    # Thin separators every step and a tick on the outside edge, as on the printed track.
    s = SUPERSAMPLE
    lines = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(lines)
    for i in range(n + 1):
        a = math.radians(GANYMEDE_START + (GANYMEDE_END - GANYMEDE_START) * (i - 0.5) / (n - 1))
        p1 = ((DIAL_CX + r_in * math.cos(a)) * s, (DIAL_CY + r_in * math.sin(a)) * s)
        p2 = ((DIAL_CX + r_out * math.cos(a)) * s, (DIAL_CY + r_out * math.sin(a)) * s)
        d.line([p1, p2], fill=(0, 0, 0, 110), width=s)
    im.alpha_composite(lines.resize(im.size, Image.LANCZOS))


def ganymede_melt(im):
    n = len(GANYMEDE_TEMPERATURES)
    half = abs(GANYMEDE_END - GANYMEDE_START) / (n - 1) / 2
    first = ganymede_angle(GANYMEDE_TEMPERATURES.index(0)) + half
    last = GANYMEDE_END - half
    haze = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 17, DIAL_R + 17, first, last, (130, 205, 255, 150))
    im.alpha_composite(haze.filter(ImageFilter.GaussianBlur(1.5)))
    glow = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R + 14, DIAL_R + 22, first, last, (160, 215, 255, 110))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(3)))
    # A short arrow and the word MELT, beside the two top steps.
    r = DIAL_R + 31
    im.alpha_composite(arc_band(im.size, DIAL_CX, DIAL_CY, r - 5, r + 5, first + 2.5, last + 3, (70, 160, 235, 235)))
    s = SUPERSAMPLE
    head = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    hd = ImageDraw.Draw(head)

    def point(a, rr):
        return ((DIAL_CX + rr * math.cos(math.radians(a))) * s, (DIAL_CY + rr * math.sin(math.radians(a))) * s)
    hd.polygon([point(last - 0.5, r), point(last + 3.5, r - 10), point(last + 3.5, r + 10)], fill=(70, 160, 235, 235))
    im.alpha_composite(head.resize(im.size, Image.LANCZOS))
    font = ImageFont.truetype(FONT, 9 * s)
    bbox = font.getbbox('MELT')
    label = Image.new('RGBA', (bbox[2] - bbox[0] + 8 * s, bbox[3] - bbox[1] + 8 * s), (0, 0, 0, 0))
    ImageDraw.Draw(label).text((4 * s - bbox[0], 4 * s - bbox[1]), 'MELT', font=font, fill=(255, 255, 255, 255))
    mid = first + 9
    label = label.rotate(-(mid + 90), resample=Image.BICUBIC, expand=True)
    label = label.resize((label.width // s, label.height // s), Image.LANCZOS)
    cx = DIAL_CX + (r + 1) * math.cos(math.radians(mid))
    cy = DIAL_CY + (r + 1) * math.sin(math.radians(mid))
    im.alpha_composite(label, (int(round(cx - label.width / 2)), int(round(cy - label.height / 2))))


def ganymede_label(im):
    font = ImageFont.truetype(FONT, 22)
    d = ImageDraw.Draw(im)
    d.text((292, 566), "t°C", font=font, fill=(40, 150, 210, 255))


def build_ganymede(source):
    base = Image.open('assets/board/' + source).convert('RGBA')
    im = Image.new('RGBA', (GANYMEDE_WIDTH, GANYMEDE_HEIGHT), (0, 0, 0, 0))
    im.alpha_composite(base)
    cut_planet(im)
    # Clear the standard temperature track, its bonuses and pointers, the ocean count and the t°C label.
    clear_ring(im, DIAL_R - 22, DIAL_R + 60, -44.5, 66)
    clear_box(im, (260, 535, 470, 600))
    # Dim oxygen 0%.
    shade = arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 16, DIAL_R + 16, OXYGEN_0_FROM, OXYGEN_0_TO, (10, 14, 20, 170))
    track_alpha = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    shade.putalpha(Image.composite(shade.getchannel('A'), Image.new('L', im.size, 0), track_alpha))
    im.alpha_composite(shade)
    for _, (icon, angle) in GANYMEDE_OXYGEN_BONUSES.items():
        pointer(im, angle, DIAL_R + 22)
        place_icon(im, icon, angle, DIAL_R + 40)
    ganymede_track(im)
    ganymede_melt(im)
    # Bonuses: alternately nearer and further out where two are a step apart.
    previous = None
    for i, value in enumerate(GANYMEDE_TEMPERATURES):
        icon = GANYMEDE_BONUSES.get(value)
        if icon is None:
            continue
        a = ganymede_angle(i)
        radius = DIAL_R + 38
        if previous is not None and i - previous == 1:
            radius = DIAL_R + 62
        pointer(im, a, DIAL_R + 21)
        place_icon(im, icon, a, radius)
        previous = i
    ganymede_label(im)
    return im


def ganymede_less():
    """The client's marker positions for Ganymede's temperature track (see .pin-at-angle in globs.less)."""
    marker = 16
    cx, cy = DIAL_CX - 17, DIAL_CY - 14
    lines = [
        '// Generated by scripts/legacy_dials.py. Do not edit by hand.',
        '// Ganymede (Legacy of Mars): small markers along its 47-value temperature track.',
        '.board-cont--legacy-ganymede .global-numbers .global-numbers-temperature {',
        '  .global-numbers-value {',
        f'    width: {marker}px;',
        f'    height: {marker}px;',
        f'    line-height: {marker}px;',
        '    font-size: 8px;',
        '    border-radius: 3px;',
        '  }',
    ]
    for i, value in enumerate(GANYMEDE_TEMPERATURES):
        a = ganymede_angle(i)
        top = round(cy + DIAL_R * math.sin(math.radians(a)) - marker / 2)
        left = round(cx + DIAL_R * math.cos(math.radians(a)) - marker / 2)
        lines.append(f'  .val-{value} {{ position: absolute; margin: {top}px 0 0 {left}px; transform: rotate({round(a, 1)}deg); }}')
    lines.append('}')
    return '\n'.join(lines) + '\n'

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
    for variant, source in VARIANTS.items():
        build_ganymede(source).save(f'assets/board/legacy-dial-ganymede-{variant}.png', optimize=True)
    with open('src/styles/legacy-dials.less', 'w') as f:
        f.write(ganymede_less())
    # Mission 1's planet: the standard board's Mars, at the size it has on the dial.
    mars = Image.open('assets/board/mars-without-venus-track.png').convert('RGBA').crop((93, 86, 541, 534))
    mars.save('assets/board/legacy-mars.png', optimize=True)
