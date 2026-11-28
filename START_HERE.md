# BẮT ĐẦU TẠI ĐÂY — ComNgon

## Chạy trên máy hiện tại

1. Mở thư mục `D:\Đồ_Án_ANĐPT`.
2. Nhấp đúp **START_COMNGON.cmd**. Giữ cửa sổ đó mở.
3. Khi thấy `ComNgon ready`, mở:
   - **Người xem:** http://localhost:3000
   - **Quản trị:** http://localhost:3001
   - **Security Center:** http://localhost:3001/security/identity
4. Máy demo hiện tại: **User `user1 / 123456`**, **Admin `admin / 123456`**. Xem [tài khoản trên máy](.runtime/DEMO_ACCESS.md).
5. Lần đầu đăng nhập Admin, trang hiển thị QR. Mở **Google Authenticator → dấu + → Quét mã QR**, rồi nhập mã 6 số vào website. Lần sau chỉ nhập mã trong ứng dụng. Mỗi mã dùng một lần trong chu kỳ 30 giây.

Hai cổng dùng cookie riêng, có thể mở trong cùng trình duyệt. Có thể tự đăng ký User mới. Mật khẩu ngắn chỉ dùng cho bản demo cục bộ; đăng ký mới vẫn yêu cầu ít nhất 10 ký tự.

**Demo DRM và khóa phim:** xem [hướng dẫn thao tác](docs/security/DRM_DEMO.md). Admin → DRM & License → Chạy kiểm chứng. User → mở một trong ba phim mới → nhập mã ngay dưới ảnh phim hoặc gửi yêu cầu mở khóa.

Nếu server đang chạy từ lần trước, launcher tái sử dụng các cổng. `Ctrl+C` chỉ dừng process do cửa sổ đó khởi tạo. Không xóa `.env` hoặc `.runtime` để “dọn rác”: chúng chứa khóa, tài khoản và video riêng tư.

**Chạy bằng terminal:** mở PowerShell trong thư mục đồ án và gõ `node scripts/dev.mjs`. Nếu chưa có Node trong PATH, dùng file `.cmd` ở trên; launcher thử tìm Node đi kèm Codex trên máy này.

## Nên mở file nào?

| Bạn muốn                         | Mở                                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Chạy nhanh                       | File này + `START_COMNGON.cmd`                                                                  |
| Cài mới trên máy khác            | [README.md](README.md)                                                                          |
| Tìm tài liệu theo nhóm           | [docs/INDEX.md](docs/INDEX.md)                                                                  |
| Demo trước giảng viên            | [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md)                                                        |
| Demo module nâng cao             | [docs/security/ADVANCED_GUIDE.md](docs/security/ADVANCED_GUIDE.md)                              |
| Xem phần đã kiểm thử và giới hạn | [docs/VERIFICATION.md](docs/VERIFICATION.md), [báo cáo nâng cao](docs/security/VERIFICATION.md) |
| Sửa User / Admin                 | `apps/user-web` / `apps/admin-web`                                                              |
| Sửa API / worker                 | `apps/api` / `apps/video-worker`                                                                |
| Sửa database                     | `packages/database/schema.prisma` + `migrations/`                                               |
| Thử watermark DCT                | `research/watermark.py`                                                                         |

## Thư mục đã chia theo công việc

```text
apps/             4 ứng dụng: User, Admin, API, worker
packages/         Thành phần dùng chung: giao diện, cấu hình, database
research/         Mã nghiên cứu watermark/fingerprint Python
scripts/          Lệnh chạy, cài đặt, seed, kiểm tra, nhập báo cáo
tests/            Kiểm thử tự động API/bảo mật/trình duyệt
docs/             Tài liệu, yêu cầu gốc, hướng dẫn và bằng chứng
  security/       Tài liệu bảo mật mở rộng
  evidence/       JSON kết quả thật và ảnh chụp giao diện
  licenses/       Giấy phép font
infrastructure/   Docker, reverse proxy và script ZAP
.runtime/         Dữ liệu riêng trên máy: tài khoản, media, mẫu nghiên cứu
.tools/           Công cụ tải cho máy này
node_modules/     Thư viện tự cài, không sửa tay
dist/             Backend đã build, có thể tái tạo
```

