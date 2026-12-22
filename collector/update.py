"""Public retail prices only. No ERP, credentials or customer files."""
import concurrent.futures, datetime, json, gzip, sys, os, traceback
from pathlib import Path
import scrape as mw, doithu as cp

root=Path(sys.argv[1]).resolve()
root.mkdir(parents=True,exist_ok=True)
(root/'hist').mkdir(exist_ok=True)
now=datetime.datetime.now(mw.VN)
stamp=now.isoformat(timespec='seconds')
today=stamp[:10]
def read(key):
    path=root/(key+'.json')
    return json.loads(path.read_text('utf-8')) if path.exists() else {}
def write(key,obj):
    path=root/(key+'.json')
    tmp=path.with_suffix('.part')
    tmp.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),'utf-8')
    tmp.replace(path)
def retail(k):
    rows=mw.scan_site(k,workers=3,delay=.45)
    for r in rows:
        if k=='tz': r['g']=mw.NHOM_TZ.get(r['g'],r['g'])
    def count(items):
        return sum(1 for r in items if r['ok'] and r.get('c') and r['p']>0)
    n=count(rows)
    if n<max(30,count(read(k).get('items',[]))*.65):
        raise ValueError('Too few valid products: '+str(n))
    obj=dict(site=k,at=stamp,date=today,items=rows,province=1020,v=1,origin='direct')
    write(k,obj)
    if k!='tz':
        with gzip.open(root/'hist'/f'{today}-{k}.json.gz','wt',encoding='utf-8') as f:
            json.dump(dict(items=[{z:r.get(z) for z in ('i','p','l','sd')} for r in rows]),f)
    return n

def competitor():
    path=root/'categories.txt'
    urls=path.read_text().splitlines() if path.exists() else []
    if not urls or today.endswith('-01'):
        try:
            found=cp.danh_muc()
            if found: urls=found
        except Exception as e: print('sitemap:',e)
    if not urls:
        urls=['mobile.html','laptop.html','tablet.html','mobile/apple.html','thiet-bi-am-thanh.html','phu-kien.html','dong-ho-thong-minh.html']
    urls=[u for u in dict.fromkeys(['mobile.html','mobile/apple.html','tablet.html','laptop.html']+urls) if u and '?' not in u and '..' not in u and not u.startswith('/')]
    products,pages=cp.doc(urls,workers=2,delay=.75,gio=1200)
    if len(products)<max(10,read('cellphones').get('n',0)*.65):
        raise ValueError('Too few CellphoneS products')
    if len(pages)>len(urls)*.8 and len(pages)>30:
        path.write_text('\n'.join(cp.chon_trang(pages))+'\n',encoding='utf-8')
    rows=list(products.values())
    write('cellphones',dict(at=stamp,date=today,n=len(rows),items=rows,origin='direct'))
    return len(rows)

def match():
    source=read('cellphones')
    if not source:return
    cp.DATA=str(root)
    matches=cp.ghep(cp.cua_minh(),{x['i']:x for x in source['items']})
    write('cps',dict(v=1,at=source['at'],date=source['date'],origin='direct',n=source['n'],
        m={str(c):[x['p'],x['l'],x['n'],x['u']] for c,x in matches.items()}))

def run(k):
    try:
        n=competitor() if k=='cps' else retail(k)
        print('SUCCESS',k,n,flush=True)
        return True
    except Exception as e:
        print('KEPT PREVIOUS',k,str(e)[:175],flush=True)
        return False

keys=list(mw.SITES)
if '--stores' not in sys.argv:keys.append('cps')
if '--match' in sys.argv:keys=[]
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    results=dict(zip(keys,pool.map(run,keys)))
match()
dates=set()
for p in (root/'hist').glob('????-??-??-*.json.gz'):
    if p.name[:10]<(now.date()-datetime.timedelta(days=30)).isoformat():p.unlink()
    else: dates.add(p.name[:10])
sources={}
for k in [*mw.SITES,'cps']:
    obj=read(k)
    if obj:sources[k]=dict(at=obj['at'],origin=obj.get('origin','archive'),n=len(obj.get('items',obj.get('m',{}))))
write('index',dict(at=stamp,dates=sorted(dates),sources=sources,sites=list(sources),results=results))
print('SUMMARY',sources)
if keys and not any(results.values()):sys.exit(1)
