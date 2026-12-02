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


def pointer(im, angle, radius, outward=False):
    """A small grey triangle pointing at the track, like the standard dial's. Outward ones sit inside the ring."""
    s = SUPERSAMPLE
    layer = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    a = math.radians(angle)
    sign = -1 if outward else 1
    tip = ((DIAL_CX + (radius - 5 * sign) * math.cos(a)) * s, (DIAL_CY + (radius - 5 * sign) * math.sin(a)) * s)
    side = 4 if outward else 5
    ta = a + math.pi / 2
    base_c = (DIAL_CX + (radius + 4 * sign) * math.cos(a), DIAL_CY + (radius + 4 * sign) * math.sin(a))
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


# ---------------------------------------------------------------------------------------------------
# Mission 3, Medea: oxygen 7% to 23% (17 cells), temperature -20 to +8 °C (the standard cells, with
# -30 to -22 removed), and radiation protection 10 to 36 µT (14 cells) along the bottom, where the
# ocean count usually is. The new cells are resampled cell by cell from the standard dial's own art
# (radiation from the temperature cells, recoloured purple), so they look like the other tracks.
# ---------------------------------------------------------------------------------------------------
STD_OXYGEN_ANGLES = [127.3, 133.2, 139.9, 146.5, 152.5, 159, 165.3, 171.9, 178.3, 184.8, 191.1, 197.5, 203.9, 210.2, 216.5]
STD_TEMPERATURE_ANGLES = [55.6, 50.3, 45.6, 40.6, 35.7, 30.6, 25.7, 20.6, 15.8, 10.8, 5.7, 0.8, -4.1, -9.3, -14.1, -19.2, -24.3, -29.3, -34.1, -39.4]
MEDEA_OXYGEN = list(range(7, 24))
MEDEA_OXYGEN_FROM, MEDEA_OXYGEN_TO = 121.5, 216.5
MEDEA_RADIATION = list(range(10, 37, 2))
# 14 cells of 5.64° (26 px, the size of a marker) between 36.4° and 115.4°: 10 µT at the right, 36 µT at the left.
MEDEA_RADIATION_FROM, MEDEA_RADIATION_TO = 39.22, 112.58
MEDEA_OXYGEN_BONUSES = {10: 'temperature', 16: 'radiation', 21: 'animal'}
MEDEA_TEMPERATURE_BONUSES = {-12: 'plant-production', -6: 'orbit'}
MEDEA_RADIATION_BONUSES = {14: 1, 18: 1, 20: 1, 22: 1, 28: 2, 34: 3}


def spread(a_from, a_to, n):
    return [a_from + (a_to - a_from) * i / (n - 1) for i in range(n)]


def sample_colour(source, angle):
    """The average colour of the source track around `angle`, away from its edges and separators."""
    px = source.load()
    total, count = [0, 0, 0], 0
    for r in (DIAL_R + dr for dr in range(-8, 9, 2)):
        for da in (-0.8, -0.4, 0, 0.4, 0.8):
            a = math.radians(angle + da)
            x, y = int(DIAL_CX + r * math.cos(a)), int(DIAL_CY + r * math.sin(a))
            c = px[x, y]
            if c[3] > 200:
                for i in range(3):
                    total[i] += c[i]
                count += 1
    return tuple(int(t / max(count, 1)) for t in total) + (255,)


def ring_polygon(d, r_in, r_out, a0, a1, fill):
    """Draws an annular segment on a supersampled ImageDraw."""
    s = SUPERSAMPLE
    steps = max(4, int(abs(a1 - a0) * 3))
    pts = []
    for i in range(steps + 1):
        a = math.radians(a0 + (a1 - a0) * i / steps)
        pts.append(((DIAL_CX + r_out * math.cos(a)) * s, (DIAL_CY + r_out * math.sin(a)) * s))
    for i in range(steps, -1, -1):
        a = math.radians(a0 + (a1 - a0) * i / steps)
        pts.append(((DIAL_CX + r_in * math.cos(a)) * s, (DIAL_CY + r_in * math.sin(a)) * s))
    d.polygon(pts, fill=fill)


def shade(colour, factor):
    return tuple(max(0, min(255, int(c * factor))) for c in colour[:3]) + (colour[3],)