Các file cấu hình `package.json`, `tsconfig.json`, `.env`, Docker Compose… nằm ở gốc theo quy ước công cụ; không chuyển chúng tùy ý. Database thực nằm ngoài project tại `%LOCALAPPDATA%\ComNgon\data17`.

## Thêm video của bạn

Admin → Quản lý phim → tạo phim/tập → upload → chờ worker → Preview DRM → xác nhận → phát hành. Sau đó cấp quyền cho User. Clip hiện tại là mẫu tự tạo 12 giây.

Chọn MP4, MOV hoặc WebM, tối đa **500 MB/file**. Mốc upload 100% chỉ nghĩa là trình duyệt đã gửi xong; hãy chờ thông báo **Đã upload và đưa vào hàng đợi**, rồi theo dõi **Xử lý video**. Nếu lỗi, biểu mẫu cho phép chọn lại cùng file. Không chép video vào `public` hoặc tự thêm file vào kho: cách đó không tạo tập phim, tác vụ mã hóa hoặc quyền xem.

## Database và video nằm ở đâu?

**Đã có PostgreSQL 17 chạy cục bộ, chưa cần cài database khác.**

| Thông tin kết nối | Giá trị trên máy này                                                 |
| ----------------- | -------------------------------------------------------------------- |
| Host              | `127.0.0.1`                                                          |
| Port              | `54329`                                                              |
| Database          | `comngon`                                                            |
| User              | `comngon`                                                            |
| Mật khẩu database | Giá trị `DB_PASSWORD` trong `.env`; không phải mật khẩu web `123456` |

Database lưu tài khoản, phim/tập, quyền xem, phiên, tác vụ xử lý, đường dẫn file và khóa DRM đã mã hóa. **File video nằm trong kho riêng trên ổ D, không lưu nguyên file vào PostgreSQL.**

| Dữ liệu                    | Vị trí                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Video gốc đã upload        | `D:\Đồ_Án_ANĐPT\.runtime\storage\sources\<mã tài sản>\source.mp4`                                           |
| Video đã mã hóa            | `D:\Đồ_Án_ANĐPT\.runtime\storage\encrypted\<assetId>\` — có `manifest.mpd`, file init và các segment `.m4s` |
| Clip mẫu 12 giây           | `D:\Đồ_Án_ANĐPT\.runtime\demo\comngon-12s.mp4`                                                              |
| File upload tạm            | `D:\Đồ_Án_ANĐPT\.runtime\uploads\` — dọn sau khi xử lý request                                              |
| File nội bộ của PostgreSQL | `C:\Users\admin\AppData\Local\ComNgon\data17`                                                               |

Tên thư mục là mã định danh để tránh trùng tên. Bảng `VideoAsset` nối `episodeId` với `sourcePath` và `mediaPrefix`; từ tập phim tra ra đúng file. Không mở/sửa trực tiếp các file bên trong `data17`; dùng kết nối PostgreSQL để xem dữ liệu. Khi chuyển máy hoặc sao lưu, cần giữ đồng bộ database, kho `.runtime/storage` và cấu hình khóa trong `.env` để còn giải mã được tài sản cũ.

Hiện tại `STORAGE_DRIVER=local`. Adapter S3/MinIO dành cho triển khai khác; máy này chưa dùng lưu trữ cloud.

## Khi gặp lỗi

- Trang không mở: xem cửa sổ launcher; kiểm tra API http://localhost:4000/api/v1/health và worker http://localhost:4001.
- Admin báo mã đã dùng: chờ mã Authenticator tiếp theo; kiểm tra đồng hồ máy.
- Phim bị khóa: cấp quyền hoặc duyệt yêu cầu; đăng ký tài khoản không tự cấp quyền xem.
- P2 báo FAILED: kiểm tra Python + NumPy/OpenCV, FFmpeg và Packager; xem hướng dẫn Advanced Guide.
- Sau khi sửa code backend: khởi động lại API/worker. Giao diện Next tự tải lại trong chế độ dev.
