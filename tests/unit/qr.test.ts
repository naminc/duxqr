import { readFile } from 'node:fs/promises';
import { describe, it, expect } from 'vitest';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { encode, defaultDesign, effectiveLevel, levels, renderSvg, shapes, type Design } from '../../src/core/design';
import { eventDate, httpUrl, kinds, registry, serialize, wifiEscape } from '../../src/core/registry';
import { templates } from '../../src/core/templates';
import { cleanName } from '../../src/core/browser';
import { editor, importProject, makeProject } from '../../src/core/projects';
import { printPdf } from '../../src/core/print';

async function rasterDecode(payload:string, design:Design){
  const svg=renderSvg(encode(payload,design),design,480,480);
  const frame=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return jsQR(new Uint8ClampedArray(frame.data),frame.info.width,frame.info.height,{inversionAttempts:'dontInvert'})?.data;
}
describe('payload serializers',()=>{
  it.each(kinds)('handles the %s example',kind=>{
    const payload=serialize(kind,registry[kind].example);
    expect(encode(payload,defaultDesign).modules.size).toBeGreaterThanOrEqual(21);
  });
  it('preserves destinations and fragments, with optional campaign parameters',()=>{
    expect(serialize('url',{url:'https://example.com/a%2Fb?x=a%20b#item'})).toBe('https://example.com/a%2Fb?x=a%20b#item');
    expect(serialize('url',{url:'example.com/#item',source:'email & social'})).toContain('utm_source=email+%26+social#item');
    for(const value of ['javascript:alert(1)','https://user@example.com','https://\\evil.example','https://www.example.test/\nx'])expect(()=>httpUrl(value)).toThrow();
  });
  it('escapes delimiters and handles open Wi-Fi',()=>{
    expect(wifiEscape('a:b;c,d"\\')).toBe('a\\:b\\;c\\,d\\"\\\\');
    expect(serialize('wifi',{ssid:'guest;network',security:'nopass',hidden:'true'})).toBe('WIFI:T:nopass;S:guest\\;network;H:true;;');
    expect(()=>serialize('wifi',{ssid:'guest',security:'WPA'})).toThrow();
  });
  it('escapes email and structured formats',()=>{
    expect(serialize('email',{email:'hi@example.com',subject:'a? b',message:'Xin chào\nA & B'})).toBe('mailto:hi@example.com?subject=a%3F%20b&body=Xin%20ch%C3%A0o%0AA%20%26%20B');
    expect(serialize('vcard',{first:'Tên',last:'Nguyễn',notes:'One; two\nthree'})).toContain('NOTE:One\\; two\\nthree');
    expect(eventDate('2027-01-01T09:00',false,'Asia/Ho_Chi_Minh').encoded).toBe('20270101T020000Z');
    expect(()=>eventDate('2027-02-31',true,'UTC')).toThrow();
    expect(serialize('calendar',{title:'Day',start:'2027-01-01',end:'2027-01-02',allDay:'true'})).toContain('DTSTART;VALUE=DATE:20270101');
  });
});
describe('matrix decoding',()=>{
  const unicode='Xin chào! Tiếng Việt 🇻🇳 — QR';
  it.each(levels)('recovers Unicode at error correction %s',async correction=>{
    expect(await rasterDecode(unicode,{...defaultDesign,correction})).toBe(unicode);
  });
  it.each(shapes)('recovers visible code with %s modules',async shape=>{
    expect(await rasterDecode(unicode,{...defaultDesign,shape})).toBe(unicode);
  });
  it.each(templates.map(template=>[template.id,template.design] as const))('decodes the %s template',async (_id,design)=>{
    expect(await rasterDecode('https://stackdux.com',design)).toBe('https://stackdux.com');
  });
  it('raises error correction with a local logo and remains readable',async()=>{
    const bytes=await sharp({create:{width:16,height:16,channels:3,background:'#f1f5f9'}}).png().toBuffer();
    const design={...defaultDesign,correction:'L' as const,logo:'data:image/png;base64,'+bytes.toString('base64'),frame:'Scan me'};
    expect(effectiveLevel(design)).toBe('H');
    expect(await rasterDecode('https://stackdux.com/duxqr',design)).toBe('https://stackdux.com/duxqr');
  });
});
describe('projects and export',()=>{
  it('round trips projects, rejects external logos and supports undo/redo',()=>{
    const initial=makeProject('text',{text:'Xin chào'});
    expect(importProject(JSON.stringify(initial))).toEqual(initial);
    expect(()=>importProject(JSON.stringify({...initial,version:300}))).toThrow();
    expect(()=>importProject(JSON.stringify({...initial,design:{...initial.design,logo:'https://evil.example/a.svg'}}))).toThrow();
    const store=editor(initial);
    store.getState().change(makeProject());
    store.getState().undo();
    expect(store.getState().present).toEqual(initial);
    store.getState().redo();
    expect(store.getState().present.kind).toBe('url');
  });
  it('sanitizes paths and Windows device names',()=>{
    expect(cleanName('CON')).toBe('duxqr-CON');
    expect(cleanName('../a\\b?.png')).not.toMatch(/[/\\?]/);
  });
  it('embeds Vietnamese caption text in PDF output',async()=>{
    for(const [frameFont,path] of [['sans-serif','geist-sans/Geist-Bold.ttf'],['monospace','geist-mono/GeistMono-Bold.ttf'],['serif','geist-sans/Geist-Bold.ttf']] as const){
      const blob=await printPdf([{payload:'Xin chào',design:{...defaultDesign,frame:'Quét để kết nối',frameFont}}],{width:80,height:80,margin:0,columns:1,rows:1,guides:false},async()=>new Uint8Array(await readFile('node_modules/geist/dist/fonts/'+path)).buffer);
      expect((await PDFDocument.load(await blob.arrayBuffer())).getPageCount()).toBe(1);
    }
  });
  it('builds a paginated vector PDF',async()=>{
    const items=Array.from({length:3},()=>({payload:'https://stackdux.com',design:{...defaultDesign,frame:'Scan me'}}));
    const blob=await printPdf(items,{width:210,height:297,margin:10,columns:1,rows:2,guides:true});
    const pdf=await PDFDocument.load(await blob.arrayBuffer());
    expect(pdf.getPageCount()).toBe(2);
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(210*72/25.4);
    expect(blob.type).toBe('application/pdf');
  });
});
