'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, CircleAlert, Contact, Expand, FilePlus2, FileUp, Frame, Globe, Grid2X2, ImagePlus, Link2, MapPin, Mail, MessageSquare, Minus, Palette, Phone, Plus, QrCode, Redo2, RotateCcw, Save, ScanLine, Send, Shapes, ShieldCheck, Smartphone, Type, Undo2, Wifi, X } from 'lucide-react';
import { useStore } from 'zustand';
import { Button } from './ui/button';
import { ContentFields } from './inputs';
import { route } from './shell';
import { DesignPanel, ExportPanel } from './designer';
import { tx, kinds, registry, serialize, validationMessage, sensitive, type Kind, type Locale } from '../core/registry';
import { effectiveLevel, encode, qualityRisks, renderSvg } from '../core/design';
import { templates } from '../core/templates';
import { cleanName, download, exportCode, verify } from '../core/browser';
import { editor, importProject, makeProject, projectSchema, savedProjects, writeProjects } from '../core/projects';

export const typeIcons={link:Link2,text:Type,wifi:Wifi,mail:Mail,phone:Phone,message:MessageSquare,contact:Contact,pin:MapPin,calendar:Grid2X2,send:Send,social:Globe,app:Smartphone};
const risks:Record<string,[string,string]>={
  contrast:['Use darker modules and a lighter background.','Dùng ô tối hơn và nền sáng hơn.'],
  transparent:['Check contrast on the final surface.','Kiểm tra tương phản trên bề mặt sử dụng.'],
  resolution:['Increase export size to at least four pixels per module.','Tăng kích thước xuất lên ít nhất bốn pixel mỗi ô.'],
  logo:['Reduce the logo or padding.','Giảm kích thước logo hoặc đệm.'],
  finders:['Try square or rounded finder patterns if camera scanning is unreliable.','Thử góc định vị vuông hoặc bo nếu camera khó quét.'],
  density:['Shorten the content or use a larger print size.','Rút gọn nội dung hoặc tăng kích thước in.']
};
export type Tab='style'|'logo'|'frame'|'templates';
export function QRImage({svg,label,className}:{svg:string;label:string;className?:string}) {
  // The SVG is loaded in image mode and never inserted into the page DOM.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} alt={label} src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)} draggable={false}/>;
}
export function Studio({locale,initialKind='url',initialTab='style'}:{locale:Locale;initialKind?:Kind;initialTab?:Tab}) {
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [store]=useState(()=>editor(makeProject(initialKind)));
  const {present:project,past,future,change,undo,redo}=useStore(store);
  const {kind,values,design,export:options}=project;
  const [tab,setTab]=useState<Tab>(initialTab);
  const [zoom,setZoom]=useState(100);
  const [preview,setPreview]=useState('grid');
  const [busy,setBusy]=useState(false);
  const [contentOpen,setContentOpen]=useState(true);
  const [designOpen,setDesignOpen]=useState(true);
  const [dock,setDock]=useState(false);
  const [notice,setNotice]=useState('');
  const [privateMode,setPrivateMode]=useState(false);
  const [saveOpen,setSaveOpen]=useState(false);
  const [saveName,setSaveName]=useState('');
  const [consent,setConsent]=useState(false);
  const [includeLogo,setIncludeLogo]=useState(false);
  const [verified,setVerified]=useState<{key:string;success:boolean}|null>(null);
  const importInput=useRef<HTMLInputElement>(null);
  const previewRef=useRef<HTMLDivElement>(null);
  const workspaceRef=useRef<HTMLElement>(null);
  useEffect(()=>{
    const preview=previewRef.current, workspace=workspaceRef.current;
    if(!preview||!workspace)return;
    function check(){
      if(!preview||!workspace)return;
      setDock(preview.getBoundingClientRect().bottom<=0&&workspace.getBoundingClientRect().bottom>120);
    }
    window.addEventListener('scroll',check,{passive:true});
    window.addEventListener('resize',check);
    return ()=>{window.removeEventListener('scroll',check);window.removeEventListener('resize',check);};
  },[]);

  useEffect(()=>{
    const hash=new URLSearchParams(location.hash.slice(1));
    const template=templates.find(item=>item.id===hash.get('template'));
    const saved=hash.has('project')?savedProjects().find(item=>item.id===hash.get('project')):undefined;
    if(saved) change(saved.project);
    else if(template) change({...makeProject(initialKind),design:template.design});
    if(template||saved) history.replaceState(null,'',location.pathname);
  },[change,initialKind]);
  const result=useMemo(()=>{
    try {
      const payload=serialize(kind,values);
      const matrix=encode(payload,design);
      return {payload,matrix,svg:renderSvg(matrix,design),error:''};
    } catch(error) {return {payload:'',matrix:null,svg:'',error:validationMessage(error,locale)};}
  },[kind,values,design,locale]);
  const validationKey=JSON.stringify([result.payload,design,options.width,options.height]);
  useEffect(()=>{
    if(!result.matrix) return;
    const matrix=result.matrix;
    let current=true;
    const id=setTimeout(()=>{
      void verify(result.payload,matrix,design,options.width,options.height)
        .then(success=>{if(current)setVerified({key:validationKey,success});})
        .catch(()=>{if(current)setVerified({key:validationKey,success:false});});
    },280);
    return ()=>{current=false;clearTimeout(id);};
  },[design,result,options.width,options.height,validationKey]);
  const warnings=result.matrix?qualityRisks(result.matrix,design,Math.min(options.width,options.height)):[];
  const verifiedNow=verified?.key===validationKey?verified.success:null;
  const status=!result.matrix?t('Awaiting content','Đang chờ nội dung'):verifiedNow===null?t('Checking readability…','Đang kiểm tra…'):verifiedNow===false?t('Decode failed','Không đọc được'):warnings.length?t('Review scan risks','Có rủi ro khi quét'):t('Verified readable','Đã đọc thành công');
  const fresh=()=>{change(makeProject(initialKind));setZoom(100);setNotice('');};
  const saveable=()=>projectSchema.parse({...project,design:{...design,logo:includeLogo?design.logo:null}});
  function persist(){
    if(privateMode||(sensitive(kind)&&!consent)) return;
    try {
      const record={id:crypto.randomUUID(),name:saveName.trim()||t('Untitled QR','QR chưa đặt tên'),updated:Date.now(),project:saveable()};
      writeProjects([record,...savedProjects()]);
      setSaveOpen(false);setConsent(false);setNotice(t('Project saved to this browser.','Đã lưu dự án trong trình duyệt này.'));
    } catch {setNotice(t('Could not save the project. Check storage and input length.','Không thể lưu. Kiểm tra bộ nhớ và độ dài nội dung.'));}
  }
  async function run(action:()=>Promise<void>,success=''){
    setNotice('');setBusy(true);
    try {await action();setNotice(success);}
    catch {setNotice(t('Operation failed. Check the file, settings, or browser permissions.','Thao tác thất bại. Kiểm tra tệp, cài đặt hoặc quyền trình duyệt.'));}
    finally {setBusy(false);}
  }
  const fileName=cleanName(options.filename);
  const downloadCurrent=()=>run(async()=>download(await exportCode(result.payload,design,options.format,options.width,options.height),fileName+'.'+options.format),t('Download prepared.','Đã tạo tệp tải xuống.'));
  function selectKind(item:Kind){change({...project,kind:item,values:item==='url'?{...registry.url.example}:{}});setConsent(false);}
  return <section className="workspace" id="workspace" ref={workspaceRef} aria-label={t('QR Studio','Studio QR')}>
    <div className="workspace-toolbar">
      <div className="tool-title"><div className="tool-mark"><QrCode size={17}/></div><div><strong>{t('QR Studio','Studio QR')}</strong><span>{t('Untitled project','Dự án chưa đặt tên')}</span></div></div>
      <div className="toolbar-actions">
        <Button onClick={fresh} title={t('New project','Dự án mới')} aria-label={t('New project','Dự án mới')}><FilePlus2 size={16}/><span>{t('New','Mới')}</span></Button>
        <span className="toolbar-divider"/>
        <Button disabled={!past.length} onClick={undo} title={t('Undo','Hoàn tác')} aria-label={t('Undo','Hoàn tác')}><Undo2 size={16}/></Button>
        <Button disabled={!future.length} onClick={redo} title={t('Redo','Làm lại')} aria-label={t('Redo','Làm lại')}><Redo2 size={16}/></Button>
        <span className="toolbar-divider"/>
        <Button onClick={()=>importInput.current?.click()} title={t('Import project','Nhập dự án')} aria-label={t('Import project','Nhập dự án')}><FileUp size={16}/><span>{t('Import','Nhập')}</span></Button>
        <input ref={importInput} type="file" accept=".duxqr,application/json" hidden onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';
          if(file)void run(async()=>{if(file.size>3_000_000)throw new Error();change(importProject(await file.text()));setConsent(false);},t('Project imported.','Đã nhập dự án.'));
        }}/>
        <Button onClick={()=>setSaveOpen(!saveOpen)} aria-expanded={saveOpen} title={t('Save options','Tùy chọn lưu')} aria-label={t('Save options','Tùy chọn lưu')}><Save size={16}/><span>{t('Save','Lưu')}</span></Button>
        <Button variant="primary" disabled={!result.matrix||busy} onClick={()=>void downloadCurrent()}><ArrowDownToLine size={16}/><span>{t('Export','Xuất')}</span></Button>
      </div>
    </div>
    {saveOpen&&<div className="save-panel stack">
      <div className="split"><strong>{t('Save project','Lưu dự án')}</strong><button className="icon-button" aria-label={t('Close save options','Đóng tùy chọn lưu')} onClick={()=>setSaveOpen(false)}><X size={16}/></button></div>
      <label className="field"><span>{t('Project name','Tên dự án')}</span><input value={saveName} onChange={e=>setSaveName(e.target.value)} maxLength={100}/></label>
      <label className="checkline"><input type="checkbox" checked={privateMode} onChange={e=>setPrivateMode(e.target.checked)}/>{t('Private session (disable browser saves)','Phiên riêng tư (tắt lưu trong trình duyệt)')}</label>
      {sensitive(kind)&&<label className="checkline"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>{t('I understand this project may contain sensitive content.','Tôi hiểu dự án có thể chứa nội dung nhạy cảm.')}</label>}
      {design.logo&&<label className="checkline"><input type="checkbox" checked={includeLogo} onChange={e=>setIncludeLogo(e.target.checked)}/>{t('Include embedded logo','Đính kèm logo')}</label>}
      <div className="actions"><Button variant="primary" disabled={privateMode||(sensitive(kind)&&!consent)} onClick={persist}>{t('Save locally','Lưu cục bộ')}</Button><Button variant="outline" disabled={sensitive(kind)&&!consent} onClick={()=>void run(async()=>download(new Blob([JSON.stringify(saveable(),null,2)],{type:'application/json'}),cleanName(saveName||fileName)+'.duxqr'))}>{t('Download .duxqr','Tải .duxqr')}</Button><Link className="button button-ghost" href={route(locale,'projects')}>{t('Manage projects','Quản lý dự án')}<ArrowRight size={14}/></Link></div>
    </div>}
    {notice&&<div className="notice" role="status">{notice}<button className="icon-button" aria-label={t('Dismiss','Đóng')} onClick={()=>setNotice('')}><X size={14}/></button></div>}
    <div className="workspace-grid">
      <aside className={'content-panel '+(contentOpen?'':'mobile-collapsed')}>
        <div className="panel-title"><div className="panel-icon"><FilePlus2 size={17}/></div><div><h2>{t('Content','Nội dung')}</h2><p>{t('What should your QR code contain?','Mã QR sẽ chứa nội dung gì?')}</p></div><button className="icon-button mobile-toggle" aria-label={t('Toggle content controls','Thu gọn hoặc mở nội dung')} aria-expanded={contentOpen} aria-controls="content-controls" onClick={()=>setContentOpen(!contentOpen)}><ChevronDown size={17}/></button></div>
        <div className="panel-controls" id="content-controls">
        <h3 className="control-label">{t('QR code type','Loại mã QR')}</h3>
        <div className="type-grid" aria-label={t('Popular QR code types','Các loại mã QR phổ biến')}>
          {kinds.slice(0,8).map(item=>{
            const entry=registry[item],Icon=typeIcons[entry.icon as keyof typeof typeIcons];
            const short=item==='url'?t('Website','Trang web'):item==='text'?t('Text','Văn bản'):item==='vcard'?t('Contact','Danh bạ'):entry[locale];
            return <button type="button" key={item} className={'type-tile '+(item===kind?'tile-selected':'')} aria-pressed={kind===item} onClick={()=>selectKind(item)}><Icon size={17}/><span>{short}</span></button>;
          })}
        </div>
        <label className="more-types"><ChevronDown size={15}/><select aria-label={t('All QR code types','Tất cả loại mã QR')} value={kind} onChange={e=>selectKind(e.target.value as Kind)}>{kinds.map(item=><option key={item} value={item}>{item===kind?t('Type: ','Loại: '):''}{registry[item][locale]}</option>)}</select></label>
        <div className="content-form stack compact"><ContentFields locale={locale} kind={kind} values={values} onChange={(key,value)=>{change({...project,values:{...values,[key]:value}},'value-'+key);setConsent(false);}}/>
          {!result.matrix&&<p className="field-error" role="status">{result.error}</p>}
          <div className="split"><button className="text-btn" onClick={()=>change({...project,values:kind==='wifi'?{ssid:'Studio Guest',security:'nopass'}:{...registry[kind].example}})}>{t('Use example','Dùng ví dụ')}</button>{kind==='vcard'&&<button className="text-btn" disabled={!result.matrix} onClick={()=>download(new Blob([result.payload],{type:'text/vcard'}),fileName+'.vcf')}>{t('Download VCF','Tải VCF')}</button>}</div>
        </div>
        <div className="privacy-note"><ShieldCheck size={16}/><div><strong>{t('Private by design','Riêng tư từ thiết kế')}</strong><p>{t('Your content stays in this browser.','Nội dung ở lại trong trình duyệt này.')}</p></div></div>
        </div>
      </aside>
      <div className="preview-panel" ref={previewRef}>
        <div className="preview-top"><div className="preview-live"><span/>{t('Live preview','Xem trực tiếp')}</div><div className="actions"><select aria-label={t('Preview background','Nền xem trước')} value={preview} onChange={e=>setPreview(e.target.value)}><option value="grid">{t('Canvas','Lưới')}</option><option value="white">{t('White','Trắng')}</option><option value="dark">{t('Dark','Tối')}</option></select><button type="button" className="icon-button" title={t('Full screen','Toàn màn hình')} aria-label={t('Full screen','Toàn màn hình')} onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(previewRef.current?.requestFullscreen)void previewRef.current.requestFullscreen().catch(()=>setZoom(125));else setZoom(125);}}><Expand size={16}/></button></div></div>
        <div className={'preview-canvas canvas-'+preview}>
          {result.svg?<div className={'artboard '+(design.transparent?'transparent-board':'')} style={{'--zoom':zoom/100} as CSSProperties}><QRImage svg={result.svg} label={t('Generated QR code','Mã QR đã tạo')}/></div>:<div className="empty-preview"><QrCode size={41}/><strong>{t('Your QR starts here','Mã QR bắt đầu tại đây')}</strong><p>{t('Fill in the content to see a live preview.','Điền nội dung để xem trước.')}</p></div>}
        </div>
        <div className="preview-bottom"><small>{result.matrix?'V'+result.matrix.version+' · '+result.matrix.modules.size+' × '+result.matrix.modules.size+' '+t('modules','ô'):'—'}</small><div className="zoom-box">
          <button className="icon-button" aria-label={t('Zoom out','Thu nhỏ')} onClick={()=>setZoom(Math.max(50,zoom-25))}><Minus size={15}/></button>
          <button className="zoom-readout" title={t('Reset zoom','Đặt lại thu phóng')} onClick={()=>setZoom(100)}>{zoom}%</button>
          <button className="icon-button" aria-label={t('Zoom in','Phóng to')} onClick={()=>setZoom(Math.min(200,zoom+25))}><Plus size={15}/></button>
        </div><button className="icon-button" aria-label={t('Reset preview','Đặt lại xem trước')} onClick={()=>{setZoom(100);setPreview('grid');}}><RotateCcw size={15}/></button></div>
        <div className="quality" aria-live="polite"><div className="quality-line"><div className={'quality-icon '+(verifiedNow===false?'quality-bad':'')}>{verifiedNow===false||warnings.length?<CircleAlert size={18}/>:<ShieldCheck size={18}/>}</div><div><strong>{status}</strong><p>{t('Local decode test · Camera results may vary','Đọc thử cục bộ · Kết quả qua camera có thể khác')}</p></div>{verifiedNow===true&&!warnings.length&&<span className="verified-tag"><Check size={13}/>{t('Pass','Đạt')}</span>}</div>
          {verifiedNow===false&&<p className="quality-warning">{t('Try square modules, stronger contrast or a smaller logo.','Thử ô vuông, nền tương phản hoặc logo nhỏ hơn.')}</p>}
          {warnings.length>0&&<ul>{warnings.map(key=><li key={key}>{t(...risks[key])}</li>)}</ul>}
          {result.payload&&<p className="quality-bytes">{new TextEncoder().encode(result.payload).length} bytes · {t('Correction','Sửa lỗi')} {effectiveLevel(design)} · {t('Quiet zone','Vùng trống')} {design.quiet}</p>}
        </div>
      </div>
      <aside className={'design-panel '+(designOpen?'':'mobile-collapsed')}>
        <div className="panel-title"><div className="panel-icon"><Palette size={17}/></div><div><h2>{t('Design','Thiết kế')}</h2><p>{t('Make it fit your brand.','Tùy chỉnh theo thương hiệu.')}</p></div><button className="icon-button mobile-toggle" aria-label={t('Toggle design controls','Thu gọn hoặc mở thiết kế')} aria-expanded={designOpen} aria-controls="design-controls" onClick={()=>setDesignOpen(!designOpen)}><ChevronDown size={17}/></button></div>
        <div className="panel-controls" id="design-controls">
        <div className="design-tabs" role="group" aria-label={t('Design sections','Mục thiết kế')}>
          {([['style',Shapes,'Style','Kiểu'],['logo',ImagePlus,'Logo','Logo'],['frame',Frame,'Frame','Khung'],['templates',Grid2X2,'Presets','Mẫu']] as const).map(([id,Icon,en,vi])=><button key={id} aria-pressed={tab===id} className={tab===id?'tab-active':''} onClick={()=>setTab(id)}><Icon size={15}/><span>{t(en,vi)}</span></button>)}
        </div>
        <DesignPanel locale={locale} tab={tab} design={design} run={run} update={(delta,group)=>change({...project,design:{...design,...delta}},group)}/>
        <ExportPanel locale={locale} project={project} payload={result.payload} disabled={busy||!result.matrix} run={run} downloadCurrent={downloadCurrent} update={(delta,group)=>change({...project,export:{...options,...delta}},group)}/>
        </div>
      </aside>
    </div>
    <div className="workspace-footer"><span><span className="status-dot"/>{t('Local processing','Xử lý cục bộ')}</span><Link href={route(locale,'scanner')}><ScanLine size={14}/>{t('Open scanner','Mở trình quét')}<ArrowRight size={13}/></Link></div>
    {dock&&result.svg&&<div className="mobile-preview-dock"><button type="button" onClick={()=>previewRef.current?.scrollIntoView()}><QRImage svg={result.svg} label=""/><span>{t('Live preview','Xem trực tiếp')}</span></button><Button variant="primary" disabled={busy} onClick={()=>void downloadCurrent()}><ArrowDownToLine size={15}/>{t('Export','Xuất')}</Button></div>}
  </section>;
}
