# GamePort Studio v2.1

Intro « Tối nay chơi gì? » dài 3 giây. Khung điện thoại phát cảnh từ clip đã chọn rồi chuyển sang video chính. Tên và thể loại lấy từ danh mục. Màu nhấn do intro() trong studio.mjs chọn. Thiếu video thì dùng thẻ thông tin.
Mỗi ID mới trong nhóm games hoặc online của index.html tạo một video dọc 30 giây. GitHub Actions so sánh với bản trước khi push lên main. Workflow thêm bằng Issue gọi lại đúng commit vừa ghi. Chỉnh sửa, sắp xếp lại hoặc thêm ứng dụng không tạo video.

Mở Actions → GamePort Studio v2.1 → Run workflow và điền ID sau dấu # để dựng lại. Một commit thay đổi công cụ với thông điệp studio-preview/ID cũng có thể dựng thử khi không có game mới.

Artifacts riêng cho từng game gồm MP4 H.264 1080×1920, 60 fps, AAC và JSON nguồn, lời đọc, thời gian. Lưu 30 ngày. Không tự đăng lên mạng xã hội. Kiểm tra quyền sử dụng, phát âm tên riêng, vùng cắt dọc và phiên bản game trước khi xuất bản.

- Ưu tiên tools/video/clips/ID.mp4 (ít nhất 9,5 giây, có chuyển động). Dùng 8,8 giây đầu. Các đoạn còn lại dùng thông tin danh mục.
- Với Steam, yêu cầu duy nhất một game trùng tên, ưu tiên phim có nhãn gameplay, sau đó trailer được ghi rõ nguồn. Thử ba vị trí, mỗi đoạn 8,8 giây. Khi không đủ nguồn, hiển thị thẻ thông tin cho thời gian còn lại. Không suy diễn hiệu năng trên iPhone.
- Riêng red-dead-redemption-2 dùng 10 đoạn trailer Steam 256768270, nhãn trailer và kịch bản riêng. Chỉnh studio.mjs, cut.mjs và speech.py nếu bổ sung kịch bản thủ công.
- HyperFrames dùng template.html và GSAP. panels.mjs lấy mẫu các lớp chữ trong Chromium bằng Puppeteer. FFmpeg ghép video nền 60 fps, nguồn thấp hơn được lặp khung hình. Nhạc tổng hợp tại chỗ, tắt âm thanh nguồn.
- Piper vi_VN-vais1000-medium, dữ liệu [VAIS 1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [model card](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD). Giọng đọc tổng hợp, đã phối với nhạc.

Chạy trên Ubuntu 24.04, Node 24, Python 3.12, python3-venv và FFmpeg, từ tools/video trong môi trường dựng cô lập.

```bash
npm ci --ignore-scripts
node --test test.mjs
export RUNNER_TEMP=$(mktemp -d)
export GITHUB_ENV="$RUNNER_TEMP/env"
bash voice.sh
export VOICE_MODEL="$RUNNER_TEMP/voice.onnx"
export MUSIC_PYTHON="$RUNNER_TEMP/gp-voice/bin/python"
GAME_ID=red-dead-redemption-2 node render.mjs
```
