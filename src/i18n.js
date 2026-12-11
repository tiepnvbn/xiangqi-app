// Tiny i18n: English strings are the keys; Vietnamese lives in VI (+ RULES for dynamic text).
// Language is auto-detected from the browser (language list, then time zone); anything that is not Vietnamese falls back to English.
import {useSyncExternalStore} from 'react';
export const LANGS=['en','vi','zh'];
export const LANG_LABEL={en:'EN',vi:'VI',zh:'中文'};
const KEY='lang';
const ZH_TZ=['Asia/Shanghai','Asia/Chongqing','Asia/Harbin','Asia/Urumqi','Asia/Hong_Kong','Asia/Macau','Asia/Taipei'];
function detect(){
  try{const s=localStorage.getItem(KEY);if(LANGS.includes(s))return s}catch(e){}
  // Many users run an English browser in their own country, so: the first Vietnamese/Chinese entry anywhere in the language list wins,
  // then the time zone (Vietnam, China/HK/Taiwan), otherwise English.
  try{const ls=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']).map(l=>String(l).toLowerCase());
    for(const c of ls){if(c.startsWith('vi'))return 'vi';if(c.startsWith('zh'))return 'zh'}}catch(e){}
  try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;if(tz==='Asia/Ho_Chi_Minh'||tz==='Asia/Saigon')return 'vi';if(ZH_TZ.includes(tz))return 'zh'}catch(e){}
  return 'en'}
let lang=detect();const subs=new Set();
export const getLang=()=>lang;
export function setLang(l){if(!LANGS.includes(l)||l===lang)return;lang=l;try{localStorage.setItem(KEY,l)}catch(e){}try{document.documentElement.lang=l}catch(e){}subs.forEach(f=>f())}
export const useLang=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},getLang,()=>'en');
try{document.documentElement.lang=lang}catch(e){}

