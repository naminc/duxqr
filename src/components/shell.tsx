'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, Globe2, LayoutGrid, Menu, Monitor, Moon, QrCode, ScanLine, ShieldCheck, Sun, X } from 'lucide-react';
import { tx, type Locale } from '../core/registry';

export const route=(locale:Locale,slug='')=>(locale==='vi'?'/vi':'')+'/'+(slug?slug+'/':'');
const links=[['studio','Generator','Tạo mã'],['scanner','Scanner','Quét mã'],['templates','Templates','Mẫu'],['batch','Batch','Hàng loạt'],['tools','Tools','Công cụ']] as const;
type Theme='light'|'dark'|'system';
function applyTheme(theme:Theme) {document.documentElement.dataset.theme=theme;}
export function Shell({locale,slug}:{locale:Locale;slug:string}) {
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [theme,setTheme]=useState<Theme>('system');
  const [menu,setMenu]=useState(false);
  useEffect(()=>{
    let stored:string|null=null;
    try { stored=localStorage.getItem('duxqr-theme'); } catch { /* The system theme is available without storage. */ }
    const selected=stored==='light'||stored==='dark'?stored:'system';
    applyTheme(selected);
    const id=setTimeout(()=>setTheme(selected),0);
    if(process.env.NODE_ENV==='production'&&'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(()=>{});
    return ()=>clearTimeout(id);
  },[locale]);
  const ThemeIcon=theme==='system'?Monitor:theme==='dark'?Moon:Sun;
  function cycleTheme(){
    const next=theme==='light'?'dark':theme==='dark'?'system':'light';
    setTheme(next);applyTheme(next);try { localStorage.setItem('duxqr-theme',next); } catch { /* Keep the selected theme for this page. */ }
  }
  return <header className="site-header">
    <a className="skip-link" href="#main">{t('Skip to content','Đến nội dung')}</a>
    <div className="header-inner">
      <Link className="brand" href={route(locale)} scroll={false} aria-label="DuxQR"><span className="brand-mark"><QrCode size={21}/></span><strong>DuxQR<span>.</span></strong></Link>
      <nav className={'site-nav '+(menu?'site-nav-open':'')} aria-label={t('Main navigation','Điều hướng chính')}>
        {links.map(([path,en,vi],i)=><Link key={path} className={slug===path||(!slug&&!i)?'nav-active':''} href={route(locale,path)} scroll={false} aria-current={slug===path?'page':undefined}>{i===1?<ScanLine size={15}/>:null}{t(en,vi)}</Link>)}
      </nav>
      <div className="header-actions">
        <details className="ecosystem"><summary aria-label="StackDux"><LayoutGrid size={15}/> <span>StackDux</span> <ChevronDown size={13}/></summary><div>{[['StackDux','https://stackdux.com'],['DuxBooth','https://booth.stackdux.com'],['DuxImage','https://image.stackdux.com'],['DuxShot','https://shot.stackdux.com'],['DuxPDF','https://pdf.stackdux.com']].map(([label,url])=><a href={url} key={label}>{label}<ArrowUpRight size={13}/></a>)}</div></details>
        <Link className="header-icon locale-toggle" href={route(locale==='en'?'vi':'en',slug)} scroll={false} hrefLang={locale==='en'?'vi':'en'} aria-label={locale.toUpperCase()+' · '+t('Switch to Vietnamese','Chuyển sang tiếng Anh')}><Globe2 size={16}/><span>{locale.toUpperCase()}</span></Link>
        <button className="header-icon" onClick={cycleTheme} title={t('Cycle theme','Đổi giao diện')} aria-label={t('Theme: ','Giao diện: ')+theme}><ThemeIcon size={17}/></button>
        <button className="header-icon mobile-menu" onClick={()=>setMenu(!menu)} aria-expanded={menu} aria-label={t('Navigation','Điều hướng')}>{menu?<X size={18}/>:<Menu size={18}/>}</button>
      </div>
    </div>
  </header>;
}
export function Footer({locale}:{locale:Locale}) {
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  return <footer className="site-footer"><div className="footer-inner">
    <div><Link className="brand" href={route(locale)}><span className="brand-mark"><QrCode size={19}/></span><strong>DuxQR<span>.</span></strong></Link><p>{t('A free tool by StackDux.','Công cụ miễn phí của StackDux.')}</p><p>Built by <a className="creator-credit" href="https://naminc.dev" target="_blank" rel="noopener noreferrer">naminc</a></p></div>
    <div className="footer-links">{[['projects','Projects','Dự án'],['docs','Docs','Tài liệu'],['about','About','Giới thiệu'],['privacy','Privacy','Quyền riêng tư'],['terms','Terms','Điều khoản']].map(([slug,en,vi])=><Link key={slug} href={route(locale,slug)}>{t(en,vi)}</Link>)}</div>
    <span className="local-pill"><ShieldCheck size={15}/>{t('Browser-based','Chạy trong trình duyệt')}</span>
  </div></footer>;
}
