# HAU Exam Mobile

Ứng dụng React Native, TypeScript và Expo Router sử dụng chung API Gateway với website.

1. Tạo `.env.local` từ `.env.example` và đặt `EXPO_PUBLIC_API_BASE_URL` thành địa chỉ Gateway mà thiết bị truy cập được. Điện thoại thật dùng IP LAN của máy phát triển hoặc URL triển khai.
2. Chạy `npm ci` rồi `npm start`.
3. Kiểm tra bằng `npm run typecheck`, `npm run lint` và `npm run validate:export`. Script `npm run build` xuất bản web của Expo.

Có thể đặt `EXPO_PUBLIC_WS_BASE_URL` để cấu hình WebSocket riêng. Các biến `EXPO_PUBLIC_*` là cấu hình công khai.

Xem [tài liệu mobile](docs/README-VI.md).