const VI={
'Go':'Cờ vây','Go (Weiqi)':'Cờ vây','Weiqi · Baduk':'Vi kỳ · Baduk','The classic game of territory. Play the AI at 5 levels or a friend, on 9×9, 13×13 or 19×19.':'Trò chơi chiếm đất kinh điển. Đấu máy 5 cấp hoặc với bạn, bàn 9×9, 13×13 hoặc 19×19.','9×9 / 13×13 / 19×19':'9×9 / 13×13 / 19×19','Black':'Đen','White':'Trắng','Black (moves first)':'Đen (đi trước)','Black (first)':'Đen (đi trước)','You: Black (first)':'Bạn: Đen (đi trước)','You: White (second)':'Bạn: Trắng (đi sau)','Expert (~10s)':'Cao thủ (~10 giây)','Pass':'Bỏ lượt','Komi':'Komi','Captured:':'Đã ăn:','Confirm result':'Xác nhận kết quả','Resume play':'Chơi tiếp','The AI passed.':'Máy bỏ lượt.','score':'tính điểm','Both players passed. Tap dead stones to remove them, then confirm.':'Cả hai đã bỏ lượt. Hãy bấm vào quân chết để gỡ, rồi xác nhận.','Ko: you cannot recreate an earlier position.':'Cướp (ko): không được lặp lại thế cờ trước đó.','That move is not allowed: it would be suicide.':'Nước đi không hợp lệ: quân sẽ tự hết khí.','The AI is much stronger on 9×9 than on larger boards.':'Máy chơi mạnh hơn nhiều trên bàn 9×9 so với bàn lớn.','Online games count every stone left on the board as alive: capture dead stones before you pass.':'Ván online tính mọi quân còn trên bàn là sống: hãy bắt quân chết trước khi bỏ lượt.','Area scoring: stones plus surrounded empty points, with komi for White. Two passes in a row end the game.':'Tính điểm theo diện tích: quân cờ cộng các giao điểm trống được bao vây, Trắng được thêm komi. Hai lượt bỏ liên tiếp kết thúc ván.','Have a link or code?':'Có liên kết hoặc mã phòng?',
'Type a message…':'Nhập tin nhắn…','Send':'Gửi','Please keep the chat friendly.':'Hãy giữ cuộc trò chuyện lịch sự.','Guests cannot post links or contact details.':'Khách không được đăng liên kết hoặc thông tin liên lạc.',
'Chat':'Trò chuyện','Delete':'Xóa','Guest':'Khách','Nothing here yet. Say hello!':'Chưa có tin nhắn. Hãy chào nhau!','Slow down a little.':'Chậm lại một chút.','You have been muted by the room owner.':'Chủ phòng đã tắt chat của bạn.','The room owner has not allowed guests to chat.':'Chủ phòng chưa cho phép khách chat.','This room has reached its message limit.':'Phòng đã đạt giới hạn tin nhắn.','Request to chat':'Xin phép chat','Request sent. Waiting for the owner.':'Đã gửi yêu cầu. Đang chờ chủ phòng.','Guests can chat:':'Khách được chat:','Off':'Tắt','Ask me':'Hỏi tôi','On':'Bật','Keep chat for':'Giữ tin nhắn trong','1 day':'1 ngày','days':'ngày','Invited player':'Người chơi được mời','Mute':'Tắt chat','Unmute':'Bật chat','Guests':'Khách','No guests yet':'Chưa có khách','Allow':'Cho phép','Kick':'Chặn','Allowed':'Được phép','Muted':'Bị tắt chat','Wants to chat':'Muốn chat','Kicked':'Đã chặn','Good game':'Ván hay','Nice move!':'Nước đi hay!','Oops!':'Ối!','Thinking…':'Đang nghĩ…','Rematch?':'Tái đấu nhé?','Thanks!':'Cảm ơn!','Hello!':'Xin chào!','Good game, well played!':'Ván hay, chơi tốt lắm!',
'Xiangqi':'Cờ tướng','Jieqi':'Cờ úp','Jieqi (Hidden Xiangqi)':'Cờ úp','Chess':'Cờ vua','Gomoku':'Cờ caro','Gomoku (Five in a Row)':'Cờ caro','Chinese chess':'Cờ tướng Trung Hoa','Hidden-piece Xiangqi':'Quân úp, lật khi đi','Powered by Stockfish':'Dùng Stockfish','Five in a row':'Năm quân liên tiếp','Pick a game. Everything runs on your device and works offline.':'Chọn một trò chơi. Mọi thứ chạy trên thiết bị của bạn và dùng được khi không có mạng.',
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
"Account":"Tài khoản",
"Sign in":"Đăng nhập",
"Create account":"Tạo tài khoản",
"Save game":"Lưu ván",
"Save this game to your account":"Lưu ván này vào tài khoản của bạn",
"Saved ✓":"Đã lưu ✓",
"Sign in to save this game.":"Hãy đăng nhập để lưu ván này.",
"Saved games":"Ván đã lưu",
"Nothing saved yet. Press \"Save game\" while you play.":"Chưa có ván nào được lưu. Nhấn \"Lưu ván\" khi đang chơi.",
"Open":"Mở",
"Really delete?":"Xóa thật không?",
"Email":"Email",
"Password":"Mật khẩu",
"Send reset link":"Gửi liên kết đặt lại",
"Forgot password?":"Quên mật khẩu?",
"Continue with Google":"Tiếp tục với Google",
"An account is optional. Without one you can still play everything; with one you can save games and keep your name.":"Tài khoản là tùy chọn. Không có tài khoản vẫn chơi được mọi thứ; có tài khoản bạn có thể lưu ván và giữ tên của mình.",
"Choose a new password":"Chọn mật khẩu mới",
"Save":"Lưu",
"Sign out":"Đăng xuất",
"Yes, delete my account and saved games":"Có, xóa tài khoản và các ván đã lưu của tôi",
"Delete account":"Xóa tài khoản",
"Close":"Đóng",
"moves":"nước",
"Wrong email or password.":"Sai email hoặc mật khẩu.",
"This email is already registered. Try signing in.":"Email này đã được đăng ký. Hãy thử đăng nhập.",
"Please confirm your email first (check your inbox).":"Hãy xác nhận email trước (xem hộp thư của bạn).",
"Password must be at least 6 characters.":"Mật khẩu phải có ít nhất 6 ký tự.",
"Too many tries. Please wait a minute.":"Thử quá nhiều lần. Vui lòng đợi một phút.",
"This sign-in method is not enabled yet.":"Cách đăng nhập này chưa được bật.",
"Please sign in first.":"Vui lòng đăng nhập trước.",
"You have 50 saved games. Delete one first.":"Bạn đã có 50 ván lưu. Hãy xóa bớt một ván.",
"This game is too large to save.":"Ván này quá lớn để lưu.",
"Saving is not set up yet: run supabase/schema.sql again.":"Chức năng lưu chưa được cài: hãy chạy lại supabase/schema.sql.",
"We sent you an email. Open the link in it to finish creating your account, then sign in.":"Chúng tôi đã gửi email cho bạn. Mở liên kết trong email để hoàn tất tạo tài khoản, rồi đăng nhập.",
"If this email has an account, we sent a link to reset the password.":"Nếu email này có tài khoản, chúng tôi đã gửi liên kết đặt lại mật khẩu.",
};
const nm=s=>VI[s]||s;
const ord=(x)=>x;
// [regex, (match..)=>string]
const RULES_VI=[
 [/^(Black|White) wins by ([\d.]+)$/,(m,a,b)=>`${nm(a)} thắng ${b} điểm`],
 [/^Score: Black ([\d.]+) · White ([\d.]+) \+ komi ([\d.]+)$/,(m,a,b,k)=>`Điểm: Đen ${a} · Trắng ${b} + komi ${k}`],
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

const ZH={
'Go':'围棋','Go (Weiqi)':'围棋','Weiqi · Baduk':'围棋 · Baduk','The classic game of territory. Play the AI at 5 levels or a friend, on 9×9, 13×13 or 19×19.':'经典的围地游戏。5 个难度对战电脑，或与朋友对弈，支持 9×9、13×13、19×19。','9×9 / 13×13 / 19×19':'9×9 / 13×13 / 19×19','Black (moves first)':'黑方（先手）','Black (first)':'黑方（先手）','You: Black (first)':'你：黑方（先手）','You: White (second)':'你：白方（后手）','Expert (~10s)':'高手（约 10 秒）','Pass':'停一手','Komi':'贴目','Captured:':'提子：','Confirm result':'确认结果','Resume play':'继续下棋','The AI passed.':'电脑停一手。','score':'数子','Both players passed. Tap dead stones to remove them, then confirm.':'双方都已停手。请点按死子将其提走，然后确认。','Ko: you cannot recreate an earlier position.':'打劫：不能重复之前的局面。','That move is not allowed: it would be suicide.':'此着不合法：会自己无气（自杀）。','The AI is much stronger on 9×9 than on larger boards.':'电脑在 9×9 上比在更大的棋盘上强得多。','Online games count every stone left on the board as alive: capture dead stones before you pass.':'在线对局把棋盘上剩余的所有棋子都算作活子：请在停手前先提掉死子。','Area scoring: stones plus surrounded empty points, with komi for White. Two passes in a row end the game.':'数子法（面积计分）：棋子加所围空点，白方贴目。连续两次停手即终局。','Have a link or code?':'有链接或房间码？',
'Type a message…':'输入消息…','Send':'发送','Please keep the chat friendly.':'请保持友好交流。','Guests cannot post links or contact details.':'访客不能发布链接或联系方式。',
'Chat':'聊天','Delete':'删除','Guest':'访客','Nothing here yet. Say hello!':'还没有消息，打个招呼吧！','Slow down a little.':'请慢一点。','You have been muted by the room owner.':'房主已禁止你发言。','The room owner has not allowed guests to chat.':'房主尚未允许访客聊天。','This room has reached its message limit.':'该房间的消息数已达上限。','Request to chat':'申请发言','Request sent. Waiting for the owner.':'申请已发送，等待房主处理。','Guests can chat:':'访客可发言：','Off':'关','Ask me':'需我同意','On':'开','Keep chat for':'聊天记录保留','1 day':'1 天','days':'天','Invited player':'受邀玩家','Mute':'禁言','Unmute':'解除禁言','Guests':'访客','No guests yet':'暂无访客','Allow':'允许','Kick':'踢出','Allowed':'已允许','Muted':'已禁言','Wants to chat':'申请发言','Kicked':'已踢出','Good game':'好棋','Nice move!':'好棋！','Oops!':'哎呀！','Thinking…':'思考中…','Rematch?':'再来一局？','Thanks!':'谢谢！','Hello!':'你好！','Good game, well played!':'好棋，下得漂亮！',
'Xiangqi':'中国象棋','Jieqi':'揭棋','Jieqi (Hidden Xiangqi)':'揭棋（暗子象棋）','Chess':'国际象棋','Gomoku':'五子棋','Gomoku (Five in a Row)':'五子棋','Chinese chess':'中国象棋','Hidden-piece Xiangqi':'暗子象棋，走子时翻开','Powered by Stockfish':'由 Stockfish 驱动','Five in a row':'五子连珠',
'Board Games':'棋类游戏','← All games':'← 所有游戏','Pick a game. Everything runs on your device and works offline.':'选择一个游戏。一切都在你的设备上运行，离线也能玩。',
'Play the engine at 6 levels or a friend on the same screen, set up any position, scan a board from a photo.':'6 个难度对战电脑，或与朋友同屏对弈；可摆任意局面，也可从照片识别棋盘。',
'Every piece starts face-down and is revealed when it first moves. Pure nerve and luck.':'所有棋子都是暗的，第一次走动时才翻开。比的是胆量和运气。',
'Full rules, six engine levels from Beginner to full-strength Stockfish, review and PGN export.':'完整规则，6 个电脑难度（从入门到全力 Stockfish），可复盘并导出 PGN。',
'Get five in a row first. Play the AI at 5 levels or a friend on the same screen.':'先连成五子者胜。5 个难度对战电脑，或与朋友同屏对弈。',
'vs engine':'人机对战','vs AI':'人机对战','2 players':'双人','online':'在线','photo scan':'照片识别','new':'新','15×15 / 19×19':'15×15 / 19×19',
'vs Engine':'人机对战','2 players (same screen)':'双人（同屏）','Online':'在线','Undo':'悔棋','Flip board':'翻转棋盘','New game':'新对局','No moves yet':'还没有走子',
'Back to game':'返回对局','Play from this position':'从此局面开始','Copy PGN':'复制 PGN','Download PGN':'下载 PGN','Copy moves':'复制着法','Download game':'下载棋谱','Load':'载入','Get':'获取','Cancel':'取消','Clear':'清空','Erase':'擦除','Remove':'移除',
'Play':'开始','Play vs engine':'对战电脑','Set up position':'摆局','Edit mode':'摆局模式','Game over':'对局结束','Image to position:':'照片转局面：','Image to position: ':'照片转局面：',
'You: Red':'你：红方','You: Black':'你：黑方','You: White':'你：白方','You: X (first)':'你：X（先手）','You: O (second)':'你：O（后手）','Red to move':'红方走','Black to move':'黑方走',
'Red':'红方','Black':'黑方','White':'白方','Random':'随机','Blocked-both-ends rule':'双端被堵规则','Five or more wins':'五子或以上即胜','Five in a row wins unless BOTH ends are blocked by the opponent (board edges do not block).':'五子连珠即胜，除非两端都被对手堵住（棋盘边缘不算堵）。','Five or more in a row wins.':'连成五子或以上即胜。',
'Invalid FEN':'FEN 无效','Both generals are required.':'双方的将/帅都必须存在。','PGN copied.':'已复制 PGN。','Could not copy; use Download instead.':'无法复制，请使用下载。','Could not copy; use Download game instead.':'无法复制，请使用“下载棋谱”。','Game copied to the clipboard.':'棋谱已复制到剪贴板。',
'Reviewing an earlier position. Press "Back to game" to continue.':'正在查看之前的局面。点“返回对局”继续。',
'You are watching this game.':'你正在观战。','Waiting for your opponent to join.':'等待对手加入。','The game is over.':'对局已结束。','Wait for your opponent to move.':'请等待对手走子。',
'The engine is thinking… tap again once it has moved.':'电脑正在思考…走完后请再点一次。','The AI is thinking… tap again once it has moved.':'电脑正在思考…走完后请再点一次。','This piece has no legal moves.':'这个棋子没有合法着法。',
'This piece cannot get your general out of check.':'这个棋子无法解除将军。','This piece has no legal moves (moving it would expose your general, or it is blocked).':'这个棋子没有合法着法（走动会让帅/将被将，或被挡住）。',
'Your general is in check! You must capture the attacker, block the attack, or move the general.':'你的将/帅被将军了！必须吃掉攻击子、挡住攻击或移动将/帅。','Illegal: that move would leave your general under attack (or facing the enemy general).':'不合法：这步会让你的将/帅被攻击（或与对方将帅对面）。',
'Draw: stalemate':'和棋：无子可动','Draw: the same position occurred 3 times':'和棋：同一局面出现 3 次','Draw: insufficient material':'和棋：子力不足','Draw: 50 moves without a capture or pawn move':'和棋：50 步内无吃子和兵动','Draw: the board is full':'和棋：棋盘已满',
'Choose a piece in the palette first, then tap an empty point.':'请先在棋子栏选一个棋子，再点空位。','Cannot shift further':'无法再平移',
'Offline: playing and photo scanning on this device still work; only the AI fallback needs a connection.':'离线：在本机仍可对弈和识别照片；只有 AI 备用识别需要网络。',
'Detecting pieces…':'正在识别棋子…','Re-read by AI. Check the board, then press Play.':'AI 已重新识别。请检查棋盘后点“开始”。','Scanned. Fix any mistakes, then press Play.':'已识别。如有错误请修正，然后点“开始”。','Scanned, but some rows looked wrong and were repaired. Check the board carefully, fix mistakes, then press Play.':'已识别，但部分行似乎有误并已自动修复。请仔细检查并修正，然后点“开始”。',
'Asking Gemini to read the pieces (up to ~30s)…':'正在请 Gemini 识别棋子（最长约 30 秒）…','Saved corrections cleared.':'已清除保存的修正。','Unsure piece: what is it?':'不确定的棋子：它是什么？','Change this piece to:':'将此棋子改为：','Use palette piece':'使用所选棋子','Teach the app (only if the new piece is right)':'教会应用（仅在新棋子正确时）','Re-read with AI':'用 AI 重新识别','Shift all: ':'整体平移：',
'Every piece except the generals starts face-down (shown as ?). A face-down piece moves like the piece that normally starts on that point, then turns over and moves as what it really is. Nobody knows what a face-down piece is until it moves or is captured.':'除将帅外，所有棋子都是暗子（显示为 ?）。暗子先按其所在位置的原始棋子走法移动，走后翻开，之后按真实身份行棋。在暗子走动或被吃之前，没人知道它是什么。',
' · face-down pieces left: ':' · 剩余暗子：',
'Rook':'车','Horse':'马','Elephant':'象','Advisor':'士','Cannon':'炮','Soldier':'兵','General':'将','Beginner':'入门','Easy':'简单','Medium':'中等','Hard':'困难','Expert (~4s)':'高手（约 4 秒）','Master (~10s)':'大师（约 10 秒）',
'Connecting…':'正在连接…','Cannot open this room':'无法打开该房间','This room does not exist or has expired. Ask your friend for a new link.':'该房间不存在或已过期。请向朋友要一个新链接。',
'The online server is not set up yet: run supabase/schema.sql in the Supabase SQL Editor (see README).':'在线服务器尚未设置：请在 Supabase SQL Editor 中运行 supabase/schema.sql（见 README）。',
'Waiting for your opponent… send them the link':'等待对手…请把链接发给他','Copied ✓':'已复制 ✓','Copy link':'复制链接','Share':'分享','Copy':'复制','Copy this link:':'复制此链接：','Play with me':'来和我下棋','Waiting…':'等待中…',
'Waiting for your opponent. Send them this link:':'等待对手。请把此链接发给他：','Opponent offers a draw':'对手提议和棋','Accept':'同意','Decline':'拒绝','Draw offered… waiting for an answer':'已提议和棋…等待回复','Offer draw':'提议和棋','Resign':'认输','Confirm resign':'确认认输','Join rematch':'加入再战','Rematch (swap sides)':'再战（交换先后手）','Rematch':'再战',
'You are watching. ':'你正在观战。','Opponent seems offline. ':'对手似乎已离线。','copy invite link':'复制邀请链接','link copied':'链接已复制','Draw':'和棋','Guest':'游客',' (you)':'（你）','you':'你','offline':'离线','Joining room ':'正在加入房间 ',' (test mode)':'（测试模式）',
'Play online with a friend':'和朋友在线对弈','Play a friend online: no sign-up. Create a room, send the link, play live.':'与朋友在线对弈：无需注册。创建房间，发送链接，实时对局。',' (test mode: same browser only)':'（测试模式：仅限同一浏览器）',
'Your name':'你的名字','Time per player':'每方用时','No clock':'不计时','3 min':'3 分钟','5 min':'5 分钟','10 min':'10 分钟','15 min':'15 分钟','You play':'你执','Board':'棋盘','Create room':'创建房间','Creating…':'正在创建…','Have a link or code?':'有链接或房间码？','paste link or 8-character code':'粘贴链接或 8 位房间码','Join':'加入','Paste a room link or the 8-character code.':'请粘贴房间链接或 8 位房间码。',
'Red (moves first)':'红方（先手）','White (moves first)':'白方（先手）','X (moves first)':'X（先手）','Red (first)':'红方（先手）','X (first)':'X（先手）',
'Language':'语言','Error (tap to hide): ':'错误（点击隐藏）：','Build':'版本',' · by White: ':' · 白方吃子：',' of ':' / ','Reviewing move ':'正在查看第 ',". Arrow keys ◀ ▶ step through the game.":'。用 ◀ ▶ 方向键浏览棋局。',' king is in check!':' 被将军！',' general is in check!':' 被将军！','. Check your connection and reload.':'。请检查网络后刷新。',' board':' 棋盘',
"Account":"账号",
"Sign in":"登录",
"Create account":"注册账号",
"Save game":"保存棋局",
"Save this game to your account":"把这盘棋保存到你的账号",
"Saved ✓":"已保存 ✓",
"Sign in to save this game.":"请先登录再保存这盘棋。",
"Saved games":"已保存的棋局",
"Nothing saved yet. Press \"Save game\" while you play.":"还没有保存的棋局。对局时点“保存棋局”即可。",
"Open":"打开",
"Really delete?":"确定删除？",
"Email":"邮箱",
"Password":"密码",
"Send reset link":"发送重置链接",
"Forgot password?":"忘记密码？",
"Continue with Google":"使用 Google 继续",
"An account is optional. Without one you can still play everything; with one you can save games and keep your name.":"账号是可选的。没有账号也能玩全部内容；有账号可以保存棋局并记住你的名字。",
"Choose a new password":"设置新密码",
"Save":"保存",
"Sign out":"退出登录",
"Yes, delete my account and saved games":"是，删除我的账号和已保存的棋局",
"Delete account":"删除账号",
"Close":"关闭",
"moves":"步",
"Wrong email or password.":"邮箱或密码错误。",
"This email is already registered. Try signing in.":"该邮箱已注册，请直接登录。",
"Please confirm your email first (check your inbox).":"请先确认邮箱（查看收件箱）。",
"Password must be at least 6 characters.":"密码至少需要 6 个字符。",
"Too many tries. Please wait a minute.":"尝试次数过多，请稍等一分钟。",
"This sign-in method is not enabled yet.":"此登录方式尚未启用。",
"Please sign in first.":"请先登录。",
"You have 50 saved games. Delete one first.":"你已有 50 个存档，请先删除一个。",
"This game is too large to save.":"这盘棋太大，无法保存。",
"Saving is not set up yet: run supabase/schema.sql again.":"保存功能尚未设置：请重新运行 supabase/schema.sql。",
"We sent you an email. Open the link in it to finish creating your account, then sign in.":"我们已给你发送了邮件。打开邮件中的链接完成注册，然后登录。",
"If this email has an account, we sent a link to reset the password.":"如果该邮箱已有账号，我们已发送重置密码的链接。",
};
const RULES_ZH=[
 [/^Komi ([\d.]+)$/,(m,a)=>`贴目 ${a}`],
 [/^(Black|White) wins by ([\d.]+)$/,(m,a,b)=>`${nz(a)}胜 ${b} 子`],
 [/^Score: Black ([\d.]+) · White ([\d.]+) \+ komi ([\d.]+)$/,(m,a,b,k)=>`数子：黑 ${a} · 白 ${b} + 贴目 ${k}`],
 [/^(Draw|You win|You lose) — (.+)$/,(m,a,b)=>`${ZH[a]||a} — ${rz(b)}`],
 [/^(.+) wins — (.+)$/,(m,a,b)=>`${nz(a)}获胜 — ${rz(b)}`],
 [/^(You|Engine|AI) \((.+)\) to move$/,(m,w,a)=>`${w==='You'?'你':'电脑'}（${nz(a)}）走`],
 [/^(.+) to move$/,(m,a)=>`${nz(a)}走`],[/^(.+) wins!$/,(m,a)=>`${nz(a)}获胜！`],
 [/^You \((.+)\)$/,(m,a)=>`你（${nz(a)}）`],[/^Engine \((.+)\)$/,(m,a)=>`电脑（${nz(a)}）`],[/^AI \((.+)\)$/,(m,a)=>`电脑（${nz(a)}）`],
 [/^Checkmate! (.+) wins$/,(m,a)=>`将死！${nz(a)}获胜`],[/^(.+) has no legal moves: (.+) wins$/,(m,a,b)=>`${nz(a)}无子可动：${nz(b)}获胜`],
 [/^You win! 🎉$/,()=>'你赢了！🎉'],[/^The AI wins$/,()=>'电脑获胜'],[/^(.+) — five in a row$/,(m,a)=>`${tr(a)} — 五子连珠`],
 [/^Engine: depth (\d+)(.*)$/,(m,d,r)=>`电脑：深度 ${d}${r.replace(', eval ','，评分 ').replace('mate in ','杀棋步数 ')}`],
 [/^Engine searched (\d+) moves deep in ([\d.]+)s$/,(m,d,s)=>`电脑搜索了 ${d} 步，用时 ${s} 秒`],[/^AI looked (\d+) moves ahead in ([\d.]+)s$/,(m,d,s)=>`电脑向前看了 ${d} 步，用时 ${s} 秒`],
 [/^Engine tried (\d+) possible deals of the hidden pieces in ([\d.]+)s$/,(m,d,s)=>`电脑在 ${s} 秒内尝试了 ${d} 种暗子分配`],
 [/^(The engine failed|The AI failed|Scan failed|AI re-read failed): (.*)$/,(m,a,b)=>({'The engine failed':'电脑出错','The AI failed':'电脑出错','Scan failed':'识别失败','AI re-read failed':'AI 重新识别失败'})[a]+'：'+b],
 [/^The engine could not be loaded \((.*)$/,(m,a)=>`无法加载引擎（${a}`],
 [/^(Red|Black) turned over (a|an) (.+)$/,(m,s,_a,p)=>`${nz(s)}翻出了${nz(p)}`],
 [/^Recognised (\d+) pieces on this device in ([\d.]+)s\.(.*)$/,(m,n,s,r)=>`已在本机识别 ${n} 个棋子，用时 ${s} 秒。${r?tr(r):''}`],
 [/^Could not read the board on this device \(([\d.]+)s\)\. Trying AI scan, up to ~30s…$/,(m,s)=>`本机无法识别棋盘（${s} 秒）。正在尝试 AI 识别，最长约 30 秒…`],
 [/^Saved (\d+) corrections?( on this device\..*)$/,(m,n)=>`已在本机保存 ${n} 条修正。用“忘记已保存的修正”可撤销。`],
 [/^(.*)(Easy|Medium|Hard|Expert|Master) \((.*)\)$/,(m,p,l,r)=>`${p}${nz(l)}（${r.replace('full strength','全力')}）`],
 [/^(.*) piece\(s\) could not be read\.$/,(m,n)=>`${n} 个棋子无法识别。`],
 [/^👁 (\d+) watching · $/,(m,n)=>`👁 ${n} 人观战 · `],
 [/^Captured by (Black|White|Red): (.*)$/,(m,s,r)=>`${nz(s)}已吃：${r}`],
 [/^Captured by Black: $/,()=>'黑方已吃：'],
];
const nz=s=>ZH[s]||s;
function rz(b){return ({'checkmate':'将死','resignation':'认输','time ran out':'超时','agreement':'同意和棋','five in a row':'五子连珠','board full':'棋盘已满','stalemate':'无子可动','rule':'按规则','repetition':'重复局面','insufficient material':'子力不足','the rules of the game':'按棋规'})[b]||b}
const DICT={vi:VI,zh:ZH},RULES={vi:RULES_VI,zh:RULES_ZH};
export function tr(s){
  if(lang==='en'||typeof s!=='string'||!s)return s;
  const D=DICT[lang];if(!D)return s;
  if(Object.prototype.hasOwnProperty.call(D,s))return D[s];
  for(const [re,fn] of RULES[lang]){const m=s.match(re);if(m)return fn(...m)}
  return s}
export const t=tr;
