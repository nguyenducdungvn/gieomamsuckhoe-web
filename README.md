# gieomamsuckhoe.com – Gieo Mầm Sức Khỏe

Nhà thứ nhất trong ba nhà **Hiểu → Làm → Chơi**: hiểu sức khoẻ từ cấp độ tế bào.
(Làm: Bếp Cô Kỹ – bepcoky.com · Chơi: HLV · Hiểu Luật, Vào Sân – hlvsuckhoe.com)

Trang tĩnh, không cần build. Trang chủ là một **căn phòng**: bấm đồ vật thì góc đó toả ra.

| Đồ vật | Góc | Địa chỉ |
|---|---|---|
| Chậu Thân / Tâm / Trí | Thân khoẻ, Tâm an, Trí sáng | `#than`, `#tam`, `#tri` |
| Kính hiển vi | Bài học tế bào (đổi mỗi ngày) | `#te-bao` |
| Tủ sơ cứu | An toàn trong nhà | `#an-toan` |
| Ảnh gia đình | Gia đình nhiều thế hệ | `#gia-dinh` |
| Sổ tay | Chỉ mục BS. Trần Văn Phúc | `#so-tay` |
| Tivi | Kênh YouTube @gieomamsuckhoe – **tạm ẩn** (05/12/2026), bật lại: `window.AN_KENH_YOUTUBE=false` trong index.html | `#kenh` |
| Bảng ghim Mầm Hiểu (giữa sàn) | Mở ứng dụng Mầm Hiểu; bài ghim ngay dưới phòng | `mam-hieu/`, `#ghim-mam-hieu` |
| Tờ lịch / Ly cà phê | Ngày, âm lịch, nghỉ lễ, thời tiết / Mời cà phê | `#lich`, `#cafe` |

