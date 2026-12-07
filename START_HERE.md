# BẮT ĐẦU TẠI ĐÂY — ComNgon

## Chạy trên máy hiện tại

1. Mở thư mục `D:\Đồ_Án_ANĐPT`.
2. Nhấp đúp **START_COMNGON.cmd**. Giữ cửa sổ đó mở.
3. Khi thấy `ComNgon ready`, mở:
   - **Người xem:** http://localhost:3000
   - **Quản trị:** http://localhost:3001
   - **Security Center:** http://localhost:3001/security/identity
4. Máy demo hiện tại: **User `user1 / 123456`**, **Admin `admin / 123456`**. Xem [tài khoản trên máy](.runtime/DEMO_ACCESS.md).
5. Admin đăng nhập bằng tài khoản và mật khẩu, không yêu cầu mã Google Authenticator. Xác thực hai bước của tài khoản User đã bật vẫn giữ nguyên.

Hai cổng dùng cookie riêng, có thể mở trong cùng trình duyệt. Có thể tự đăng ký User mới. Mật khẩu ngắn chỉ dùng cho bản demo cục bộ; đăng ký mới vẫn yêu cầu ít nhất 10 ký tự.

**Layout người xem cập nhật 05/12/2026:** trang chủ dùng banner rộng, hàng phim cuộn ngang và ô thể loại. Menu trên cùng có Phim bộ/Phim lẻ; trên điện thoại bấm biểu tượng menu. Mã kích hoạt, QR và yêu cầu mở khóa nằm trong menu tài khoản và trang riêng; nút Mở khóa vẫn có ngay trên phim. Mục Tiếp tục xem chỉ xuất hiện khi có lịch sử chưa xem xong.

**Demo DRM và khóa phim:** xem [hướng dẫn thao tác](docs/security/DRM_DEMO.md). Admin → DRM & License → Chạy kiểm chứng. User → mở một trong ba phim mới → nhập mã ngay dưới ảnh phim hoặc gửi yêu cầu mở khóa.

Nếu server đang chạy từ lần trước, launcher tái sử dụng các cổng. `Ctrl+C` chỉ dừng process do cửa sổ đó khởi tạo. Không xóa `.env` hoặc `.runtime` để “dọn rác”: chúng chứa khóa, tài khoản và video riêng tư.

**Chạy bằng terminal:** mở PowerShell trong thư mục đồ án và gõ `& .\scripts\start-local.ps1`. Launcher ưu tiên Node trong `.tools/node`, lần đầu sao chép từ Node có sẵn trên máy nếu cần. Nó đặt thư mục tạm/cache trong `.runtime` và chạy database trong `.runtime/postgres`.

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

Các file cấu hình `package.json`, `tsconfig.json`, `.env`, Docker Compose… nằm ở gốc theo quy ước công cụ; không chuyển chúng tùy ý. Database thực nằm trong project tại `.runtime/postgres`.

## Thêm video của bạn

Admin → Quản lý phim → tạo phim/tập → upload → chờ worker → Preview DRM → xác nhận → phát hành. Sau đó cấp quyền cho User xem bản đầy đủ. Clip có sẵn là mẫu tự tạo 12 giây.

Chọn MP4, MOV hoặc WebM, tối đa **500 MB/file**. Mốc upload 100% chỉ nghĩa là trình duyệt đã gửi xong; hãy chờ thông báo **Đã lưu video và thông tin vào hệ thống**, rồi theo dõi **Xử lý video**. Nếu lỗi, biểu mẫu cho phép chọn lại cùng file. Không chép video vào `public` hoặc tự thêm file vào kho: cách đó không tạo tập phim, tác vụ mã hóa hoặc quyền xem.

**Banner video tự động (06/12/2026):**

