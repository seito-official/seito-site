"""Splits a page into its text pieces, so the English version can reuse the same layout, pictures and links."""
import re
TAG=re.compile(r'(<(p|h2|h3|h4|blockquote|figcaption|cite|li|dt|dd|summary|small)\b[^>]*>)(.*?)(</\2>)',re.S)
HAN=re.compile(r'[\u3400-\u9fff]')
LINK=re.compile(r'<a\b[^>]*>(.*?)</a>|\[([^\]]*)\]\([^)]*\)(?:\{:[^}]*\})?',re.S)
def pieces(body):
    """[(start, end, text)] for every piece holding Chinese, in order."""
    out=[];taken=[]
    def add(a,b):
        t=body[a:b]
        if HAN.search(t): out.append((a,b,t))
    def html(a,b):
        for m in TAG.finditer(body,a,b):
            s,e=m.start(3),m.end(3)
            if TAG.search(body,s,e): html(s,e)
            else: add(s,e)
            taken.append((m.start(),m.end()))
    html(0,len(body))
    for m in re.finditer(r'[^\n]+',body):
        a,b=m.span()
        if any(x<b and a<y for x,y in taken): continue
        if m[0].lstrip().startswith(('{%','<!--')): continue
        if m[0].lstrip().startswith('<'):
            for x in re.finditer(r'>([^<>]+)<',m[0]): add(a+x.start(1),a+x.end(1))
            continue
        add(a,b)
    return sorted(out)
def pack(t):
    """links become [1:text], so a translation need not repeat addresses"""
    n=[0]
    def f(m): n[0]+=1; return '[%d:%s]'%(n[0],m[1] if m[1] is not None else m[2])
    return LINK.sub(f,t)
def unpack(tr,src):
    links=list(LINK.finditer(src)); used=set()
    def f(m):
        i=int(m[1]); used.add(i); l=links[i-1]; g=1 if l[1] is not None else 2
        return l[0][:l.start(g)-l.start()]+m[2]+l[0][l.end(g)-l.start():]
    r=re.sub(r'\[(\d+):([^\]]*)\]',f,tr)
    assert used==set(range(1,len(links)+1)),('links do not match',used,len(links),tr)
    return r
