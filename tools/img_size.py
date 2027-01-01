#!/usr/bin/env python3
"""Writes width/height into every <img> of the articles, so the page does not jump while pictures load.
Run after adding an article, before build_en.py:  python3 tools/img_size.py"""
import glob, os, re
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); n = 0
def one(m):
    global n
    tag = m[0]; src = re.search(r'src="(?:\{\{ *site\.baseurl *\}\})?(/assets/[^"]+)"', tag)
    if not src or ' width=' in tag or not os.path.exists(ROOT + src[1]): return tag
    w, h = Image.open(ROOT + src[1]).size; n += 1
    return tag[:-1].rstrip('/ ') + f' width="{w}" height="{h}" style="--r:{w / h:.4f}">'
for f in glob.glob(ROOT + '/_posts/*.md'):
    s = open(f, encoding='utf-8').read(); t = re.sub(r'<img [^>]*>', one, s)
    if t != s: open(f, 'w', encoding='utf-8').write(t)
print(n, 'pictures measured')
