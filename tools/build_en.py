#!/usr/bin/env python3
"""Builds the English pages from the Chinese ones + the translations in _i18n/.
Run after adding or changing an article, project, event or merch item:  python3 tools/build_en.py
Layout, pictures, links and dates always come from the Chinese file. Never edit _posts_en, _projects_en, _events_en, _merch_en by hand.
Print the numbered pieces of a new article with:  python3 tools/build_en.py --show <file>"""
import glob,json,os,re,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,ROOT+'/tools')
from segments import pieces,pack,unpack,HAN
if len(sys.argv)>2:
    for i,(_,_,t) in enumerate(pieces(open(sys.argv[2]).read().split('\n---\n',1)[1])): print(i+1,pack(t).strip())
    sys.exit()
def load(pat):
    out={}
    for f in sorted(glob.glob(ROOT+'/_i18n/'+pat)):
        for b in re.split(r'(?m)^## ',open(f).read())[1:]: k,v=b.split('\n',1); out[k.strip()]=v
    return out
q=lambda s:json.dumps(s,ensure_ascii=False)
def front(fm,tr):
    T=re.search(r'(?m)^T (.*)$',tr)[1]; D=re.search(r'(?m)^D (.*)$',tr)
    fm=re.sub(r'(?m)^(title_lines|redirect_from):.*\n','',fm+'\n')
    fm=re.sub(r'(?m)^title:.*$',lambda m:'title: '+q(T),fm,count=1)
    if D: fm=re.sub(r'(?m)^dek:.*$',lambda m:'dek: '+q(D[1]),fm,count=1)
    fm=fm.replace('SEITO 編輯部','SEITO Editors')
    for k,v in re.findall(r'(?m)^F (\S+) (.*)$',tr):
        if k=='credits_talent': fm=re.sub(r'(role: Talent, name: )"[^"]*"',lambda m:m[1]+q(v),fm)
        else: fm,n=re.subn(r'(?m)^%s:.*$'%k,lambda m:k+': '+q(v),fm); assert n==1,k
    G=re.findall(r'(?m)^G (.*)$',tr)
    if G:
        it=iter(G); fm=re.sub(r'(alt: )(.*?)(\s*\}|$)',lambda m:m[1]+q(next(it))+m[3],fm,flags=re.M); assert next(it,None) is None
    return re.sub(r'(?m)^#.*\n','',fm)
def write(d,name,fm,body):
    left=[l for l in (fm+body).split('\n') if HAN.search(l)]
    os.makedirs(f'{ROOT}/{d}',exist_ok=True); open(f'{ROOT}/{d}/{name}.md','w').write('---'+fm.rstrip('\n')+'\n---\n'+body); return left
miss=[]
P=load('posts-*.txt')
for old in glob.glob(ROOT+'/_*_en/*.md'): os.remove(old)
for f in sorted(glob.glob(ROOT+'/_posts/*.md')):
    slug=os.path.basename(f)[11:-3]
    if slug not in P: miss.append(slug); continue
    tr=P[slug]; fm,body=open(f).read().split('\n---\n',1); fm=fm[3:]
    if not re.search(r'(?m)^date:',fm): fm+='\ndate: '+os.path.basename(f)[:10]
    lines=dict((int(a),b) for a,b in re.findall(r'(?m)^(\d+) (.*)$',tr)); ps=pieces(body)
    assert len(ps)==len(lines),(slug,'pieces',len(ps),'translated',len(lines))
    for i in range(len(ps),0,-1):
        a,b,t=ps[i-1]; pre=t[:len(t)-len(t.lstrip())]; body=body[:a]+pre+unpack(lines[i],t)+body[b:]
    body=re.sub(r'alt="([^"]*)"',lambda m:'alt="%s"'%(re.sub(r'《[^》]*》\s*','',m[1]) if not HAN.search(re.sub(r'《[^》]*》','',m[1])) else ''),body)
    for l in write('_posts_en',slug,front(fm,tr),body): print('  Chinese left in',slug,':',l[:110])
for k,tr in load('pages.txt').items():
    c,n=k.split('/'); fm,_=(open(f'{ROOT}/_{c}/{n}.md').read()+'\n').split('\n---\n',1)
    name=re.sub(r'^\d{4}-\d\d-\d\d-','',n) if c!='events' else n
    body=tr.split('BODY\n',1)[1]
    write(f'_{c}_en',n,front(fm[3:],tr),body)
for c in ('projects','events','merch'):
    a={os.path.basename(x) for x in glob.glob(f'{ROOT}/_{c}/*.md')}; b={os.path.basename(x) for x in glob.glob(f'{ROOT}/_{c}_en/*.md')}
    miss+=[c+'/'+x for x in a-b]
print('built',len(glob.glob(ROOT+'/_*_en/*.md')),'English pages.','No translation yet: '+', '.join(miss) if miss else 'Nothing missing.')
