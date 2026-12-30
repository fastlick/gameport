# GamePort Video

Khi có game mới trên main, mở [Actions](https://github.com/fastlick/gameport/actions) và chọn lần chạy GamePort Video hoặc Add game from issue tương ứng. Tải từng MP4 trong Artifacts (GitHub đóng gói ZIP, cần đăng nhập, lưu tối đa 30 ngày). Không tự đăng lên website hoặc mạng xã hội.

- Push trực tiếp dùng nội dung index.html trước và sau cả lần push. Biểu mẫu Issues gọi chung workflow với SHA vừa ghi và so với commit cha. Chỉ tính ID mới trong games hoặc online. Đổi ID hoặc xóa rồi thêm lại ở lần push khác được tính là thêm mới. Giữ nguyên ID khi sửa tên và cập nhật link. Không dùng games.json.
- Để dựng lại, vào [GamePort Video](https://github.com/fastlick/gameport/actions/workflows/gameport-video.yml) → Run workflow, chọn main và nhập phần sau dấu # trên trang chi tiết, ví dụ `lego-2k-drive`. Không nhập cả URL. Nếu chỉ sửa chữ, workflow có thể hiện dấu tích xanh mà không có MP4.
- Video 16 giây dùng logo, đồ họa tay cầm, mô tả tiếng Việt, thông tin hiện có và QR mở trang game. Có thể chèn gameplay từ clip của bạn hoặc video giới thiệu trên Steam. Không tải tệp cài đặt game. Kiểm tra nội dung và quyền sử dụng trước khi đăng. Thiếu trường thì ẩn, mô tả dài được rút gọn. Không suy ra FPS hoặc tương thích.
- Mỗi ID chạy độc lập. Nếu nguồn HTML đổi cấu trúc hoặc ID trùng/sai, xem lỗi ở detect. Sửa nguồn rồi chạy thủ công theo ID nếu cần. Chỉ dùng chữ Latin, chữ số, gạch nối hoặc gạch dưới cho ID, bắt đầu bằng chữ hoặc số.

## Cách chọn gameplay

1. Nếu có `tools/video/clips/<id>.mp4`, dùng 9,5 giây đầu của clip đó. Nên dùng bản quay ngang đã cắt sẵn, dài ít nhất 10 giây. Kho mã công khai, chỉ đưa vào clip bạn được phép chia sẻ. Có thể thêm cùng commit với game mới hoặc chạy lại theo ID nếu cập nhật clip cho game cũ. Clip tự cung cấp bị lỗi sẽ chuyển sang bản chữ.
2. Nếu chưa có clip, tìm trên Steam Store theo tên tiếng Anh của game. Chỉ nhận một kết quả khớp chính xác sau khi chuẩn hóa dấu câu, ký hiệu thương hiệu và hậu tố nền tảng trong ngoặc. Kiểm tra lại tên, loại và mã ứng dụng. Không tự thay thế bằng bản khác, DLC hay phần tiếp theo.
3. Tìm video có chữ Gameplay trong tên, ưu tiên walkthrough hoặc demo. Bỏ qua video quảng bá chung và phim giới thiệu điện ảnh. Chỉ lấy các đoạn HLS công khai của chính ứng dụng trên CDN Steam, ưu tiên 720p. Nếu đoạn ở khoảng 59% không đạt thì thử khoảng 28%. Không dùng âm thanh nguồn.
4. Kiểm tra độ dài, độ sáng và chuyển động. Từ giây 3 đến 12,5, FFmpeg ghép khung hình 1024 × 576 giữ nguyên tỉ lệ vào bố cục HyperFrames. Tên nguồn xuất hiện ngay trên khung. Không có nguồn phù hợp, lỗi mạng, lỗi giải mã hoặc hai đoạn không đạt thì xuất bản đồ họa cũ.
5. Artifact gồm MP4 và JSON. Xem `kind` (steam, local, fallback), `source`, `movie`, `offset` tính bằng giây hoặc `reason` nếu dùng bản chữ. Xem lại đoạn trích và quyền sử dụng trước khi đăng. Nhãn của nhà phát hành và chuyển động không đảm bảo không có đoạn cắt cảnh. Clip Steam không chứng minh khả năng chạy trên iPhone.

## Kiểm tra cục bộ trên Linux x64

Cần Node 24, curl, FFmpeg, Python 3 với numpy và scipy. Chạy từ tools/video.

```sh
npm ci --ignore-scripts
node --test test.mjs
GAME_ID=stray node render.mjs
```

Đầu ra ở out/. Xem template.html để đổi đồ họa, music.py để đổi nhạc và catalog.mjs để đổi cách đọc dữ liệu. Phiên bản HyperFrames, Chromium và phông chữ nằm trong package-lock.json.
