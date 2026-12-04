// Tiny i18n: English strings are the keys; Vietnamese lives in VI (+ RULES for dynamic text).
// Language is auto-detected from the browser (language list, then time zone); anything that is not Vietnamese falls back to English.
import {useSyncExternalStore} from 'react';
export const LANGS=['en','vi'];
const KEY='lang';
function detect(){
  try{const s=localStorage.getItem(KEY);if(LANGS.includes(s))return s}catch(e){}
  // Many Vietnamese users run an English browser, so Vietnamese anywhere in the language list wins, then a Vietnam time zone; otherwise English.
  try{const ls=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']).map(l=>String(l).toLowerCase());if(ls.some(c=>c.startsWith('vi')))return 'vi'}catch(e){}
  try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;if(tz==='Asia/Ho_Chi_Minh'||tz==='Asia/Saigon')return 'vi'}catch(e){}
  return 'en'}
let lang=detect();const subs=new Set();
export const getLang=()=>lang;
export function setLang(l){if(!LANGS.includes(l)||l===lang)return;lang=l;try{localStorage.setItem(KEY,l)}catch(e){}try{document.documentElement.lang=l}catch(e){}subs.forEach(f=>f())}
export const useLang=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},getLang,()=>'en');
try{document.documentElement.lang=lang}catch(e){}

