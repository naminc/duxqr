import { defaultDesign, type Design } from './design';
const entries = [
 ['minimal-black','Minimal Black','Đen tối giản','Minimal','#151719','#ffffff','square'],
 ['studio-teal','Studio Teal','Teal Studio','Modern','#115e59','#ffffff','rounded'],
 ['midnight','Midnight','Nửa đêm','Technology','#172554','#eef2ff','rounded'],
 ['ocean','Ocean Blue','Xanh đại dương','Modern','#164e63','#ecfeff','rounded'],
 ['emerald','Emerald','Ngọc lục bảo','Business','#065f46','#ecfdf5','rounded'],
 ['sunset','Sunset','Hoàng hôn','Creative','#7c2d12','#fff7ed','extra-rounded',['#7c2d12','#9f1239']],
 ['lavender','Lavender','Oải hương','Creative','#4c1d95','#f5f3ff','rounded'],
 ['monochrome','Monochrome','Đơn sắc','Minimal','#3f3f46','#fafafa','square'],
 ['corporate','Corporate','Doanh nghiệp','Business','#1e3a8a','#eff6ff','square'],
 ['neon','Neon Mint','Bạc hà neon','Technology','#14532d','#d9f99d','rounded'],
 ['pastel','Soft Pastel','Pastel dịu','Personal Branding','#831843','#fdf2f8','rounded'],
 ['menu','Restaurant Menu','Thực đơn','Restaurant','#713f12','#fef9c3','square'],
 ['card','Business Card','Danh thiếp','Business','#27272a','#f4f4f5','classy'],
 ['event','Event Invitation','Thiệp mời','Events','#701a75','#fdf4ff','extra-rounded'],
 ['developer','Developer Dark','Xanh lập trình','Developer','#0f172a','#e2e8f0','square'],
 ['coffee','Coffee Counter','Quầy cà phê','Restaurant','#431407','#fdf5e8','rounded'],
 ['shop','Retail Tag','Nhãn cửa hàng','Retail','#7f1d1d','#fef2f2','square'],
 ['guest','Guest Network','Mạng khách','Wi-Fi','#134e4a','#ccfbf1','rounded'],
 ['profile','Profile Link','Liên kết hồ sơ','Social Media','#312e81','#eef2ff','classy-rounded'],
 ['notes','Field Notes','Sổ tay','Personal Branding','#365314','#f7fee7','square'],
 ['coral','Coral','San hô','Social Media','#9f1239','#fff1f2','dots'],
 ['ink','Ink Blue','Mực xanh','Developer','#1e3a8a','#ffffff','classy'],
 ['ticket','Golden Ticket','Vé vàng','Events','#422006','#fef3c7','rounded'],
 ['counter','Slate Counter','Xám phiến','Retail','#334155','#f8fafc','rounded']
] as const;
export const templates=entries.map(([id,en,vi,category,foreground,background,shape,stops])=>({
  id,en,vi,category,design:{...defaultDesign,foreground,background,shape,fill:stops?'linear':'solid',stops:stops?[...stops]:defaultDesign.stops} satisfies Design
}));
