"""מרכיב את ההדמיות השקופות על רקע אחיד (זהה ל---panel באתר) ושומר WebP."""
import sys, pathlib
from PIL import Image, ImageFilter
PANEL = (235, 232, 225)
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
for f in sorted(src.glob('*.png')):
    im = Image.open(f).convert('RGBA')
    if not f.stem.endswith('-mood'):
        bg = Image.new('RGBA', im.size, PANEL + (255,)); bg.alpha_composite(im); im = bg
    im = im.convert('RGB').filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
    im.save(dst / (f.stem + '.webp'), 'WEBP', quality=86, method=6)
    print(f.stem)
