import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = '/home/user/jesperlandberg-migration/dist';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.wasm':'application/wasm','.ktx2':'image/ktx2','.glb':'model/gltf-binary','.bin':'application/octet-stream','.avif':'image/avif','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.md':'text/markdown','.xml':'application/xml','.txt':'text/plain'};
http.createServer((req,res)=>{
  let p = decodeURIComponent(new URL(req.url,'http://x').pathname);
  let f = path.normalize(path.join(root,p));
  if(!f.startsWith(root)){res.writeHead(403);return res.end();}
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
  if(!fs.existsSync(f)){ // clean route fallback
    const alt=path.join(root,p,'index.html'); if(fs.existsSync(alt))f=alt; else {res.writeHead(404);return res.end('nf');}
  }
  const ext=path.extname(f); res.writeHead(200,{'Content-Type':MIME[ext]||'application/octet-stream','Accept-Ranges':'bytes'});
  fs.createReadStream(f).pipe(res);
}).listen(3001,'0.0.0.0',()=>console.log('static test server :3001'));
