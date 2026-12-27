import { PDFDocument, rgb as pdfRgb, StandardFonts, type PDFFont } from 'pdf-lib';
import { canvasGeometry, encode, vectorMarks, rgb, sampledColor, logoGeometry, roundedPath, type Design } from './design';

type PrintItem={payload:string;design:Design};
export type PrintSettings={width:number;height:number;margin:number;columns:number;rows:number;guides:boolean};
export const paper={A4:[210,297],A5:[148,210],Letter:[215.9,279.4]} as const;
const color=(value:string)=>{const [r,g,b]=rgb(value);return pdfRgb(r/255,g/255,b/255);};
const pt=72/25.4;

type FrameFont=Design['frameFont'];
type LoadFont=(kind:FrameFont)=>Promise<ArrayBuffer>;
const loadBrowserFont:LoadFont=async kind=>{
  const response=await fetch('/pdf-fonts/'+(kind==='monospace'?'monospace':'sans-serif')+'.ttf');
  if(!response.ok)throw new Error('font');
  return response.arrayBuffer();
};
export async function printPdf(items:PrintItem[], settings:PrintSettings, loadFont:LoadFont=loadBrowserFont) {
  const {width,height,margin,columns,rows,guides}=settings;
  if([width,height,margin,columns,rows].some(v=>!Number.isFinite(v))||width<10||height<10||Math.max(width,height)>2200||margin<0||margin*2>=Math.min(width,height)||!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||columns*rows>144||!items.length) throw new Error('print');
  const doc=await PDFDocument.create();
  const fonts={ 'sans-serif':await doc.embedFont(StandardFonts.HelveticaBold),serif:await doc.embedFont(StandardFonts.TimesRomanBold),monospace:await doc.embedFont(StandardFonts.CourierBold) };
  const embedded=new Map<FrameFont,PDFFont>();
  let registered=false;
  async function caption(raw:string,kind:FrameFont) {
    const normalized=raw.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,' ');
    const standard=fonts[kind];
    try {standard.encodeText(normalized);return {font:standard,label:normalized};}
    catch { /* An embedded font supports additional languages. */ }
    let font=embedded.get(kind);
    if(!font){
      if(!registered){doc.registerFontkit((await import('@pdf-lib/fontkit')).default);registered=true;}
      font=await doc.embedFont(await loadFont(kind),{subset:false});
      embedded.set(kind,font);
    }
    const supported=new Set(font.getCharacterSet());
    return {font,label:[...normalized].map(char=>supported.has(char.codePointAt(0)??0)?char:'?').join('')};
  }
  const pw=width*pt,ph=height*pt,m=margin*pt,cw=(pw-2*m)/columns,ch=(ph-2*m)/rows;
  if(Math.min(cw,ch)<8*pt) throw new Error('print');
  let page=doc.addPage([pw,ph]);
  for(const [index,{payload,design:d}] of items.entries()){
    const slot=index%(columns*rows);
    if(index>0&&slot===0) page=doc.addPage([pw,ph]);
    const matrix=encode(payload,d), n=matrix.modules.size,g=canvasGeometry(n,d);
    const size=Math.min(cw/g.width,ch/g.height);
    const left=m+(slot%columns)*cw+(cw-g.width*size)/2;
    const top=ph-m-Math.floor(slot/columns)*ch-(ch-g.height*size)/2;
    const vector=(path:string,ink:string) => page.drawSvgPath(path,{x:left,y:top,scale:size,color:color(ink)});
    const area=(x:number,y:number,w:number,h:number,ink:string)=>page.drawRectangle({x:left+x*size,y:top-(y+h)*size,width:w*size,height:h*size,color:color(ink)});
    if(d.frame){
      vector(roundedPath(0,0,g.width,g.height,d.frameRadius),d.frameColor);
      area(g.extra,g.extra+(d.framePlacement==='top'?g.caption:0),n+d.quiet*2,n+d.quiet*2,d.background);
      const {font,label}=await caption(d.frame,d.frameFont);
      const fs=Math.min(2.65*size,(g.width-2)*size/font.widthOfTextAtSize(label,1));
      page.drawText(label,{x:left+(g.width*size-font.widthOfTextAtSize(label,fs))/2,y:top-(d.framePlacement==='top'?g.caption*.68:g.height-g.caption*.38)*size,size:fs,font,color:color(d.frameText)});
    } else if(!d.transparent) area(0,0,g.width,g.height,d.background);
    const marks=vectorMarks(matrix,d);
    for (const mark of marks) vector(mark.path,mark.color||sampledColor(d,mark.x,mark.y));
    if(d.logo){
      const l=logoGeometry(n,d);
      if(d.logoBackground) vector(roundedPath(g.x+l.edge,g.y+l.edge,l.pad,l.pad,d.logoRadius),d.logoBackground);
      const logo=await doc.embedPng(d.logo);
      const fitted=logo.scaleToFit(l.size*size,l.size*size);
      page.drawImage(logo,{x:left+(g.x+n/2)*size-fitted.width/2,y:top-(g.y+n/2)*size-fitted.height/2,...fitted});
    }
    if(guides) page.drawRectangle({x:m+slot%columns*cw,y:ph-m-(Math.floor(slot/columns)+1)*ch,width:cw,height:ch,borderColor:pdfRgb(.65,.65,.65),borderWidth:.35,borderDashArray:[2,2]});
  }
  return new Blob([new Uint8Array(await doc.save())],{type:'application/pdf'});
}
