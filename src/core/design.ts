import { z } from 'zod';
import QRCode from 'qrcode';

export const shapes = ['square','rounded','dots','extra-rounded','classy','classy-rounded'] as const;
export const levels = ['L','M','Q','H'] as const;
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const length = (min:number,max:number) => z.number().finite().min(min).max(max);
const logoData = z.string().max(2_800_000).regex(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/).refine(value=>{
  try {
    const header=Uint8Array.from(atob(value.slice(22,54)),char=>char.charCodeAt(0));
    const view=new DataView(header.buffer);
    const width=view.getUint32(16),height=view.getUint32(20);
    return view.getUint32(0)===0x89504e47 && view.getUint32(4)===0x0d0a1a0a && view.getUint32(12)===0x49484452 && width>0&&height>0&&width<=640&&height<=640;
  } catch { return false; }
},'Invalid portable PNG logo');
export const designSchema = z.object({
  shape:z.enum(shapes), foreground:hex, background:hex, transparent:z.boolean(),
  fill:z.enum(['solid','linear','radial']), stops:z.array(hex).min(2).max(8), angle:length(0,360),
  outer:z.enum(['square','rounded','dots']),inner:z.enum(['square','rounded','dots']),
  outerColor:hex.nullable(), innerColor:hex.nullable(), correction:z.enum(levels), quiet:length(4,12).int(),
  logo:logoData.nullable(), logoSize:length(0.1,0.32), logoPadding:length(0,3), logoBackground:hex.nullable(), logoRadius:length(0,5),
  frame:z.string().max(80), frameColor:hex, frameText:hex, frameFont:z.enum(['sans-serif','serif','monospace']),
  frameRadius:length(0,8), frameBorder:length(0.25,2), framePadding:length(0,8), framePlacement:z.enum(['top','bottom'])
}).strict();
export type Design = z.infer<typeof designSchema>;
export const defaultDesign:Design = {
  shape:'rounded',foreground:'#115e59',background:'#ffffff',transparent:false,fill:'solid',
  stops:['#115e59','#10404f'],angle:45,outer:'rounded',inner:'rounded',outerColor:null,innerColor:null,
  correction:'M',quiet:4,logo:null,logoSize:.2,logoPadding:1,logoBackground:'#ffffff',logoRadius:2,
  frame:'',frameColor:'#115e59',frameText:'#ffffff',frameFont:'sans-serif',frameRadius:3,frameBorder:1,framePadding:1,framePlacement:'bottom'
};
export const effectiveLevel = (d:Design) => d.logo ? 'H' : d.correction;
export function encode(payload:string,d:Design) {
  return QRCode.create(payload.toWellFormed(),{errorCorrectionLevel:effectiveLevel(d)});
}
export type Matrix = ReturnType<typeof encode>;
export const logoGeometry = (n:number,d:Design) => {
  const size=n*d.logoSize;
  const pad=size+d.logoPadding*2;
  return {size,start:(n-size)/2,pad,edge:(n-pad)/2};
};
const num=(value:number)=>Number(value.toFixed(4));
export function roundedPath(x:number,y:number,w:number,h:number,r:number) {
  r=Math.min(r,w/2,h/2);
  const X=x+w,Y=y+h;
  return 'M'+num(x+r)+' '+num(y)+' H'+num(X-r)+' Q'+num(X)+' '+num(y)+' '+num(X)+' '+num(y+r)+' V'+num(Y-r)+' Q'+num(X)+' '+num(Y)+' '+num(X-r)+' '+num(Y)+' H'+num(x+r)+' Q'+num(x)+' '+num(Y)+' '+num(x)+' '+num(Y-r)+' V'+num(y+r)+' Q'+num(x)+' '+num(y)+' '+num(x+r)+' '+num(y)+' Z';
}
export function circlePath(x:number,y:number,s:number) {
  const r=s/2,c=x+r;
  return 'M'+num(c)+' '+num(y)+' A'+num(r)+' '+num(r)+' 0 1 1 '+num(c)+' '+num(y+s)+' A'+num(r)+' '+num(r)+' 0 1 1 '+num(c)+' '+num(y)+' Z';
}
const rect=(x:number,y:number,s:number)=>'M'+x+' '+y+'h'+s+'v'+s+'h-'+s+'Z';
function shapePath(x:number,y:number,s:number,shape:Design['shape'], neighbors?:boolean[]) {
  if(shape==='square') return rect(x,y,s);
  if(shape==='dots') return circlePath(x+s*.05,y+s*.05,s*.9);
  if(shape==='classy'||shape==='classy-rounded'){
    const a=shape==='classy'?s*.3:s*.47;
    return 'M'+x+' '+(y+a)+' Q'+x+' '+y+' '+(x+a)+' '+y+' H'+(x+s)+' V'+(y+s-a)+' Q'+(x+s)+' '+(y+s)+' '+(x+s-a)+' '+(y+s)+' H'+x+' Z';
  }
  if (!neighbors) return roundedPath(x,y,s,s,s*(shape==='rounded'?.2:.38));
  const [t,r,b,l]=neighbors;
  const a=s*(shape==='rounded'?.22:.42);
  const tl=t||l?0:a,tr=t||r?0:a,br=b||r?0:a,bl=b||l?0:a;
  return 'M'+num(x+tl)+' '+y+' H'+num(x+s-tr)+' Q'+(x+s)+' '+y+' '+(x+s)+' '+num(y+tr)+' V'+num(y+s-br)+' Q'+(x+s)+' '+(y+s)+' '+num(x+s-br)+' '+(y+s)+' H'+num(x+bl)+' Q'+x+' '+(y+s)+' '+x+' '+num(y+s-bl)+' V'+num(y+tl)+' Q'+x+' '+y+' '+num(x+tl)+' '+y+' Z';
}
export function canvasGeometry(n:number,d:Design) {
  const extra=d.frame?d.frameBorder+d.framePadding:0;
  const caption=d.frame?6:0;
  const width=n+2*(d.quiet+extra);
  const height=width+caption;
  const x=d.quiet+extra;
  const y=x+(d.framePlacement==='top'?caption:0);
  return {width,height,x,y,extra,caption};
}
type Mark = {path:string; color:string; x:number; y:number};
export function vectorMarks(matrix:Matrix,d:Design) {
  const n=matrix.modules.size;
  const g=canvasGeometry(n,d);
  const finder=[[0,0],[n-7,0],[0,n-7]];
  const marks:Mark[]=[];
  const logo=d.logo?logoGeometry(n,d):null;
  const inside=(x:number,y:number)=>finder.some(([a,b])=>x>=a&&x<a+7&&y>=b&&y<b+7);
  const visible=(x:number,y:number)=>x>=0&&y>=0&&x<n&&y<n&&matrix.modules.get(y,x)&&!inside(x,y)&&!(logo&&x+1>logo.edge&&x<logo.edge+logo.pad&&y+1>logo.edge&&y<logo.edge+logo.pad);
  for(let row=0;row<n;row++) for(let col=0;col<n;col++) {
    if(!visible(col,row)) continue;
    const reserved=matrix.modules.isReserved(row,col);
    const neighbors=[visible(col,row-1),visible(col+1,row),visible(col,row+1),visible(col-1,row)];
    marks.push({path:shapePath(g.x+col,g.y+row,1,reserved?'square':d.shape,neighbors.map(Boolean)),color:reserved?d.foreground:'',x:(col+.5)/n,y:(row+.5)/n});
  }
  const eye=(x:number,y:number,s:number,style:Design['outer'])=>style==='dots'?circlePath(x,y,s):style==='rounded'?roundedPath(x,y,s,s,s===7?1.45:s===5?.8:.65):rect(x,y,s);
  function aperture(x:number,y:number,style:Design['outer']) {
    if(style==='square') return 'M'+x+' '+y+'v5h5v-5Z';
    if(style==='dots') return circlePath(x,y,5).replaceAll(' 0 1 1 ',' 0 1 0 ');
    const r=.8,X=x+5,Y=y+5;
    return 'M'+(x+r)+' '+y+' Q'+x+' '+y+' '+x+' '+(y+r)+' V'+(Y-r)+' Q'+x+' '+Y+' '+(x+r)+' '+Y+' H'+(X-r)+' Q'+X+' '+Y+' '+X+' '+(Y-r)+' V'+(y+r)+' Q'+X+' '+y+' '+(X-r)+' '+y+' Z';
  }
  for(const [a,b] of finder){
    const x=g.x+a,y=g.y+b;
    marks.push({path:eye(x,y,7,d.outer)+aperture(x+1,y+1,d.outer),color:d.outerColor??d.foreground,x:0,y:0});
    marks.push({path:eye(x+2,y+2,3,d.inner),color:d.innerColor??d.foreground,x:0,y:0});
  }
  return marks;
}
export const esc=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]??c));
export const rgb=(value:string)=>[1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
const contrast=(a:string,b:string)=>{
  const l=(color:string)=>rgb(color).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((acc,c,i)=>acc+c*[.2126,.7152,.0722][i],0);
  const vals=[l(a),l(b)].sort((x,y)=>y-x);
  return (vals[0]+.05)/(vals[1]+.05);
};
export function qualityRisks(matrix:Matrix,d:Design,outputPixels:number) {
  const n=matrix.modules.size,g=canvasGeometry(n,d),logo=d.logo?logoGeometry(n,d):null;
  return [
    ...(Math.min(...[d.foreground,d.outerColor??d.foreground,d.innerColor??d.foreground,...(d.fill==='solid'?[]:d.stops)].map(c=>contrast(c,d.background)))<4.5?['contrast']:[]),
    ...(d.transparent?['transparent']:[]),
    ...(outputPixels/Math.max(g.width,g.height)<4?['resolution']:[]),
    ...(logo&&logo.pad/n>.27?['logo']:[]),
    ...(d.outer==='dots'||d.inner==='dots'?['finders']:[]),
    ...(n>57?['density']:[])
  ];
}
export function gradientPoint(angle:number) {
  const rad=(angle-90)*Math.PI/180;
  return [Math.cos(rad),Math.sin(rad)] as const;
}
export function sampledColor(d:Design,x:number,y:number) {
  if(d.fill==='solid') return d.foreground;
  const [a,b]=gradientPoint(d.angle);
  const ratio=d.fill==='linear'?.5+(x-.5)*a+(y-.5)*b:Math.hypot(x-.5,y-.5)/.71;
  const scaled=Math.max(0,Math.min(1,ratio))*(d.stops.length-1);
  const left=Math.floor(scaled),right=Math.min(left+1,d.stops.length-1);
  return '#'+rgb(d.stops[left]).map((c,i)=>Math.round(c+(rgb(d.stops[right])[i]-c)*(scaled-left)).toString(16).padStart(2,'0')).join('');
}
export function renderSvg(matrix:Matrix,d:Design,width=512,height=512) {
  const n=matrix.modules.size,g=canvasGeometry(n,d),marks=vectorMarks(matrix,d);
  const [a,b]=gradientPoint(d.angle);
  const stops=d.stops.map((color,i)=>'<stop offset="'+i/(d.stops.length-1)+'" stop-color="'+color+'"/>').join('');
  const gradient=d.fill==='linear'?'<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="'+(g.x+n*(.5-a/2))+'" y1="'+(g.y+n*(.5-b/2))+'" x2="'+(g.x+n*(.5+a/2))+'" y2="'+(g.y+n*(.5+b/2))+'">'+stops+'</linearGradient>':'<radialGradient id="ink" gradientUnits="userSpaceOnUse" cx="'+(g.x+n/2)+'" cy="'+(g.y+n/2)+'" r="'+n*.71+'">'+stops+'</radialGradient>';
  const paths=new Map<string,string>();
  for(const mark of marks) {
    const color=mark.color||(d.fill==='solid'?d.foreground:'url(#ink)');
    paths.set(color,(paths.get(color)??'')+mark.path);
  }
  const base=d.frame
    ? '<rect width="'+g.width+'" height="'+g.height+'" rx="'+d.frameRadius+'" fill="'+d.frameColor+'"/><rect x="'+g.extra+'" y="'+(g.extra+(d.framePlacement==='top'?g.caption:0))+'" width="'+(n+d.quiet*2)+'" height="'+(n+d.quiet*2)+'" rx="0.35" fill="'+d.background+'"/>'
    : d.transparent?'':'<rect width="'+g.width+'" height="'+g.height+'" fill="'+d.background+'"/>';
  const text=d.frame?'<text x="'+g.width/2+'" y="'+(d.framePlacement==='top'?g.caption*.68:g.height-g.caption*.38)+'" fill="'+d.frameText+'" text-anchor="middle" font-family="'+d.frameFont+'" font-weight="700" font-size="'+Math.min(2.65,(g.width-3)/(d.frame.length*.76))+'">'+esc(d.frame)+'</text>':'';
  let logo='';
  if(d.logo) {
    const l=logoGeometry(n,d),p=(g.x+l.edge)+'" y="'+(g.y+l.edge)+'" width="'+l.pad+'" height="'+l.pad+'" rx="'+d.logoRadius;
    logo=(d.logoBackground?'<rect x="'+p+'" fill="'+d.logoBackground+'"/>':'')+'<defs><clipPath id="logo"><rect x="'+p+'"/></clipPath></defs><image clip-path="url(#logo)" x="'+(g.x+l.start)+'" y="'+(g.y+l.start)+'" width="'+l.size+'" height="'+l.size+'" href="'+esc(d.logo)+'"/>';
  }
  const letterbox=d.transparent?'':' style="background:'+d.background+'"';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+g.width+' '+g.height+'"'+letterbox+'><defs>'+gradient+'</defs>'+base+[...paths].map(([color,path])=>'<path fill="'+color+'" fill-rule="evenodd" d="'+path+'"/>').join('')+text+logo+'</svg>';
}
