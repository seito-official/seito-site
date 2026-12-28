#!/usr/bin/env python3
"""Build small thumbnails + sizes for the nav mega menu.
Run after adding posts/reels:  python3 tools/mega_thumbs.py
Writes assets/thumbs/*.jpg and _data/thumbs.yml ({cover path: {src, w, h}})."""
import glob, os, re, hashlib, yaml
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = 560  # 2x of the 280px menu height
out = {}
def fm(f):
    t = open(f, encoding='utf-8').read().split('---', 2)
    return yaml.safe_load(t[1]) or {}
paths = set()
for f in glob.glob(f'{ROOT}/_posts/*.md') + glob.glob(f'{ROOT}/_reels/*.md') + glob.glob(f'{ROOT}/_projects/*.md') + glob.glob(f'{ROOT}/_events/*.md'):
    d = fm(f)
    for k in ('thumb', 'cover'):
        if d.get(k): paths.add(d[k])
os.makedirs(f'{ROOT}/assets/thumbs', exist_ok=True)
for p in sorted(paths):
    src = ROOT + p
    if not os.path.exists(src): continue
    name = hashlib.md5(p.encode()).hexdigest()[:12] + '.jpg'
    dst = f'{ROOT}/assets/thumbs/{name}'
    im = Image.open(src).convert('RGB')
    if im.height > H: im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        im.save(dst, quality=82, optimize=False)
    out[p] = {'src': '/assets/thumbs/' + name, 'w': im.width, 'h': im.height}
yaml.safe_dump(out, open(f'{ROOT}/_data/thumbs.yml', 'w'), allow_unicode=True, sort_keys=True)
print(len(out), 'thumbs')
