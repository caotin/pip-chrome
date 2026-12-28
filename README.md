# Picture-in-Picture cho mọi video

Extension Chrome bật Picture-in-Picture cho video trên YouTube, Facebook, TikTok, Vimeo và mọi trang có video (kể cả video nhúng trong iframe), thay cho "Picture-in-Picture Extension (by Google)".

## Cài đặt
1. Mở `chrome://extensions`, bật **Developer mode** (góc trên bên phải).
2. Bấm **Load unpacked** và chọn thư mục này (`pip-chrome`).
3. Gỡ hoặc tắt extension PiP của Google: hai extension cùng dùng Alt+P, và Chrome sẽ giữ phím tắt cho extension của Google.
   Nếu muốn giữ cả hai, đổi phím tắt ở `chrome://extensions/shortcuts`.
4. Tải lại (F5) các tab đang mở.

Khi cập nhật từ bản chỉ hỗ trợ Facebook: bấm nút tải lại của extension ở `chrome://extensions`. Nếu Chrome hỏi, đồng ý quyền truy cập mọi trang web.

## Cách dùng
- **Bấm icon** hoặc **Alt+P**: bật/tắt PiP cho video đang phát, hoặc video hiện trên màn hình nhiều nhất nếu chưa video nào phát.
- **Nút PiP trên video**: rê chuột lên video, bấm nút ở góc trên bên phải để đưa đúng video đó vào PiP. Bấm lại để thoát. Trên YouTube nút nằm thấp hơn một chút để không che nút của YouTube, và không hiện trên video xem trước ở danh sách.
- **Tự bật khi chuyển tab**: chuột phải lên icon → "Tự bật PiP khi chuyển tab" (mặc định bật, icon hiện ★). Chrome chỉ tự bật khi video đang phát có tiếng và bạn thường xem trang đó, hoặc đã cho phép "Tự động chuyển sang chế độ hình trong hình" trong cài đặt trang.
- **Reels / Stories / Shorts / TikTok**: khi đang PiP mà lướt sang video kế tiếp, PiP tự chuyển theo. Ở feed và Watch thì PiP giữ nguyên video bạn đang xem.

## Phát triển
`node --test tests/*.test.js`
