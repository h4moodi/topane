"""Builds the topane logo files from Noto Sans SemiBold glyph outlines.
Same layout as src/components/Logo.tsx: "t", ball as the "o", "pane";
ball 0.545em wide with 0.035em side margins, letter-spacing -0.025em."""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.basePen import BasePen
from fontTools.pens.transformPen import TransformPen
from PIL import Image, ImageDraw, ImageChops

font_path, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)
f = TTFont(font_path)
upm = f['head'].unitsPerEm
gs = f.getGlyphSet()
cmap = f.getBestCmap()
hmtx = f['hmtx']
E = upm  # 1em in font units

TRACK = -0.025 * E
BALL = 0.545 * E
BALL_M = 0.035 * E
BALL_DROP = 0.01 * E  # below the baseline

# Lay out: list of ("glyph", name, x) or ("ball", x)
items, x = [], 0.0
def glyph(ch):
    global x
    name = cmap[ord(ch)]
    items.append(("glyph", name, x))
    x += hmtx[name][0] + TRACK
glyph('t')
x += BALL_M
items.append(("ball", x)); x += BALL + BALL_M + TRACK
for ch in 'pane':
    glyph(ch)
width = x - TRACK

# Vertical extent from glyph bounds
from fontTools.pens.boundsPen import BoundsPen
ymin, ymax = -BALL_DROP, BALL - BALL_DROP
for it in items:
    if it[0] == 'glyph':
        bp = BoundsPen(gs); gs[it[1]].draw(bp)
        if bp.bounds:
            ymin = min(ymin, bp.bounds[1]); ymax = max(ymax, bp.bounds[3])
xmin = 0.0
for it in items:
    if it[0] == 'glyph':
        bp = BoundsPen(gs); gs[it[1]].draw(bp)
        if bp.bounds and it[2] + bp.bounds[0] < xmin: xmin = it[2] + bp.bounds[0]
# tight horizontal extent: use first/last glyph ink
bp = BoundsPen(gs); gs[items[0][1]].draw(bp); ink_l = items[0][2] + bp.bounds[0]
bp = BoundsPen(gs); gs[items[-1][1]].draw(bp); ink_r = items[-1][2] + bp.bounds[2]

def ball_svg(cx, cy, r, ring, ring_col, hole_col):
    ri = r * (41 / 50)
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{ring_col}"/>'
            f'<path d="M{cx:.1f} {cy:.1f}V{cy-ri:.1f}A{ri:.1f} {ri:.1f} 0 0 0 {cx-ri:.1f} {cy:.1f}z'
            f'M{cx:.1f} {cy:.1f}v{ri:.1f}a{ri:.1f} {ri:.1f} 0 0 0 {ri:.1f} {-ri:.1f}z" fill="{hole_col}"/>')

def wordmark_svg(text_col, ball_col, hole_col, bg=None, pad=0.35):
    P = pad * E
    W = (ink_r - ink_l) + 2 * P
    H = (ymax - ymin) + 2 * P
    ox = P - ink_l
    base = P + ymax  # y of baseline in SVG coords (y down)
    parts = []
    if bg:
        parts.append(f'<rect width="{W:.0f}" height="{H:.0f}" fill="{bg}"/>')
    paths = []
    for it in items:
        if it[0] == 'glyph':
            pen = SVGPathPen(gs)
            tp = TransformPen(pen, (1, 0, 0, -1, ox + it[2], base))
            gs[it[1]].draw(tp)
            paths.append(pen.getCommands())
        else:
            r = BALL / 2
            cx = ox + it[1] + r
            cy = base + BALL_DROP - r
            parts.append(ball_svg(cx, cy, r, 0, ball_col, hole_col))
    parts.insert(1 if bg else 0, f'<path d="{" ".join(paths)}" fill="{text_col}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" '
            f'width="{W:.0f}" height="{H:.0f}" role="img" aria-label="Topane">'
            + ''.join(parts) + '</svg>\n'), W, H, ox, base

# ---------- raster ----------
class FlatPen(BasePen):
    def __init__(self, gs, tf):
        super().__init__(gs); self.tf = tf; self.contours = []; self.cur = []
    def _pt(self, p): return self.tf(p)
    def _moveTo(self, p): self.cur = [self._pt(p)]
    def _lineTo(self, p): self.cur.append(self._pt(p))
    def _curveToOne(self, p1, p2, p3):
        p0 = self._getCurrentPoint()
        for i in range(1, 65):
            t = i / 64; mt = 1 - t
            x = mt**3*p0[0] + 3*mt*mt*t*p1[0] + 3*mt*t*t*p2[0] + t**3*p3[0]
            y = mt**3*p0[1] + 3*mt*mt*t*p1[1] + 3*mt*t*t*p2[1] + t**3*p3[1]
            self.cur.append(self._pt((x, y)))
    def _qCurveToOne(self, p1, p2):
        p0 = self._getCurrentPoint()
        for i in range(1, 65):
            t = i / 64; mt = 1 - t
            x = mt*mt*p0[0] + 2*mt*t*p1[0] + t*t*p2[0]
            y = mt*mt*p0[1] + 2*mt*t*p1[1] + t*t*p2[1]
            self.cur.append(self._pt((x, y)))
    def _closePath(self):
        if len(self.cur) > 2: self.contours.append(self.cur)
        self.cur = []
    _endPath = _closePath

