'use client';
import { useState } from 'react';
import { api } from '../../../packages/ui/api';
import { Button } from '../../../packages/ui/button';
export function DrmProofPanel({ keys }: { keys: any[] }) {
  const options = keys.filter(
    (k) =>
      k.asset.status === 'READY' && k.asset.episode.movie.demo && !k.asset.episode.movie.deletedAt,
  );
  const [episodeId, setEpisodeId] = useState(options[0]?.asset.episode.id || '');
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <section className="panel drm-proof">
      <h2>Kiểm chứng mã hóa DRM</h2>
      <p>
        Giải mã thử cùng một segment video đang lưu trên máy chủ. Kết quả chỉ xuất hiện sau khi
        FFmpeg thực sự chạy.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          setResult(null);
          try {
            setResult(await api('/admin/drm/proof', { episodeId }));
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Video kiểm chứng
          <select
            value={episodeId}
            onChange={(e) => {
              setEpisodeId(e.target.value);
              setResult(null);
            }}
            disabled={busy}
          >
            {options.map((k) => (
              <option key={k.id} value={k.asset.episode.id}>
                {k.asset.episode.movie.title} — {k.asset.episode.title}
              </option>
            ))}
          </select>
        </label>
        <Button disabled={busy || !episodeId}>
          {busy ? 'Đang kiểm chứng…' : 'Chạy kiểm chứng'}
        </Button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div role="status" className="drm-proof-result">
          <h3>{result.passed ? 'Đạt 3/3 phép thử' : 'Chưa đạt — cần kiểm tra lại tài sản'}</h3>
          <ul>
            <li>
              Không có khóa: {result.noKeyRejected ? 'Không giải mã được ✓' : 'Giải mã được — lỗi'}
            </li>
            <li>
              Khóa sai: {result.wrongKeyRejected ? 'Không giải mã được ✓' : 'Giải mã được — lỗi'}
            </li>
            <li>Khóa đúng: {result.correctKeyDecoded ? 'Giải mã thành công ✓' : 'Thất bại'}</li>
          </ul>
          <p>
            {result.cipher} · {new Date(result.executedAt).toLocaleString('vi-VN')}
          </p>
          <small>{result.scope}. Kết quả được lưu trong nhật ký quản trị.</small>
        </div>
      )}
      <p className="muted">
        ClearKey là cơ chế bảo vệ phục vụ học tập. Phép thử này chứng minh segment đã mã hóa; không
        chứng minh khả năng chống quay màn hình hay DRM thương mại.
      </p>
    </section>
  );
}
