# Hai cấp của danh mục

Mỗi lần quét có một mốc độc lập. Dùng cấu trúc JSON sau (giá trị bên dưới là ví dụ hư cấu).

```json
{
  "roots": ["demo"],
  "asOf": "2026-01-01T09:00:00+07:00",
  "complete": true,
  "files": [
    {"id":"mau-01","name":"Can thuc.pdf","parent":"demo","modified":"2025-12-30T08:30:00Z","status":"chưa đọc"}
  ]
}
```

complete chỉ mô tả việc liệt kê. Đặt false khi còn trang, thư mục, lỗi hoặc giới hạn quyền chưa xử lý. Mỗi tệp xuất hiện một lần theo id. Có thể thêm url, mime, đường dẫn, trạng thái đọc và ghi chú. Ghi modified là null khi chưa biết.

Sổ bài tách riêng theo mã tệp, phiên bản hoặc ngày sửa, vị trí, lớp nguồn, lớp sử dụng, chủ đề, kỹ thuật, độ khó, điều kiện, kết luận và trạng thái đối chiếu. Đánh giá độ khó bằng số bước suy luận mới. Mức nền dùng trực tiếp một kiến thức, mức vận dụng cần ghép hoặc biến đổi, mức nâng cao cần phát hiện ý phụ. Chỉ gộp bài khi các điều kiện, miền giá trị và đích giống nhau. Giữ tất cả tham chiếu, liên kết bản đổi số với bài gốc.

Khi có Node.js, gọi `node scripts/compare.mjs cu.json moi.json` từ thư mục kỹ năng. Chương trình đọc hai tệp tại chỗ và in thay đổi. Đầu vào là danh mục người dùng cung cấp. Không có truy cập mạng hay ghi tệp.
