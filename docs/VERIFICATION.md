# Báo cáo kiểm chứng ComNgon

**Cập nhật 28/11/2026:** [sửa đăng nhập, QR trên màn hình và kiểm chứng DRM](security/USABILITY_VERIFICATION.md), tổng 73 kiểm tra API và 10 luồng browser đạt. Các bảng baseline bên dưới giữ lịch sử; xem báo cáo mới cho trạng thái hiện tại.

**Cập nhật Advanced Security:** xem [báo cáo mở rộng](security/VERIFICATION.md). Schema hiện có 32 bảng; browser suite đã bổ sung Security Center, fingerprint và stored-XSS. Các mục bên dưới mô tả baseline ban đầu; JSON evidence được cập nhật bởi lần chạy mới nhất.

Ngày thực hiện: **27/11/2026 (Asia/Ho_Chi_Minh)**. Đây là kết quả chạy trên máy Windows hiện tại, không phải tuyên bố đã kiểm toán production.

## Môi trường đã chạy

Node.js 24.22.3, PostgreSQL 17.7, Prisma 6.19.3, FFmpeg 9.0.2, Shaka Packager 3.9.3. Hai ứng dụng Next.js, NestJS API và worker chạy thành process riêng. Storage riêng trên filesystem; queue job trong PostgreSQL. Chromium chạy headless với EME/ClearKey thực tế.

## Kết quả

| Kiểm tra                               | Kết quả                               | Bằng chứng / cách chạy lại                                                      |
| -------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| TypeScript backend, User, Admin        | PASS                                  | `node scripts/checks.mjs`                                                       |
| ESLint                                 | PASS                                  | Cùng lệnh trên                                                                  |
| Jest kiểm tra module crypto thực       | **3/3 PASS**                          | AES-GCM/tamper, HMAC/session/TTL, entitlement                                   |
| Production build backend + hai Next.js | PASS                                  | `node scripts/checks.mjs --build`                                               |
| Migration trên database mới            | PASS, **22 bảng**                     | [migration.json](evidence/migration.json); `node scripts/check-migration.mjs`   |
| API integration/security               | **40/40 PASS**                        | [integration.json](evidence/integration.json)                                   |
| Browser E2E                            | **5/5 PASS**                          | [playwright.json](evidence/playwright.json); khoảng 1 phút 20 giây              |
| Ciphertext không có key                | Decode bị từ chối                     | [drm-proof.json](evidence/drm-proof.json)                                       |
| Ciphertext sai key / đúng key          | Bị từ chối / decode thành công        | Cùng bằng chứng DRM                                                             |
| Dependency audit production            | **0 cảnh báo** tại thời điểm kiểm tra | [dependency-audit.json](evidence/dependency-audit.json); `npm audit --omit=dev` |
| Desktop/mobile                         | PASS ở 1512px và 390px                | Ảnh bên dưới; kiểm tra không tràn ngang                                         |

Dependency audit không thay thế penetration test; kết quả chỉ áp dụng lockfile và cơ sở dữ liệu advisories tại thời điểm chạy.

## Những hành vi quan trọng đã được chứng minh

- Đăng ký không thể tự chọn ADMIN; User không gọi được Admin API/upload. Mật khẩu Admin chưa đủ nếu chưa hoàn thành MFA.
- Không có entitlement thì không tạo được phiên phát. Duyệt một series cấp quyền cả tập 1 và tập 2; từng asset vẫn có KID riêng.
- Phiên của người khác, KID của video khác, danh sách trộn KID hợp lệ/sai đều bị từ chối.
- Cả manifest và segment cần cookie đúng chủ phiên, token hợp lệ và quyền hiện tại. Token hết hạn bị từ chối; hỗ trợ HTTP Range.
- Thu hồi/hết hạn chặn playback mới, license, media và heartbeat. Phiên không heartbeat hơn 90 giây không thể tiếp tục; giới hạn hai phiên đồng thời được kiểm tra.
- Origin lạ và CSRF token sai bị từ chối. Block tài khoản và logout làm mất hiệu lực session.
- Redeem đồng thời mã một lượt chỉ có một người thành công; dùng lại cùng user, mã hết hạn, sai recipient và mã vô hiệu hóa bị từ chối.
- Dashboard phân nhóm người dùng không đếm trùng entitlement; thứ tự xem nhiều sử dụng số phiên thật, có kiểm tra pagination.
- Không có endpoint public cho video gốc; Admin metadata không trả password hash/TOTP secret/raw key/encrypted key.

