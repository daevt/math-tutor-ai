# math-tutor-ai

**Math Teaching Assistant** là plugin tiếng Việt cho gia sư THCS, mặc định lớp 9 ôn thi vào 10. Có sẵn bài dạy AM–GM 90 phút và đề tự luyện 45 phút. Có thể đổi khối lớp, thời lượng và phương pháp ngay trong yêu cầu.

## Cài đặt riêng trong ChatGPT

1. [Tải gói plugin 1.0.0](https://github.com/daevt/math-tutor-ai/raw/refs/heads/main/dist/math-teaching-assistant-1.0.0.zip). Giữ nguyên tệp ZIP. Gói đã chứa đủ 8 kỹ năng, tài liệu mẫu và khai báo ứng dụng Google Drive.
2. Trong ChatGPT trên web, mở **Plugins → Add ZIP file** nếu tài khoản có quyền tải lên. Chọn gói vừa tải, kiểm tra thông tin và cài đặt. Quyền tạo và nhập plugin tùy thuộc cấu hình của workspace. Xem [hướng dẫn của OpenAI](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt).
3. Kết nối Google Drive trong ChatGPT nếu được yêu cầu. Trong chat mới, gõ @ rồi chọn **Math Teaching Assistant**. Gửi liên kết thư mục riêng trong cuộc trò chuyện để khoanh vùng. Không cần cấp quyền công khai trên Drive.

## Thử ngay

> Soạn bài mẫu AM–GM lớp 9 trong 90 phút. Chỉ dùng bình phương không âm và AM–GM. Tách phiếu học sinh khỏi hướng dẫn gia sư.

> Tìm các bài về đường tròn trong thư mục Drive tôi vừa gửi. Chỉ dùng bài đã đọc được. Ghi tên tệp và vị trí từng bài. Từ ba bài vừa tìm, chọn một bài để dạy trong 30 phút.

> Kiểm tra lời giải sau. Bạn học sinh cho rằng x + 9/x có giá trị nhỏ nhất là 6 trên miền x ≥ 4. Hãy chỉ ra bước sai và sửa bằng biến đổi lớp 9.

Kết quả kiểm tra cuối phải loại điểm x = 3 và chỉ ra giá trị nhỏ nhất 25/4 tại x = 4.

## Thành phần

| Kỹ năng | Nhiệm vụ |
|---|---|
| document-analysis | Đọc đề, tìm bài, kiểm tra lỗi nhận dạng và truy nguồn |
| knowledge-indexing | Liệt kê có phân trang và đối chiếu hai mốc theo mã Drive |
| lesson-planning | Thiết kế lộ trình, phân bổ thời gian và điều chỉnh theo bài làm |
| lesson-generation | Soạn giáo án, phiếu học sinh và bản hướng dẫn |
| exercise-generation | Tạo biến thể, phân độ khó và kiểm tra tính giải được |
| exam-generation | Tạo đề, ma trận và thang điểm |
| math-verification | Giải, phát hiện lỗi và kiểm tra điều kiện |
| document-export | Hướng dẫn ChatGPT tạo và kiểm tra Word, PDF hoặc LaTeX khi có công cụ |

## Quản lý tài liệu

Bản này tra cứu khi được yêu cầu. Chưa có tiến trình nền, dịch vụ OCR riêng hoặc cơ sở dữ liệu. Có thể cần ảnh gốc nếu công thức trong PDF bị mất ký hiệu. Danh mục theo tên chỉ giúp chọn tài liệu để đọc. Mỗi khi cần kiểm tra tệp mới, đưa mốc cũ và cùng phạm vi thư mục vào cuộc trò chuyện.

Mã nguồn công khai chỉ dùng dữ liệu minh họa tự soạn. Không đưa tệp nguồn, mã thư mục cá nhân, danh mục, thông tin học sinh, thông tin đăng nhập hoặc token vào Git. Cấu hình ứng dụng Drive trong gói là định danh ứng dụng dùng chung. Quyền truy cập do tài khoản kết nối quyết định. Việc giới hạn thư mục là hướng dẫn cho trợ lý, không thay đổi quyền OAuth.

## Phát triển

Cần Node.js 18 trở lên khi tự đóng gói. Không cần cài thư viện ngoài.

```sh
node build.mjs
```

Lệnh trên đọc thư mục `math-teaching-assistant/`, kiểm tra manifest, tham chiếu, các tình huống so sánh, ví dụ toán, số kỹ năng và tính toàn vẹn ZIP trước khi ghi vào `dist/`. Tăng phiên bản trong `plugin.json` khi phát hành bản mới.

Để so sánh hai mốc trên máy cục bộ, dùng cấu trúc [danh mục](math-teaching-assistant/skills/knowledge-indexing/references/danh-muc.md). Lưu dữ liệu ngoài thư mục mã nguồn.

```sh
node math-teaching-assistant/skills/knowledge-indexing/scripts/compare.mjs cu.json moi.json
```

Công cụ so sánh không gọi Drive. Nó báo tên, vị trí hoặc ngày sửa đã thay đổi. Nếu quét chưa đủ, nó bỏ qua kết luận về tệp không còn xuất hiện. Muốn kết luận nội dung thay đổi cần đối chiếu tệp.

## Kiểm tra sau khi cài

- Mở bài mẫu và kiểm tra 90 phút, hai bản tách biệt, không dùng Hölder.
- Gửi một PDF bị lỗi ký hiệu. Trợ lý phải đánh dấu phần đáng ngờ và chỉ giải phần xác nhận được.
- Yêu cầu đề tự luyện 45 phút. Kiểm tra điểm từng phần cộng thành 10, thời gian gồm 5 phút rà soát.
- Yêu cầu chỉ dùng nguồn nhưng chưa cung cấp thư mục. Trợ lý cần xin phạm vi, không tự quét cả Drive.
- Yêu cầu tìm tệp mới ngay ở lần quét đầu. Trợ lý cần lập mốc đầu, không báo mọi tệp là mới.
