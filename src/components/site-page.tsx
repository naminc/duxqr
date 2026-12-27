import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, ArrowUpRight, Archive, Fingerprint, LayoutTemplate, QrCode, ScanLine, ShieldCheck, SlidersHorizontal, Wifi } from 'lucide-react';
import { Gallery, Projects } from './collections';
import { Batch } from './batch';
import { Scanner } from './scanner';
import { Studio } from './studio';
import { Footer, Shell } from './shell';
import { faqs, guides, kindFor, origin, pageInfo, route } from '../config/site';
import { kinds, registry, tx, type Locale } from '../core/registry';

export function metadata(locale:Locale,slug:string):Metadata{
  const info=pageInfo(locale,slug);
  const canonical=origin+route(locale,slug);
  const title=info.title+' | DuxQR';
  return {
    title,description:info.description,manifest:locale==='vi'?'/vi/manifest.webmanifest':'/manifest.webmanifest',
    alternates:{canonical,languages:{en:origin+route('en',slug),vi:origin+route('vi',slug),'x-default':origin+route('en',slug)}},
    openGraph:{type:'website',siteName:'DuxQR',title,description:info.description,url:canonical,locale:locale==='vi'?'vi_VN':'en_US',images:[{url:origin+'/social.png',width:1200,height:630}]},
    twitter:{card:'summary_large_image',title,description:info.description,images:[origin+'/social.png']},
    robots:slug==='projects'?{index:false,follow:true}:undefined
  };
}
function JsonLd({data}:{data:object}){
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
const staticCopy={
  about:[
    ['DuxQR by StackDux','DuxQR của StackDux','DuxQR is a local-first studio for static QR codes. You can build a design, test it with an independent decoder, and export it without an account.','DuxQR là studio ưu tiên xử lý cục bộ cho mã QR tĩnh. Bạn có thể thiết kế, thử bằng bộ giải mã độc lập và xuất tệp mà không cần tài khoản.'],
    ['A direct QR destination','Địa chỉ QR trực tiếp','A static QR code contains your chosen URL or content. Printing or downloading the code does not create a DuxQR redirect.','Mã QR tĩnh chứa URL hoặc nội dung đã chọn. Việc in hoặc tải mã không tạo liên kết chuyển hướng DuxQR.']
  ],
  privacy:[
    ['On-device processing','Xử lý trên thiết bị','QR payloads, camera frames and uploaded images are processed in the browser. The app does not send them to a server or use them for analytics.','Nội dung QR, khung hình camera và ảnh tải lên được xử lý trong trình duyệt. Ứng dụng không gửi chúng tới máy chủ hoặc dùng để phân tích.'],
    ['Local storage and permissions','Lưu trữ cục bộ và quyền','The browser saves your theme, favorites and projects you explicitly save. You can clear these from Projects. Camera access starts after you request it. The service worker caches site resources for offline use.','Trình duyệt lưu giao diện, mẫu yêu thích và dự án bạn chủ động lưu. Bạn có thể xóa chúng ở trang Dự án. Camera chỉ bắt đầu khi bạn yêu cầu. Service worker lưu tài nguyên trang để dùng ngoại tuyến.'],
    ['External links','Liên kết ngoài','Opening a scanned or ecosystem link connects your browser to that destination. The hosting provider may keep ordinary website request logs.','Khi mở liên kết đã quét hoặc liên kết hệ sinh thái, trình duyệt kết nối với đích đến. Nhà cung cấp lưu trữ có thể giữ nhật ký truy cập thông thường.']
  ],
  terms:[
    ['Using DuxQR','Sử dụng DuxQR','You can create and export QR codes for personal or commercial projects. You are responsible for the content and destinations you share and the assets you use.','Bạn có thể tạo và xuất mã QR cho dự án cá nhân hoặc thương mại. Bạn chịu trách nhiệm về nội dung, địa chỉ đích và tài nguyên bạn sử dụng.'],
    ['QR testing','Kiểm tra mã QR','Test your QR codes on the target devices and final printed material before distributing them. Readability varies with scanner software, size, lighting and surface.','Thử mã QR trên thiết bị đích và vật liệu in cuối cùng trước khi phát hành. Khả năng quét thay đổi theo phần mềm, kích thước, ánh sáng và bề mặt.']
  ],
  docs:[
    ['Create and customize','Tạo và tùy chỉnh','Choose a content type, fill out its fields, and adjust the palette, modules, frame or logo. Adding a logo automatically sets error correction to H.','Chọn loại nội dung, điền thông tin rồi chỉnh bảng màu, ô, khung hoặc logo. Thêm logo sẽ tự chọn mức sửa lỗi H.'],
    ['Verify and export','Kiểm tra và xuất','Check the local decoding result. Keep the quiet zone clear, use high contrast and try a phone camera on the intended surface. Pick SVG for vector use or PDF for printable labels.','Kiểm tra kết quả giải mã cục bộ. Giữ vùng trống, tăng tương phản và quét thử bằng camera trên bề mặt dự định. Chọn SVG cho vector hoặc PDF để in nhãn.'],
    ['Scan and save','Quét và lưu','Choose Scanner to upload an image or use your camera. Studio saves projects only when you request it. Use .duxqr to move your design between browsers.','Dùng Trình quét để tải ảnh hoặc bật camera. Studio chỉ lưu dự án khi bạn yêu cầu. Dùng tệp .duxqr để chuyển thiết kế giữa các trình duyệt.']
  ]
} as const;
export function SitePage({locale,slug=''}:{locale:Locale;slug?:string}){
  const t=(en:string,vi:string)=>tx(locale,en,vi);
  const info=pageInfo(locale,slug);
  const kind=kindFor(slug);
  const isStudio=!!kind||slug==='studio'||slug==='qr-code-with-logo';
  const isScanner=slug==='scanner'||slug==='qr-code-validator';
  const copy=staticCopy[slug as keyof typeof staticCopy];
  const structured=slug?{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'DuxQR',item:origin+route(locale)},{'@type':'ListItem',position:2,name:info.title,item:origin+route(locale,slug)}]}:{
    '@context':'https://schema.org','@graph':[
      {'@type':['WebApplication','SoftwareApplication'],name:'DuxQR',url:origin+route(locale),description:info.description,applicationCategory:'UtilitiesApplication',operatingSystem:'Web',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},publisher:{'@id':'https://stackdux.com/#organization'}},
      {'@type':'Organization','@id':'https://stackdux.com/#organization',name:'StackDux',url:'https://stackdux.com'},
      {'@type':'FAQPage',mainEntity:faqs.map(([en,vi,a,b])=>({'@type':'Question',name:t(en,vi),acceptedAnswer:{'@type':'Answer',text:t(a,b)}}))}
    ]
  };
  return <><Shell locale={locale} slug={slug}/><JsonLd data={structured}/><main id="main" className="page-wrap">
    {!slug?<div className="hero"><div className="hero-inner">
      <div className="product-pill"><QrCode size={14}/>{t('Online QR code studio','Studio mã QR trực tuyến')}</div>
      <h1>{t('Beautiful QR codes.','Mã QR đẹp.')} <em>{t('Completely free.','Hoàn toàn miễn phí.')}</em></h1>
      <p>{t('Create, customize, scan, and export professional QR codes directly in your browser.','Tạo, tùy chỉnh, quét và xuất mã QR chuyên nghiệp ngay trong trình duyệt.')}</p>
      <div className="hero-actions"><a className="button button-primary" href="#workspace"><QrCode size={17}/>{t('Create a QR Code','Tạo mã QR')}<ArrowRight size={16}/></a><Link className="button button-outline" href={route(locale,'scanner')}><ScanLine size={17}/>{t('Scan a QR Code','Quét mã QR')}</Link></div>
    </div><div className="hero-trust"><span><ShieldCheck size={17}/>{t('Private by design','Riêng tư từ thiết kế')}</span><span><Fingerprint size={17}/>{t('No account needed','Không cần tài khoản')}</span><span><Wifi size={17}/>{t('Works offline','Dùng ngoại tuyến')}</span></div></div>:<div className="page-intro">
      <nav aria-label={t('Breadcrumb','Đường dẫn')} className="breadcrumbs"><Link href={route(locale)}>{t('Home','Trang chủ')}</Link><span>/</span><span>{info.title}</span></nav>
      <h1>{info.title}</h1><p>{info.description}</p>
    </div>}
    {(!slug||isStudio)&&<Studio locale={locale} initialKind={kind} initialTab={slug==='qr-code-with-logo'?'logo':'style'}/>}
    {isScanner&&<Scanner locale={locale} validator={slug==='qr-code-validator'}/>}
    {slug==='templates'&&<Gallery locale={locale}/>}
    {slug==='batch'&&<Batch locale={locale}/>}
    {slug==='projects'&&<Projects locale={locale}/>}
    {kind&&<section className="content-section prose-section"><h2>{t('How to use this QR code','Cách sử dụng mã QR này')}</h2><p>{t(...guides[kind])}</p><p>{t('Use the example above, replace its content with yours, and check the preview before downloading.','Dùng ví dụ ở trên, thay bằng nội dung của bạn và kiểm tra bản xem trước trước khi tải xuống.')}</p><Link className="text-btn" href={route(locale,'scanner')}>{t('Test an exported QR code','Kiểm tra mã QR đã xuất')}<ArrowRight size={15}/></Link></section>}
    {(!slug||slug==='tools')&&<>
      <section className="content-section"><div className="section-heading"><h2>{t('A QR code for every purpose','Mã QR cho từng nhu cầu')}</h2><p>{t('Choose what people see when they scan.','Chọn nội dung người dùng sẽ thấy khi quét.')}</p></div><div className="tool-grid">{kinds.map(kind=><Link key={kind} href={route(locale,registry[kind].slug)}><QrCode size={18}/><span>{registry[kind][locale]}</span><ArrowRight size={15}/></Link>)}</div></section>
      <section className="content-section feature-grid">
        {([[SlidersHorizontal,'Custom design','Thiết kế tùy chỉnh','Change colors, finder patterns, frames and logos.','Đổi màu, góc định vị, khung và logo.','qr-code-with-logo'],[ShieldCheck,'Readability checker','Kiểm tra khả năng đọc','Decode your design and check common scan risks.','Đọc thử thiết kế và kiểm tra rủi ro khi quét.','qr-code-validator'],[Archive,'Batch generation','Tạo hàng loạt','Turn a CSV into a ZIP of ready-to-use QR codes.','Chuyển CSV thành ZIP chứa các mã QR sẵn dùng.','batch'],[ScanLine,'Local scanner','Trình quét cục bộ','Read QR codes from an image or your camera.','Đọc mã QR từ ảnh hoặc camera.','scanner']] as const).map(([Icon,en,vi,desc,vdesc,id])=><Link key={id} href={route(locale,id)}><Icon size={22}/><h3>{t(en,vi)}</h3><p>{t(desc,vdesc)}</p><ArrowUpRight size={16}/></Link>)}
      </section>
    </>}
    {!slug&&<>
      <section className="content-section"><div className="split section-heading"><div><h2>{t('Start with a template','Bắt đầu bằng một mẫu')}</h2><p>{t('Pick a style and make it your own.','Chọn kiểu và chỉnh theo ý bạn.')}</p></div><Link className="button button-outline" href={route(locale,'templates')}><LayoutTemplate size={16}/>{t('All templates','Tất cả mẫu')}<ArrowRight size={15}/></Link></div><Gallery locale={locale} showcase/></section>
      <section className="content-section feature-grid"><div><Fingerprint size={22}/><h3>{t('Your files stay with you','Tệp ở lại trên thiết bị')}</h3><p>{t('Generate and decode QR codes on your device. Save a project only when you want to keep it.','Tạo và giải mã QR trên thiết bị. Bạn chỉ lưu dự án khi muốn giữ lại.')}</p><Link className="text-btn" href={route(locale,'privacy')}>{t('Privacy policy','Chính sách riêng tư')}<ArrowRight size={14}/></Link></div><div><QrCode size={22}/><h3>{t('From café menus to business cards','Từ thực đơn đến danh thiếp')}</h3><p>{t('Share a menu, connect guests to Wi-Fi or add a contact with a scan.','Chia sẻ thực đơn, kết nối khách vào Wi-Fi hoặc thêm danh bạ bằng một lần quét.')}</p></div></section>
      <section className="content-section faq"><h2>{t('Frequently asked questions','Câu hỏi thường gặp')}</h2>{faqs.map(([en,vi,a,b])=><details key={en}><summary>{t(en,vi)}</summary><p>{t(a,b)}</p></details>)}</section>
      <section className="content-section ecosystem-feature"><h2>{t('Part of StackDux','Một phần của StackDux')}</h2><p>{t('Browser tools for images, PDFs and everyday creative work.','Công cụ trên trình duyệt dành cho ảnh, PDF và công việc sáng tạo.')}</p><a className="button button-outline" href="https://stackdux.com">StackDux <ArrowUpRight size={16}/></a></section>
    </>}
    {copy&&<section className="utility-card prose-section">{copy.map(([en,vi,body,vbody])=><div key={en}><h2>{t(en,vi)}</h2><p>{t(body,vbody)}</p></div>)}</section>}
  </main><Footer locale={locale}/></>;
}
