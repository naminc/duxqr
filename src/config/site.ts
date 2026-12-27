import { kinds, registry, tx, type Kind, type Locale } from '../core/registry';
export const origin='https://qr.stackdux.com';
export const route=(locale:Locale,slug='')=>(locale==='vi'?'/vi':'')+'/'+(slug?slug+'/':'');
export const routeNames={
  studio:['QR Code Studio','Studio tạo mã QR','Create a static QR code, customize its appearance and export a print-ready file.','Tạo mã QR tĩnh, tùy chỉnh giao diện và xuất tệp để in.'],
  scanner:['QR Code Scanner','Trình quét mã QR','Read QR codes from your camera or an image in your browser.','Đọc mã QR từ camera hoặc ảnh ngay trong trình duyệt.'],
  templates:['QR Code Templates','Mẫu mã QR','Choose an editable QR style for menus, events, business cards and more.','Chọn kiểu mã QR chỉnh sửa được cho thực đơn, sự kiện, danh thiếp và nhiều mục đích khác.'],
  batch:['Batch QR Code Generator','Tạo mã QR hàng loạt','Convert CSV rows or lines of text into a ZIP of QR codes.','Chuyển các dòng CSV hoặc văn bản thành tệp ZIP chứa mã QR.'],
  projects:['Local Projects','Dự án cục bộ','Manage QR designs saved in this browser.','Quản lý các thiết kế QR đã lưu trong trình duyệt.'],
  tools:['QR Tools','Công cụ QR','Find the right generator, scanner or validation tool for your QR workflow.','Tìm công cụ tạo mã, quét mã hoặc kiểm tra phù hợp.'],
  'qr-code-with-logo':['QR Code with Logo','Tạo mã QR có logo','Add your logo, adjust its size and check the rendered QR code before exporting.','Thêm logo, chỉnh kích thước và đọc thử mã QR trước khi xuất.'],
  'qr-code-validator':['QR Code Validator','Kiểm tra mã QR','Decode a QR image locally and compare it with the expected payload.','Đọc mã QR trong ảnh và so sánh với nội dung mong đợi.'],
  about:['About DuxQR','Giới thiệu DuxQR','DuxQR is a free, browser-based QR studio by StackDux.','DuxQR là studio QR miễn phí của StackDux chạy trên trình duyệt.'],
  privacy:['Privacy Policy','Chính sách quyền riêng tư','Learn how DuxQR handles camera access, files and local projects.','Tìm hiểu cách DuxQR xử lý camera, tệp và dự án cục bộ.'],
  terms:['Terms of Use','Điều khoản sử dụng','Terms for using the DuxQR studio and exporting QR codes.','Điều khoản khi sử dụng DuxQR và xuất mã QR.'],
  docs:['DuxQR Documentation','Tài liệu DuxQR','Learn to design, verify, export and scan static QR codes.','Tìm hiểu cách thiết kế, kiểm tra, xuất và quét mã QR tĩnh.']
};
export const slugs=[...Object.keys(routeNames),...kinds.map(kind=>registry[kind].slug)];
export const kindFor=(slug:string)=>kinds.find(kind=>registry[kind].slug===slug);
export const guides:Record<Kind,[string,string]> = {
  url:['Use the final address you want people to visit. Add UTM parameters when your own website uses campaign reporting.','Dùng địa chỉ cuối cùng mà người quét cần truy cập. Thêm tham số UTM nếu trang web của bạn có báo cáo chiến dịch.'],
  text:['Use plain text for offline instructions, inventory identifiers or short notes. Long text makes the QR code denser.','Dùng văn bản cho hướng dẫn ngoại tuyến, mã kiểm kê hoặc ghi chú ngắn. Nội dung dài làm mã QR dày hơn.'],
  wifi:['For a venue, share a guest network. Test the exact security setting on a phone before printing.','Tại địa điểm công cộng, chia sẻ mạng khách. Kiểm tra đúng cài đặt bảo mật trên điện thoại trước khi in.'],
  email:['Encode a recipient, subject and body. On supported devices, scanning opens a draft in the default email app.','Mã hóa người nhận, tiêu đề và nội dung. Thiết bị hỗ trợ sẽ mở thư nháp trong ứng dụng email mặc định.'],
  phone:['Use the international number with a leading plus sign. A supported scanner can open the phone dialer.','Dùng số quốc tế với dấu cộng ở đầu. Trình quét hỗ trợ có thể mở trình gọi điện.'],
  sms:['Enter the destination number and optional message. Scan on the devices your audience uses to check SMS handling.','Nhập số nhận và tin nhắn tùy chọn. Thử quét trên các thiết bị của người dùng để kiểm tra cách mở SMS.'],
  vcard:['Include contact details you want to share publicly. Export the same information as a VCF contacts file.','Chỉ thêm thông tin liên hệ bạn muốn chia sẻ công khai. Xuất cùng nội dung dưới dạng tệp danh bạ VCF.'],
  location:['Use decimal coordinates. Choose a Maps link when you need a destination most browsers can open.','Dùng tọa độ thập phân. Chọn liên kết Maps để mở được trên hầu hết trình duyệt.'],
  calendar:['Use an IANA time zone such as Asia/Ho_Chi_Minh. For all-day events, enter the first day after the event as the end date.','Dùng múi giờ IANA như Asia/Ho_Chi_Minh. Với sự kiện cả ngày, ngày kết thúc là ngày ngay sau sự kiện.'],
  whatsapp:['Enter the full international phone number and an optional prefilled message. Scanning opens WhatsApp’s direct contact link.','Nhập số điện thoại quốc tế và tin nhắn điền sẵn nếu cần. Mã mở liên kết liên hệ trực tiếp của WhatsApp.'],
  telegram:['Use a public username. Private invitation links can be encoded with the Website URL generator.','Dùng tên người dùng công khai. Liên kết mời riêng tư có thể mã hóa bằng công cụ URL trang web.'],
  social:['Choose a supported platform and enter the username, or paste the full profile URL. Test the destination before sharing.','Chọn nền tảng và nhập tên người dùng, hoặc dán URL hồ sơ đầy đủ. Thử địa chỉ đích trước khi chia sẻ.'],
  app:['Use a direct App Store, Google Play, or download page. Use a landing page you control if you need both stores.','Dùng đường dẫn App Store, Google Play hoặc trang tải trực tiếp. Nếu cần hai cửa hàng, dùng trang đích của bạn.']
};
export function pageInfo(locale:Locale,slug:string) {
  const tool=kindFor(slug);
  if(tool){const name=registry[tool][locale];return {title:tx(locale,name+' QR Code','Tạo mã QR '+name),description:tx(locale,...guides[tool])};}
  const page=routeNames[slug as keyof typeof routeNames];
  if(page)return {title:tx(locale,page[0],page[1]),description:tx(locale,page[2],page[3])};
  return {title:tx(locale,'Free QR Code Studio','Studio mã QR miễn phí'),description:tx(locale,'Create, customize, scan, and export professional QR codes directly in your browser.','Tạo, tùy chỉnh, quét và xuất mã QR chuyên nghiệp ngay trong trình duyệt.')};
}
export const faqs=[
  ['Do static QR codes expire?','Mã QR tĩnh có hết hạn không?','The code stores the content you entered. A web address continues to work as long as the destination is available.','Mã chứa nội dung đã nhập. Địa chỉ web tiếp tục hoạt động khi đích đến còn khả dụng.'],
  ['Where is my content processed?','Nội dung được xử lý ở đâu?','The browser generates QR codes and scans images on your device. Saved projects are written to this browser only when requested.','Trình duyệt tạo mã và quét ảnh trên thiết bị của bạn. Dự án chỉ được lưu trong trình duyệt khi bạn yêu cầu.'],
  ['Can I print these QR codes?','Tôi có thể in mã QR không?','Use SVG or PDF to keep QR geometry sharp. Before printing a run, scan a test copy at the final size and under the expected lighting.','Dùng SVG hoặc PDF để giữ nét mã QR. Trước khi in hàng loạt, quét bản thử ở kích thước và ánh sáng sử dụng thực tế.'],
  ['Does DuxQR work offline?','DuxQR có hoạt động ngoại tuyến không?','After the app finishes caching on a secure connection, the studio, templates, local projects, image scanning and exports can work offline. QR destinations may still require an internet connection.','Sau khi bộ nhớ đệm hoàn tất qua kết nối bảo mật, studio, mẫu, dự án, quét ảnh và xuất tệp có thể hoạt động ngoại tuyến. Địa chỉ đích vẫn có thể cần Internet.']
] as const;
