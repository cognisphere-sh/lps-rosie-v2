#!/usr/bin/env python3
"""Read-only bounded detail audit through an already authorized isolated browser.
--help lists inputs. No auth persistence, downloads or database writes.
Resumes successful posts; retries each failed detail at most twice per run.
"""
import argparse,json,subprocess,time
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit

def canonical(url):
    u=urlsplit(url)
    if u.scheme!='https' or u.hostname!='images.squarespace-cdn.com' or not u.path.startswith('/content/v1/63a30291e92dbc66a89327f8/'):
        raise ValueError('outside approved source asset scope')
    if any(k in u.query.lower() for k in ('token','password','signature','auth')):
        raise ValueError('secret-bearing URL forbidden')
    return urlunsplit((u.scheme,u.netloc,u.path,'',''))

def valid_post(url):
    u=urlsplit(url)
    return u.scheme=='https' and u.netloc=='www.localplantsupply.com' and u.path.startswith('/the-fresh-feed/') and not u.query and not u.fragment

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--session',required=True);p.add_argument('--posts',required=True);p.add_argument('--output',required=True);p.add_argument('--limit',type=int,default=3)
    a=p.parse_args()
    if not 1<=a.limit<=516:p.error('limit must be 1..516')
    posts=json.loads(Path(a.posts).read_text());out=Path(a.output)
    results=json.loads(out.read_text()) if out.exists() else []
    done={r['post_url'] for r in results if r.get('status')=='ok'}
    pending=[x for x in posts if x['post_url'] not in done][:a.limit]
    if len(posts)>600 or any(not valid_post(x['post_url']) for x in posts):raise ValueError('invalid bounded source posts')
    for post in pending:
        result={**post,'status':'failed'}
        for attempt in range(2):
            js='''(async()=>{const r=await fetch(URL_VALUE,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error('HTTP '+r.status);const d=new DOMParser().parseFromString(await r.text(),'text/html');if(!d.querySelector('.blog-item-content'))throw new Error('not genuine post detail');const c=d.querySelector('.blog-item-content');return {images:Array.from(c.querySelectorAll('[data-image],img')).map(x=>({url:x.getAttribute('data-image')||x.getAttribute('data-src')||x.getAttribute('src'),dimensions:x.getAttribute('data-image-dimensions'),alt:x.getAttribute('alt')})).filter(x=>x.url),caption:c.textContent.replace(/\\s+/g,' ').trim(),title:d.querySelector('h1')?.textContent.trim()}})()'''.replace('URL_VALUE',json.dumps(post['post_url']))
            try:
                cp=subprocess.run(['scripts/agent/agent-browser','--session',a.session,'--json','eval',js],capture_output=True,text=True,timeout=30)
                payload=json.loads(cp.stdout)
                if not payload.get('success'):raise ValueError('browser detail failed')
                detail=payload['data']['result'];assets={}
                for im in detail['images']:
                    key=canonical(im['url']);assets[key]={'original_url':key,'dimensions':im['dimensions'],'alt':im['alt']}
                result.update(status='ok',assets=list(assets.values()),caption=detail['caption'],detail_title=detail['title']);break
            except Exception as e:
                result['error']=type(e).__name__
                time.sleep(1)
        results=[r for r in results if r['post_url']!=post['post_url']]+[result]
        tmp=out.with_suffix('.tmp');tmp.write_text(json.dumps(results,indent=2));tmp.replace(out)
        print(json.dumps({'audited':len(results),'status':result['status'],'assets':len(result.get('assets',[]))}),flush=True)
        time.sleep(.25)
if __name__=='__main__':main()