## Năm luồng trình duyệt

1. Đổi Việt/Anh tại đăng nhập User, catalog/khám phá và đăng nhập Admin.
2. Đăng ký → gửi yêu cầu → Admin duyệt bằng UI → Shaka phát video CENC thật (thời gian video tăng) → watermark → thu hồi → player báo mất quyền.
3. Catalog, đăng nhập và Admin ở desktop/mobile; kiểm tra menu, tìm kiếm, không tràn ngang; chụp ảnh.
4. Trang kích hoạt nhận mã từ URL fragment, cấp quyền qua UI và từ chối replay.
5. Admin tạo phim/tập → upload MP4 qua UI → worker transcode/mã hóa → Shaka preview → xác nhận → publish. Phim thử được xóa mềm sau test.

## Kiểm tra DRM

Clip mẫu tự tạo dài 12 giây; không sử dụng phim thương mại. Pipeline tạo 480p/720p, AAC và MPEG-DASH CENC. `--clear_lead 0` loại bỏ đoạn rõ đầu video. Worker chỉ đánh dấu READY sau kiểm tra MPD và decode âm tính/dương tính; bước VERIFIED vẫn cần Admin preview. Proof độc lập kiểm tra cả trường hợp khóa sai.

## Ảnh giao diện

- [User desktop](evidence/user-desktop.png), [User mobile](evidence/user-mobile.png).
- [Đăng nhập desktop](evidence/login-desktop.png), [đăng nhập mobile](evidence/login-mobile.png).
- [Admin desktop](evidence/admin-desktop.png), [Admin mobile](evidence/admin-mobile.png).
- [Player đang phát](evidence/player-desktop.png).

## Chưa kiểm chứng / giới hạn triển khai

- Docker Compose, Redis/BullMQ, MinIO và Nginx đã có cấu hình/adapter nhưng **chưa chạy** vì máy hiện tại không có Docker.
- Chưa chạy ZAP, pentest độc lập, benchmark tải cao, backup/restore production hoặc TLS trên domain thật.
- SMTP có adapter; chưa gửi mail tới nhà cung cấp bên ngoài. Local reset dùng file riêng `.runtime/mail`.
- Camera QR vật lý, Firefox, Safari, thiết bị iOS/Android chưa được chạy thử. Luồng nhập mã và QR token đã kiểm thử.
- UI demo tải tối đa 100 phim; các danh sách Admin giới hạn 200 bản ghi, logs 100–200. Cần server pagination toàn bộ Admin và streaming upload/storage khi mở rộng.
- Nội dung phim giữ ngôn ngữ nguồn; một số thông báo validation trả từ API vẫn là tiếng Việt khi UI chọn English.
- ClearKey không bảo vệ tuyệt đối trước trích xuất key/ghi màn hình. Watermark overlay chỉ hỗ trợ đối chiếu. Xem [SECURITY.md](../SECURITY.md).

## Chạy lại

Giữ `node scripts/dev.mjs` chạy và chuẩn bị demo theo README, sau đó:

```powershell
node scripts/checks.mjs --build
node node_modules/tsx/dist/cli.mjs tests/integration.ts
node node_modules/playwright/cli.js test
node node_modules/tsx/dist/cli.mjs scripts/drm-proof.ts
```

Test ghi tài khoản `@example.test`, request, phiên và audit thật vào database. Không chạy integration trên dữ liệu production. Token/credential dùng trong test chỉ lưu dưới `.runtime`, bị Git ignore. Báo cáo HTML/trace tại `playwright-report` và `test-results` cũng bị ignore.
