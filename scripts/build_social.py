"""Render the 1200 × 630 share card using the same artwork as the homepage."""
import os
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
INK = '#f8f6f1'
FONTS = {
    'sans': ('Arial.ttf', 'arial.ttf', 'LiberationSans-Regular.ttf', 'DejaVuSans.ttf'),
    'bold': ('Arial Bold.ttf', 'arialbd.ttf', 'LiberationSans-Bold.ttf', 'DejaVuSans-Bold.ttf'),
    'italic': ('Iowan Old Style.ttc', 'Georgia Italic.ttf', 'georgiai.ttf', 'LiberationSerif-Italic.ttf',
               'DejaVuSerif-Italic.ttf', 'DejaVuSerif.ttf'),
}


def font(style, size):
    folders = [Path('/System/Library/Fonts/Supplemental'), Path('C:/Windows/Fonts'),
               Path('/usr/share/fonts/truetype/liberation2'), Path('/usr/share/fonts/truetype/dejavu'),
               Path('/usr/share/fonts/truetype/liberation'), Path('/usr/share/fonts/dejavu')]
    if os.environ.get('PORTFOLIO_FONT_DIR'):
        folders.insert(0, Path(os.environ['PORTFOLIO_FONT_DIR']))
    for folder in folders:
        for name in FONTS[style]:
            path = folder / name
            if path.is_file():
                return ImageFont.truetype(path, size, index=2 if name == 'Iowan Old Style.ttc' else 0)
    raise RuntimeError(f'Set PORTFOLIO_FONT_DIR to a directory containing one of {FONTS[style]}')


def lettering(text, face, tracking, width):
    """Tighten headline spacing, keeping fallback fonts clear of the artwork."""
    mask = Image.new('L', (1000, 200))
    draw = ImageDraw.Draw(mask)
    x = 32
    for ch in text:
        draw.text((x, 140), ch, fill=255, font=face, anchor='ls')
        x += face.getlength(ch) + tracking * face.size
    mask = mask.crop(mask.getbbox())
    if face.getname() == ('DejaVu Serif', 'Book'):
        # Minimal Linux packages sometimes provide the upright face only.
        mask = mask.transform((mask.width + 30, mask.height), Image.Transform.AFFINE,
                              (1, .18, -.18 * mask.height, 0, 1, 0), Image.Resampling.BICUBIC)
    if mask.width > width:
        mask = mask.resize((width, mask.height), Image.Resampling.LANCZOS)
    return mask


card = Image.new('RGB', (1200, 630), '#0a0b0e')
orbit = ImageDraw.Draw(card)
orbit.circle((902, 315), 288, outline='#2b2118')
orbit.circle((902, 315), 301, outline='#1d1815')
stars = Image.new('RGB', card.size)
with Image.open(ASSETS / 'sun.webp') as sun:
    stars.paste(sun.resize((674, 674), Image.Resampling.LANCZOS), (565, -22))
card = ImageChops.screen(card, stars)

# The two paths of the VT monogram in favicon.svg, drawn at 4× for smooth edges.
mark = Image.new('RGBA', (200, 160))
pen = ImageDraw.Draw(mark)
pen.polygon([(0, 16), (36, 16), (68, 96), (104, 16), (140, 16), (80, 144), (52, 144)], '#ff8b14')
pen.polygon([(96, 16), (80, 48), (132, 48), (92, 144), (128, 144), (168, 48), (188, 48), (200, 16)], '#ffbc44')
mark = mark.resize((54, 43), Image.Resampling.LANCZOS)
card.paste(mark, (66, 61), mark)
name = lettering('Virag Tripathi', font('bold', 33), -.035, 300)
card.paste(INK, (134, 69), name)

face = font('bold', 83)
for text, top in [('From customer', 169), ('challenge to', 251)]:
    card.paste(INK, (66, top), lettering(text, face, -.058, 539))

accent = lettering('production.', font('italic', 120), -.036, 520)
ramp = Image.linear_gradient('L').rotate(90).resize(accent.size)
saffron = Image.composite(Image.new('RGB', accent.size, '#ff781b'),
                          Image.new('RGB', accent.size, '#ffc144'), ramp)
card.paste(saffron, (61, 344), accent)
card.paste('#d4d3d6', (67, 513), lettering('Principal, AI Ecosystems Engineer', font('sans', 27), -.015, 500))
card.paste('#ffad32', (67, 553), lettering('Cockroach Labs', font('bold', 24), -.02, 300))
card.save(ASSETS / 'social-preview.png', optimize=True)
