# Navigation Mobile

Root flow:

```text
Bootstrap -> Auth stack (chưa đăng nhập)
          -> Main/RoleBasedNavigator (đã xác thực)
```

Role chính:

| Role | Primary destinations |
|---|---|
| USER | Home, Questions, AI, Notifications, Profile |
| SUBJECT_ADMIN | Home, Review, Questions, Notifications, Profile |
| SYSTEM_ADMIN | Home, Approvals, Users, Notifications, Profile |

Tab "Thêm" liệt kê công cụ theo role:

| Role | Công cụ |
|---|---|
| USER | Bài được giao, AI, tài liệu |
| SUBJECT_ADMIN | Đề thi & ma trận, ngân hàng câu hỏi, môn học, độ phủ kiến thức, Telegram |
| SYSTEM_ADMIN | Duyệt đăng ký, người dùng, khoa, yêu cầu liên hệ, tác vụ AI, tài liệu Kute, email, Telegram |

Secondary routes gồm question detail/editor, review detail, AI job/chat, exam generate/matrix editor/detail/version, subject structure, coverage và admin detail. Mọi màn hình phụ có nút quay lại. Role guard chỉ là UX; backend vẫn quyết định 401/403 và faculty scope.
