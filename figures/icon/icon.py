"""Every icon and opening screen of the apps, from egg.png: a Moombo hatching, drawn with the phone's own creature. Run: python3 figures/icon/icon.py"""
import glob, os
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); APP = f'{HERE}/../../app'; RES = f'{APP}/android/app/src/main/res'; EGG = Image.open(f'{HERE}/egg.png').convert('RGBa'); TOP, LOW, GLOW, MEADOW = (0x4f, 0xcf, 0xc2), (0xff, 0xe0, 0x8a), (0xff, 0xf6, 0xc9), (143, 214, 148)

def sky(s):
    y, x = (np.mgrid[0:s, 0:s] + .5) / s; t = y[..., None]; b = np.array(TOP) * (1 - t) + np.array(LOW) * t; return Image.fromarray((b + (np.array(GLOW) - b) * .75 * np.exp(-((x - .5) ** 2 + (y - .45) ** 2) / .09)[..., None] + .5).astype(np.uint8)).convert('RGBA')
def egg(s): return EGG.resize((s, s), Image.LANCZOS).convert('RGBA')
def full(s): b = sky(s); b.alpha_composite(egg(s)); return b
def cut(im, shape):   # drawn large and shrunk, for a smooth edge
    s = im.width; m = Image.new('L', (s * 4, s * 4)); d = ImageDraw.Draw(m); d.ellipse((0, 0, s * 4 - 1, s * 4 - 1), 255) if shape == 'round' else d.rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), s * .88, 255); im.putalpha(m.resize((s, s), Image.LANCZOS)); return im
def middle(w, h, s, ground): b = Image.new('RGBA', (w, h), ground); b.alpha_composite(egg(s), ((w - s) // 2, (h - s) // 2)); return b

full(1024).convert('RGB').save(f'{APP}/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
for d, s in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items():
    cut(full(s), 'square').save(f'{RES}/mipmap-{d}/ic_launcher.png'); r = sky(s); r.alpha_composite(egg(round(s * .84)), (round(s * .08), round(s * .07))); cut(r, 'round').save(f'{RES}/mipmap-{d}/ic_launcher_round.png')
    n = s * 9 // 4; middle(n, n, round(n * .58), (0, 0, 0, 0)).save(f'{RES}/mipmap-{d}/ic_launcher_foreground.png')   # phones cut this to their own shape: only the middle two thirds are sure to show
for f in glob.glob(f'{RES}/drawable*/splash.png') + glob.glob(f'{APP}/ios/App/App/Assets.xcassets/Splash.imageset/*.png'): w, h = Image.open(f).size; middle(w, h, round(min(w, h) * .42), MEADOW + (255,)).convert('RGB').save(f, optimize=True)
