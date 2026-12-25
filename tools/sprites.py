"""Crea app/src/main/assets/sprites.js dagli sprite Fluent Emoji 3D (Microsoft, licenza MIT).
   npm pack @lobehub/fluent-emoji-3d  &&  tar xzf lobehub*.tgz
   python3 tools/sprites.py package/assets        (richiede python-pillow)"""
import sys, os, io, json, base64, colorsys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
SRC = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def E(c): return Image.open(next(p for p in (f'{SRC}/{c}.webp', f'{SRC}/{c}-fe0f.webp') if os.path.exists(p))).convert('RGBA').resize((256, 256), Image.LANCZOS)
def trim(im, pad=4):
    b = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); im = im.crop(b); s = max(im.size) + pad * 2
    o = Image.new('RGBA', (s, s)); o.alpha_composite(im, ((s - im.width) // 2, (s - im.height) // 2)); return o.resize((256, 256), Image.LANCZOS)
def hue(im, d, sat=1, val=1):
    a = im.getchannel('A'); h, s, v = im.convert('RGB').convert('HSV').split()
    h = h.point(lambda x: (x + int(d * 255 / 360)) % 256); s = s.point(lambda x: min(255, int(x * sat))); v = v.point(lambda x: min(255, int(x * val)))
    o = Image.merge('HSV', (h, s, v)).convert('RGBA'); o.putalpha(a); return o
def put(base, im, cx, cy, size, rot=0, flip=False):
    q = im.resize((int(size), int(size)), Image.LANCZOS)
    if flip: q = q.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: q = q.rotate(rot, Image.BICUBIC, expand=True)
    lay = Image.new('RGBA', base.size); lay.paste(q, (int(cx - q.width / 2), int(cy - q.height / 2))); base.alpha_composite(lay)
def solid(draw, light, dark, size=(256, 256), soft=9):
    """Forma morbida con luce in alto a sinistra, per intonarsi agli sprite 3D."""
    k = 4; m = Image.new('L', (size[0] * k, size[1] * k)); draw(ImageDraw.Draw(m), k); m = m.resize(size, Image.LANCZOS)
    g = Image.linear_gradient('L').resize(size); b = m.getbbox(); g = Image.linear_gradient('L').resize((size[0], max(1, b[3] - b[1]))); f = Image.new('L', size); f.paste(g, (0, b[1]))
    o = Image.composite(Image.new('RGBA', size, dark), Image.new('RGBA', size, light), f)
    inner = ImageChops.subtract(m, ImageChops.offset(m.filter(ImageFilter.GaussianBlur(soft)), soft, soft)); o = Image.composite(Image.new('RGBA', size, (255, 255, 255, 255)), o, inner.point(lambda v: int(v * .45))); o.putalpha(m); return o
def nut(open_):
    d = 13 if open_ else 0; im = E('1f482-1f3fb-200d-2642-fe0f'); W, B = (255, 253, 248, 255), (206, 200, 226, 255)
    im.alpha_composite(solid(lambda g, k: g.rounded_rectangle([80 * k, 100 * k, 176 * k, 114 * k], 5 * k, 255), (255, 214, 92, 255), (232, 146, 30, 255), soft=3)); put(im, E('2b50'), 128, 70, 46)
    g = ImageDraw.Draw(im); g.rounded_rectangle([104, 146, 152, 172 + d], 5, fill=(74, 20, 44, 255))
    im.alpha_composite(solid(lambda g, k: (g.polygon([(88 * k, (152 + d) * k), (168 * k, (152 + d) * k), (160 * k, (188 + d) * k), (128 * k, (218 + d) * k), (96 * k, (188 + d) * k)], 255), g.ellipse([84 * k, (146 + d) * k, 116 * k, (190 + d) * k], 255), g.ellipse([140 * k, (146 + d) * k, 172 * k, (190 + d) * k], 255), g.rounded_rectangle([102 * k, 130 * k, 154 * k, (163 + d) * k], 5 * k, 0)), W, B))
    g = ImageDraw.Draw(im); g.rounded_rectangle([105, 150 + d, 151, 163 + d], 3, fill=(255, 252, 240, 255)); g.rounded_rectangle([105, 146, 151, 157], 3, fill=(255, 252, 240, 255))
    for x in range(114, 150, 9): g.line([x, 147, x, 156], fill=(214, 200, 206, 255), width=2); g.line([x, 151 + d, x, 162 + d], fill=(214, 200, 206, 255), width=2)
    im.alpha_composite(solid(lambda g, k: [g.polygon([(128 * k, 137 * k), ((128 + s * 20) * k, 139 * k), ((128 + s * 42) * k, 130 * k), ((128 + s * 34) * k, 149 * k), ((128 + s * 12) * k, 153 * k), (128 * k, 147 * k)], 255) for s in (-1, 1)], W, B, soft=4))
    if open_: put(im, nocciola(), 128, 161, 25)
    return im
def nocciola(): return hue(E('1f330'), 8, 1.05, 1.55)
def marie(): im = Image.new('RGBA', (256, 256)); put(im, E('1f467-1f3fb'), 128, 142, 222); put(im, E('1f380'), 128, 42, 104); return im
def king():
    im = Image.new('RGBA', (256, 256)); put(im, hue(E('1f42d'), 0, 1, .74), 128, 158, 196); put(im, E('1f451'), 128, 52, 112)
    g = ImageDraw.Draw(im)
    for s in (-1, 1): g.line([128 + s * 46, 134, 128 + s * 16, 148], fill=(50, 26, 60, 255), width=9)
    return im
def dross():
    im = Image.new('RGBA', (256, 256)); put(im, E('1f9db-1f3fb-200d-2642-fe0f'), 128, 150, 212); W, B = (255, 253, 248, 255), (206, 200, 226, 255)
    im.alpha_composite(solid(lambda g, k: [g.polygon([(128 * k, 132 * k), ((128 + s * 26) * k, 134 * k), ((128 + s * 34) * k, 126 * k), ((128 + s * 28) * k, 143 * k), (128 * k, 145 * k)], 255) for s in (-1, 1)], W, B, soft=3))
    g = ImageDraw.Draw(im); g.line([92, 92, 160, 112], fill=(40, 24, 48, 255), width=5); g.ellipse([99, 95, 124, 119], fill=(40, 24, 48, 255)); put(im, E('1f3a9'), 128, 48, 122); return im
def fiocco(): im = E('1f535'); put(im, hue(E('2744'), 0, .06, 1.5), 128, 128, 176); return im
def regalo(n):
    im = [None, E('1f381'), hue(E('1f381'), 118), hue(E('1f381'), 215)][n]
    for k in range(n if n > 1 else 0): put(im, E('2b50'), 128 + (k - (n - 1) / 2) * 62, 206, 62)
    return im
def lama(): # due lame con la punta verso l'esterno
    im = Image.new('RGBA', (256, 256)); d = E('1f5e1')
    for f in (False, True): q = Image.new('RGBA', (256, 256)); put(q, d, 94, 128, 150, -45); q = q.crop((0, 0, 128, 256)); q = q.transpose(Image.FLIP_LEFT_RIGHT) if f else q; im.alpha_composite(q, (128 if f else 0, 0))
    return im
def cuscino():
    im = solid(lambda g, k: (g.rounded_rectangle([22 * k, 96 * k, 234 * k, 176 * k], 34 * k, 255), [g.ellipse([(x - 15) * k, (y - 15) * k, (x + 15) * k, (y + 15) * k], 255) for x in (27, 229) for y in (100, 172)]), (244, 60, 92, 255), (168, 18, 58, 255)); put(im, E('2b50'), 128, 136, 62); return im
S = {'p0': trim(E('1f36c')), 'p1': trim(nocciola()), 'p2': trim(E('2b50')), 'p3': trim(E('1f384')), 'p4': trim(fiocco()), 'p5': trim(hue(E('1f347'), 12, .95, 1.25)), 'arco': trim(E('1f36d')),
     'boom': trim(hue(E('1f4a5'), 38, .8, 1.3)), 'ali': trim(hue(E('1f98b'), 175, .6, 1.6)), 'lama': lama(), 'fiocco': trim(E('1f380')), 'cuscino': cuscino(), 'crate1': trim(regalo(1)), 'crate2': trim(regalo(2)), 'crate3': trim(regalo(3)),
     'score': trim(E('1f31f')), 'nut': nut(False), 'nut2': nut(True), 'marie': marie(), 'king': king(), 'dross': dross(), 'fata': trim(E('1f9da-1f3fb-200d-2640-fe0f')), 'ball': trim(fiocco()), 'bean': trim(E('1fad8')), 'ora': trim(E('1f570'))}
MAP = dict(house='1f3e1', lamp='1f3ee', sleigh='1f6f7', bell='1f514', wreath='1f380', tree='1f384', gift='1f381', candle='1f56f', star='1f31f', soldier='1f482-1f3fb', drum='1f941', trumpet='1f3ba', horse='1f3a0', flag='1f6a9', clock='1f570', hat='1f3a9', ballerina='1fa86', gear='2699', chair='1fa91', fire='1f525', violin='1f3bb', glass='1f942', frame='1f5bc', moon='1f319', slipper='1fa70', bed='1f6cf', mouse='1f42d', crown='1f451', cannon='1f389', saber='1f5e1', pine='1f332', mount='1f3d4', deer='1f98c', flake='2744', icicle='1f9ca', boat='26f5', dolphin='1f42c', rose='1f339', bridge='1f309', castle='1f3f0', cane='1f36d', fountain='26f2', gate='1f6aa', ginger='1f36a', cup='2615', fan='1faad', guitar='1f3b8', casta='1f483-1f3fb', choco='1f36b', pot='1f3fa', lantern='1f3ee', carpet='1f9de', dune='1f42a', teapot='1fad6', vase='1f3fa', bamboo='1f38d', boots='1f462', bala='1fa95', samovar='1fad6', dome='1f3f0', flute='1fa88', sheep='1f411', pear='1f350', skirt='1f457', mask='1f3ad', heart='1f49d', tulip='1f337', harp='1f3b6', butter='1f98b', daisy='1f33c', wand='1fa84', celesta='1f3b9', plum='1f347', pointe='1fa70', curtain='1f3aa', hive='1f36f')
seen, out = {}, {}
for n, c in MAP.items():
    if n in S: continue
    if c in seen: out[n] = seen[c]; continue
    seen[c] = n; S[n] = trim(E(c))
data = {}
for n, im in S.items():
    b = io.BytesIO(); im.resize((192, 192) if n not in ('nut', 'nut2', 'marie', 'king', 'dross', 'fata') else (256, 256), Image.LANCZOS).save(b, 'WEBP', quality=84, method=6); data[n] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
with open(ROOT + '/app/src/main/assets/sprites.js', 'w') as f:
    f.write('/* Generato da tools/sprites.py. Sprite: Fluent Emoji (c) Microsoft Corporation, licenza MIT (third_party/fluent-emoji/LICENSE).\n   Nut, Marie, Re dei Topi, Drosselmeyer, fiocco, lama e regali sono composizioni derivate; il cuscino e originale. */\nconst SPRITES = {\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in data.items()) + '\n};\nconst ALIAS = ' + json.dumps(out) + ';\n')
# icona Android
ic = Image.new('RGBA', (432, 432)); put(ic, nut(True), 216, 226, 292); os.makedirs(ROOT + '/app/src/main/res/drawable-nodpi', exist_ok=True); ic.save(ROOT + '/app/src/main/res/drawable-nodpi/ic_fg.png')
if len(sys.argv) > 2:
    t = Image.new('RGB', (13 * 150, 150 * ((len(S) + 12) // 13)), '#3b2a5e')
    for i, im in enumerate(S.values()): q = im.resize((140, 140), Image.LANCZOS); t.paste(q, (i % 13 * 150 + 5, i // 13 * 150 + 5), q)
    t.save(sys.argv[2])
print(len(S), 'sprite', len(out), 'alias', sum(map(len, data.values())) // 1024, 'KB')
