import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root=resolve('out');
const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.xml':'application/xml','.txt':'text/plain;charset=utf-8','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml'};
const headerText=await readFile('public/_headers','utf8');
const common=Object.fromEntries(headerText.split(/\r?\n/).filter(line=>line.startsWith('  ')).map(line=>line.trim().split(/: (.*)/s).slice(0,2)).filter(([key])=>key!=='Cache-Control'));
const server=createServer(async(req,res)=>{
  try {
    const url=new URL(req.url??'/','http://localhost');
    const pathname=decodeURIComponent(url.pathname);
    const file=resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep))throw new Error();
    const entry=await stat(file);
    if(entry.isDirectory()) {res.writeHead(308,{Location:url.pathname+'/'+url.search}).end();return;}
    res.writeHead(200,{...common,'Content-Type':mime[extname(file)]??'application/octet-stream','Content-Length':entry.size,'Cache-Control':url.pathname.startsWith('/_next/static/')?'public, max-age=31536000, immutable':'no-cache'});
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found');}
});
server.listen(Number(process.env.PORT)||4173,'127.0.0.1',()=>console.log('DuxQR static preview is ready.'));
