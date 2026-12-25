"""Crea app/src/main/assets/pezzi.js: i sei dolci del tabellone e l'arcobaleno, da third_party/yaycandies (CC0).
   python3 tools/pezzi.py        (richiede python-pillow)
   Per tornare ai pezzi Fluent basta togliere pezzi.js da index.html e rimettere i vecchi colori COL in art.js."""
import os, io, json, base64, math
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# nome: (file, rotazione)
P = dict(p0=('candycane', -20), p1=('candycorn', 0), p2=('jellybig_yellow', 0), p3=('jelly_green', 0), p4=('lollipop_blue', 0), p5=('wrappedsolid_purple', 25), arco=('lollipop_red', 0))
def arcobaleno(im): # ogni spicchio del lecca-lecca prende un colore diverso
    px = im.load(); cx, cy = im.width / 2, im.height / 2
    h = Image.new('HSV', im.size); hp = h.load(); src = im.convert('RGB').convert('HSV').load()
    for y in range(im.height):
        for x in range(im.width):
            d = math.hypot(x - cx, y - cy) / cx; _, s, v = src[x, y]
            hp[x, y] = (int((math.atan2(y - cy, x - cx) / math.tau + d * .35) % 1 * 255), min(255, int(s * 1.15)) if s > 60 else s, max(v, 215) if s > 60 else v)
    o = h.convert('RGBA'); o.putalpha(im.getchannel('A')); return o
out = {}
for k, (f, rot) in P.items():
    im = Image.open(f'{ROOT}/third_party/yaycandies/{f}.png').convert('RGBA')
    if k == 'arco': im = arcobaleno(im)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()); s = max(im.size) + 6
    o = Image.new('RGBA', (s, s)); o.alpha_composite(im, ((s - im.width) // 2, (s - im.height) // 2))
    b = io.BytesIO(); o.resize((192, 192), Image.LANCZOS).save(b, 'WEBP', quality=90, method=6); out[k] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
with open(ROOT + '/app/src/main/assets/pezzi.js', 'w') as f:
    f.write('/* Generato da tools/pezzi.py. "candy pack 1" di lumimae, CC0 (third_party/yaycandies/LICENSE). */\nObject.assign(SPRITES, ' + json.dumps(out, indent=1) + ');\n')
print(len(out), 'pezzi', sum(map(len, out.values())) // 1024, 'KB')
