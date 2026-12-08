#!/usr/bin/env python3
"""Acquire only audited LPS original references, sequentially. Dry-run default.
Inputs --details audited JSON --output receipt JSON --directory temporary files.
--execute downloads at most --limit new assets (default 3); max 50MB each,
2 attempts, 30s timeout, no cookies/auth, HTTPS scope checked before/after.
Resume verifies SHA before skipping. Failures remain retryable on next run.
No storage/database writes. Original files are not a durable archive.
"""
import argparse,hashlib,importlib.util,json,time
from pathlib import Path
import requests
from PIL import Image
s=importlib.util.spec_from_file_location('manifest',Path(__file__).with_name('lps-feed-manifest.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
MAX_BYTES=50*1024*1024
MAX_TOTAL=2*1024*1024*1024

def sha(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for chunk in iter(lambda:f.read(65536),b''):h.update(chunk)
 return h.hexdigest()

def assets(details):
 out={}
 for post in details:
  if post['status']!='ok':raise ValueError('detail audit incomplete')
  urls=([post['thumbnail_original']] if post.get('thumbnail_original') else [])+[x['original_url'] for x in post['assets']]
  for url in urls:
   key=m.canonical(url);out.setdefault(key,[]).append({'post_url':post['post_url'],'title':post['title'],'post_date':post['post_date'],'caption':post['caption']})
 return out

def valid_saved(r):
 p=Path(r.get('file',''))
 return r.get('status')=='ok' and p.is_file() and sha(p)==r.get('sha256')

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--details',required=True);p.add_argument('--output',required=True);p.add_argument('--directory',required=True);p.add_argument('--execute',action='store_true');p.add_argument('--limit',type=int,default=3);a=p.parse_args()
 if not 1<=a.limit<=600:p.error('limit1..600')
 source=assets(json.loads(Path(a.details).read_text()))
 if len(source)>600:raise ValueError('scope count exceeds bound')
 out=Path(a.output);directory=Path(a.directory);receipts=json.loads(out.read_text()) if out.exists() else {}
 pending=[u for u in source if not valid_saved(receipts.get(u,{}))][:a.limit]
 print(json.dumps({'source_assets':len(source),'verified_existing':len(source)-sum(not valid_saved(receipts.get(u,{})) for u in source),'planned':len(pending),'execute':a.execute}),flush=True)
 if not a.execute:return
 directory.mkdir(parents=True,exist_ok=True,mode=0o700)
 for url in pending:
  if sum(x.stat().st_size for x in directory.iterdir() if x.is_file())+MAX_BYTES>MAX_TOTAL:
   raise RuntimeError('owned-directory 2GiB cumulative budget reached; pause')
  dest=directory/(hashlib.sha256(url.encode()).hexdigest()+'.image');tmp=dest.with_suffix('.part');receipt={'status':'failed','provenance':source[url]}
  for attempt in range(2):
   try:
    with requests.get(url,stream=True,timeout=30,allow_redirects=False) as r:
     if r.status_code!=200 or not r.headers.get('content-type','').startswith('image/'):raise ValueError('not200image')
     size=0
     with tmp.open('wb') as f:
      for chunk in r.iter_content(65536):
       size+=len(chunk)
       if size>MAX_BYTES:raise ValueError('too large')
       f.write(chunk)
    with Image.open(tmp) as im:
     w,h=im.size;im.verify()
    if min(w,h)<100 or w*h>100_000_000:raise ValueError('invalid dimensions')
    tmp.replace(dest);receipt.update(status='ok',file=str(dest),sha256=sha(dest),byte_size=size,width=w,height=h);break
   except Exception as e:
    receipt['error']=type(e).__name__;tmp.unlink(missing_ok=True);time.sleep(1)
  receipts[url]=receipt
  t=out.with_suffix('.tmp');t.write_text(json.dumps(receipts,indent=2));t.replace(out)
  print(json.dumps({'processed':len(receipts),'status':receipt['status']}),flush=True)
  time.sleep(.15)
if __name__=='__main__':main()
