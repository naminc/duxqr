'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Copy, Download, FolderOpen, Star, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { route } from './shell';
import { QRImage } from './studio';
import { tx, registry, type Locale } from '../core/registry';
import { encode, renderSvg } from '../core/design';
import { cleanName, download } from '../core/browser';
import { templates } from '../core/templates';
import { favoritesKey, importProject, readFavorites, savedProjects, storageKey, writeProjects, type Saved } from '../core/projects';

const categories=[['Minimal','Tối giản'],['Modern','Hiện đại'],['Business','Doanh nghiệp'],['Technology','Công nghệ'],['Creative','Sáng tạo'],['Social Media','Mạng xã hội'],['Restaurant','Nhà hàng'],['Retail','Bán lẻ'],['Events','Sự kiện'],['Personal Branding','Thương hiệu cá nhân'],['Wi-Fi','Wi-Fi'],['Developer','Lập trình']] as const;
export function Gallery({locale,showcase=false}:{locale:Locale;showcase?:boolean}){
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [category,setCategory]=useState('');
  const [favorites,setFavorites]=useState<string[]>([]);
  const [notice,setNotice]=useState('');
  useEffect(()=>{const id=setTimeout(()=>setFavorites(readFavorites()),0);return ()=>clearTimeout(id);},[]);
  function favorite(id:string){
    const next=favorites.includes(id)?favorites.filter(item=>item!==id):[...favorites,id];
    try{localStorage.setItem(favoritesKey,JSON.stringify(next));setFavorites(next);}
    catch{setNotice(t('Browser storage is unavailable.','Bộ nhớ trình duyệt không khả dụng.'));}
  }
  const items=showcase?[templates[1],templates[5],templates[6],templates[23]]:templates.filter(item=>!category||(category==='favorites'?favorites.includes(item.id):item.category===category));
  return <div className="stack">
    {!showcase&&<div className="filter-row"><label className="field"><span>{t('Category','Danh mục')}</span><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">{t('All templates','Tất cả mẫu')}</option><option value="favorites">{t('Favorites','Yêu thích')}</option>{categories.map(([en,vi])=><option key={en} value={en}>{t(en,vi)}</option>)}</select></label></div>}
    {notice&&<p role="status">{notice}</p>}
    <div className="gallery-grid">{items.map(item=><article className="gallery-item" key={item.id}>
      <Link className="template-preview" style={{background:item.design.background}} href={route(locale,'studio')+'#template='+item.id} aria-label={t('Customize ','Tùy chỉnh ')+item[locale]}><QRImage svg={renderSvg(encode('https://stackdux.com',item.design),item.design,180,180)} label={item[locale]}/></Link>
      <div className="gallery-caption"><div><strong>{item[locale]}</strong><p>{categories.find(([en])=>en===item.category)?.[locale==='vi'?1:0]}</p></div>{showcase?<Link className="icon-button" aria-label={item[locale]} href={route(locale,'studio')+'#template='+item.id}><ArrowRight size={16}/></Link>:<button className="icon-button" aria-label={t('Favorite ','Yêu thích ')+item[locale]} aria-pressed={favorites.includes(item.id)} onClick={()=>favorite(item.id)}><Star size={17} fill={favorites.includes(item.id)?'currentColor':'none'}/></button>}</div>
    </article>)}</div>
    {!items.length&&<p className="muted">{t('No favorite templates yet.','Chưa có mẫu yêu thích.')}</p>}
  </div>;
}
export function Projects({locale}:{locale:Locale}){
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [items,setItems]=useState<Saved[]>([]);
  const [notice,setNotice]=useState('');
  useEffect(()=>{const id=setTimeout(()=>setItems(savedProjects()),0);return ()=>clearTimeout(id);},[]);
  function save(next:Saved[]){
    try{writeProjects(next);setItems(next);}
    catch{setNotice(t('Could not write to browser storage.','Không thể ghi vào bộ nhớ trình duyệt.'));}
  }
  function clear(){
    if(!window.confirm(t('Remove saved DuxQR projects, favorites and theme from this browser?','Xóa dự án, mẫu yêu thích và giao diện DuxQR khỏi trình duyệt này?')))return;
    try{
      for(const key of [storageKey,favoritesKey,'duxqr-theme'])localStorage.removeItem(key);
      delete document.documentElement.dataset.theme;
      setItems([]);setNotice(t('Saved DuxQR data cleared.','Đã xóa dữ liệu DuxQR được lưu.'));
    }catch{setNotice(t('Browser storage is unavailable.','Bộ nhớ trình duyệt không khả dụng.'));}
  }
  return <section className="utility-card stack">
    <div className="split"><p className="muted">{t('Projects are stored in this browser. Clearing site data removes saved projects.','Dự án lưu trong trình duyệt này. Xóa dữ liệu trang sẽ xóa dự án đã lưu.')}</p><Button variant="outline" onClick={clear}><Trash2 size={15}/>{t('Clear local data','Xóa dữ liệu cục bộ')}</Button></div>
    <label className="field"><span>{t('Import .duxqr for editing in the studio','Nhập .duxqr để chỉnh sửa trong studio')}</span><input type="file" accept=".duxqr,application/json" onChange={async e=>{
      const file=e.target.files?.[0];e.target.value='';if(!file)return;
      try{
        if(file.size>3_000_000)throw new Error();
        const project=importProject(await file.text());
        if(!window.confirm(t('Save this imported project, including its content, to this browser?','Lưu dự án nhập và nội dung của nó vào trình duyệt này?')))return;
        save([{id:crypto.randomUUID(),project,name:file.name.slice(0,100),updated:Date.now()},...items]);
      }catch{setNotice(t('Invalid project file.','Tệp dự án không hợp lệ.'));}
    }}/></label>
    {notice&&<p role="status">{notice}</p>}
    {items.length===0&&<div className="empty-preview"><FolderOpen size={35}/><strong>{t('No saved projects','Chưa có dự án')}</strong><Link className="text-btn" href={route(locale,'studio')}>{t('Open the studio','Mở studio')}<ArrowRight size={15}/></Link></div>}
    {items.map(item=><article className="project-row" key={item.id}>
      <label className="field"><span>{t('Project name','Tên dự án')}</span><input defaultValue={item.name} maxLength={100} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==item.name)save(items.map(row=>row.id===item.id?{...row,name,updated:Date.now()}:row));else e.target.value=item.name;}}/></label>
      <span className="muted tiny">{registry[item.project.kind][locale]} · {new Date(item.updated).toLocaleDateString(locale)}</span>
      <div className="actions"><Link className="button button-primary" href={route(locale,'studio')+'#project='+encodeURIComponent(item.id)}>{t('Edit','Chỉnh sửa')}</Link><Button variant="outline" onClick={()=>save([{...item,id:crypto.randomUUID(),name:(item.name+' · '+t('Copy','Bản sao')).slice(0,100),updated:Date.now()},...items])}><Copy size={15}/>{t('Duplicate','Nhân bản')}</Button><Button variant="outline" onClick={()=>download(new Blob([JSON.stringify(item.project,null,2)],{type:'application/json'}),cleanName(item.name)+'.duxqr')}><Download size={15}/>{t('Download','Tải xuống')}</Button><Button aria-label={t('Delete project','Xóa dự án')} onClick={()=>{if(window.confirm(t('Delete this saved project?','Xóa dự án đã lưu này?')))save(items.filter(row=>row.id!==item.id));}}><Trash2 size={16}/></Button></div>
    </article>)}
  </section>;
}