const VI={
'Board Games':'Trò chơi bàn cờ','← All games':'← Tất cả trò chơi','Pick a game. Everything runs on your device and works offline.':'Chọn một trò chơi. Mọi thứ chạy trên thiết bị của bạn và dùng được khi không có mạng.',
'Chọn một trò chơi · Pick a game. Everything runs on your device and works offline.':'Chọn một trò chơi. Mọi thứ chạy trên thiết bị của bạn và dùng được khi không có mạng.',
// games
'Xiangqi · Chinese chess':'Cờ tướng Trung Hoa','Jieqi · hidden pieces':'Quân úp, lật khi đi','Chess · powered by Stockfish':'Cờ vua · dùng Stockfish','Gomoku · five in a row':'Năm quân liên tiếp',
'Play the engine at 6 levels or a friend on the same screen, set up any position, scan a board from a photo.':'Đấu máy 6 cấp độ hoặc với bạn trên cùng màn hình, tự xếp thế cờ, quét bàn cờ từ ảnh.',
'Every piece starts face-down and is revealed when it first moves. Pure nerve and luck.':'Mọi quân đều úp, chỉ lật khi đi nước đầu. Thử gan và vận may.',
'Full rules, six engine levels from Beginner to full-strength Stockfish, review and PGN export.':'Đủ luật, 6 cấp máy từ mới tập đến Stockfish hết sức, xem lại ván và xuất PGN.',
'Get five in a row first. Play the AI at 5 levels or a friend on the same screen.':'Nối năm quân trước để thắng. Đấu máy 5 cấp hoặc với bạn trên cùng màn hình.',
'vs engine':'đấu máy','vs AI':'đấu máy','2 players':'2 người','online':'online','photo scan':'quét ảnh','new':'mới','15×15 / 19×19':'15×15 / 19×19',
// modes & common
'vs Engine':'Đấu máy','2 players (same screen)':'2 người (cùng màn hình)','Online':'Online','Undo':'Đi lại','Flip board':'Xoay bàn cờ','New game':'Ván mới','No moves yet':'Chưa có nước đi',
'Back to game':'Về ván đang chơi','Play from this position':'Chơi từ thế này','Copy PGN':'Sao chép PGN','Download PGN':'Tải PGN','Copy moves':'Sao chép nước đi','Download game':'Tải ván cờ','Load':'Nạp','Get':'Lấy','Cancel':'Hủy','Clear':'Xóa','Erase':'Xóa quân','Remove':'Bỏ quân',
'Play':'Chơi','Play vs engine':'Đấu máy','Set up position':'Xếp thế cờ','Edit mode':'Chế độ xếp cờ','Game over':'Ván đã kết thúc','Image to position:':'Ảnh thành thế cờ:','Image to position: ':'Ảnh thành thế cờ: ',
'You: Red':'Bạn: Đỏ','You: Black':'Bạn: Đen','You: White':'Bạn: Trắng','You: X (first)':'Bạn: X (đi trước)','You: O (second)':'Bạn: O (đi sau)','Red to move':'Đỏ đi','Black to move':'Đen đi',
'Red':'Đỏ','Black':'Đen','White':'Trắng','Random':'Ngẫu nhiên','Blocked-both-ends rule':'Luật chặn hai đầu','Five or more wins':'Từ năm quân trở lên thắng','Five in a row wins unless BOTH ends are blocked by the opponent (board edges do not block).':'Năm quân liên tiếp thắng, trừ khi CẢ HAI đầu bị đối phương chặn (mép bàn không tính là chặn).','Five or more in a row wins.':'Từ năm quân liên tiếp trở lên là thắng.',
'Invalid FEN':'FEN không hợp lệ','Both generals are required.':'Cần có đủ hai tướng.','PGN copied.':'Đã sao chép PGN.','Could not copy; use Download instead.':'Không sao chép được; hãy dùng nút Tải.','Could not copy; use Download game instead.':'Không sao chép được; hãy dùng nút Tải ván cờ.','Game copied to the clipboard.':'Đã sao chép ván cờ.',
'Reviewing an earlier position. Press "Back to game" to continue.':'Đang xem lại thế cờ trước. Bấm "Về ván đang chơi" để tiếp tục.',
'You are watching this game.':'Bạn đang xem ván này.','Waiting for your opponent to join.':'Đang chờ đối thủ vào phòng.','The game is over.':'Ván cờ đã kết thúc.','Wait for your opponent to move.':'Hãy chờ đối thủ đi.',
'The engine is thinking… tap again once it has moved.':'Máy đang suy nghĩ… hãy bấm lại sau khi máy đi xong.','The AI is thinking… tap again once it has moved.':'Máy đang suy nghĩ… hãy bấm lại sau khi máy đi xong.','This piece has no legal moves.':'Quân này không có nước đi hợp lệ.',
'This piece cannot get your general out of check.':'Quân này không giải được thế chiếu tướng.','This piece has no legal moves (moving it would expose your general, or it is blocked).':'Quân này không có nước đi hợp lệ (đi sẽ lộ tướng, hoặc bị chặn).',
'Your general is in check! You must capture the attacker, block the attack, or move the general.':'Tướng của bạn đang bị chiếu! Hãy ăn quân chiếu, chặn đường chiếu hoặc di chuyển tướng.','Illegal: that move would leave your general under attack (or facing the enemy general).':'Không hợp lệ: nước đi này để tướng bị chiếu (hoặc đối mặt tướng địch).',
'Draw: stalemate':'Hòa: hết nước đi','Draw: the same position occurred 3 times':'Hòa: lặp lại thế cờ 3 lần','Draw: insufficient material':'Hòa: không đủ lực lượng chiếu hết','Draw: 50 moves without a capture or pawn move':'Hòa: 50 nước không ăn quân hay đi tốt','Draw: the board is full':'Hòa: bàn cờ đã đầy',
'Choose a piece in the palette first, then tap an empty point.':'Hãy chọn quân trong bảng quân trước, rồi bấm vào một điểm trống.','Cannot shift further':'Không thể dịch thêm',
'Offline: playing and photo scanning on this device still work; only the AI fallback needs a connection.':'Ngoại tuyến: vẫn chơi và quét ảnh ngay trên thiết bị được; chỉ phần quét bằng AI dự phòng cần mạng.',
// scan
'Detecting pieces…':'Đang nhận diện quân cờ…','Re-read by AI. Check the board, then press Play.':'AI đã đọc lại. Hãy kiểm tra bàn cờ rồi bấm Chơi.','Scanned. Fix any mistakes, then press Play.':'Đã quét. Hãy sửa lỗi (nếu có) rồi bấm Chơi.','Scanned, but some rows looked wrong and were repaired. Check the board carefully, fix mistakes, then press Play.':'Đã quét, nhưng một số hàng có vẻ sai và đã được tự sửa. Hãy kiểm tra kỹ, sửa lỗi rồi bấm Chơi.',
'Asking Gemini to read the pieces (up to ~30s)…':'Đang nhờ Gemini đọc quân cờ (tối đa ~30 giây)…','Saved corrections cleared.':'Đã xóa các chỉnh sửa đã lưu.','Unsure piece: what is it?':'Quân chưa chắc chắn: đó là quân gì?','Change this piece to:':'Đổi quân này thành:','Use palette piece':'Dùng quân đang chọn trong bảng','Teach the app (only if the new piece is right)':'Dạy ứng dụng (chỉ khi quân mới là đúng)','Re-read with AI':'Đọc lại bằng AI','Shift all: ':'Dịch tất cả: ',
'Every piece except the generals starts face-down (shown as ?). A face-down piece moves like the piece that normally stands on its square; once it moves it is turned over and keeps its real identity.':'Mọi quân trừ hai tướng đều úp (hiện dấu ?). Quân úp đi như quân đứng ở ô đó trong ván thường; sau khi đi, quân được lật lên và giữ đúng danh tính thật.',
// pieces & levels
'Rook':'Xe','Horse':'Mã','Elephant':'Tượng','Advisor':'Sĩ','Cannon':'Pháo','Soldier':'Tốt','General':'Tướng','Beginner':'Mới tập','Easy':'Dễ','Medium':'Trung bình','Hard':'Khó','Expert (~4s)':'Cao thủ (~4 giây)','Master (~10s)':'Đại kiện tướng (~10 giây)',
// room pages & bar
'Connecting…':'Đang kết nối…','Cannot open this room':'Không mở được phòng này','This room does not exist or has expired. Ask your friend for a new link.':'Phòng này không tồn tại hoặc đã hết hạn. Hãy xin bạn bè một liên kết mới.',
'The online server is not set up yet: run supabase/schema.sql in the Supabase SQL Editor (see README).':'Máy chủ online chưa được cài đặt: hãy chạy supabase/schema.sql trong Supabase SQL Editor (xem README).',
'Waiting for your opponent… send them the link':'Đang chờ đối thủ… hãy gửi liên kết cho họ','Copied ✓':'Đã chép ✓','Copy link':'Chép liên kết','Share':'Chia sẻ','Copy':'Chép','Copy this link:':'Chép liên kết này:','Play with me':'Chơi với tôi nhé','Waiting…':'Đang chờ…',
'Waiting for your opponent. Send them this link:':'Đang chờ đối thủ. Hãy gửi liên kết này cho họ:','Opponent offers a draw':'Đối thủ xin hòa','Accept':'Đồng ý','Decline':'Từ chối','Draw offered… waiting for an answer':'Đã xin hòa… đang chờ trả lời','Offer draw':'Xin hòa','Resign':'Xin thua','Confirm resign':'Xác nhận xin thua','Join rematch':'Vào ván tái đấu','Rematch (swap sides)':'Tái đấu (đổi bên)','Rematch':'Tái đấu',
'You win':'Bạn thắng','You lose':'Bạn thua','You are watching. ':'Bạn đang xem. ','Opponent seems offline. ':'Đối thủ có vẻ đã offline. ','copy invite link':'chép liên kết mời','Draw':'Hòa','Guest':'Khách',
// online setup
'Play online with a friend':'Chơi online với bạn bè','Play a friend online: no sign-up. Create a room, send the link, play live.':'Chơi online với bạn: không cần đăng ký. Tạo phòng, gửi liên kết và chơi trực tiếp.',' (test mode: same browser only)':' (chế độ thử: chỉ trong cùng một trình duyệt)',
'Your name':'Tên của bạn','Time per player':'Thời gian mỗi bên','No clock':'Không tính giờ','3 min':'3 phút','5 min':'5 phút','10 min':'10 phút','15 min':'15 phút','You play':'Bạn chơi','Board':'Bàn cờ','Create room':'Tạo phòng','Creating…':'Đang tạo…','Have a link or code?':'Có liên kết hoặc mã phòng?','paste link or 8-character code':'dán liên kết hoặc mã 8 ký tự','Join':'Vào','Paste a room link or the 8-character code.':'Hãy dán liên kết phòng hoặc mã 8 ký tự.',
'Red (moves first)':'Đỏ (đi trước)','White (moves first)':'Trắng (đi trước)','X (moves first)':'X (đi trước)','Red (first)':'Đỏ (đi trước)','X (first)':'X (đi trước)','Cờ tướng · Xiangqi':'Cờ tướng · Xiangqi','Cờ vua · Chess':'Cờ vua · Chess','Cờ caro · Gomoku':'Cờ caro · Gomoku',
'Language':'Ngôn ngữ','link copied':'đã chép liên kết',' · face-down pieces left: ':' · quân úp còn lại: ','Every piece except the generals starts face-down (shown as ?). A face-down piece moves like the piece that normally starts on that point, then turns over and moves as what it really is. Nobody knows what a face-down piece is until it moves or is captured.':'Mọi quân trừ hai tướng đều úp (hiện dấu ?). Quân úp đi như quân thường đứng ở điểm đó, rồi lật lên và đi đúng như quân thật. Không ai biết quân úp là quân gì cho tới khi nó đi hoặc bị ăn.','Joining room ':'Đang vào phòng ',' (test mode)':' (chế độ thử)','Reviewing move ':'Đang xem nước ',' of ':' / ','. Arrow keys ◀ ▶ step through the game.':'. Dùng phím ◀ ▶ để duyệt ván.',' king is in check!':' đang bị chiếu!',' general is in check!':' đang bị chiếu!','. Check your connection and reload.':'. Hãy kiểm tra kết nối rồi tải lại.',' board':' bàn',' (you)':' (bạn)','Cờ Úp · Hidden Xiangqi':'Cờ Úp · Xiangqi quân úp','you':'bạn','offline':'offline','Error (tap to hide): ':'Lỗi (chạm để ẩn): ','Build':'Bản dựng',
'Captured by Black:':'Đen đã ăn:','Captured by':'Quân bị ăn bởi','by White:':'bởi Trắng:','Captured by Black: ':'Đen đã ăn: ',' · by White: ':' · Trắng đã ăn: ',
};
const nm=s=>VI[s]||s;
const ord=(x)=>x;
// [regex, (match..)=>string]
const RULES=[
 [/^(Draw|You win|You lose) — (.+)$/,(m,a,b)=>`${VI[a]||a} — ${rs(b)}`],
 [/^(.+) wins — (.+)$/,(m,a,b)=>`${nm(a)} thắng — ${rs(b)}`],
 [/^(You|Engine|AI) \((.+)\) to move$/,(m,w,a)=>`${w==='You'?'Bạn':'Máy'} (${nm(a)}) đi`],
 [/^(.+) to move$/,(m,a)=>`${nm(a)} đi`],
 [/^(.+) wins!$/,(m,a)=>`${nm(a)} thắng!`],
 [/^You \((.+)\)$/,(m,a)=>`Bạn (${nm(a)})`],[/^Engine \((.+)\)$/,(m,a)=>`Máy (${nm(a)})`],[/^AI \((.+)\)$/,(m,a)=>`Máy (${nm(a)})`],
 [/^Checkmate! (.+) wins$/,(m,a)=>`Chiếu hết! ${nm(a)} thắng`],[/^(.+) has no legal moves: (.+) wins$/,(m,a,b)=>`${nm(a)} hết nước đi: ${nm(b)} thắng`],
 [/^You win! 🎉$/,()=>'Bạn thắng! 🎉'],[/^The AI wins$/,()=>'Máy thắng'],[/^(.+) — five in a row$/,(m,a)=>`${tr(a)} — năm quân liên tiếp`],
 [/^Engine: depth (\d+)(.*)$/,(m,d,r)=>`Máy: độ sâu ${d}${r.replace(', eval ',', điểm ').replace('mate in ','chiếu hết sau ')}`],
 [/^Engine searched (\d+) moves deep in ([\d.]+)s$/,(m,d,s)=>`Máy tính sâu ${d} nước trong ${s} giây`],[/^AI looked (\d+) moves ahead in ([\d.]+)s$/,(m,d,s)=>`Máy nhìn trước ${d} nước trong ${s} giây`],
 [/^Engine tried (\d+) possible deals of the hidden pieces in ([\d.]+)s$/,(m,d,s)=>`Máy đã thử ${d} cách chia quân úp trong ${s} giây`],
 [/^(The engine failed|The AI failed|Scan failed|AI re-read failed): (.*)$/,(m,a,b)=>({'The engine failed':'Máy gặp lỗi','The AI failed':'Máy gặp lỗi','Scan failed':'Quét thất bại','AI re-read failed':'AI đọc lại thất bại'})[a]+': '+b],
 [/^The engine could not be loaded \((.*)$/,(m,a)=>`Không tải được máy cờ (${a}`],
 [/^(Red|Black) turned over (a|an) (.+)$/,(m,s,_a,p)=>`${nm(s)} lật quân ${nm(p).toLowerCase()}`],
 [/^Recognised (\d+) pieces on this device in ([\d.]+)s\.(.*)$/,(m,n,s,r)=>`Đã nhận diện ${n} quân ngay trên thiết bị trong ${s} giây.${r?tr(r):''}`],
 [/^Could not read the board on this device \(([\d.]+)s\)\. Trying AI scan, up to ~30s…$/,(m,s)=>`Không đọc được bàn cờ trên thiết bị (${s} giây). Đang thử quét bằng AI, tối đa ~30 giây…`],
 [/^Saved (\d+) corrections?( on this device\..*)$/,(m,n)=>`Đã lưu ${n} chỉnh sửa trên thiết bị này. Dùng "Quên các chỉnh sửa đã lưu" để hoàn tác.`],
 [/^(.*)(Easy|Medium|Hard|Expert|Master) \((.*)\)$/,(m,p,l,r)=>`${p}${nm(l)} (${r.replace('full strength','hết sức')})`],
 [/^(.*) piece\(s\) could not be read\.$/,(m,n)=>`${n} quân không đọc được.`],
 [/^👁 (\d+) watching · $/,(m,n)=>`👁 ${n} người đang xem · `],
 [/^Captured by (Black|White|Red): (.*)$/,(m,s,r)=>`${nm(s)} đã ăn: ${r}`],
];
function rs(b){return ({'the rules of the game':'theo luật cờ','checkmate':'chiếu hết','resignation':'xin thua','time ran out':'hết giờ','agreement':'đồng ý hòa','five in a row':'năm quân liên tiếp','board full':'bàn cờ đầy','stalemate':'hết nước đi','rule':'theo luật','repetition':'lặp thế','insufficient material':'không đủ lực lượng'})[b]||b}
export function tr(s){
  if(lang==='en'||typeof s!=='string'||!s)return s;
  if(Object.prototype.hasOwnProperty.call(VI,s))return VI[s];
  for(const [re,fn] of RULES){const m=s.match(re);if(m)return fn(...m)}
  return s}
export const t=tr;
