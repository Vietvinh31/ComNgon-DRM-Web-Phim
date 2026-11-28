import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
async function main() {
  await mkdir('.runtime', { recursive: true });
  const simple = process.env.DEMO_SIMPLE_LOGIN === 'true';
  await writeFile(
    '.runtime/DEMO_ACCESS.md',
    `# ComNgon — thông tin demo cục bộ\n\nUser: http://localhost:3000\nAdmin: http://localhost:3001\n\n## User\nTài khoản: ${simple ? 'user1' : process.env.SEED_USER_EMAIL}\nMật khẩu: ${process.env.SEED_USER_PASSWORD}\n\n## Admin\nTài khoản: ${simple ? 'admin' : process.env.SEED_ADMIN_EMAIL}\nMật khẩu: ${process.env.SEED_ADMIN_PASSWORD}\n\nSau khi nhập đúng tài khoản, QR thiết lập MFA hiện ngay trên trang admin lần đầu. Mở Google Authenticator → dấu + → Quét mã QR → nhập mã 6 số. Các lần sau dùng mã trong ứng dụng, không quét lại. Mỗi mã dùng một lần trong chu kỳ 30 giây.\n\nHai cổng có cookie riêng, có thể mở cùng trình duyệt. Tài khoản ngắn và mật khẩu 123456 chỉ dành cho demo cục bộ.\n`,
    { mode: 0o600 },
  );
  console.log(
    'Demo access saved to ignored .runtime/DEMO_ACCESS.md; MFA QR appears on the admin login screen.',
  );
}
void main();
