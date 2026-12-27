'use client';
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { tx, type Locale } from '../core/registry';
import type { Design } from '../core/design';
import { download } from '../core/browser';
import { Button } from './ui/button';

type Item={payload:string;design:Design};

export function PrintControls({locale,disabled,run,filename,items,repeat=false}:{locale:Locale;disabled:boolean;run:(task:()=>Promise<void>)=>Promise<void>;filename:string;items:Item[];repeat?:boolean}){
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [print,setPrint]=useState({paper:'A4',width:210,height:297,margin:12,columns:2,rows:2,guides:false});
  async function labels(){
    const {paper,printPdf}=await import('../core/print');
    const [width,height]=paper[print.paper as keyof typeof paper]??[print.width,print.height];
    const count=print.rows*print.columns;
    if(!Number.isInteger(count)||count<1||count>144)throw new Error();
    download(await printPdf(repeat?Array.from({length:count},()=>items[0]):items,{...print,width,height}),filename+'-labels.pdf');
  }
  return (
    <details className="inline-details"><summary><Printer size={14}/>{t('Print labels','In nhãn')}</summary><div className="stack compact">
      <label className="field"><span>{t('Paper','Giấy')}</span><select value={print.paper} onChange={e=>setPrint({...print,paper:e.target.value})}><option>A4</option><option>A5</option><option value="Letter">US Letter</option><option value="custom">{t('Custom','Tùy chỉnh')}</option></select></label>
      <div className="color-grid">{([['width','Width (mm)','Rộng (mm)',10,2100],['height','Height (mm)','Cao (mm)',10,2100],['columns','Columns','Cột',1,12],['rows','Rows','Hàng',1,12],['margin','Margin (mm)','Lề (mm)',0,1000]] as const).filter(([key])=>print.paper==='custom'||!['width','height'].includes(key)).map(([key,en,vi,min,max])=><label className="field" key={key}><span>{t(en,vi)}</span><input type="number" min={min} max={max} value={print[key]} onChange={e=>setPrint({...print,[key]:+e.target.value})}/></label>)}</div>
      <label className="checkline"><input type="checkbox" checked={print.guides} onChange={e=>setPrint({...print,guides:e.target.checked})}/>{t('Cut guides','Đường cắt')}</label><Button variant="outline" disabled={disabled||items.length===0} onClick={()=>void run(labels)}><Printer size={14}/>{t('Download print PDF','Tải PDF in')}</Button>
    </div></details>
  );
}