1. Upload thành công sẽ lưu file gốc trong kho, ghi thông tin tài sản và tác vụ vào PostgreSQL, gắn với phim/tập đã tạo trên web; không cần nhập dữ liệu bằng tay trong database.
2. Worker mã hóa bản đầy đủ, đồng thời trích clip **tối đa 8 giây, không âm thanh**, ảnh nền và poster. Trạng thái tập có dòng **Banner đã tạo** khi xử lý hoàn tất. Ảnh mặc định `/art/...` được thay bằng ảnh trích ở giao diện người xem; URL ảnh riêng của bạn được giữ.
3. **Preview DRM → xác nhận đã kiểm tra → Phát hành**. Phim có video mới nhất được tự ưu tiên trên banner, không cần bật “Hiển thị nổi bật”. Bản nháp và video lỗi/chưa kiểm tra không được đưa ra công khai.
4. Trang chủ cập nhật khi mở lại tab hoặc tối đa khoảng **30 giây khi tab đang mở**. Clip tự chạy không tiếng, có nút tạm dừng/phát; tự dừng khi cuộn khỏi banner hoặc ẩn tab. Chế độ giảm chuyển động/tiết kiệm dữ liệu sẽ chờ bạn bấm phát. Khi không phát được, dùng ảnh nền.

