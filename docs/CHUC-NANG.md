# Chức năng Mobile

| Nhóm | Source hiện tại | Trạng thái |
|---|---|---|
| Authentication | Đăng nhập, đăng ký chờ duyệt, quên mật khẩu/OTP/đặt lại | ĐÃ CÓ |
| Navigation | Ba role, protected route, nút quay lại trên mọi màn hình phụ | ĐÃ CÓ |
| Profile | Xem/sửa hồ sơ, đổi mật khẩu, giao diện sáng/tối | ĐÃ CÓ |
| Question | Danh sách, chi tiết (lịch sử duyệt), tạo/sửa, gửi duyệt, lưu trữ/khôi phục, ảnh JPEG/PNG/WebP | ĐÃ CÓ |
| Review | Hàng chờ duyệt, duyệt/từ chối/yêu cầu sửa (SUBJECT_ADMIN) | ĐÃ CÓ |
| Ngân hàng câu hỏi | SUBJECT_ADMIN xem toàn bộ câu hỏi của khoa (`/question-bank`) | ĐÃ CÓ |
| Môn học | CRUD môn học, chương, chủ đề (`/subjects`, `/knowledge/[subjectId]`) | ĐÃ CÓ |
| Độ phủ kiến thức | Tỷ lệ phủ theo môn/chương/chủ đề và đơn vị kiến thức còn thiếu (`/coverage`) | ĐÃ CÓ |
| Exam | Tạo/sửa ma trận, kiểm tra năng lực ngân hàng, sinh đề, thêm mã đề, xem từng mã đề, xuất PDF đề/đáp án hoặc ZIP tất cả | ĐÃ CÓ |
| AI | Tài liệu, job, kết quả, chatbot | ĐÃ CÓ; provider live NOT TESTED |
| Notification | Danh sách, chưa đọc, đọc/đọc tất cả, WebSocket; push token adapter | In-app/realtime ĐÃ CÓ; OS push PARTIAL/NOT TESTED |
| Telegram | Liên kết, kiểm tra, hủy liên kết, tùy chọn thông báo; cấu hình bot (SYSTEM_ADMIN) | ĐÃ CÓ cho SYSTEM_ADMIN và SUBJECT_ADMIN |
| Quản trị hệ thống | Duyệt đăng ký, người dùng (vai trò, khoa, khóa/mở, xóa), khoa và admin môn, yêu cầu liên hệ, tác vụ AI (hủy/thử lại), tài liệu Kute, cấu hình email | ĐÃ CÓ (subset mobile) |
| Chỉ trên Web | Import người dùng từ Excel, cấu hình Cloudinary/Vercel, debug truy xuất Kute | Web-first, không đưa lên mobile |
| Online testing | Làm bài, đếm giờ, chấm điểm, chống gian lận | NOT IMPLEMENTED (ngoài phạm vi) |

Ghi chú:

- Nội dung câu hỏi lưu dạng HTML (trình soạn thảo Web). Mobile hiển thị dạng văn bản; khi sửa trên mobile, định dạng phong phú (đậm, nghiêng, bảng) được chuyển thành văn bản thường.
- Xuất PDF dùng `expo-file-system` + `expo-sharing`; cần build native mới (EAS) sau khi thêm hai thư viện này.
