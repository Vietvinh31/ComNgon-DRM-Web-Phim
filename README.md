# ComNgon — Secure Video Streaming

**Chạy nhanh:** nhấp đúp `START_COMNGON.cmd`. Xem [BẮT ĐẦU TẠI ĐÂY](START_HERE.md) và [bản đồ tài liệu](docs/INDEX.md).

Đồ án An toàn thông tin: nền tảng phim có **User Portal**, **Admin Studio**, backend/database thật và **DRM ClearKey + MPEG-DASH**. Giao diện tiếng Việt, dark cinematic, màu cam theo mockup.

> Tài liệu ban đầu được giữ nguyên ở [docs/ORIGINAL_README.md](docs/ORIGINAL_README.md). Yêu cầu chi tiết: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## Chạy ngay trên máy hiện tại

Trong `D:\Đồ_Án_ANĐPT`:

```powershell
.\.tools\node\node.exe scripts/dev.mjs
```

| Cổng    | Địa chỉ                        |
| ------- | ------------------------------ |
| User    | http://localhost:3000          |
| Admin   | http://localhost:3001          |
| Swagger | http://localhost:4000/api/docs |

Tài khoản trên máy được ghi trong **`.runtime/DEMO_ACCESS.md`** (không commit). Máy demo hiện tại dùng `user1 / 123456` và `admin / 123456` theo yêu cầu; cài mới vẫn sinh mật khẩu ngẫu nhiên. QR MFA Admin hiện ngay trên trang sau bước mật khẩu khi thiết lập lần đầu. Quét bằng Google/Microsoft Authenticator và nhập mã 6 số. Hai cổng có cookie riêng nên có thể mở cùng trình duyệt. Xem [START_HERE](START_HERE.md) và [demo DRM](docs/security/DRM_DEMO.md).

Video hiện tại là **clip tự tạo 12 giây**, 480p/720p, CENC từ giây đầu (`clear_lead=0`). Chín tên phim/hình ảnh chỉ là bộ sưu tập minh họa gắn nhãn DEMO; hai series có hai tập. Tài khoản mới mặc định không có quyền xem.

## Cài mới trên Windows

Cần Node.js 22 LTS hoặc mới hơn, npm và FFmpeg/ffprobe. Các thí nghiệm P2 cần Python 3.12 + dependencies trong `research/requirements.txt`.

```powershell
npm ci
powershell -ExecutionPolicy Bypass -File scripts/install-tools.ps1
node scripts/setup.mjs
npm run db:generate
python -m pip install -r research/requirements.txt
```

Terminal 1 (giữ chạy PostgreSQL, API, worker và hai giao diện):

```powershell
node scripts/dev.mjs
```

Terminal 2:

```powershell
npm run seed
npm run demo:video
npm run demo:prepare
npm run demo:access
```

Launcher áp dụng migration trước khi mở API/worker. Chờ terminal 1 báo các service đã sẵn sàng rồi chạy terminal 2. Catalog có dữ liệu sau seed; tải lại trình duyệt sau `demo:prepare`. Helper demo preview/license sử dụng tài khoản kiểm thử Admin riêng, không đặt lại MFA tài khoản chủ máy; chỉ dùng trên database đồ án. Với database cũ tạo bằng `db push`, phải baseline migration ban đầu; máy hiện tại đã hoàn tất bước này.

**Máy hiện tại không có lệnh npm trong PATH:** npm đã được tải vào `.tools/npm/package`. Thay `npm …` bằng `node .tools/npm/package/bin/npm-cli.js …`; thay `npx tsx …` bằng `node node_modules/tsx/dist/cli.mjs …`. `node scripts/checks.mjs --build` và `node scripts/dev.mjs` không cần npm trong PATH.

**Chạy gọn trong thư mục dự án:** `START_COMNGON.cmd` dùng Node tại `.tools/node/node.exe` (lần đầu sao chép từ Node đã có trên máy). PostgreSQL lưu tại `.runtime/postgres`, video tại `.runtime/storage`, file tạm tại `.runtime/tmp`. Với đường dẫn có dấu, script tạo ổ đĩa ảo bằng SUBST trỏ vào chính thư mục này để PostgreSQL nhận đường dẫn ASCII; không tạo bản sao bên ngoài. Giữ nguyên `.env` và `.runtime` khi cập nhật mã nguồn.

## Chức năng đã có

- Đăng ký User, đăng nhập, logout, session thu hồi, profile, forgot/reset password; Admin phải qua TOTP.
- Catalog, banner, tìm kiếm/thể loại/loại phim/sắp xếp, chi tiết, tập phim, favorites, history, unlocked library, notifications.
- Request theo toàn bộ phim, chống trùng pending, approval/reject có lý do, bulk review và thời hạn.
- Activation code/QR, số lượt, recipient scope, hạn mã riêng hạn quyền; transaction chống race/replay.
- Admin CRUD metadata và xóa mềm phim, tạo mùa/tập, upload có tiến độ, worker, retry, preview, verify, publish/unpublish.
- Cấp/gia hạn/thu hồi entitlement, block/unblock user, thu hồi phiên.
- DRM metadata không lộ khóa, license log, security audit, watermark lookup.
- Shaka Player/EME, kiểm tra KID, media gateway bảo vệ MPD lẫn segment, range request, media TTL, heartbeat, giới hạn phiên.
- Responsive, SVG logo/favicon, font local, loading/empty/error/toast/confirmation states.