def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def wordmark_png(path, out_w, text_col, ball_col, hole_col, bg, pad=0.35):
    _, W, H, ox, base = wordmark_svg(text_col, ball_col, hole_col, bg, pad)
    SS = 4
    s = out_w * SS / W
    size = (int(W * s), int(H * s))
    img = Image.new('RGBA', size, hexrgb(bg) + (255,) if bg else (0, 0, 0, 0))
    # glyphs: even-odd mask
    mask = Image.new('L', size, 0)
    for it in items:
        if it[0] != 'glyph': continue
        pen = FlatPen(gs, lambda p, gx=it[2]: ((ox + gx + p[0]) * s, (base - p[1]) * s))
        gs[it[1]].draw(pen)
        for c in pen.contours:
            m = Image.new('L', size, 0); ImageDraw.Draw(m).polygon(c, fill=255)
            mask = ImageChops.logical_xor(mask.convert('1'), m.convert('1')).convert('L')
    img.paste(Image.new('RGBA', size, hexrgb(text_col) + (255,)), (0, 0), mask)
    d = ImageDraw.Draw(img)
    for it in items:
        if it[0] != 'ball': continue
        r = BALL / 2; cx = (ox + it[1] + r) * s; cy = (base + BALL_DROP - r) * s; rr = r * s
        ri = rr * 41 / 50
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=hexrgb(ball_col))
        hc = hexrgb(hole_col) if hole_col != 'none' else (0, 0, 0, 0)
        d.pieslice([cx - ri, cy - ri, cx + ri, cy + ri], 180, 270, fill=hc)  # top-left
        d.pieslice([cx - ri, cy - ri, cx + ri, cy + ri], 0, 90, fill=hc)     # bottom-right
    img = img.resize((size[0] // SS, size[1] // SS), Image.LANCZOS)
    img.save(path)

def icon(path_svg, path_png, px, bg, ball, hole, rounded=True):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" role="img" aria-label="Topane">'
           f'<rect width="1024" height="1024" rx="{230 if rounded else 0}" fill="{bg}"/>'
           + ball_svg(512, 512, 330, 0, ball, hole) + '</svg>\n')
    open(path_svg, 'w').write(svg)
    SS = 4; S = px * SS
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = S / 1024
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=230 * k if rounded else 0, fill=hexrgb(bg))
    rr = 330 * k; ri = rr * 41 / 50; c = 512 * k
    d.ellipse([c - rr, c - rr, c + rr, c + rr], fill=hexrgb(ball))
    d.pieslice([c - ri, c - ri, c + ri, c + ri], 180, 270, fill=hexrgb(hole))
    d.pieslice([c - ri, c - ri, c + ri, c + ri], 0, 90, fill=hexrgb(hole))
    img.resize((px, px), Image.LANCZOS).save(path_png)

NAVY, LIME, PAPER, DEEP, CREAM = '#0B1220', '#B5F23D', '#F4F1EA', '#4D7C0F', '#F1EFE6'
J = lambda n: os.path.join(out_dir, n)

# 1. All lime on navy (the Gemini direction the user picked)
svg, *_ = wordmark_svg(LIME, LIME, NAVY, NAVY); open(J('topane-logo-lime-on-navy.svg'), 'w').write(svg)
wordmark_png(J('topane-logo-lime-on-navy.png'), 2400, LIME, LIME, NAVY, NAVY)
# 2. As in the app header, dark mode: cream letters, lime ball
svg, *_ = wordmark_svg(CREAM, LIME, NAVY, NAVY); open(J('topane-logo-app-dark.svg'), 'w').write(svg)
wordmark_png(J('topane-logo-app-dark.png'), 2400, CREAM, LIME, NAVY, NAVY)
# 3. Light: navy letters, deep lime ball, on paper
svg, *_ = wordmark_svg(NAVY, DEEP, PAPER, PAPER); open(J('topane-logo-light.svg'), 'w').write(svg)
wordmark_png(J('topane-logo-light.png'), 2400, NAVY, DEEP, PAPER, PAPER)
# 4. Transparent background, lime (for slides with their own navy background)
wordmark_png(J('topane-logo-lime-transparent.png'), 2400, LIME, LIME, 'none', None)
# 5. App icon
icon(J('topane-icon.svg'), J('topane-icon.png'), 1024, NAVY, LIME, NAVY)
print('upm', upm, 'done')
