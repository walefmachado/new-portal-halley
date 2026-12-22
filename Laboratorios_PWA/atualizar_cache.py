"""Execute python3 atualizar_cache.py antes de publicar alterações nos laboratórios."""
from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parent/'interfaces'
for d in sorted(root.iterdir()):
    if not d.is_dir() or not (d/'manifest.webmanifest').exists(): continue
    paths=sorted(p.relative_to(d).as_posix() for p in d.rglob('*') if p.is_file() and p.suffix.lower() in {'.html','.css','.js','.webmanifest','.png','.jpg','.jpeg','.svg','.webp','.woff','.woff2','.json','.csv'} and p.name!='sw.js')
    h=hashlib.sha256()
    for rel in paths:
        h.update(rel.encode());h.update((d/rel).read_bytes())
    version=h.hexdigest()[:16]
    (d/'sw.js').write_text(f"""// Cache versionado e restrito à pasta deste laboratório.
const VERSION = {json.dumps(version)};
const PREFIX = 'halley-pwa:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const BASE = self.registration.scope;
const FILES = {json.dumps(paths,ensure_ascii=False)};
const URLS = new Set(FILES.map(p => new URL(p,BASE).href));

self.addEventListener('install', event => {{
  event.waitUntil((async()=>{{
    const cache=await caches.open(CACHE);
    // Não ativa uma atualização incompleta.
    await cache.addAll([...URLS].map(url=>new Request(url,{{cache:'reload'}})));
  }})());
}});
self.addEventListener('activate', event => {{
  event.waitUntil((async()=>{{
    await Promise.all((await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  }})());
}});
self.addEventListener('message', event => {{
  if(event.data?.type==='HALLEY_UPDATE') self.skipWaiting();
  if(event.data?.type==='HALLEY_STATUS'&&event.ports[0]) event.waitUntil((async()=>{{
    const cache=await caches.open(CACHE);
    const entries=await Promise.all([...URLS].map(u=>cache.match(u)));
    event.ports[0].postMessage({{ready:entries.every(Boolean),version:VERSION}});
  }})());
}});
self.addEventListener('fetch', event => {{
  if(event.request.method!=='GET') return;
  const u=new URL(event.request.url);
  if(u.origin!==self.location.origin||!u.href.startsWith(BASE))return;
  u.search='';u.hash='';
  const key=u.href===BASE?new URL('index.html',BASE).href:u.href;
  if(!URLS.has(key)) return;
  event.respondWith((async()=>{{
    const c=await caches.open(CACHE);
    const cached=await c.match(key);
    if(cached)return cached;
    const fresh=await fetch(key);
    if(fresh.ok)await c.put(key,fresh.clone());
    return fresh;
  }})());
}});
""",encoding='utf-8')
    print(d.name,version,len(paths))
