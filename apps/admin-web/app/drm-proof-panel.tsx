'use client';
import { useState } from 'react';
import { api } from '../../../packages/ui/api';
import { Button } from '../../../packages/ui/button';
import { CheckCircle2, Circle, Download, FlaskConical, XCircle } from 'lucide-react';
import type { DrmAsset } from './drm-center';
type ProofResult = {
  episodeId: string;
  movieTitle: string;
  episodeTitle: string;
  executedAt: string;
  passed: boolean;
  noKeyRejected: boolean;
  wrongKeyRejected: boolean;
  correctKeyDecoded: boolean;
  cipher: string;
  scope: string;
};
export function DrmProofPanel({ keys }: { keys: DrmAsset[] }) {
  const options = keys.filter(
    (k) =>
      k.asset.status === 'READY' &&
      k.asset.episode.movie.demo &&
      !k.asset.episode.movie.deletedAt &&
      k.asset.duration !== null &&
      k.asset.duration > 0 &&
      k.asset.duration <= 30,
  );
  const [selectedId, setEpisodeId] = useState('');
  const episodeId = options.some((key) => key.asset.episode.id === selectedId)
    ? selectedId
    : options[0]?.asset.episode.id || '';
  const [proof, setResult] = useState<ProofResult | null>(null);
  const result = proof?.episodeId === episodeId ? proof : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <section id="drm-proof" className="panel drm-proof" aria-busy={busy}>
      <div className="drm-section-heading">
        <span className="drm-step">03</span>
        <div>
          <h2>Kiểm chứng mã hóa DRM</h2>
          <p>Chạy đối chứng trên dữ liệu video thật, ngay tại máy chủ.</p>
        </div>
      </div>
      <p>
        Cùng một đoạn video mã hóa được thử giải mã theo 3 cách bên dưới. Chỉ hỗ trợ video demo tối
        đa 30 giây. Kết quả chỉ xuất hiện sau khi FFmpeg thực sự chạy; phát thử thành công không
        thay thế phép kiểm chứng này.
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
            aria-label="Video kiểm chứng"
            value={episodeId}
            onChange={(e) => {
              setEpisodeId(e.target.value);
              setResult(null);
              setError('');
            }}
            disabled={busy}
          >
            {!options.length && <option value="">Chưa có video demo đủ điều kiện</option>}
            {options.map((k) => (
              <option key={k.id} value={k.asset.episode.id}>
                {k.asset.episode.movie.title} — {k.asset.episode.title}
              </option>
            ))}
          </select>
        </label>
        <Button disabled={busy || !episodeId}>
          <FlaskConical size={17} />
          {busy ? 'Đang kiểm chứng…' : 'Chạy kiểm chứng'}
        </Button>
      </form>
      {!options.length && (
        <p className="drm-empty">
          Cần một video gắn nhãn demo, dài từ trên 0 đến 30 giây và đã xử lý xong tại mục Xử lý
          video.
        </p>
      )}
      <div className="drm-proof-cases" aria-label="Ba phép thử giải mã">
        {[
          {
            title: 'Không có khóa',
            expected: 'Mong đợi: không giải mã được',
            value: result?.noKeyRejected,
            success: 'Không giải mã được',
            failure: 'Giải mã được — cần kiểm tra',
          },
          {
            title: 'Khóa sai',
            expected: 'Mong đợi: không giải mã được',
            value: result?.wrongKeyRejected,
            success: 'Không giải mã được',
            failure: 'Giải mã được — cần kiểm tra',
          },
          {
            title: 'Khóa đúng',
            expected: 'Mong đợi: giải mã được 1 khung hình',
            value: result?.correctKeyDecoded,
            success: 'Giải mã thành công',
            failure: 'Không giải mã được',
          },
        ].map((item, index) => (
          <div
            className={
              'drm-proof-case ' + (item.value === undefined ? '' : item.value ? 'passed' : 'failed')
            }
            key={item.title}
          >
            <span className="drm-case-number">PHÉP THỬ 0{index + 1}</span>
            <h3>{item.title}</h3>
            <p>{item.expected}</p>
            <strong>
              {item.value === undefined ? (
                <Circle size={18} />
              ) : item.value ? (
                <CheckCircle2 size={18} />
              ) : (
                <XCircle size={18} />
              )}
              {item.value === undefined
                ? busy
                  ? 'Đang chạy…'
                  : 'Chưa kiểm chứng'
                : item.value
                  ? item.success
                  : item.failure}
            </strong>
          </div>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div role="status" className={'drm-proof-result ' + (result.passed ? 'passed' : 'failed')}>
          <h3>{result.passed ? 'Đạt 3/3 phép thử' : 'Chưa đạt — cần kiểm tra lại tài sản'}</h3>
          <p>
            <strong>
              {result.movieTitle} · {result.episodeTitle}
            </strong>
          </p>
          <p>
            {result.cipher} · {new Date(result.executedAt).toLocaleString('vi-VN')}
          </p>
          <small>{result.scope}. Kết quả được lưu trong nhật ký quản trị.</small>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              // Export only the public proof fields, never an API object containing key material.
              const {
                episodeId,
                movieTitle,
                episodeTitle,
                executedAt,
                cipher,
                scope,
                noKeyRejected,
                wrongKeyRejected,
                correctKeyDecoded,
                passed,
              } = result;
              const blob = new Blob(
                [
                  JSON.stringify(
                    {
                      episodeId,
                      movieTitle,
                      episodeTitle,
                      executedAt,
                      cipher,
                      scope,
                      noKeyRejected,
                      wrongKeyRejected,
                      correctKeyDecoded,
                      passed,
                    },
                    null,
                    2,
                  ),
                ],
                { type: 'application/json' },
              );
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement('a');
              anchor.href = url;
              anchor.download = 'comngon-drm-proof.json';
              anchor.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            <Download size={15} />
            Tải kết quả kiểm chứng
          </Button>
        </div>
      )}
      <p className="muted">
        Phép thử chỉ đánh giá một khung hình từ đoạn 480p đã chọn; không đại diện cho toàn bộ kho
        phim. Kết quả của lần chạy này được xóa khỏi màn hình khi đổi video hoặc tải lại trang.
      </p>
    </section>
  );
}