def cell_width(angles):
    return (angles[-1] - angles[0]) / (len(angles) - 1)


def draw_cells(im, source, src_angles, dst_angles, recolour=None, ticks=None, lift=None):
    """
    Draws a track of evenly spaced cells, centred on `dst_angles`, so they line up exactly with the
    value markers. Each cell takes its colour from the matching cell of the standard track, with a
    soft inner-to-outer shading, dark separators, and (oxygen) the small ticks at its inner edge.
    """
    s = SUPERSAMPLE
    layer = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r_in, r_out = DIAL_R - 16, DIAL_R + 16
    w = cell_width(dst_angles)
    m, n = len(src_angles), len(dst_angles)
    bands = 8
    for k, a in enumerate(dst_angles):
        colour = sample_colour(source, src_angles[round(k * (m - 1) / (n - 1))])
        if recolour is not None:
            colour = recolour(colour)
        if lift is not None:
            colour = tuple(int(c * 0.75 + l * 0.25) for c, l in zip(colour[:3], lift)) + (255,)
        for b in range(bands):
            r0 = r_in + (r_out - r_in) * b / bands
            r1 = r_in + (r_out - r_in) * (b + 1) / bands + 0.3
            ring_polygon(d, r0, r1, a - w / 2, a + w / 2, shade(colour, 0.78 + 0.34 * b / (bands - 1)))
    sep = 0.75 * 57.3 / DIAL_R  # a 1.5px separator
    for k in range(n + 1):
        b = dst_angles[0] - w / 2 + k * w
        ring_polygon(d, r_in, r_out, b - sep, b + sep, (8, 14, 24, 235))
        if ticks is not None and 0 < k < n:
            ring_polygon(d, r_in + 1.5, r_in + 7, b - sep * 0.9, b + sep * 0.9, ticks)
    a0, a1 = dst_angles[0] - w / 2, dst_angles[-1] + w / 2
    ring_polygon(d, r_in, r_in + 1.4, a0, a1, (8, 14, 24, 200))
    ring_polygon(d, r_out - 1.4, r_out, a0, a1, (8, 14, 24, 200))
    im.alpha_composite(layer.resize(im.size, Image.LANCZOS))


def to_purple(px):
    import colorsys
    r, g, b, a = px
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    nr, ng, nb = colorsys.hls_to_rgb(0.77, min(1, l * 1.05), min(1, s * 0.9 + 0.1))
    return (int(nr * 255), int(ng * 255), int(nb * 255), a)


