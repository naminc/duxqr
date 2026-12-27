import { encode, renderSvg, type Design, type Matrix } from './design';

export const formats=['png','svg','jpeg','webp','pdf'] as const;
export type Format=typeof formats[number];
export const sizes=[256,512,1024,2048,4096];
const byteLimit=24*1024*1024;
export function pixelBudget() {
  const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory ?? 4;
  return Math.min(32_000_000,memory*7_000_000);
}
export function canvas(width:number,height:number) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||Math.max(width,height)>8192||width*height>pixelBudget()) throw new Error('image-size');
  const result=document.createElement('canvas');
  result.width=width;result.height=height;
  const ctx=result.getContext('2d',{willReadFrequently:true});
  if(!ctx) throw new Error('canvas');
  return {result,ctx};
}
export async function readImage(blob:Blob,limit=byteLimit) {
  if(blob.size>limit || !blob.size) throw new Error('image-size');
  const url=URL.createObjectURL(blob);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>48_000_000) throw new Error('image-size');
    return image;
  } finally { URL.revokeObjectURL(url); }
}
export function blobFromCanvas(value:HTMLCanvasElement,type:string) {
  return new Promise<Blob>((resolve,reject)=>value.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(new Error('format')),type,.94));
}
export async function logoFile(file:File) {
  if(file.size>5*1024*1024) throw new Error('image-size');
  let blob:Blob=file;
  if(file.type==='image/svg+xml'||/\.svg$/i.test(file.name)){
    const {default:purify}=await import('dompurify');
    const safe=purify.sanitize(await file.text(),{
      ALLOWED_TAGS:['svg','g','path','rect','circle','ellipse','line','polygon','polyline','title','desc','defs','linearGradient','radialGradient','stop'],
      ALLOWED_ATTR:['xmlns','viewBox','width','height','d','x','y','rx','ry','cx','cy','r','x1','x2','y1','y2','points','fill','fill-rule','fill-opacity','stroke','stroke-width','stroke-linecap','stroke-linejoin','opacity','transform','id','gradientUnits','gradientTransform','offset','stop-color','stop-opacity'],
      ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false
    });
    const doc=new DOMParser().parseFromString(safe,'image/svg+xml');
    if(doc.documentElement.localName!=='svg'||doc.documentElement.namespaceURI!=='http://www.w3.org/2000/svg') throw new Error('image');
    for (const el of doc.querySelectorAll('*')) for (const attr of [...el.attributes]){
      if (/url\s*\(/i.test(attr.value) && !/^url\(#[\w.-]+\)$/.test(attr.value.trim())) el.removeAttribute(attr.name);
    }
    blob=new Blob([new XMLSerializer().serializeToString(doc)],{type:'image/svg+xml'});
  } else if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('image');
  const image=await readImage(blob,5*1024*1024);
  const scale=Math.min(1,640/Math.max(image.width,image.height));
  const {result,ctx}=canvas(Math.max(1,Math.round(image.width*scale)),Math.max(1,Math.round(image.height*scale)));
  ctx.drawImage(image,0,0,result.width,result.height);
  return result.toDataURL('image/png');
}
export async function renderRaster(svg:string,width:number,height:number,background?:string) {
  const {result,ctx}=canvas(width,height);
  const image=await readImage(new Blob([svg],{type:'image/svg+xml'}));
  if(background) {ctx.fillStyle=background;ctx.fillRect(0,0,width,height);}
  ctx.drawImage(image,0,0,width,height);
  return {result,ctx};
}
type Detection={rawValue:string};
type NativeDetector = new (options:{formats:string[]})=>{detect(source:ImageBitmapSource):Promise<Detection[]>};
export async function decodeCanvas(source:HTMLCanvasElement, preferNative=true) {
  const Detector=(globalThis as typeof globalThis & {BarcodeDetector?:NativeDetector}).BarcodeDetector;
  if(preferNative&&Detector) {
    try {
      const found=await new Detector({formats:['qr_code']}).detect(source);
      if(found.length) return [...new Set(found.map(item=>item.rawValue))];
    } catch { /* Fall back to the independent decoder. */ }
  }
  const {default:jsQR}=await import('jsqr');
  const data=source.getContext('2d')?.getImageData(0,0,source.width,source.height);
  const found=data&&jsQR(data.data,data.width,data.height,{inversionAttempts:'attemptBoth'});
  return found?[found.data]:[];
}
export async function decodeImage(blob:Blob) {
  if (!/^image\/(png|jpeg|webp|gif|bmp|avif|x-icon|vnd\.microsoft\.icon|heic|heif)$/i.test(blob.type)) throw new Error('image');
  const image=await readImage(blob);
  for(const max of [1600,3072]){
    const scale=Math.min(1,max/Math.max(image.width,image.height));
    const {result,ctx}=canvas(Math.max(1,Math.round(image.width*scale)),Math.max(1,Math.round(image.height*scale)));
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,result.width,result.height);
    ctx.drawImage(image,0,0,result.width,result.height);
    const found=await decodeCanvas(result);
    if(found.length||scale===1) return found;
  }
  return [];
}
export async function verify(payload:string,matrix:Matrix,d:Design,width=512,height=512) {
  const scale=Math.min(1,1024/Math.max(width,height));
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
  const {result}=await renderRaster(renderSvg(matrix,d,w,h),w,h,d.transparent?'#ffffff':d.background);
  return (await decodeCanvas(result,false)).includes(payload.toWellFormed());
}
export function cleanName(name:string) {
  const cleaned=name.normalize('NFC').replace(/[^\p{L}\p{N}_. -]/gu,'-').replace(/^[. ]+|[. ]+$/g,'').slice(0,90).replace(/[. ]+$/,'');
  return !cleaned||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(cleaned)?'duxqr-'+(cleaned||'code'):cleaned;
}
export function download(blob:Blob,name:string) {
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),3000);
}
export async function exportCode(payload:string,d:Design,format:Format,width:number,height:number) {
  const matrix=encode(payload,d);
  if(format==='pdf'){
    const {printPdf}=await import('./print');
    const mm=25.4/96;
    return printPdf([{payload,design:d}],{width:width*mm,height:height*mm,margin:0,columns:1,rows:1,guides:false});
  }
  const svg=renderSvg(matrix,format==='jpeg'?{...d,transparent:false}:d,width,height);
  if(format==='svg') return new Blob([svg],{type:'image/svg+xml'});
  const {result}=await renderRaster(svg,width,height,format==='jpeg'?d.background:undefined);
  return blobFromCanvas(result,'image/'+format);
}