Có chuyển VI/EN cho User Portal, Admin và các form xác thực; tên phim/nội dung biên tập giữ ngôn ngữ nguồn. Camera QR đã có scanner và lỗi quyền camera; chưa kiểm tra bằng camera vật lý.

## Security Center nâng cao

Admin → **Security Center** gồm Identity & Access, Content Tracing, Watermark Lab, Security Assessment, Security Monitoring. Có quản lý thiết bị/vai trò/phiên, MFA enrollment cho User, policy số phiên, nhập bằng chứng thực, điều tra và hai thí nghiệm DCT. [Hướng dẫn nâng cao](docs/security/ADVANCED_GUIDE.md) · [Kết quả và giới hạn](docs/security/VERIFICATION.md).

## Thay bằng video của bạn

1. Admin → Quản lý phim → Thêm phim, hoặc chỉnh sửa metadata.
2. Các tập & upload → tạo mùa/tập → upload MP4/WebM/MOV ≤ 500 MB.
3. Xử lý video → chờ COMPLETED. Xem error/retry nếu có lỗi.
4. Preview DRM, play kiểm tra, **Xác nhận đạt kiểm tra**.
5. Quản lý phim → **Phát hành**. Tất cả tập phải ready + verified.
6. Cấp quyền hoặc tạo mã cho User. Không cần đưa key vào frontend.

MVP giữ asset bất biến: muốn thay bản video đã upload, tạo tập/phiên bản mới; không ghi đè ciphertext đang phục vụ. Hãy chỉ upload nội dung bạn có quyền sử dụng.

## Kiến trúc / công nghệ

```text
apps/
  user-web/       Next.js + React + TypeScript, port 3000
  admin-web/      Next.js Admin Studio, port 3001
  api/           NestJS auth/catalog/access/admin/playback, port 4000
  video-worker/  FFmpeg + Shaka Packager; BullMQ hoặc database queue
packages/
  ui/            CSS/Tailwind, Radix Dialog, Button, Logo, Auth, Player
  config/        crypto, media signing, private storage adapters
  database/      Prisma schema + client + migrations
scripts/         setup, dev, seed, demo, proof, checks
tests/           Jest, integration/security, Playwright E2E
infrastructure/  Dockerfile, Nginx, ZAP runner
docs/            yêu cầu gốc, hướng dẫn, báo cáo, bằng chứng
```

Local Windows chạy PostgreSQL thật + private filesystem + database job queue. Docker định nghĩa PostgreSQL, Redis/BullMQ, MinIO, API, worker, hai frontend và Nginx. Chi tiết: [ARCHITECTURE.md](ARCHITECTURE.md).

## Docker Compose

```sh
# Sau npm ci, nếu chưa có .env:
node scripts/setup.mjs
docker compose up --build -d
```

Để sinh secrets tự động, chạy `node scripts/setup.mjs` khi chưa có `.env`; lệnh giữ nguyên file nếu đã tồn tại. Không dùng `.env.example` nguyên trạng. User http://localhost:8080, Admin http://localhost:8081. Database/Redis/MinIO không mở port ra host.

Docker bootstrap migration + seed tạo catalog dạng draft. Sau đó upload video trong Admin. `API_INTERNAL_URL=http://api:4000` được đặt lúc build để Next proxy đúng container.

Trên hostname thật: cấu hình TLS reverse proxy, `COOKIE_SECURE=true`, `DEPLOY_ORIGINS` và `DEPLOY_USER_ORIGIN` là HTTPS. Cấu hình Compose HTTP chỉ dành cho localhost. **Docker/Redis/MinIO/Nginx và ZAP chưa được chạy tại máy này**; không coi cấu hình có sẵn là bằng chứng triển khai đạt.

## Kiểm thử

```powershell
node scripts/checks.mjs --build
npm run test:integration
npm run test:e2e
npm run test:all
npm run drm:proof
```

Integration/E2E cần database, API, hai web, worker và demo catalog đang chạy. Lần đầu cài Chromium: `npx playwright install chromium`.

`test:all` chạy tuần tự toàn bộ suite local, migration database tạm, kiểm chứng DRM và xuất `docs/evidence/full-suite.json`. Chạy build khi launcher đã dừng để tránh Next dev và build cùng ghi `.next`. Script `scripts/clean-local.ps1` xem trước cache/file cũ được dọn; thêm `-Apply` sau khi dừng dịch vụ để thực hiện. Chi tiết tại [START_HERE](START_HERE.md).

Kết quả và giới hạn kiểm chứng: **[docs/VERIFICATION.md](docs/VERIFICATION.md)**. Các test tạo tài khoản thử `@example.test`, ghi hoạt động thật vào database; dashboard phản ánh các bản ghi này. Test upload xóa mềm phim thử sau khi thành công.

## Tài liệu bảo vệ đồ án

- [Kiến trúc và quyết định kỹ thuật](ARCHITECTURE.md)
- [Threat model và giới hạn ClearKey](SECURITY.md)
- [Kịch bản demo và câu hỏi phản biện](docs/DEMO_GUIDE.md)
- [Kế hoạch và trạng thái](IMPLEMENTATION_PLAN.md)
- [Nguồn ảnh, font và video](docs/ASSETS.md)
- [API và dữ liệu](docs/API.md)

ClearKey không chống sao chép tuyệt đối. Watermark overlay không phải forensic watermarking. Không thêm thanh toán, quảng cáo, livestream, AI recommendation hay DRM thương mại ngoài phạm vi đồ án.