def medea_icon(name, size):
    if name == 'plant-production':
        canvas = Image.new('RGBA', (size + 8, size + 8), (0, 0, 0, 0))
        prod = Image.open('assets/misc/production.png').convert('RGBA').resize((size, size), Image.LANCZOS)
        inner = int(size * 0.68)
        plant = Image.open('assets/resources/plant.png').convert('RGBA').resize((inner, inner), Image.LANCZOS)
        canvas.alpha_composite(prod, (4, 4))
        canvas.alpha_composite(plant, (4 + (size - inner) // 2, 4 + (size - inner) // 2))
    elif name == 'orbit':
        # A small planet with an orbit ring: one step for your ship towards the planets in orbit.
        canvas = Image.new('RGBA', (size + 8, size + 8), (0, 0, 0, 0))
        planet = Image.open('assets/colonies-planets/europa.png').convert('RGBA')
        side = min(planet.size)
        planet = planet.crop(((planet.width - side) // 2, (planet.height - side) // 2, (planet.width + side) // 2, (planet.height + side) // 2))
        planet = planet.resize((size - 4, size - 4), Image.LANCZOS)
        mask = Image.new('L', planet.size, 0)
        ImageDraw.Draw(mask).ellipse((0, 0, planet.width - 1, planet.height - 1), fill=255)
        planet.putalpha(mask)
        d = ImageDraw.Draw(canvas)
        d.rounded_rectangle((1, 1, size + 6, size + 6), radius=4, fill=(20, 30, 50, 255), outline=(120, 170, 230, 255))
        canvas.alpha_composite(planet, (6, 6))
        d.ellipse((2, size // 2, size + 5, size // 2 + 8), outline=(170, 210, 255, 255), width=1)
    elif name in ('radiation', 'animal', 'plant'):
        canvas = Image.new('RGBA', (size + 8, size + 8), (0, 0, 0, 0))
        img = Image.open(f'assets/resources/{name}.png').convert('RGBA').resize((size, size), Image.LANCZOS)
        canvas.alpha_composite(img, (4, 4))
    else:
        return icon_image(name, size)
    shadow = canvas.getchannel('A').filter(ImageFilter.GaussianBlur(1.5))
    out = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    out.paste((0, 0, 0, 160), (0, 0), shadow)
    out.alpha_composite(canvas)
    return out


def place_medea_icon(im, name, angle, radius, size=20):
    icon = medea_icon(name, size)
    a = math.radians(angle)
    im.alpha_composite(icon, (int(round(DIAL_CX + radius * math.cos(a) - icon.width / 2)), int(round(DIAL_CY + radius * math.sin(a) - icon.height / 2))))


def track_ends(im, angles):
    """Dark rounded ends just outside the first and last cells, so a track doesn't stop abruptly."""
    w = cell_width(angles)
    lo, hi = angles[0] - w / 2, angles[-1] + w / 2
    im.alpha_composite(arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 16, DIAL_R + 16, lo - 1.4, lo, (12, 20, 32, 230)))
    im.alpha_composite(arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 16, DIAL_R + 16, hi, hi + 1.4, (12, 20, 32, 230)))


def text_label(im, text, angle, radius, size=18, colour=(40, 150, 210, 255)):
    font = ImageFont.truetype(FONT, size)
    d = ImageDraw.Draw(im)
    bbox = d.textbbox((0, 0), text, font=font)
    x = DIAL_CX + radius * math.cos(math.radians(angle)) - (bbox[2] - bbox[0]) / 2 - bbox[0]
    y = DIAL_CY + radius * math.sin(math.radians(angle)) - (bbox[3] - bbox[1]) / 2 - bbox[1]
    d.text((x, y), text, font=font, fill=colour)


def build_medea(source):
    base = Image.open('assets/board/' + source).convert('RGBA')
    im = Image.new('RGBA', (GANYMEDE_WIDTH, GANYMEDE_HEIGHT), (0, 0, 0, 0))
    im.alpha_composite(base)
    cut_planet(im)
    remove_ocean_icon(im)
    # Clear the oxygen track, the bottom (ocean count, labels) and the temperature track below -20 °C.
    clear_ring(im, DIAL_R - 22, DIAL_R + 62, 117, 220.5)
    clear_ring(im, DIAL_R - 22, DIAL_R + 62, 33.2, 117)
    clear_box(im, (150, 520, 480, 625))
    clear_box(im, (98, 120, 135, 150))  # the standard oxygen track's end tag
    clear_ring(im, DIAL_R + 17, DIAL_R + 62, 22, 33.2)  # the heat production bonus at -20 °C
    # Oxygen 7..23 and radiation 10..36, coloured from the standard cells.
    oxygen_angles = spread(MEDEA_OXYGEN_FROM, MEDEA_OXYGEN_TO, len(MEDEA_OXYGEN))
    draw_cells(im, base, STD_OXYGEN_ANGLES, oxygen_angles, ticks=(226, 120, 64, 255), lift=(40, 120, 160))
    track_ends(im, oxygen_angles)
    radiation_angles = spread(MEDEA_RADIATION_FROM, MEDEA_RADIATION_TO, len(MEDEA_RADIATION))
    draw_cells(im, base, STD_TEMPERATURE_ANGLES, radiation_angles, to_purple)
    track_ends(im, radiation_angles)
    # The temperature track now starts at -20 °C.
    im.alpha_composite(arc_band(im.size, DIAL_CX, DIAL_CY, DIAL_R - 16, DIAL_R + 16, 33.1, 34.5, (12, 20, 32, 230)))
    melt_haze(im)
    melt_arrow(im)
    # Bonuses.
    for value, icon in MEDEA_OXYGEN_BONUSES.items():
        a = oxygen_angles[MEDEA_OXYGEN.index(value)]
        pointer(im, a, DIAL_R + 22)
        place_medea_icon(im, icon, a, DIAL_R + 40)
    for value, icon in MEDEA_TEMPERATURE_BONUSES.items():
        a = STD_TEMPERATURE_ANGLES[list(range(-30, 9, 2)).index(value)]
        pointer(im, a, DIAL_R + 22)
        place_medea_icon(im, icon, a, DIAL_R + 40)
    # The radiation bonuses sit inside the ring (there is no room below the dial), each with a pointer
    # at the step that gives it.
    for value, count in MEDEA_RADIATION_BONUSES.items():
        a = radiation_angles[MEDEA_RADIATION.index(value)]
        pointer(im, a, DIAL_R - 23, outward=True)
        for i in range(count):
            place_medea_icon(im, 'plant', a + (i - (count - 1) / 2) * 4.0, DIAL_R - 36, 13)
    text_label(im, 'µT', 90, DIAL_R + 30, 20, (178, 110, 220, 255))
    text_label(im, 'O', 121, DIAL_R + 30, 20)
    text_label(im, '2', 119.2, DIAL_R + 34, 12)
    return im


def medea_less():
    cx, cy = DIAL_CX - 17, DIAL_CY - 14
    lines = [
        '// Medea (Legacy of Mars): oxygen 7% to 23% and radiation protection 10 to 36 µT. Temperature uses',
        '// the standard positions.',
        '.board-cont--legacy-medea .global-numbers {',
    ]
    # The radiation cells are 26 px wide, so its markers are a little smaller than the standard 26 px.
    for name, values, angles, rot, size in (
        ('oxygen', MEDEA_OXYGEN, spread(MEDEA_OXYGEN_FROM, MEDEA_OXYGEN_TO, len(MEDEA_OXYGEN)), 180.6, 26),
        ('radiation', MEDEA_RADIATION, spread(MEDEA_RADIATION_FROM, MEDEA_RADIATION_TO, len(MEDEA_RADIATION)), 90, 22),
    ):
        lines.append(f'  .global-numbers-{name} {{')
        if name == 'radiation':
            lines.append('    position: absolute;')
            lines.append(f'    .global-numbers-value {{ width: {size}px; height: {size}px; line-height: {size}px; font-size: 13px; }}')
        for value, a in zip(values, angles):
            top = round(cy + DIAL_R * math.sin(math.radians(a)) - size / 2, 1)
            left = round(cx + DIAL_R * math.cos(math.radians(a)) - size / 2, 1)
            lines.append(f'    .val-{value} {{ position: absolute; margin: {top}px 0 0 {left}px; transform: rotate({round(a - rot, 1)}deg); }}')
        lines.append('  }')
    lines.append('}')
    return '\n'.join(lines) + '\n'


def medea_planet():
    """Medea is fictional: the standard board's Mars, turned pale gold with icy streaks on its western side."""
    import colorsys
    mars = Image.open('assets/board/legacy-mars.png').convert('RGBA')
    px = mars.load()
    w, h = mars.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            hh, ll, ss = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            west = max(0.0, 1 - x / (w * 0.55))
            hh = 0.10 + 0.02 * (1 - west)
            ss = ss * (0.75 - 0.45 * west)
            ll = min(1.0, ll * (1.12 + 0.55 * west) + 0.04)
            nr, ng, nb = colorsys.hls_to_rgb(hh, ll, ss)
            px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    # Only the disc: the corners of the crop still hold bits of the standard dial.
    mask = Image.new('L', (w * SUPERSAMPLE, h * SUPERSAMPLE), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, w * SUPERSAMPLE - 1, h * SUPERSAMPLE - 1), fill=255)
    mask = mask.resize((w, h), Image.LANCZOS)
    mars.putalpha(Image.composite(mars.getchannel('A'), Image.new('L', (w, h), 0), mask))
    return mars


# ---------------------------------------------------------------------------------------------------
# Mission 4, Proxima: the large dial (Amazonis Planitia's, for its 78-space map). Oxygen runs 0 to 14%
# on the large oxygen track's first 15 steps (the rest is cut off). Proxima has no temperature track:
# the large temperature track's first 17 steps become the radiation protection track (0 to 32 µT),
# recoloured purple, and the rest is cut off. The large dial's own bonuses are replaced by Proxima's.
# ---------------------------------------------------------------------------------------------------
LARGE_DIAL = (370.0, 365.2, 313.9)
PROXIMA_PLANET = (370.0, 351.0, 270.0)  # where the planet image goes (it is drawn 540 px wide)
LARGE_OXYGEN_ANGLES = [110, 116.1, 122, 128, 134, 140.1, 145.9, 152.1, 158, 164, 169.9, 176, 182, 188.1, 194]  # 0..14
LARGE_TEMPERATURE_ANGLES = [70.1, 65.1, 60.2, 55.2, 50.4, 45.5, 40.5, 35.6, 30.6, 25.8, 20.9, 16, 11, 6.2, 1.2, -3.7, -8.6]
PROXIMA_RADIATION = list(range(0, 33, 2))
PROXIMA_OXYGEN_BONUSES = {6: 'radiation', 11: 'radiation'}
PROXIMA_RADIATION_BONUSES = {6: ('plant-production', 1), 12: ('plant-production', 1), 20: ('plant', 3), 28: ('plant', 3)}
PROXIMA_VARIANTS = {
    'venus': 'mars-large.png',
    'no-venus': 'mars-large-without-venus.png',
    'no-venus-track': 'mars-large-without-venus-track.png',
    'venus2': 'mars-large-venus2.png',
}


class large_dial:
    """Points the drawing helpers at the large dial while building Proxima."""

    def __enter__(self):
        g = globals()
        self.saved = {k: g[k] for k in ('DIAL_CX', 'DIAL_CY', 'DIAL_R', 'PLANET_CX', 'PLANET_CY', 'PLANET_R')}
        g['DIAL_CX'], g['DIAL_CY'], g['DIAL_R'] = LARGE_DIAL
        g['PLANET_CX'], g['PLANET_CY'], g['PLANET_R'] = PROXIMA_PLANET
        return self

    def __exit__(self, *args):
        globals().update(self.saved)


def band_cap(im, angle):
    """The white outline across the end of a large-dial track, like its other ends."""
    s = SUPERSAMPLE
    layer = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    a = math.radians(angle)
    r0, r1 = DIAL_R - 15, DIAL_R + 15
    d.line([((DIAL_CX + r0 * math.cos(a)) * s, (DIAL_CY + r0 * math.sin(a)) * s),
            ((DIAL_CX + r1 * math.cos(a)) * s, (DIAL_CY + r1 * math.sin(a)) * s)], fill=(235, 235, 235, 255), width=2 * s)
    im.alpha_composite(layer.resize(im.size, Image.LANCZOS))


def recolour_radiation(im, a_from, a_to):
    """Turns the track between the two angles purple, darker at the bottom, keeping its white outline."""
    import colorsys
    px = im.load()
    lo, hi = min(a_from, a_to), max(a_from, a_to)
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, alpha = px[x, y]
            if alpha == 0:
                continue
            dx, dy = x + 0.5 - DIAL_CX, y + 0.5 - DIAL_CY
            dist = math.hypot(dx, dy)
            if dist < DIAL_R - 18 or dist > DIAL_R + 18:
                continue
            phi = math.degrees(math.atan2(dy, dx))
            if not lo <= phi <= hi:
                continue
            h, l, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if sat < 0.2 and l > 0.6:
                continue  # the white outline
            t = min(1.0, max(0.0, (a_from - phi) / (a_from - a_to)))  # 0 at the bottom, 1 at the top
            nl = 0.22 + 0.30 * t
            nr, ng, nb = colorsys.hls_to_rgb(0.78 - 0.04 * t, nl, 0.62)
            px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), alpha)


# Proxima's own tracks on the large dial, drawn fresh so they end exactly at their last steps, and
# placed symmetrically: oxygen's top end mirrors radiation's (5° steps, 27 px cells). The Venus track
# keeps the large dial's band, with 0 to 30% spread along the whole of it (Amazonis Planitia's goes
# on to 33%).
PROXIMA_STEP = 5.0
PROXIMA_OXYGEN_TOP = 214.0  # oxygen's top edge; radiation's is its mirror, 180 - 214 = -34
PROXIMA_OXYGEN_ANGLES = [PROXIMA_OXYGEN_TOP - PROXIMA_STEP / 2 - PROXIMA_STEP * (14 - i) for i in range(15)]  # 0..14
PROXIMA_RADIATION_ANGLES = [180 - PROXIMA_OXYGEN_TOP + PROXIMA_STEP / 2 + PROXIMA_STEP * (16 - i) for i in range(17)]  # 0..32
LARGE_VENUS_FROM, LARGE_VENUS_TO = 228.0, 312.0
PROXIMA_VENUS = list(range(0, 31, 2))
PROXIMA_VENUS_ANGLES = [LARGE_VENUS_FROM + (LARGE_VENUS_TO - LARGE_VENUS_FROM) * i / (len(PROXIMA_VENUS) - 1) for i in range(len(PROXIMA_VENUS))]
# The large dial's Venus bonus icons (with their pointers): boxes in the image, and the angle each is at.
LARGE_VENUS_CARD = ((205, 14, 251, 63), 246.7)
LARGE_VENUS_COLONY = ((324, 0, 358, 37), 265.3)
LARGE_VENUS_TR = ((409, 0, 448, 39), 279.3)


def move_icon(im, source, box, from_angle, to_angle):
    """Moves an icon (cut from `source`, outside the track only) round the dial from one angle to another, keeping its distance."""
    outside = source.copy()
    clear_ring(outside, 0, DIAL_R + 29, -180, 180)
    clear_ring(outside, 0, DIAL_R + 29, 180, 540)
    crop = outside.crop(box)
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    r = math.hypot(cx - DIAL_CX, cy - DIAL_CY)
    tx = DIAL_CX + r * math.cos(math.radians(to_angle))
    ty = DIAL_CY + r * math.sin(math.radians(to_angle))
    im.alpha_composite(crop, (int(round(tx - crop.width / 2)), int(round(ty - crop.height / 2))))


def clear_grey_pointers(im, a_from, a_to):
    """Removes the grey pointer triangles just outside the track, between two angles."""
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            dist = math.hypot(x + 0.5 - DIAL_CX, y + 0.5 - DIAL_CY)
            if not DIAL_R + 20.5 <= dist <= DIAL_R + 31:
                continue
            phi = math.degrees(math.atan2(y + 0.5 - DIAL_CY, x + 0.5 - DIAL_CX)) % 360
            if not a_from <= phi <= a_to:
                continue
            # The pointers are grey, and their antialiased edges darker grey; the band's outline is near white.
            if abs(r - g) < 14 and abs(g - b) < 14 and 20 < r < 205:
                px[x, y] = (0, 0, 0, 0)


def large_band(im, a_from, a_to, colour_at):
    """A large-dial track: a ring segment shaded by `colour_at(t)` (t from 0 at a_from to 1 at a_to), outlined in white."""
    s = SUPERSAMPLE
    layer = Image.new('RGBA', (im.width * s, im.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r_in, r_out = DIAL_R - 15, DIAL_R + 15
    steps = max(8, int(abs(a_to - a_from) * 4))
    for i in range(steps):
        a0 = a_from + (a_to - a_from) * i / steps
        a1 = a_from + (a_to - a_from) * (i + 1.15) / steps
        ring_polygon(d, r_in, r_out, a0, a1, colour_at((i + 0.5) / steps))
    white = (235, 235, 235, 255)
    lo, hi = min(a_from, a_to), max(a_from, a_to)
    for r in (r_in, r_out):
        ring_polygon(d, r - 1, r + 1, lo, hi, white)
    for a in (lo, hi):
        rad = math.radians(a)
        d.line([((DIAL_CX + (r_in - 1) * math.cos(rad)) * s, (DIAL_CY + (r_in - 1) * math.sin(rad)) * s),
                ((DIAL_CX + (r_out + 1) * math.cos(rad)) * s, (DIAL_CY + (r_out + 1) * math.sin(rad)) * s)], fill=white, width=2 * s)
    im.alpha_composite(layer.resize(im.size, Image.LANCZOS))


def place_plant_pyramid(im, angle, radius, size=15):
    """Three plants as a little pyramid: one above two."""
    icon = medea_icon('plant', size)
    cx = DIAL_CX + radius * math.cos(math.radians(angle))
    cy = DIAL_CY + radius * math.sin(math.radians(angle))
    gap = size / 2 + 1
    for dx, dy in ((0, -gap), (-gap, gap * 0.9), (gap, gap * 0.9)):
        im.alpha_composite(icon, (int(round(cx + dx - icon.width / 2)), int(round(cy + dy - icon.height / 2))))


def build_proxima(source, venus2=False):
    base = Image.open('assets/board/' + source).convert('RGBA')
    im = base.copy()
    with large_dial():
        cut_planet(im)
        # The large dial's oxygen and temperature tracks and their bonuses all go.
        clear_ring(im, DIAL_R - 22, DIAL_R + 80, 100, 223.5)
        clear_ring(im, DIAL_R - 22, DIAL_R + 80, -45.5, 80)
        # Oxygen: sampled from the large oxygen track's own colours, dark at the bottom to blue at the top.
        oxygen_colours = [sample_colour(base, 112 + (215 - 112) * t / 20) for t in range(21)]

        def oxygen_at(t):
            return oxygen_colours[min(20, int(round(t * 20)))]
        half = PROXIMA_STEP / 2
        large_band(im, PROXIMA_OXYGEN_ANGLES[0] - half, PROXIMA_OXYGEN_ANGLES[-1] + half, oxygen_at)

        def radiation_at(t):
            import colorsys
            r, g, b = colorsys.hls_to_rgb(0.79 - 0.04 * t, 0.2 + 0.3 * t, 0.62)
            return (int(r * 255), int(g * 255), int(b * 255), 255)
        large_band(im, PROXIMA_RADIATION_ANGLES[0] + half, PROXIMA_RADIATION_ANGLES[-1] - half, radiation_at)
        # Venus (not with Venus Phase 2, whose own track is drawn): 0 to 30% along the whole band, with
        # the standard bonuses (a card at 8%, TR at 16%) instead of Amazonis Planitia's.
        if not venus2 and source != 'mars-large-without-venus-track.png':
            clear_ring(im, DIAL_R + 29, DIAL_R + 80, 238, 288)
            clear_grey_pointers(im, 238, 288)
            for (box, angle), value in ((LARGE_VENUS_CARD, 8), (LARGE_VENUS_TR, 16)):
                to_angle = PROXIMA_VENUS_ANGLES[PROXIMA_VENUS.index(value)]
                move_icon(im, base, box, angle, to_angle)
                pointer(im, to_angle, DIAL_R + 25)
        for value, icon in PROXIMA_OXYGEN_BONUSES.items():
            a = PROXIMA_OXYGEN_ANGLES[value]
            pointer(im, a, DIAL_R + 23)
            place_medea_icon(im, icon, a, DIAL_R + 41)
        for value, (icon, count) in PROXIMA_RADIATION_BONUSES.items():
            a = PROXIMA_RADIATION_ANGLES[PROXIMA_RADIATION.index(value)]
            pointer(im, a, DIAL_R + 21 if count == 3 else DIAL_R + 23)
            if count == 3:
                place_plant_pyramid(im, a, DIAL_R + 40, 14)
            else:
                place_medea_icon(im, icon, a, DIAL_R + 41)
        text_label(im, 'µT', PROXIMA_RADIATION_ANGLES[0] + 4, DIAL_R - 32, 16, (178, 110, 220, 255))
    return im


def proxima_less():
    cx, cy, r = LARGE_DIAL[0] - 17, LARGE_DIAL[1] - 14, LARGE_DIAL[2]

    def pins(values, angles, rotation):
        out = []
        for value, a in zip(values, angles):
            top = round(cy + r * math.sin(math.radians(a)) - 13, 1)
            left = round(cx + r * math.cos(math.radians(a)) - 13, 1)
            out.append(f'  .val-{value} {{ position: absolute; margin: {top}px 0 0 {left}px; transform: rotate({round(a - rotation, 1)}deg); }}')
        return out
    lines = ['// Proxima (Legacy of Mars), on the large dial: oxygen 0 to 14% and radiation protection 0 to 32 µT',
             '// placed symmetrically, and Venus 0 to 30% spread along the whole Venus band (not with Venus Phase 2).',
             '.board-cont--legacy-proxima .global-numbers.global-numbers--large .global-numbers-oxygen {']
    lines += pins(range(15), PROXIMA_OXYGEN_ANGLES, 180)
    lines += ['}', '.board-cont--legacy-proxima .global-numbers.global-numbers--large .global-numbers-radiation {', '  position: absolute;']
    lines += pins(PROXIMA_RADIATION, PROXIMA_RADIATION_ANGLES, 0)
    lines += ['}', '.board-cont--legacy-proxima:not(.board-cont--venus2) .global-numbers.global-numbers--large .global-numbers-venus {']
    lines += pins(PROXIMA_VENUS, PROXIMA_VENUS_ANGLES, 270.1)
    lines.append('}')
    return '\n'.join(lines) + '\n'


def proxima_planet():
    """
    Proxima b is tidally locked: a sunlit, scorched side at the top, a desert band, a green twilight
    band, and a dark frozen side at the bottom, lined up with the map's zones. Drawn from the large
    board's Mars.
    """
    import colorsys
    cx, cy, r = PROXIMA_PLANET
    size = int(r * 2)
    src = Image.open('assets/board/mars-large-without-venus-track.png').convert('RGBA')
    planet = src.crop((int(cx - r), int(cy - r), int(cx - r) + size, int(cy - r) + size))
    px = planet.load()
    top = cy - r  # the planet image's top, in board pixels
    # Zone boundaries in board pixels (the map starts 40 px lower than Amazonis Planitia's).
    furnace_desert, desert_twilight, twilight_frozen = 245.5, 327.5, 409.5

    def zone_weights(y):
        def step(edge, width=16):
            return min(1.0, max(0.0, (y - edge + width) / (2 * width)))
        a, b, c = step(furnace_desert), step(desert_twilight), step(twilight_frozen)
        return (1 - a, a * (1 - b), b * (1 - c), c)

    palettes = [
        (0.045, 0.95, 1.25),  # furnace: glowing orange-red
        (0.095, 0.45, 1.10),  # desert: sand
        (0.21, 0.40, 0.85),   # twilight: olive green
        (0.58, 0.45, 0.55),   # frozen: dark blue night
    ]
    for y in range(size):
        weights = zone_weights(top + y)
        for x in range(size):
            red, green, blue, alpha = px[x, y]
            hh, ll, ss = colorsys.rgb_to_hls(red / 255, green / 255, blue / 255)
            mix = [0.0, 0.0, 0.0]
            for w, (hue, sat, light) in zip(weights, palettes):
                if w == 0:
                    continue
                nr, ng, nb = colorsys.hls_to_rgb(hue, min(1.0, ll * light), min(1.0, sat * (0.6 + ss)))
                mix[0] += w * nr
                mix[1] += w * ng
                mix[2] += w * nb
            px[x, y] = (int(mix[0] * 255), int(mix[1] * 255), int(mix[2] * 255), alpha)
    # A soft glow from the star at the top.
    glow = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((size * 0.1, -size * 0.45, size * 0.9, size * 0.3), fill=(255, 170, 60, 90))
    planet.alpha_composite(glow.filter(ImageFilter.GaussianBlur(40)))
    # Only the disc.
    mask = Image.new('L', (size * SUPERSAMPLE, size * SUPERSAMPLE), 0)
    ImageDraw.Draw(mask).ellipse((2 * SUPERSAMPLE, 2 * SUPERSAMPLE, (size - 2) * SUPERSAMPLE, (size - 2) * SUPERSAMPLE), fill=255)
    planet.putalpha(mask.resize((size, size), Image.LANCZOS))
    return planet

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
    for variant, source in VARIANTS.items():
        build_medea(source).save(f'assets/board/legacy-dial-medea-{variant}.png', optimize=True)
    for variant, source in PROXIMA_VARIANTS.items():
        build_proxima(source, venus2=variant == 'venus2').save(f'assets/board/legacy-dial-proxima-{variant}.png', optimize=True)
    with open('src/styles/legacy-dials.less', 'w') as f:
        f.write(ganymede_less())
        f.write(medea_less())
        f.write(proxima_less())
    # Mission 1's planet: the standard board's Mars, at the size it has on the dial.
    mars = Image.open('assets/board/mars-without-venus-track.png').convert('RGBA').crop((93, 86, 541, 534))
    mars.save('assets/board/legacy-mars.png', optimize=True)
    medea_planet().save('assets/board/legacy-medea.png', optimize=True)
    proxima_planet().save('assets/board/legacy-proxima.png', optimize=True)