Đoạn xem trước và ảnh giới thiệu là nội dung công khai sau khi phát hành; **chúng không phải bản phim DRM**. Bản đầy đủ vẫn cần tài khoản, quyền xem, phiên và license ClearKey. Ẩn/xóa phim sẽ chặn các yêu cầu mới tới clip/ảnh giới thiệu. Tính năng áp dụng cho các video được xử lý sau bản cập nhật này; không tự mã hóa lại video cũ.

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
| Clip và ảnh banner tự tạo  | `D:\Đồ_Án_ANĐPT\.runtime\storage\previews\<assetId>\` — `preview.mp4`, `backdrop.jpg`, `poster.jpg` |
| Clip mẫu 12 giây           | `D:\Đồ_Án_ANĐPT\.runtime\demo\comngon-12s.mp4`                                                              |
| File upload tạm            | `D:\Đồ_Án_ANĐPT\.runtime\uploads\` — dọn sau khi xử lý request                                              |
| File nội bộ của PostgreSQL | `D:\Đồ_Án_ANĐPT\.runtime\postgres`                                                                          |

Tên thư mục là mã định danh để tránh trùng tên. Bảng `VideoAsset` nối `episodeId` với `sourcePath` và `mediaPrefix`; từ tập phim tra ra đúng file. Không mở/sửa trực tiếp các file bên trong `.runtime/postgres`; dùng kết nối PostgreSQL để xem dữ liệu. Khi chuyển máy hoặc sao lưu, cần giữ đồng bộ database, kho `.runtime/storage` và cấu hình khóa trong `.env` để còn giải mã được tài sản cũ.

Hiện tại `STORAGE_DRIVER=local`. Adapter S3/MinIO dành cho triển khai khác; máy này chưa dùng lưu trữ cloud.

Ngày 05/12/2026, database cũ đã được dừng sạch và sao chép vào `.runtime/postgres`; dấu kiểm tra dữ liệu của 33 bảng khớp trước/sau. Bản cũ ở AppData được giữ nguyên làm bản dự phòng, không còn được launcher sử dụng. Ổ đĩa ảo (ví dụ `Z:`) nếu xuất hiện chỉ là bí danh trỏ vào thư mục đồ án để PostgreSQL xử lý đường dẫn tiếng Việt. Khi dừng launcher bằng `Ctrl+C`, PostgreSQL được dừng trước khi tắt các dịch vụ và gỡ bí danh.

Muốn sao lưu bằng cách sao chép cả thư mục, hãy dừng launcher trước; không sao chép thư mục dữ liệu PostgreSQL khi database đang chạy. Giữ `.env` cùng `.runtime` trong bản sao lưu riêng, không đẩy chúng lên GitHub.

## Kiểm thử và dọn file tạm

Giữ `START_COMNGON.cmd` chạy, mở PowerShell thứ hai tại thư mục dự án:

```powershell
.\.tools\node\node.exe scripts/test-local.mjs
```

Lệnh chạy migration trên database tạm riêng, các bộ API/bảo mật, upload, kiểm chứng DRM và toàn bộ test trình duyệt. Kết quả tổng hợp ở `docs/evidence/full-suite.json`; báo cáo browser ở `playwright-report/index.html`. Test tạo tài khoản và hoạt động thử thật, không đặt lại mật khẩu/MFA tài khoản của bạn. Để kiểm tra mã nguồn và build, dừng launcher trước rồi chạy `.\.tools\node\node.exe scripts/checks.mjs --build`.

Sau khi dừng launcher bằng `Ctrl+C`, có thể dọn cache và file công cụ cũ theo danh sách cố định:

```powershell
& .\scripts\clean-local.ps1
& .\scripts\clean-local.ps1 -Apply
```

Lệnh đầu chỉ liệt kê, lệnh thứ hai mới xóa. Script từ chối đường dẫn liên kết hoặc nằm ngoài dự án; giữ nguyên `.env`, PostgreSQL, video, tài khoản, công cụ và tài liệu gốc. Kết quả được ghi ở `docs/evidence/cleanup.json`. Không tự xóa cả `.runtime` hoặc `node_modules`.

## Khi gặp lỗi

- Trang không mở: xem cửa sổ launcher; kiểm tra API http://localhost:4000/api/v1/health và worker http://localhost:4001.
- Phim bị khóa: cấp quyền hoặc duyệt yêu cầu; đăng ký tài khoản không tự cấp quyền xem.
- P2 báo FAILED: kiểm tra Python + NumPy/OpenCV, FFmpeg và Packager; xem hướng dẫn Advanced Guide.
- Sau khi sửa code backend: khởi động lại API/worker. Giao diện Next tự tải lại trong chế độ dev.

## Mã kích hoạt vĩnh viễn

Trong Admin → Mã kích hoạt → Tạo mã, chọn **Loại mã: Vĩnh viễn**. Chọn bộ phim, số lượt sử dụng và người nhận (nếu cần), rồi bấm **Tạo mã & QR**. Loại này không hết hạn mã và cấp quyền xem không thời hạn cho bộ phim đã chọn; không mở toàn bộ thư viện. Mã có thời hạn vẫn giữ cách tạo cũ.

Mỗi tài khoản chỉ dùng một mã một lần; số lượt tối đa vẫn áp dụng. Vô hiệu hóa mã ngăn sử dụng tiếp nhưng không hủy quyền đã cấp. Muốn ngừng quyền xem đã cấp, vào **Quyền xem → Thu hồi**. Nhập thêm mã có thời hạn không rút ngắn quyền vĩnh viễn đang có.

Database dùng NULL cho hạn mã và hạn quyền vĩnh viễn; migration 202612070001_permanent_activation giữ nguyên quyền và mã cũ. Launcher tự áp dụng migration khi khởi động.

## Thêm phim và chọn DRM

Vào Admin → Quản lý phim → Thêm phim. Form chia thành thông tin phim, ảnh hiển thị và bảo vệ video. Slug tự tạo từ tên nếu để trống trong Thông tin bổ sung. Mặc định ảnh bìa/ảnh nền tự lấy từ video; bật Dùng ảnh riêng rồi kéo-thả ảnh hoặc chọn ảnh từ máy vào ô ảnh bìa dọc và ảnh nền ngang.

- Có DRM: video được đóng gói DASH và mã hóa CENC, Shaka Player nhận license ClearKey để phát.
- Không DRM: video DASH không mã hóa, không tạo khóa DRM và không gửi yêu cầu license. Đây là lựa chọn phù hợp để làm video đối chứng. Cả hai chế độ vẫn yêu cầu đăng nhập và quyền xem.

Sau khi lưu phim, thêm tập và upload. Mở Preview, kiểm tra phát được, xác nhận đạt kiểm tra rồi phát hành. Chế độ DRM không được đổi sau khi phim đã có video; muốn làm bản đối chứng, tạo phim riêng và upload cùng clip. Phim cũ mặc định giữ DRM. Bản không DRM được lưu trong kho riêng tại .runtime/storage/clear/<assetId>/; video gốc vẫn trong sources/, đoạn quảng bá ngắn trong previews/.

Ảnh riêng nhận JPG, PNG hoặc WebP tĩnh, tối đa 5 MB/ảnh. Có xem trước, thay ảnh và bỏ ảnh; ô trống tự lấy ảnh từ video. Bấm lưu phim để tải ảnh lên. File WebP được lưu tại `.runtime/storage/artwork/`, đường dẫn ảnh được lưu cùng bản ghi phim trong PostgreSQL. Ảnh bìa/ảnh nền là tài nguyên công khai, tách biệt với video và khóa DRM.
