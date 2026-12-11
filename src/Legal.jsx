import {useLang} from './i18n.js';
// Privacy policy and terms of use. Reachable at /privacy and /terms (and #/privacy, #/terms). Text is in English and Vietnamese (other languages show English).
const CONTACT='tiepnvbn@gmail.com',UPDATED='2026-12-11';
const EN={
  privacy:['Privacy Policy',[
    ['Summary','This is a free board-games website (Xiangqi, Jieqi, Chess, Gomoku, Go). You can play everything without an account. We collect as little as possible.'],
    ['What we collect',['Playing against the computer or on one screen: nothing is sent to us. Games, settings and the language choice stay in your browser (local storage).',
      'Online rooms: the name you type, your moves, the room clock and chat messages are stored on our server (Supabase) so the other player can see them. A random id kept in your browser identifies your seat and your chat permission. Rooms are deleted after about a week of inactivity and chat after the retention period set by the room owner (default 3 days).',
      'Account (optional): your email address, your chosen name, a password (stored only as a secure hash by Supabase Auth) and the games you choose to save. If you sign in with Google we receive your email address and name from Google; we never see your Google password.',
      'Visitor counter: a small script from onlinecount.vercel.app counts how many people are online. It may receive your IP address and browser information as any web request does.',
      'Photos you scan to set up a position are processed on your device. Only if on-device reading fails and you accept the AI fallback is the image sent to our server and an AI service to read it; it is not stored by us.']],
    ['How we use it','To run online games and chat, to let you save and reopen games, to keep the service safe (for example blocking abuse in chat) and to count visitors. We do not sell your data and we do not show personalised ads.'],
    ['Who processes it','Supabase (database and sign-in), Vercel (hosting), Google (only if you choose Google sign-in), and the visitor-counter provider. They process data on our behalf under their own terms and privacy policies.'],
    ['Your choices','You can delete saved games and your whole account in the Account window (this removes your saves). You can clear browser data to remove local games and the browser id. To ask us to delete other data (for example chat messages) or to ask any question, email '+CONTACT+'.'],
    ['Children','The site is not directed at children under 13 and we do not knowingly collect their data.'],
    ['Changes','We may update this policy; the date below changes when we do.']]],
  terms:['Terms of Use',[
    ['Using the site','The site is provided free, as is, without warranty. Do not misuse it: no cheating tools that harm other players, no attacks on the service, no abusive, hateful, illegal or spam content in names or chat.'],
    ['Accounts','You are responsible for your password and for what is done with your account. We may remove accounts or content that break these terms.'],
    ['Online games and chat','Online games are friendly games. Moves and results are checked in your browser, so they are not suitable for rated or money games. Chat is filtered but not perfect; do not share personal details. Room owners can mute guests and delete messages.'],
    ['Saved games','We try to keep saved games safe but do not guarantee they will always be available. Keep your own copy of anything important (for example the position as text).'],
    ['Availability','The service may change, stop or be unavailable at any time.'],
    ['Liability','To the extent allowed by law we are not liable for losses arising from use of the site.'],
    ['Contact','Questions: '+CONTACT+'.']]]};
