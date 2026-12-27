'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Camera, Clipboard, Download, ImagePlus, ScanLine, ShieldCheck, SwitchCamera, Zap } from 'lucide-react';
import { Button } from './ui/button';
import { canvas, decodeCanvas, decodeImage, download } from '../core/browser';
import { httpUrl, identify, registry, tx, type Locale } from '../core/registry';

export function Scanner({locale,validator=false}:{locale:Locale;validator?:boolean}) {
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const [mode,setMode]=useState<'image'|'camera'>('image');
  const [results,setResults]=useState<string[]>([]);
  const [status,setStatus]=useState('');
  const [running,setRunning]=useState(false);
  const [torch,setTorch]=useState(false);
  const [torchAvailable,setTorchAvailable]=useState(false);
  const [expected,setExpected]=useState('');
  const stream=useRef<MediaStream|null>(null);
  const video=useRef<HTMLVideoElement>(null);
  const task=useRef(0);
  const facing=useRef<'user'|'environment'>('environment');
  const stop=useCallback(()=>{
    task.current++;
    stream.current?.getTracks().forEach(track=>track.stop());
    stream.current=null;
    if(video.current)video.current.srcObject=null;
  },[]);
  useEffect(()=>{
    const cleanup=()=>{stop();setRunning(false);};
    window.addEventListener('pagehide',cleanup);
    return ()=>{window.removeEventListener('pagehide',cleanup);stop();};
  },[stop]);
  async function image(file:File){
    stop();setRunning(false);
    const id=task.current;
    setStatus(t('Reading image…','Đang đọc ảnh…'));setResults([]);
    try {
      const found=await decodeImage(file);
      if(id!==task.current)return;
      setResults(found);setStatus(found.length?'':t('No QR code found. Try a sharper image or crop closer.','Không tìm thấy mã QR. Thử ảnh rõ hơn hoặc cắt sát mã.'));
    } catch {if(id===task.current)setStatus(t('This image could not be opened. Use a supported image under 24 MB.','Không mở được ảnh. Hãy dùng ảnh được hỗ trợ dưới 24 MB.'));}
  }
  useEffect(()=>{
    function paste(event:ClipboardEvent){
      if(mode!=='image')return;
      const item=[...(event.clipboardData?.items??[])].find(entry=>entry.type.startsWith('image/'))?.getAsFile();
      if(item){event.preventDefault();void image(item);}
    }
    document.addEventListener('paste',paste);
    return ()=>document.removeEventListener('paste',paste);
  });
  async function start(){
    stop();setRunning(false);setResults([]);setTorch(false);setTorchAvailable(false);
    const id=task.current;
    setStatus(t('Requesting camera access…','Đang yêu cầu quyền camera…'));
    try {
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('camera');
      const own=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing.current},width:{ideal:1280}}});
      if(id!==task.current){own.getTracks().forEach(track=>track.stop());return;}
      stream.current=own;
      const track=own.getVideoTracks()[0];
      setTorchAvailable(!!(track.getCapabilities?.() as MediaTrackCapabilities & {torch?:boolean})?.torch);
      track.addEventListener('ended',()=>{if(id===task.current){stop();setRunning(false);setStatus(t('The camera disconnected.','Camera đã ngắt kết nối.'));}},{once:true});
      if(!video.current){stop();return;}
      video.current.srcObject=own;
      await video.current.play();
      if(id!==task.current)return;
      setRunning(true);setStatus(t('Point the camera at a QR code.','Hướng camera vào mã QR.'));
      const buffer=canvas(900,900);
      async function scan(){
        const frame=video.current;
        if(id!==task.current||!frame)return;
        try {
          if(frame.readyState>=2&&frame.videoWidth){
            const scale=Math.min(1,960/Math.max(frame.videoWidth,frame.videoHeight));
            buffer.result.width=Math.round(frame.videoWidth*scale);
            buffer.result.height=Math.round(frame.videoHeight*scale);
            buffer.ctx.drawImage(frame,0,0,buffer.result.width,buffer.result.height);
            const found=await decodeCanvas(buffer.result);
            if(id!==task.current)return;
            if(found.length){setResults(found);setStatus('');stop();setRunning(false);return;}
          }
          window.setTimeout(()=>void scan(),180);
        } catch {if(id===task.current){stop();setRunning(false);setStatus(t('The camera frame could not be read.','Không đọc được khung hình camera.'));}}
      }
      void scan();
    } catch(error) {
      if(id!==task.current)return;
      stop();setRunning(false);
      setStatus(error instanceof DOMException&&error.name==='NotAllowedError'?t('Camera permission was denied. Allow access in your browser or use an image.','Quyền camera bị từ chối. Hãy cấp quyền hoặc dùng ảnh.'):t('Camera unavailable. Use HTTPS, check the device, or scan an image.','Camera không khả dụng. Dùng HTTPS, kiểm tra thiết bị hoặc quét ảnh.'));
    }
  }
  async function toggleTorch(){
    try {
      await stream.current?.getVideoTracks()[0].applyConstraints({advanced:[{torch:!torch} as MediaTrackConstraintSet]});
      setTorch(!torch);
    } catch {setStatus(t('Torch control is unavailable.','Đèn pin không khả dụng.'));}
  }
  function select(next:'image'|'camera'){stop();setRunning(false);setResults([]);setMode(next);setStatus('');}
  return <section className="utility-card stack">
    <div className="actions">
      <Button variant={mode==='image'?'primary':'outline'} onClick={()=>select('image')}><ImagePlus size={16}/>{t('Image','Ảnh')}</Button>
      <Button variant={mode==='camera'?'primary':'outline'} onClick={()=>select('camera')}><Camera size={16}/>{t('Camera','Camera')}</Button>
    </div>
    {mode==='image'?<label className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)void image(file);}}><ImagePlus size={29}/><strong>{t('Choose an image or drop it here','Chọn hoặc thả ảnh vào đây')}</strong><span>{t('You can also paste a screenshot.','Bạn cũng có thể dán ảnh chụp màn hình.')}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void image(file);}}/></label>:<>
      <div className="camera-view"><video ref={video} playsInline muted aria-label={t('Camera preview','Xem trước camera')}/><div className="scan-overlay"><ScanLine size={38}/></div></div>
      <div className="actions"><Button variant="primary" onClick={()=>running?(stop(),setRunning(false),setStatus('')):void start()}>{running?t('Stop camera','Tắt camera'):t('Start camera','Bật camera')}</Button>
        <Button variant="outline" onClick={()=>{facing.current=facing.current==='environment'?'user':'environment';void start();}}><SwitchCamera size={16}/>{t('Switch camera','Đổi camera')}</Button>
        {running&&torchAvailable&&<Button variant="outline" aria-pressed={torch} onClick={()=>void toggleTorch()}><Zap size={16}/>{t('Torch','Đèn pin')}</Button>}
      </div>
    </>}
    {status&&<p className="utility-status" role="status">{status}</p>}
    {validator&&<label className="field"><span>{t('Expected payload (optional)','Nội dung mong đợi (không bắt buộc)')}</span><textarea rows={3} value={expected} onChange={e=>setExpected(e.target.value)}/></label>}
    {results.map((value,index)=>{
      const kind=identify(value);
      let destination:URL|undefined;
      try {destination=httpUrl(value,false).url;} catch {}
      const suspicious=(!destination&&/^[a-z][a-z\d+.-]*:/i.test(value)&&kind==='text')||!!(destination&&(destination.protocol==='http:'||destination.hostname.includes('xn--')||/^\d[\d.]+$/.test(destination.hostname)));
      return <article key={index} className="scan-result stack compact">
        <div className="split"><strong><ShieldCheck size={17}/> {registry[kind][locale]}</strong>{validator&&<span>{expected?expected===value?t('Payload matches','Nội dung khớp'):t('Payload differs','Nội dung khác'):t('Decoded','Đã giải mã')}</span>}</div>
        <pre>{value}</pre>
        {destination&&<p className="muted">{t('Destination hostname','Tên máy chủ đích')} <b>{destination.hostname}</b></p>}
        {suspicious&&<p className="field-error">{t('Review the scheme and destination carefully. This is a basic URL check.','Kiểm tra kỹ giao thức và đích đến. Đây là kiểm tra URL cơ bản.')}</p>}
        <div className="actions"><Button variant="outline" onClick={()=>void navigator.clipboard.writeText(value).then(()=>setStatus(t('Copied.','Đã sao chép.')),()=>setStatus(t('Clipboard unavailable.','Không truy cập được bảng nhớ tạm.')))}><Clipboard size={15}/>{t('Copy','Sao chép')}</Button><Button variant="outline" onClick={()=>download(new Blob([value],{type:'text/plain;charset=utf-8'}),'duxqr-scan.txt')}><Download size={15}/>{t('Download text','Tải văn bản')}</Button></div>
        {destination&&<details className="inline-details"><summary>{t('Review external link','Xem liên kết ngoài')}</summary><p className="break-any">{destination.href}</p><a className="button button-outline" href={destination.href} target="_blank" rel="noopener noreferrer">{t('Open this destination','Mở địa chỉ này')}<ArrowUpRight size={15}/></a></details>}
      </article>;
    })}
  </section>;
}
