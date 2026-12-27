'use client';
import { useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { registry, tx, type Kind, type Locale, type Values } from '../core/registry';
import { rgb } from '../core/design';

export function ContentFields({locale,kind,values,onChange}:{locale:Locale;kind:Kind;values:Values;onChange:(key:string,value:string)=>void}) {
  const [reveal,setReveal]=useState(false);
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  return <>
    {registry[kind].fields.map(field=>{
      const value=values[field.key]??'';
      const example=(registry[kind].example as Values)[field.key];
      const name=t(field.en,field.vi);
      if(kind==='wifi'&&field.key==='password'&&values.security==='nopass') return null;
      if(kind==='calendar'&&field.key==='zone'&&values.allDay==='true') return null;
      if(field.kind==='check') return <label className="checkline" key={field.key}><input type="checkbox" checked={value==='true'} onChange={e=>onChange(field.key,String(e.target.checked))}/>{name}</label>;
      return <label className="field" key={field.key}><span>{name}{field.required&&<b className="required" aria-hidden="true"> *</b>}</span>
        {field.kind==='select'?<select value={value||(kind==='wifi'?'WPA':'')} onChange={e=>onChange(field.key,e.target.value)}>{field.required&&<option value="">{t('Choose an option','Chọn một mục')}</option>}{field.options?.map(x=><option key={x} value={x}>{x==='nopass'?t('Open network','Mạng mở'):x==='WPA'?'WPA / WPA2 / WPA3':x}</option>)}</select>
        :field.kind==='area'?<textarea aria-label={name} value={value} rows={kind==='text'?5:3} placeholder={example} onChange={e=>onChange(field.key,e.target.value)}/>
        :<div className={field.kind==='secret'?'secret-input':undefined}><input aria-label={name} value={field.kind==='datetime'&&values.allDay==='true'?value.slice(0,10):value} type={field.kind==='secret'&&!reveal?'password':field.kind==='datetime'?values.allDay==='true'?'date':'datetime-local':'text'} autoComplete="off" inputMode={field.key==='url'?'url':field.key==='phone'?'tel':field.key==='email'?'email':undefined} placeholder={example} onChange={e=>onChange(field.key,e.target.value)}/>
          {field.kind==='secret'&&<button type="button" className="icon-button" aria-label={reveal?t('Hide password','Ẩn mật khẩu'):t('Show password','Hiện mật khẩu')} onClick={()=>setReveal(!reveal)}>{reveal?<EyeOff size={15}/>:<Eye size={15}/>}</button>}</div>}
      </label>;
    })}
    {kind==='url'&&<><div className="split muted tiny"><span>{values.url&&!/^[a-z][a-z\d+.-]*:/i.test(values.url)?t('HTTPS will be added','Sẽ thêm HTTPS'):t('Direct destination','Đi thẳng đến URL đích')}</span><span>{(values.url??'').length} {t('characters','ký tự')}</span></div>
      <details className="inline-details"><summary><ChevronDown size={15}/>{t('UTM parameters','Tham số UTM')}</summary><div className="stack compact">{[['source','Source','Nguồn'],['medium','Medium','Phương tiện'],['campaign','Campaign','Chiến dịch'],['term','Term','Từ khóa'],['content','Content','Nội dung']].map(([key,en,vi])=><label className="field" key={key}><span>{t(en,vi)}</span><input value={values[key]??''} onChange={e=>onChange(key,e.target.value)}/></label>)}</div></details></>}
    {kind==='wifi'&&<p className="muted tiny">{t('Choose WPA for most WPA2/WPA3 networks. WPA3-only networks depend on the scanning device.','Chọn WPA cho phần lớn mạng WPA2/WPA3. Mạng chỉ hỗ trợ WPA3 phụ thuộc vào thiết bị quét.')}</p>}
    {kind==='calendar'&&<p className="muted tiny">{t('Calendar opening depends on the scanner. Timed entries use UTC by default.','Việc mở lịch phụ thuộc vào ứng dụng quét. Sự kiện có giờ mặc định dùng UTC.')}</p>}
  </>;
}
export function ColorControl({label,value,onChange,rgbLabel='RGB'}:{label:string;value:string;onChange:(v:string)=>void;rgbLabel?:string}) {
  const [draft,setDraft]=useState<string|null>(null);
  const [channels,setChannels]=useState<string|null>(null);
  return <div className="field color-field"><span>{label}</span><div className="color-input"><input aria-label={label} type="color" value={value} onChange={e=>onChange(e.target.value)}/>
    <input aria-label={label+' HEX'} value={draft??value.toUpperCase()} maxLength={7} onBlur={()=>setDraft(null)} onChange={e=>{setDraft(e.target.value);if(/^#[0-9a-f]{6}$/i.test(e.target.value))onChange(e.target.value);}}/></div>
    <input className="rgb-input" aria-label={label+' '+rgbLabel} value={channels??rgb(value).join(', ')} onBlur={()=>setChannels(null)} onChange={e=>{
      const raw=e.target.value;setChannels(raw);
      const match=/^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(raw);
      if(match&&match.slice(1).every(n=>Number(n)<=255))onChange('#'+match.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join(''));
    }}/>
  </div>;
}
