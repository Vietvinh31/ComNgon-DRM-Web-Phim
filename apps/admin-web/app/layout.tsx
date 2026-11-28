import { LocaleProvider } from '../../../packages/ui/i18n';
import type { Metadata } from 'next';
import '../../../packages/ui/styles.css';
export const metadata: Metadata = {
  title: 'ComNgon — Một thế giới điện ảnh, dành riêng cho bạn',
  description: 'Nền tảng xem phim với bảo vệ nội dung ClearKey. Đồ án An toàn thông tin.',
  icons: { icon: '/favicon.svg' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
