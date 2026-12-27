# Reads the geometry (in inches) out of a SketchUp file. A modern .skp is a zip; its model.dat is nested tag/length/value records.
#   unzip house.skp -d skp && uv run --with numpy python scripts/skp_extract.py skp/model.dat
import sys,struct,json
import numpy as np
raw=open(sys.argv[1],'rb').read()
def kids(s,e):
    p=s
    while p+6<=e:
        t,l=struct.unpack_from('<HI',raw,p); yield t,p+6,p+6+l; p+=6+l
def get(s,e,*path):
    for t,a,b in kids(s,e):
        if t==path[0]:
            return (a,b) if len(path)==1 else get(a,b,*path[1:])
def ident(r): return int.from_bytes(raw[r[0]:r[1]],'little') if r else None
def oid(a,b): return ident(get(a,b,0x07d0,0x05dc,0x05de)) or ident(get(a,b,0x05dc,0x05de))
def geom(a,b):
    V={};E=[];I=[]
    for t,x,y in kids(a,b):
        if t==0x1389:
            for _,p,q in kids(x,y):
                c=get(p,q,0x09c5); V[oid(p,q)]=struct.unpack_from('<3d',raw,c[0])
        elif t==0x138a:
            for _,p,q in kids(x,y):
                s=get(p,q,0x0bb9);e=get(p,q,0x0bba); E.append((ident(s),ident(e)))
        elif t in(0x138c,0x138d):
            for tt,p,q in kids(x,y):
                if tt==0x1d4c: p,q=get(p,q,0x1964)
                m=get(p,q,0x1966); n=get(p,q,0x1965); d=get(p,q,0x1967)
                I.append(dict(kind=hex(tt),defid=ident(d),name=raw[n[0]:n[1]].decode('utf8','replace') if n else '',m=struct.unpack_from('<13d',raw,m[0])))
    return dict(V=V,E=E,I=I)
top=get(0,len(raw),0x01f4) or (0,len(raw))
root=geom(*get(*top,0x01f6,0x1388))
defs={}
a,b=get(*top,0x01f9,0x1770,0x1771)
for t,p,q in kids(a,b):
    if t!=0x157c: continue
    n=get(p,q,0x157e); g=get(p,q,0x1388)
    d=geom(*g); d['name']=raw[n[0]:n[1]].decode('utf8','replace'); d['ids']=[oid(*g)]
    gg=[raw[x:y].hex() for tt,x,y in kids(p,q) if y-x<=4]; d['small']=gg
    defs[oid(*g)]=d
if __name__=='__main__':
    v=np.array(list(root['V'].values())); print('root',len(v),v.min(0),v.max(0),'inst',len(root['I']))
    for i in root['I']: print(i['kind'],hex(i['defid'] or 0),i['name'],np.round(i['m'],2).tolist())
    for k,d in defs.items():
        v=np.array(list(d['V'].values()) or [[0,0,0]]); print(hex(k or 0),repr(d['name']),len(d['V']),len(d['E']),len(d['I']),np.round(v.min(0)),np.round(v.max(0)))