const VI={
  privacy:['Chính sách quyền riêng tư',[
    ['Tóm tắt','Đây là trang web chơi cờ miễn phí (Cờ tướng, Cờ úp, Cờ vua, Cờ caro, Cờ vây). Bạn có thể chơi mọi thứ mà không cần tài khoản. Chúng tôi thu thập ít dữ liệu nhất có thể.'],
    ['Chúng tôi thu thập gì',['Chơi với máy hoặc 2 người trên cùng màn hình: không có gì được gửi cho chúng tôi. Ván cờ, cài đặt và ngôn ngữ chỉ lưu trong trình duyệt của bạn.',
      'Phòng chơi online: tên bạn nhập, các nước đi, đồng hồ và tin nhắn chat được lưu trên máy chủ của chúng tôi (Supabase) để người chơi kia nhìn thấy. Một mã ngẫu nhiên lưu trong trình duyệt dùng để xác định chỗ ngồi và quyền chat của bạn. Phòng bị xóa sau khoảng một tuần không hoạt động; chat bị xóa sau thời gian do chủ phòng đặt (mặc định 3 ngày).',
      'Tài khoản (tùy chọn): địa chỉ email, tên bạn chọn, mật khẩu (chỉ được Supabase Auth lưu dưới dạng băm an toàn) và các ván bạn chọn lưu. Nếu đăng nhập bằng Google, chúng tôi nhận email và tên từ Google; chúng tôi không bao giờ thấy mật khẩu Google của bạn.',
      'Bộ đếm người truy cập: một đoạn mã nhỏ từ onlinecount.vercel.app đếm số người đang online. Nó có thể nhận địa chỉ IP và thông tin trình duyệt như mọi yêu cầu web.',
      'Ảnh bạn quét để xếp thế cờ được xử lý ngay trên thiết bị. Chỉ khi đọc trên thiết bị thất bại và bạn đồng ý dùng AI dự phòng thì ảnh mới được gửi tới máy chủ của chúng tôi và dịch vụ AI để đọc; chúng tôi không lưu ảnh.']],
    ['Chúng tôi dùng để làm gì','Để chạy game online và chat, cho phép bạn lưu và mở lại ván cờ, giữ dịch vụ an toàn (ví dụ chặn lạm dụng trong chat) và đếm lượt truy cập. Chúng tôi không bán dữ liệu và không hiển thị quảng cáo cá nhân hóa.'],
    ['Ai xử lý dữ liệu','Supabase (cơ sở dữ liệu và đăng nhập), Vercel (lưu trữ web), Google (chỉ khi bạn chọn đăng nhập Google) và đơn vị cung cấp bộ đếm truy cập. Họ xử lý dữ liệu thay mặt chúng tôi theo điều khoản và chính sách riêng của họ.'],
    ['Lựa chọn của bạn','Bạn có thể xóa ván đã lưu và toàn bộ tài khoản trong cửa sổ Tài khoản (việc này xóa cả các ván đã lưu). Xóa dữ liệu trình duyệt để bỏ các ván cục bộ và mã trình duyệt. Để yêu cầu xóa dữ liệu khác (ví dụ tin nhắn chat) hoặc hỏi bất kỳ điều gì, hãy gửi email tới '+CONTACT+'.'],
    ['Trẻ em','Trang web không hướng tới trẻ dưới 13 tuổi và chúng tôi không cố ý thu thập dữ liệu của các em.'],
    ['Thay đổi','Chúng tôi có thể cập nhật chính sách này; ngày bên dưới sẽ thay đổi khi đó.']]],
  terms:['Điều khoản sử dụng',[
    ['Sử dụng trang web','Trang web được cung cấp miễn phí, nguyên trạng, không bảo hành. Không lạm dụng: không dùng công cụ gian lận gây hại cho người chơi khác, không tấn công dịch vụ, không đăng nội dung lăng mạ, thù ghét, bất hợp pháp hay spam trong tên hoặc chat.'],
    ['Tài khoản','Bạn chịu trách nhiệm về mật khẩu và mọi hoạt động trên tài khoản. Chúng tôi có thể xóa tài khoản hoặc nội dung vi phạm điều khoản.'],
    ['Game online và chat','Game online là ván giao hữu. Nước đi và kết quả được kiểm tra trên trình duyệt của bạn nên không phù hợp cho ván xếp hạng hoặc đánh cược. Chat có bộ lọc nhưng không hoàn hảo; đừng chia sẻ thông tin cá nhân. Chủ phòng có thể tắt tiếng khách và xóa tin nhắn.'],
    ['Ván đã lưu','Chúng tôi cố gắng giữ ván đã lưu an toàn nhưng không đảm bảo luôn có sẵn. Hãy tự giữ bản sao của những gì quan trọng (ví dụ thế cờ dạng văn bản).'],
    ['Tính khả dụng','Dịch vụ có thể thay đổi, dừng hoặc gián đoạn bất cứ lúc nào.'],
    ['Trách nhiệm','Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại phát sinh từ việc sử dụng trang web.'],
    ['Liên hệ','Câu hỏi: '+CONTACT+'.']]]};
export const legalPage=()=>{const p=typeof location==='undefined'?'':location.pathname.replace(/\/+$/,'');if(p==='/privacy')return'privacy';if(p==='/terms')return'terms';
  const h=typeof location==='undefined'?'':location.hash.replace(/^#\/?/,'');return h==='privacy'||h==='terms'?h:null};
export default function Legal({page,onHome}){const lang=useLang();const L=lang==='vi'?VI:EN,[title,secs]=L[page];
  const other=page==='privacy'?'terms':'privacy';
  return <main className="hub legal"><a href="/" onClick={e=>{e.preventDefault();history.replaceState(null,'','/');onHome()}} className="back">← {lang==='vi'?'Trang chủ':'Home'}</a>
    <h1>{title}</h1><p className="note">{lang==='vi'?'Cập nhật lần cuối: ':'Last updated: '}{UPDATED}</p>
    {secs.map(([h,b])=><section key={h}><h2>{h}</h2>{Array.isArray(b)?<ul>{b.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p>{b}</p>}</section>)}
    <p><a href={'/'+other}>{(lang==='vi'?{privacy:'Chính sách quyền riêng tư',terms:'Điều khoản sử dụng'}:{privacy:'Privacy Policy',terms:'Terms of Use'})[other]}</a></p></main>}
