export type Locale = 'en' | 'vi';
export const tx = (locale: Locale, en: string, vi: string) => locale === 'vi' ? vi : en;
export type Values = Record<string, string>;
type Field = { key: string; en: string; vi: string; kind?: 'area' | 'secret' | 'check' | 'select' | 'date' | 'datetime'; options?: string[]; required?: boolean };
const field = (key: string, en: string, vi: string, required = false, kind?: Field['kind'], options?: string[]): Field => ({key, en, vi, required, kind, options});
const platforms = { Facebook:'https://www.facebook.com/', Instagram:'https://www.instagram.com/', TikTok:'https://www.tiktok.com/@', YouTube:'https://www.youtube.com/@', GitHub:'https://github.com/', LinkedIn:'https://www.linkedin.com/in/', X:'https://x.com/', Discord:'https://discord.com/invite/', Telegram:'https://t.me/', Spotify:'https://open.spotify.com/user/', Custom:'' };
const urlField = field('url','Destination URL','URL đích',true);
const phoneField = field('phone','Phone number','Số điện thoại',true);
const message = field('message','Message','Tin nhắn',false,'area');
export const registry = {
  url: { slug:'url-qr-code', en:'Website URL', vi:'URL trang web', icon:'link', example:{url:'https://stackdux.com'}, fields:[urlField] },
  text: { slug:'text-qr-code', en:'Plain text', vi:'Văn bản', icon:'text', example:{text:'Hello from DuxQR!'}, fields:[field('text','Text','Văn bản',true,'area')] },
  wifi: { slug:'wifi-qr-code', en:'Wi-Fi', vi:'Wi-Fi', icon:'wifi', example:{ssid:'Studio Guest',security:'nopass'}, fields:[field('ssid','Network name (SSID)','Tên mạng (SSID)',true),field('security','Security','Bảo mật',false,'select',['WPA','WEP','nopass']),field('password','Password','Mật khẩu',false,'secret'),field('hidden','Hidden network','Mạng ẩn',false,'check')] },
  email: { slug:'email-qr-code', en:'Email', vi:'Email', icon:'mail', example:{email:'hello@example.com'}, fields:[field('email','Recipient','Người nhận',true),field('subject','Subject','Tiêu đề'),message] },
  phone: { slug:'phone-qr-code', en:'Phone', vi:'Điện thoại', icon:'phone', example:{phone:'+12025550123'}, fields:[phoneField] },
  sms: { slug:'sms-qr-code', en:'SMS', vi:'SMS', icon:'message', example:{phone:'+12025550123',message:'Hello!'}, fields:[phoneField,message] },
  vcard: { slug:'vcard-qr-code', en:'Contact card', vi:'Danh thiếp', icon:'contact', example:{first:'Alex',last:'Nguyen'}, fields:[field('first','First name','Tên'),field('last','Last name','Họ'),field('organization','Organization','Tổ chức'),field('title','Job title','Chức danh'),field('phones','Phones (one per line)','Số điện thoại (mỗi dòng một số)',false,'area'),field('emails','Emails (one per line)','Email (mỗi dòng một địa chỉ)',false,'area'),field('url','Website','Trang web'),field('address','Address','Địa chỉ'),field('notes','Notes','Ghi chú',false,'area')] },
  location: { slug:'location-qr-code', en:'Location', vi:'Vị trí', icon:'pin', example:{lat:'10.7769',lng:'106.7009'}, fields:[field('lat','Latitude','Vĩ độ',true),field('lng','Longitude','Kinh độ',true),field('label','Location label','Tên địa điểm'),field('maps','Google Maps link','Liên kết Google Maps',false,'check')] },
  calendar: { slug:'calendar-qr-code', en:'Calendar event', vi:'Sự kiện lịch', icon:'calendar', example:{title:'Studio meetup',start:'2027-01-12T09:00',end:'2027-01-12T10:00',zone:'Asia/Ho_Chi_Minh'}, fields:[field('title','Event name','Tên sự kiện',true),field('allDay','All-day event','Sự kiện cả ngày',false,'check'),field('start','Starts','Bắt đầu',true,'datetime'),field('end','Ends (exclusive for all-day)','Kết thúc (mốc loại trừ với sự kiện cả ngày)',true,'datetime'),field('zone','Time zone (IANA)','Múi giờ (IANA)'),field('location','Location','Địa điểm'),field('description','Description','Mô tả',false,'area')] },
  whatsapp: { slug:'whatsapp-qr-code', en:'WhatsApp', vi:'WhatsApp', icon:'message', example:{phone:'+12025550123'}, fields:[phoneField,message] },
  telegram: { slug:'telegram-qr-code', en:'Telegram', vi:'Telegram', icon:'send', example:{handle:'telegram'}, fields:[field('handle','Username','Tên người dùng',true)] },
  social: { slug:'social-media-qr-code', en:'Social profile', vi:'Mạng xã hội', icon:'social', example:{platform:'GitHub',handle:'naminc'}, fields:[field('platform','Platform','Nền tảng',true,'select',Object.keys(platforms)),field('handle','Username or full URL','Tên người dùng hoặc URL',true)] },
  app: { slug:'app-qr-code', en:'App download', vi:'Tải ứng dụng', icon:'app', example:{url:'https://apps.apple.com/'}, fields:[urlField] },
} satisfies Record<string,{slug:string;en:string;vi:string;icon:string;example:Values;fields:Field[]}>;
export type Kind = keyof typeof registry;
export const kinds = Object.keys(registry) as Kind[];
export const sensitive = (kind: Kind) => ['wifi','text','vcard','email','sms','phone','whatsapp','calendar','location'].includes(kind);
const checks = {
  url:['Enter a valid HTTP or HTTPS URL without credentials.','Nhập URL HTTP hoặc HTTPS hợp lệ, không chứa thông tin đăng nhập.'],
  required:['Fill in the required fields.','Điền các trường bắt buộc.'],
  phone:['Enter a valid phone number with its country code when needed.','Nhập số điện thoại hợp lệ kèm mã quốc gia khi cần.'],
  email:['Enter a valid email address.','Nhập địa chỉ email hợp lệ.'],
  event:['Enter valid dates in order and an IANA time zone.','Nhập ngày hợp lệ theo thứ tự và múi giờ IANA.'],
  location:['Latitude must be within ±90 and longitude within ±180.','Vĩ độ phải nằm trong ±90 và kinh độ trong ±180.'],
  handle:['Enter a valid profile or username.','Nhập hồ sơ hoặc tên người dùng hợp lệ.'],
  wifi:['Enter the network password.','Nhập mật khẩu mạng.']
};
class InputError extends Error { constructor(public code: keyof typeof checks){super(code);} }
export function httpUrl(raw: string, suggest = true) {
  const value = raw.trim();
  if (!value || /[\s\\\u0000-\u001f\u007f]/u.test(value)) throw new InputError('url');
  const candidate = suggest && !/^[a-z][a-z\d+.-]*:/i.test(value) ? 'https://' + value : value;
  try {
    if (!/^https?:\/\//i.test(candidate)) throw new Error();
    const url = new URL(candidate);
    if (!url.hostname || url.username || url.password) throw new Error();
    return { candidate, url };
  } catch { throw new InputError('url'); }
}
const phone = (value: string) => {
  const cleaned = value.replace(/[\s().-]/g,'');
  if (!/^\+?\d{3,15}$/.test(cleaned)) throw new InputError('phone');
  return cleaned;
};
const email = (value: string) => {
  if (!/^[^@\s?&#,;:%]+@[^@\s?&#,;:%]+\.[^@\s?&#,;:%]+$/u.test(value)) throw new InputError('email');
  return value;
};
export const wifiEscape = (value: string) => value.replace(/[\\;,:"]/g,'\\$&');
const component = (value: string) => encodeURIComponent(value.toWellFormed());
const lineValue = (value: string) => value.replace(/\\/g,'\\\\').replace(/\r\n|\n|\r/g,'\\n').replace(/[;,]/g,'\\$&');
const lines = (value: string) => value.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
export function eventDate(value: string, allDay: boolean, zone: string) {
  const matched = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(value);
  if (!matched || (!allDay && !matched[4])) throw new InputError('event');
  const [,year,month,day,h='00',m='00',s='00'] = matched;
  const target = Date.parse(year+'-'+month+'-'+day+'T'+h+':'+m+':'+s+'Z');
  if (!Number.isFinite(target) || new Date(target).toISOString().slice(0,19) !== year+'-'+month+'-'+day+'T'+h+':'+m+':'+s) throw new InputError('event');
  if (allDay) return { time:target, encoded:year+month+day };
  try {
    const fmt = new Intl.DateTimeFormat('sv-SE',{timeZone:zone || 'UTC',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    const localAt = (time:number) => Date.parse(fmt.format(time).replace(' ','T')+'Z');
    let time = target;
    for(let i=0;i<4 && localAt(time)!==target;i++) time += target-localAt(time);
    if (localAt(time)!==target) throw new Error();
    return {time, encoded:new Date(time).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z'};
  } catch { throw new InputError('event'); }
}
function foldLine(line: string) {
  const encoder = new TextEncoder();
  let folded = '', width = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (width + bytes > 75) { folded += '\r\n '; width = 1; }
    folded += char;
    width += bytes;
  }
  return folded;
}
const structured = (parts: string[]) => parts.map(foldLine).join('\r\n')+'\r\n';
export function serialize(kind: Kind, values: Values): string {
  const v = (key: string) => (values[key] ?? '').trim();
  if (registry[kind].fields.some(f => f.required && !v(f.key))) throw new InputError('required');
  switch (kind) {
    case 'url': case 'app': {
      const {candidate,url} = httpUrl(v('url'));
      if (kind==='app') return candidate;
      const params = new URLSearchParams();
      for (const key of ['source','medium','campaign','term','content']) if(v(key)) params.set('utm_'+key,v(key));
      params.forEach((value,key)=>url.searchParams.set(key,value));
      return params.size ? url.href : candidate;
    }
    case 'text': return values.text;
    case 'wifi': {
      const mode = ['WPA','WEP','nopass'].includes(v('security')) ? v('security') : 'WPA';
      if (mode!=='nopass' && !values.password) throw new InputError('wifi');
      return 'WIFI:T:'+mode+';S:'+wifiEscape(values.ssid)+';'+(mode==='nopass'?'':'P:'+wifiEscape(values.password)+';')+(v('hidden')==='true'?'H:true;':'')+';';
    }
    case 'email': {
      const params = ['subject','message'].filter(key=>values[key]).map(key=>(key==='message'?'body':key)+'='+component(values[key]));
      return 'mailto:'+component(email(v('email'))).replace('%40','@')+(params.length?'?'+params.join('&'):'');
    }
    case 'phone': return 'tel:'+phone(v('phone'));
    case 'sms': return 'sms:'+phone(v('phone'))+(values.message?'?body='+component(values.message):'');
    case 'whatsapp': return 'https://wa.me/'+phone(v('phone')).replace(/^\+/,'')+(values.message?'?text='+component(values.message):'');
    case 'telegram': {
      const handle=v('handle').replace(/^@/,'');
      if(!/^[a-z0-9_]{4,32}$/i.test(handle)) throw new InputError('handle');
      return 'https://t.me/'+handle;
    }
    case 'social': {
      const handle=v('handle');
      if (/^https?:\/\//i.test(handle) || v('platform')==='Custom') return httpUrl(handle).candidate;
      const base=platforms[v('platform') as keyof typeof platforms];
      if(!base || !/^@?[\p{L}\p{N}_.-]+$/u.test(handle) || ['.','..'].includes(handle)) throw new InputError('handle');
      return base+component(handle.replace(/^@/,''));
    }
    case 'location': {
      const lat=Number(v('lat')), lng=Number(v('lng'));
      if (!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180) throw new InputError('location');
      const coordinates=lat+','+lng;
      const query=v('label')?coordinates+' ('+v('label')+')':coordinates;
      return v('maps')==='true' ? 'https://www.google.com/maps/search/?api=1&query='+component(query) : 'geo:'+coordinates+(v('label')?'?q='+component(query):'');
    }
    case 'vcard': {
      if (!v('first')&&!v('last')&&!v('organization')) throw new InputError('required');
      return structured(['BEGIN:VCARD','VERSION:3.0','N:'+lineValue(v('last'))+';'+lineValue(v('first'))+';;;','FN:'+lineValue([v('first'),v('last')].filter(Boolean).join(' ')||v('organization')),
        ...['organization','title','address','notes'].filter(key=>v(key)).map(key=>({organization:'ORG:',title:'TITLE:',address:'ADR:;;',notes:'NOTE:'}[key])+lineValue(v(key))+(key==='address'?';;;;':'')),
        ...lines(v('phones')).map(value=>'TEL:'+phone(value)),...lines(v('emails')).map(value=>'EMAIL:'+email(value)),...(v('url')?['URL:'+httpUrl(v('url')).candidate]:[]),'END:VCARD']);
    }
    case 'calendar': {
      const all=v('allDay')==='true', start=eventDate(v('start'),all,v('zone')),end=eventDate(v('end'),all,v('zone'));
      if (end.time<=start.time) throw new InputError('event');
      // A VEVENT payload is interpreted directly by scanners that recognize calendar QR codes.
      return structured(['BEGIN:VEVENT','SUMMARY:'+lineValue(v('title')),'DTSTART'+(all?';VALUE=DATE':'')+':'+start.encoded,'DTEND'+(all?';VALUE=DATE':'')+':'+end.encoded,...(v('location')?['LOCATION:'+lineValue(v('location'))]:[]),...(v('description')?['DESCRIPTION:'+lineValue(v('description'))]:[]),'END:VEVENT']);
    }
  }
}
export function validationMessage(error: unknown, locale: Locale) {
  const pair=error instanceof InputError?checks[error.code]:['This content exceeds QR capacity or could not be encoded.','Nội dung vượt quá dung lượng QR hoặc không thể mã hóa.'];
  return tx(locale,pair[0],pair[1]);
}
export function identify(value: string) {
  const rules = [[/^WIFI:/i,'wifi'],[/^mailto:/i,'email'],[/^tel:/i,'phone'],[/^(sms|smsto):/i,'sms'],[/^BEGIN:VCARD/i,'vcard'],[/^geo:/i,'location'],[/^BEGIN:V(EVENT|CALENDAR)/i,'calendar'],[/^https?:\/\//i,'url']] as const;
  return rules.find(([test])=>test.test(value))?.[1] ?? 'text';
}
