'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowRight, AudioLines, ChevronDown, Clipboard, ImagePlus, Plus, Share2, X } from 'lucide-react';
import { Button } from './ui/button';
import { ColorControl } from './inputs';
import { route } from './shell';
import { PrintControls } from './print-controls';
import type { Tab } from './studio';
import { tx, type Locale } from '../core/registry';
import { effectiveLevel, levels, shapes, type Design } from '../core/design';
import { templates } from '../core/templates';
import { cleanName, exportCode, formats, logoFile, sizes, type Format } from '../core/browser';
import type { Project } from '../core/projects';

type Run=(task:()=>Promise<void>,message?:string)=>Promise<void>;
const names=[['Square','Vuông'],['Rounded','Bo góc'],['Dots','Chấm'],['Soft','Bo mềm'],['Classy','Cách điệu'],['Soft classy','Cách điệu mềm']] as const;
const colors=['#115e59','#18181b','#164e63','#1e40af','#6b21a8','#9f1239','#9a3412','#365314'];
const captions=[['Scan Me','Quét mã'],['Scan to Connect','Quét để kết nối'],['Scan for Menu','Quét xem thực đơn'],['Scan for Wi-Fi','Quét để vào Wi-Fi'],['Scan to Contact','Quét để liên hệ'],['Visit Website','Truy cập trang web']];
export function DesignPanel({locale,tab,design:d,update,run}:{locale:Locale;tab:Tab;design:Design;update:(delta:Partial<Design>,group?:string)=>void;run:Run}) {
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [advanced,setAdvanced]=useState(false);
  const group=(title:string,content:ReactNode)=><div className="control-group"><h3>{title}</h3>{content}</div>;
  function range(key:'angle'|'quiet'|'logoSize'|'logoPadding'|'logoRadius'|'frameBorder'|'frameRadius'|'framePadding',label:string,min:number,max:number,step=1,scale=1){
    const n=Math.round(d[key]*scale*100)/100;
    return <label key={key} className="field"><span>{label} · {n}{scale===100?'%':key==='angle'?'°':''}</span><input type="range" min={min} max={max} step={step} value={n} onChange={e=>update({[key]:+e.target.value/scale},key)}/></label>;
  }
  if(tab==='style')return <>
    {group(t('Module shape','Hình dạng ô'),<div className="shape-grid">{shapes.map((shape,i)=><button key={shape} type="button" aria-label={t(names[i][0],names[i][1])} aria-pressed={d.shape===shape} title={t(names[i][0],names[i][1])} onClick={()=>update({shape})} className={'shape-tile '+(d.shape===shape?'tile-selected':'')}><span className={'shape-icon shape-'+shape}>{[0,1,2,3].map(x=><i key={x}/>)}</span></button>)}</div>)}
    {group(t('Color palette','Bảng màu'),<>
      <div className="swatches">{colors.map(color=><button key={color} className={color.toLowerCase()===d.foreground.toLowerCase()?'swatch-selected':''} style={{background:color}} aria-label={t('Foreground ','Màu mã ')+color} onClick={()=>update({foreground:color})}/>)}</div>
      <div className="color-grid"><ColorControl label={t('Foreground','Màu mã')} value={d.foreground} onChange={value=>update({foreground:value},'foreground')}/><ColorControl label={t('Background','Nền')} value={d.background} onChange={value=>update({background:value},'background')}/></div>
      <label className="checkline"><input type="checkbox" checked={d.transparent} onChange={e=>update({transparent:e.target.checked})}/>{t('Transparent background','Nền trong suốt')}</label>
    </>)}
    <button type="button" className="advanced-toggle" aria-expanded={advanced} onClick={()=>setAdvanced(!advanced)}><AudioLines size={15}/>{t('Advanced styling','Kiểu nâng cao')}<ChevronDown size={15}/></button>
    {advanced&&<div className="stack compact advanced-body">
      <label className="field"><span>{t('Fill mode','Kiểu tô')}</span><select value={d.fill} onChange={e=>update({fill:e.target.value as Design['fill']})}><option value="solid">{t('Solid','Đồng màu')}</option><option value="linear">{t('Linear gradient','Gradient tuyến tính')}</option><option value="radial">{t('Radial gradient','Gradient tỏa tròn')}</option></select></label>
      {d.fill!=='solid'&&<>{d.stops.map((stop,i)=><div className="split" key={i}><ColorControl label={t('Stop ','Điểm ')+(i+1)} value={stop} onChange={value=>update({stops:d.stops.map((s,j)=>i===j?value:s)},'stop-'+i)}/><Button disabled={d.stops.length<=2} aria-label={t('Remove stop','Bỏ điểm')} onClick={()=>update({stops:d.stops.filter((_,j)=>i!==j)})}><X size={14}/></Button></div>)}<Button variant="outline" disabled={d.stops.length>=8} onClick={()=>update({stops:[...d.stops,d.foreground]})}><Plus size={15}/>{t('Add gradient stop','Thêm điểm gradient')}</Button>{d.fill==='linear'&&range('angle',t('Angle','Góc'),0,360)}</>}
      {(['outer','inner'] as const).map(key=><div className="stack compact" key={key}><label className="field"><span>{key==='outer'?t('Finder outer shape','Hình viền định vị'):t('Finder inner shape','Hình lõi định vị')}</span><select value={d[key]} onChange={e=>update({[key]:e.target.value})}>{(['square','rounded','dots'] as const).map((item,i)=><option key={item} value={item}>{t(names[i][0],names[i][1])}</option>)}</select></label><ColorControl label={key==='outer'?t('Finder outer color','Màu viền định vị'):t('Finder inner color','Màu lõi định vị')} value={(key==='outer'?d.outerColor:d.innerColor)??d.foreground} onChange={value=>update({[key+'Color']:value},key+'Color')}/><button className="text-btn" onClick={()=>update({[key+'Color']:null})}>{t('Inherit foreground','Dùng màu mã')}</button></div>)}
      <label className="field"><span>{t('Error correction','Mức sửa lỗi')}</span><select value={effectiveLevel(d)} disabled={!!d.logo} onChange={e=>update({correction:e.target.value as Design['correction']})}>{levels.map(level=><option key={level}>{level}</option>)}</select></label>
      <p className="muted tiny">{t('L holds more data. H recovers more damage and is selected automatically with logos.','L chứa nhiều dữ liệu hơn. H phục hồi lỗi tốt hơn và tự áp dụng khi có logo.')}</p>{range('quiet',t('Quiet zone','Vùng trống'),4,12)}
    </div>}
  </>;
  if(tab==='logo')return <div className="stack compact tab-body">
    <label className="upload-mini"><ImagePlus size={21}/><strong>{d.logo?t('Replace logo','Thay logo'):t('Upload logo','Tải logo lên')}</strong><span>PNG, JPEG, WebP, SVG · 5 MB</span><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void run(async()=>update({logo:await logoFile(file)}));}}/></label>
    {d.logo&&<><Button variant="outline" onClick={()=>update({logo:null})}><X size={14}/>{t('Remove logo','Xóa logo')}</Button>{range('logoSize',t('Logo size','Kích thước logo'),10,32,1,100)}{range('logoPadding',t('Padding','Khoảng đệm'),0,3,.25)}
      <label className="checkline"><input type="checkbox" checked={!!d.logoBackground} onChange={e=>update({logoBackground:e.target.checked?'#ffffff':null})}/>{t('Logo background','Nền logo')}</label>
      {d.logoBackground&&<ColorControl label={t('Logo background','Nền logo')} value={d.logoBackground} onChange={value=>update({logoBackground:value},'logoBackground')}/>}
      {range('logoRadius',t('Corner radius','Bo góc'),0,5,.25)}</>}
  </div>;
  if(tab==='frame')return <div className="stack compact tab-body">
    <label className="field"><span>{t('Call to action','Lời kêu gọi')}</span><select value="" onChange={e=>update({frame:e.target.value})}><option value="">{t('Choose a frame caption','Chọn văn bản khung')}</option>{captions.map(([en,vi])=><option key={en}>{t(en,vi)}</option>)}</select></label>
    <label className="field"><span>{t('Frame text','Văn bản khung')}</span><input maxLength={80} value={d.frame} onChange={e=>update({frame:e.target.value},'frame')} placeholder={t('Add text to enable a frame','Nhập chữ để bật khung')}/></label>
    {d.frame&&<><Button variant="outline" onClick={()=>update({frame:''})}><X size={14}/>{t('Remove frame','Xóa khung')}</Button><div className="color-grid"><ColorControl label={t('Frame','Khung')} value={d.frameColor} onChange={value=>update({frameColor:value},'frameColor')}/><ColorControl label={t('Text','Chữ')} value={d.frameText} onChange={value=>update({frameText:value},'frameText')}/></div>
      <label className="field"><span>{t('Text placement','Vị trí chữ')}</span><select value={d.framePlacement} onChange={e=>update({framePlacement:e.target.value as Design['framePlacement']})}><option value="bottom">{t('Bottom','Dưới')}</option><option value="top">{t('Top','Trên')}</option></select></label>
      <label className="field"><span>{t('Font','Phông chữ')}</span><select value={d.frameFont} onChange={e=>update({frameFont:e.target.value as Design['frameFont']})}>{['sans-serif','serif','monospace'].map(item=><option key={item}>{item}</option>)}</select></label>
      {range('frameBorder',t('Border thickness','Độ dày viền'),.25,2,.25)}{range('frameRadius',t('Corner radius','Bo góc'),0,8,.25)}{range('framePadding',t('Padding','Khoảng đệm'),0,8,.25)}</>}
  </div>;
  return <div className="tab-body"><div className="mini-templates">{templates.map(item=><button key={item.id} onClick={()=>update(item.design)}><span style={{background:item.design.background,borderColor:item.design.foreground}}/>{item[locale]}</button>)}</div><Link className="text-btn" href={route(locale,'templates')}>{t('View gallery','Xem thư viện')} <ArrowRight size={14}/></Link></div>;
}
export function ExportPanel({locale,project,payload,disabled,run,downloadCurrent,update}:{locale:Locale;project:Project;payload:string;disabled:boolean;run:Run;downloadCurrent:()=>Promise<void>;update:(delta:Partial<Project['export']>,group?:string)=>void}){
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const {export:options,design}=project;
  const filename=cleanName(options.filename);
  return <div className="export-panel">
    <div className="split"><h3>{t('Export','Xuất tệp')}</h3><span className="muted tiny">{options.width} × {options.height}</span></div>
    <div className="export-pickers"><select aria-label={t('Export format','Định dạng xuất')} value={options.format} onChange={e=>update({format:e.target.value as Format})}>{formats.map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select><select aria-label={t('Resolution preset','Độ phân giải có sẵn')} value={options.width===options.height&&sizes.includes(options.width)?options.width:'custom'} onChange={e=>{const size=e.target.value==='custom'?768:+e.target.value;update({width:size,height:size});}}>{sizes.map(size=><option key={size} value={size}>{size} × {size}</option>)}<option value="custom">{t('Custom','Tùy chỉnh')}</option></select></div>
    <details className="inline-details"><summary><ChevronDown size={14}/>{t('Export options','Tùy chọn xuất')}</summary><div className="stack compact">
      <div className="color-grid">{(['width','height'] as const).map((key,i)=><label className="field" key={key}><span>{i?t('Height','Chiều cao'):t('Width','Chiều rộng')}</span><input type="number" min="128" max="8192" key={options[key]} defaultValue={options[key]} onBlur={e=>{if(e.target.value&&e.target.checkValidity())update({[key]:+e.target.value});else e.target.value=String(options[key]);}}/></label>)}</div>
      <label className="field"><span>{t('Filename','Tên tệp')}</span><input maxLength={100} value={options.filename} onChange={e=>update({filename:e.target.value},'filename')}/></label>
      <div className="actions"><Button variant="outline" disabled={disabled} onClick={()=>void run(async()=>await navigator.clipboard.write([new ClipboardItem({'image/png':exportCode(payload,design,'png',options.width,options.height)})]),t('PNG copied.','Đã sao chép PNG.'))}><Clipboard size={15}/>{t('Copy PNG','Sao chép PNG')}</Button>
      <Button variant="outline" disabled={disabled} onClick={()=>void run(async()=>{if(!navigator.share)throw new Error();const blob=await exportCode(payload,design,options.format,options.width,options.height);const file=new File([blob],filename+'.'+options.format,{type:blob.type});if(!navigator.canShare?.({files:[file]}))throw new Error();await navigator.share({files:[file]});})}><Share2 size={15}/>{t('Share','Chia sẻ')}</Button></div>
    </div></details>
    <PrintControls locale={locale} disabled={disabled} run={run} filename={filename} items={[{payload,design}]} repeat/>
    <Button className="download-btn" variant="primary" disabled={disabled} onClick={()=>void downloadCurrent()}><ArrowDownToLine size={16}/>{t('Download QR code','Tải mã QR')}</Button>
  </div>;
}
