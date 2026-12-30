# GamePort Video

Khi có game mới trên main, mở [Actions](https://github.com/fastlick/gameport/actions) và chọn lần chạy GamePort Video hoặc Add game from issue tương ứng. Tải từng MP4 trong Artifacts (GitHub đóng gói ZIP, cần đăng nhập, lưu tối đa 30 ngày). Không tự đăng lên website hoặc mạng xã hội.

- Push trực tiếp dùng nội dung index.html trước và sau cả lần push. Biểu mẫu Issues gọi chung workflow với SHA vừa ghi và so với commit cha. Chỉ tính ID mới trong games hoặc online. Đổi ID hoặc xóa rồi thêm lại ở lần push khác được tính là thêm mới. Giữ nguyên ID khi sửa tên và cập nhật link. Không dùng games.json.
- Để dựng lại, vào [GamePort Video](https://github.com/fastlick/gameport/actions/workflows/gameport-video.yml) → Run workflow, chọn main và nhập phần sau dấu # trên trang chi tiết, ví dụ `lego-2k-drive`. Không nhập cả URL. Nếu chỉ sửa chữ, workflow có thể hiện dấu tích xanh mà không có MP4.
- Video 16 giây dùng logo, đồ họa tay cầm, mô tả tiếng Việt, thông tin hiện có và QR mở trang game. Không tải file game, ảnh từ link ngoài hoặc gameplay. Kiểm tra nội dung và quyền sử dụng trước khi đăng. Thiếu trường thì ẩn, mô tả dài được rút gọn. Không suy ra FPS hoặc tương thích.
- Mỗi ID chạy độc lập. Nếu nguồn HTML đổi cấu trúc hoặc ID trùng/sai, xem lỗi ở detect. Sửa nguồn rồi chạy thủ công theo ID nếu cần. Chỉ dùng chữ Latin, chữ số, gạch nối hoặc gạch dưới cho ID, bắt đầu bằng chữ hoặc số.

## Kiểm tra cục bộ trên Linux x64

Cần Node 24, FFmpeg, Python 3 với numpy và scipy. Chạy từ tools/video.

```sh
npm ci --ignore-scripts
node --test test.mjs
GAME_ID=lego-2k-drive node render.mjs
```

Đầu ra ở out/. Xem template.html để đổi đồ họa, music.py để đổi nhạc và catalog.mjs để đổi cách đọc dữ liệu. Phiên bản HyperFrames, Chromium và phông chữ nằm trong package-lock.json.