## Thư mục
- `index.html` – trang chủ căn phòng.
- `mam-hieu/` – ứng dụng **Mầm Hiểu** (gieomamsuckhoe.com/mam-hieu/): trang tĩnh, không cần build. Dữ liệu ở `data/` và `lib/`; đây là **bản rút gọn** (không có Thư viện, bản chép lời, phần chạy tư vấn ở Hồ sơ); tính năng AI qua claude.ai chỉ chạy khi mở trong claude.ai, trên trang này người dùng dùng key riêng.
- `khan-gia/` – **Khán giả hỏi – Bác sĩ đáp**: câu hỏi thường gặp (gom từ bình luận YouTube, đã ẩn danh) kèm đoạn bác sĩ trả lời đúng phút, danh mục đoạn bác sĩ trả lời khán giả, bảng *Tác động thực tế* (mức tin cậy A/B/C theo số người kể). Dữ liệu `khan-gia/data/*.json` sinh từ `D:\Bs Phuc\1a. Clip comments\_cong-khai` (script `thu_vien.py`, `tac_dong.py`, `hoi_dap.py`); chỉ chép bản `_cong-khai`, không chép dữ liệu nội bộ.
- `bai-viet/` – 10 bài (9 bài chuyển từ hlvsuckhoe.com (giữ nguyên tên tệp nên lượt xem, lượt thích cũ được cộng dồn; thêm bài ghim Mầm Hiểu).
- `nha-chung/` – **bộ khung dùng chung** cho ba nhà: dải ba nhà, tờ lịch (âm lịch, nghỉ lễ gần nhất, thời tiết nơi người xem), bộ đếm, thả tim + chia sẻ, mời cà phê VietQR + PayPal, phòng toả ra, nút lên đầu trang. Sửa ở đây, chép sang hai nhà kia.
- `js/daily.js` – kho nội dung đổi mỗi ngày (tế bào, động tác, thiền, gia đình, câu đố, sách, sao băng).
- `js/guide.js`, `js/guides/`, `js/vendor/three` – khung bài tương tác.
- `js/config.js` – địa chỉ bộ đếm cho thanh Lượt xem · Thích · Chia sẻ của bài viết.

## Số liệu giới thiệu tự cập nhật
Các con số trên trang chủ, bài ghim Mầm Hiểu và mô tả trang Mầm Hiểu (số phát sóng, trích đoạn, chuyên mục, mô phỏng, phương trình…) **không ghi tay**. Sau mỗi lần thay dữ liệu `mam-hieu/` (số mới, mô phỏng mới) chạy:

```
python3 tools/cap_nhat_so_lieu.py            # sửa các trang + ghi data/so-lieu.json
python3 tools/cap_nhat_so_lieu.py --kiem-tra  # chỉ báo trang nào còn lệch
```

Script đếm từ `mam-hieu/data/videos.json`, `clips.json`, `matrix.json`, `sims.js`, `app.js`, rồi thay chữ trong mọi phần tử có `data-so="khoa"` và dựng lại `content` của thẻ có `data-so-mau="mẫu {so}…"`. Thêm con số mới vào trang nào thì gắn `data-so` cho nó. Trong Mầm Hiểu, phần Hướng dẫn tự đếm khi chạy.

## Chỉ mục Google và Facebook
- `robots.txt` cho phép mọi trang và trỏ tới `sitemap.xml`.
- Mọi trang có `description`, `canonical`, thẻ Open Graph (ảnh 1200×630 trong `img/og/`) và thẻ Twitter, để chia sẻ lên Facebook, Zalo, Messenger hiện ảnh và tiêu đề.
- Dữ liệu cấu trúc JSON-LD: trang chủ `WebSite`, Mầm Hiểu `WebApplication`, Khán giả `CollectionPage`, mỗi bài `Article`.
- Thêm bài mới vào `bai-viet/` (có sẵn thẻ og và dòng chú thích ngày `(dd/mm/yyyy)` ở đầu tệp) rồi chạy:

```
python3 tools/seo.py             # ghi JSON-LD + dựng lại sitemap.xml
python3 tools/seo.py --kiem-tra  # báo trang nào thiếu thẻ, thiếu JSON-LD, chưa có trong sitemap
```

Sau khi gộp: Google Search Console (thuộc tính `gieomamsuckhoe.com`, xác minh qua Cloudflare DNS) → Sơ đồ trang web → gửi `sitemap.xml`; Facebook Sharing Debugger → dán địa chỉ → *Scrape Again*.

## Bộ đếm
Dùng chung Worker `hlv-dem` (Cloudflare). Tên trang trong bộ đếm: `gieomam`. Worker phải có `gieomam` trong danh sách `SITES` và cho phép tên miền `gieomamsuckhoe.com` (bản sửa sẵn ở kho hlvsuckhoe-web, `counter/worker.js`).

## Lên mạng
1. Settings → Pages → Deploy from a branch → `main` / `(root)`.
2. DNS Cloudflare đã trỏ về GitHub (01/12/2026), tệp `CNAME` = gieomamsuckhoe.com.
3. Cloudflare Web Analytics: thêm trang gieomamsuckhoe.com, dán mã vào chỗ ghi chú `CLOUDFLARE WEB ANALYTICS`.

## Bản dự phòng
Kho `nguyenducdungvn.github.io` tự chép trang này vào thư mục `/gieomam/` mỗi 6 tiếng.

## Phiên bản
- **1.4.0** (05/12/2026): chỉ mục Google/Facebook: ảnh chia sẻ cho trang chủ, Mầm Hiểu, Khán giả; JSON-LD cho mọi trang; `tools/seo.py` dựng sitemap và kiểm tra thẻ.
- **1.3.0** (05/12/2026): số liệu giới thiệu tự lấy từ dữ liệu (`tools/cap_nhat_so_lieu.py`), cập nhật đến số 143; Mầm Hiểu thêm 6 mô phỏng (thalassemia, sỏi canxi oxalat, bốn men gan, bốn khâu B12, magie nguyên tố, đồng hồ khung ăn), tổng 38.
- **1.2.0** (05/12/2026): trang `khan-gia/` (Khán giả hỏi – Bác sĩ đáp, Tác động thực tế), liên kết từ trang chủ và Mầm Hiểu.
- **1.1.0** (05/12/2026): bảng ghim Mầm Hiểu trong căn phòng, bài ghim giới thiệu `bai-viet/mam-hieu-vien-thuoc-hieu-biet.html`.
- **1.0.0** (01/12/2026): trang chủ căn phòng 9 đồ vật; 9 bài viết chuyển từ hlvsuckhoe.com; bộ khung chung 1.1.

© 2026 Nguyễn Đức Dũng. Bảo lưu mọi quyền.
