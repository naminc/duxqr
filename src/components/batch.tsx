'use client';

import { useRef, useState } from 'react';
import { Archive, Clipboard, FileDown, Plus, Trash2, Upload } from 'lucide-react';
import { Button } from './ui/button';
import { QRImage } from './studio';
import { PrintControls } from './print-controls';
import { cleanName, download, exportCode, pixelBudget, type Format } from '../core/browser';
import { defaultDesign, encode, renderSvg } from '../core/design';
import { serialize, tx, validationMessage, type Locale } from '../core/registry';
import { templates } from '../core/templates';

type Row={id:number;content:string;filename:string};
type Output={row:Row;payload?:string;error?:string};
const pause=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export function Batch({locale}:{locale:Locale}){
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [mode,setMode]=useState<'lines'|'table'>('lines');
  const [lines,setLines]=useState('https://stackdux.com\nhttps://qr.stackdux.com');
  const [rows,setRows]=useState<Row[]>([{id:0,content:'',filename:''}]);
  const [kind,setKind]=useState<'url'|'text'>('url');
  const [template,setTemplate]=useState('');
  const [format,setFormat]=useState<Format>('png');
  const [page,setPage]=useState(0);
  const [output,setOutput]=useState<Output[]>([]);
  const [selected,setSelected]=useState<number[]>([]);
  const [progress,setProgress]=useState({done:0,total:0});
  const [busy,setBusy]=useState(false);
  const [printing,setPrinting]=useState(false);
  const [notice,setNotice]=useState('');
  const nextId=useRef(1);
  const cancel=useRef(false);
  const locked=busy||printing;
  const selectedIds=new Set(selected);
  const design=templates.find(item=>item.id===template)?.design??defaultDesign;
  function invalidate(){setOutput([]);setSelected([]);setPage(0);}
  async function csv(file:File){
    setBusy(true);
    try{
      if(file.size>Math.floor(pixelBudget()/4))throw new Error();
      const {default:Papa}=await import('papaparse');
      const parsed=Papa.parse<{content:string;filename?:string}>(await file.text(),{header:true,skipEmptyLines:'greedy',transformHeader:s=>s.trim().toLowerCase()});
      if(parsed.errors.length||!parsed.meta.fields?.includes('content'))throw new Error();
      setRows(parsed.data.map(row=>({id:nextId.current++,content:row.content??'',filename:row.filename??''})));
      setMode('table');invalidate();setNotice(t('CSV imported.','Đã nhập CSV.'));
    }catch{setNotice(t('Use a valid CSV with a content column and an optional filename column.','Dùng CSV hợp lệ với cột content và cột filename tùy chọn.'));}
    finally{setBusy(false);}
  }
  async function generate(){
    const input=mode==='table'?rows:lines.split(/\r?\n/).filter(line=>line.trim()).map((content,i)=>({id:i,content,filename:''}));
    setBusy(true);setNotice('');invalidate();cancel.current=false;setProgress({done:0,total:input.length});
    const generated:Output[]=[];
    for(const [i,row] of input.entries()){
      if(cancel.current)break;
      try{
        const payload=serialize(kind,kind==='url'?{url:row.content}:{text:row.content});
        encode(payload,design);
        generated.push({row,payload});
      }catch(error){generated.push({row,error:validationMessage(error,locale)});}
      if(i%4===0){setProgress({done:i+1,total:input.length});await pause();}
    }
    setProgress({done:generated.length,total:input.length});setOutput(generated);
    setSelected(generated.flatMap(item=>item.payload?[item.row.id]:[]));
    if(cancel.current)setNotice(t('Generation canceled. Completed items are available.','Đã hủy tạo mã. Các mục hoàn tất vẫn dùng được.'));
    setBusy(false);
  }
  async function zip(all:boolean){
    const items=output.filter(item=>item.payload&&(all||selectedIds.has(item.row.id)));
    if(!items.length)return;
    setBusy(true);cancel.current=false;setNotice('');setProgress({done:0,total:items.length});
    try{
      const {default:JSZip}=await import('jszip');
      const archive=new JSZip(), used=new Set<string>();
      let bytes=0;
      const budget=pixelBudget()*4;
      for(const [i,item] of items.entries()){
        if(cancel.current)break;
        const base=cleanName(item.row.filename||'qr-'+(i+1));
        let name=base,counter=2;
        while(used.has(name.toLowerCase()))name=base+'-'+counter++;
        const data=await exportCode(item.payload!,design,format,512,512);
        if(bytes+data.size>budget)throw new Error('memory');
        bytes+=data.size;used.add(name.toLowerCase());archive.file(name+'.'+format,data);
        setProgress({done:i+1,total:items.length});await pause();
      }
      if(!cancel.current){
        const blob=await archive.generateAsync({type:'blob',streamFiles:true});
        if(!cancel.current)download(blob,'duxqr-batch.zip');
      }
      if(cancel.current)setNotice(t('ZIP export canceled.','Đã hủy xuất ZIP.'));
    }catch{setNotice(t('Export failed. Try exporting smaller selections or a different format.','Xuất thất bại. Hãy chọn ít mục hơn hoặc đổi định dạng.'));}
    finally{setBusy(false);}
  }
  async function runPrint(action:()=>Promise<void>){
    setPrinting(true);setNotice('');
    try{await action();}
    catch{setNotice(t('Could not build the print file. Review the paper and layout settings.','Không thể tạo tệp in. Kiểm tra thiết lập giấy và bố cục.'));}
    finally{setPrinting(false);}
  }
  return <section className="utility-card stack">
    <fieldset disabled={locked} className="stack batch-inputs">
      <div className="actions"><Button variant={mode==='lines'?'primary':'outline'} onClick={()=>{setMode('lines');invalidate();}}>{t('Multiline','Nhiều dòng')}</Button><Button variant={mode==='table'?'primary':'outline'} onClick={()=>{setMode('table');invalidate();}}>{t('Table','Bảng')}</Button>
        <label className="button button-outline file-button"><Upload size={15}/>{t('Import CSV','Nhập CSV')}<input type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void csv(file);}}/></label>
        <Button variant="outline" onClick={()=>download(new Blob(['content,filename\r\nhttps://stackdux.com,stackdux\r\n'],{type:'text/csv'}),'duxqr-template.csv')}><FileDown size={15}/>{t('CSV template','CSV mẫu')}</Button>
      </div>
      {mode==='lines'?<><label className="field"><span>{t('One QR content value per line','Mỗi dòng chứa nội dung của một mã QR')}</span><textarea rows={5} value={lines} onChange={e=>{setLines(e.target.value);invalidate();}}/></label><Button variant="outline" onClick={()=>void navigator.clipboard.readText().then(value=>{setLines(value);invalidate();},()=>setNotice(t('Paste directly into the text field.','Dán trực tiếp vào trường văn bản.')))}><Clipboard size={15}/>{t('Paste from clipboard','Dán từ bảng nhớ tạm')}</Button></>:<div className="stack compact">{rows.map((row,i)=><div className="batch-row" key={row.id}>
        <label className="field"><span>{t('Content','Nội dung')} {i+1}</span><input value={row.content} onChange={e=>{setRows(rows.map(item=>item.id===row.id?{...item,content:e.target.value}:item));invalidate();}}/></label>
        <label className="field"><span>{t('Filename','Tên tệp')}</span><input value={row.filename} onChange={e=>{setRows(rows.map(item=>item.id===row.id?{...item,filename:e.target.value}:item));invalidate();}}/></label>
        <Button aria-label={t('Remove row','Xóa dòng')} onClick={()=>{setRows(rows.filter(item=>item.id!==row.id));invalidate();}}><Trash2 size={16}/></Button>
      </div>)}<Button variant="outline" onClick={()=>{setRows([...rows,{id:nextId.current++,content:'',filename:''}]);invalidate();}}><Plus size={15}/>{t('Add row','Thêm dòng')}</Button></div>}
      <div className="batch-options">
        <label className="field"><span>{t('Content type','Loại nội dung')}</span><select value={kind} onChange={e=>{setKind(e.target.value as 'url'|'text');invalidate();}}><option value="url">URL</option><option value="text">{t('Text','Văn bản')}</option></select></label>
        <label className="field"><span>{t('Shared design','Thiết kế chung')}</span><select value={template} onChange={e=>{setTemplate(e.target.value);invalidate();}}><option value="">{t('Studio default','Mặc định')}</option>{templates.map(item=><option value={item.id} key={item.id}>{item[locale]}</option>)}</select></label>
        <label className="field"><span>{t('Export format','Định dạng xuất')}</span><select value={format} onChange={e=>setFormat(e.target.value as Format)}><option value="png">PNG</option><option value="svg">SVG</option></select></label>
      </div>
      <Button variant="primary" onClick={()=>void generate()}>{t('Generate batch','Tạo hàng loạt')}</Button>
    </fieldset>
    {busy&&<div className="actions"><progress value={progress.done} max={Math.max(1,progress.total)} aria-label={t('Batch progress','Tiến độ')}/><span>{progress.done} / {progress.total}</span><Button variant="outline" onClick={()=>{cancel.current=true;}}>{t('Cancel','Hủy')}</Button></div>}
    {printing&&<p role="status">{t('Preparing print PDF…','Đang tạo PDF in…')}</p>}
    {notice&&<p role="status">{notice}</p>}
    {!!output.length&&<><div className="actions"><Button variant="primary" disabled={locked||!selected.length} onClick={()=>void zip(false)}><Archive size={16}/>{t('Export selected','Xuất mục đã chọn')} ({selected.length})</Button><Button variant="outline" disabled={locked||!output.some(item=>item.payload)} onClick={()=>void zip(true)}>{t('Export all ZIP','Xuất ZIP tất cả')}</Button></div>
      <PrintControls locale={locale} disabled={locked} run={runPrint} filename="duxqr-batch" items={output.flatMap(item=>item.payload&&selectedIds.has(item.row.id)?[{payload:item.payload,design}]:[])}/>
      <div className="batch-results">{output.slice(page*24,page*24+24).map(({row,error,payload})=><article key={row.id} className="batch-item">{payload&&<QRImage svg={renderSvg(encode(payload,design),design,110,110)} label={t('Batch preview','Xem trước')}/>}<label className="checkline"><input type="checkbox" disabled={!payload||locked} checked={selectedIds.has(row.id)} onChange={e=>setSelected(e.target.checked?[...selected,row.id]:selected.filter(id=>id!==row.id))}/><span className="break-any">{row.filename||row.content.slice(0,100)||'—'}</span></label>{error&&<p className="field-error">{error}</p>}</article>)}</div>{output.length>24&&<div className="actions"><Button variant="outline" disabled={page===0} onClick={()=>setPage(page-1)}>{t('Previous','Trang trước')}</Button><span>{page+1} / {Math.ceil(output.length/24)}</span><Button variant="outline" disabled={(page+1)*24>=output.length} onClick={()=>setPage(page+1)}>{t('Next','Trang sau')}</Button></div>}</>}
  </section>;
}
