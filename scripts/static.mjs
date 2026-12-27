import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import sharp from 'sharp';
import qr from 'qrcode';

const output='out';
await mkdir(join(output,'pdf-fonts'),{recursive:true});
const fonts='node_modules/geist/dist/fonts/';
for(const [source,destination] of [
  ['geist-sans/Geist-Bold.ttf','sans-serif.ttf'],
  ['geist-mono/GeistMono-Bold.ttf','monospace.ttf']
]) await copyFile(fonts+source,join(output,'pdf-fonts',destination));
await copyFile('node_modules/geist/LICENSE.txt',join(output,'pdf-fonts','OFL.txt'));
const pathsFor=(matrix)=>{
  let paths='';
  for(let y=0;y<matrix.size;y++) for(let x=0;x<matrix.size;x++) if(matrix.get(y,x)) paths+='M'+x+' '+y+'h1v1h-1z';
  return paths;
};
const mark='<path d="M7 14V9q0-2 2-2h5m10 0h5q2 0 2 2v5m0 10v5q0 2-2 2h-5M14 31H9q-2 0-2-2v-5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M12 12h5v5h-5zm9 0h5v5h-5zm-9 9h5v5h-5zm9 0h2v2h3v3h-5z" fill="#fff"/>';
const icon='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 38 38"><rect width="38" height="38" rx="8" fill="#087c73"/>'+mark+'</svg>';
await mkdir(join(output,'icons'),{recursive:true});
for (const size of [192,512]) await sharp(Buffer.from(icon)).resize(size,size).png().toFile(join(output,'icons','icon-'+size+'.png'));
const matrix=qr.create('https://qr.stackdux.com',{errorCorrectionLevel:'M'}).modules;
const social='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#101114"/><rect x="748" y="104" width="422" height="422" rx="34" fill="#fff"/><g transform="translate(800 156) scale('+318/matrix.size+')"><path fill="#115e59" d="'+pathsFor(matrix)+'"/></g><g transform="translate(68 73) scale(1.1)"><rect width="38" height="38" rx="8" fill="#087c73"/>'+mark+'</g><text x="121" y="107" fill="#fff" font-family="sans-serif" font-size="40" font-weight="bold">DuxQR</text><text x="68" y="270" fill="#fff" font-family="sans-serif" font-size="64" font-weight="bold">Beautiful QR codes.</text><text x="68" y="350" fill="#2dd4bf" font-family="sans-serif" font-size="60" font-weight="bold">Completely free.</text><text x="69" y="449" fill="#cbd5d4" font-family="sans-serif" font-size="33">Create. Customize. Scan.</text></svg>';
await sharp(Buffer.from(social)).png().toFile(join(output,'social.png'));
for(const vi of [false,true]){
  const root=vi?'/vi/':'/';
  const manifest={name:vi?'DuxQR – Studio mã QR':'DuxQR – QR Code Studio',short_name:'DuxQR',id:root,start_url:root,scope:'/',lang:vi?'vi':'en',display:'standalone',background_color:'#fafafa',theme_color:'#087c73',icons:[192,512].map(size=>({src:'/icons/icon-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any'}))};
  await writeFile(join(output,vi?'vi':'','manifest.webmanifest'),JSON.stringify(manifest));
}
async function list(dir,prefix=''){
  const paths=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const relative=prefix+entry.name;
    if(entry.isDirectory())paths.push(...await list(join(dir,entry.name),relative+'/'));
    else if(!relative.endsWith('.map')&&!relative.startsWith('_headers')&&relative!=='sw.js'&&!relative.endsWith('.xml')&&!relative.startsWith('404')&&relative!=='robots.txt')paths.push('/'+relative.replace(/(^|\/)index\.html$/,'$1'));
  }
  return paths;
}
const assets=(await list(output)).sort();
const hash=createHash('sha256');
for(const path of assets)hash.update(await readFile(join(output,path.endsWith('/')?path+'index.html':path)));
const version='duxqr-'+hash.digest('hex').slice(0,20);
const serviceWorker=await readFile('scripts/sw.js','utf8');
await writeFile(join(output,'sw.js'),'const CACHE = '+JSON.stringify(version)+';\nconst ASSETS = '+JSON.stringify(assets)+';\n'+serviceWorker);
console.log('Prepared '+assets.length+' offline assets and two localized manifests.');
