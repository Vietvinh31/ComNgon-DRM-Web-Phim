'use client';
import { Localized } from './i18n';
import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, LoaderCircle } from 'lucide-react';
import { api } from './api';
declare global {
  interface Window {
    shaka: any;
  }
}
export function Player({
  episodeId,
  preview = false,
  onReady,
}: {
  episodeId: string;
  preview?: boolean;
  onReady?: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [watermark, setWatermark] = useState('');
  const [position, setPosition] = useState(0);
  const [opacity, setOpacity] = useState(0.5);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const [drmEnabled, setDrmEnabled] = useState(true);
  useEffect(() => {
    setError('');
    setLoading(true);
    setWatermark('');
    setPosition(0);
    setDemo(false);
    let player: any;
    let session: any;
    let timer: ReturnType<typeof setInterval>;
    let cancelled = false;
    let created: string | undefined;
    async function init() {
      try {
        const mod = await import('shaka-player/dist/shaka-player.compiled.js');
        const shaka = (mod as any).default || mod;
        shaka.polyfill.installAll();
        if (!shaka.Player.isBrowserSupported())
          throw new Error(
            'Trình duyệt chưa hỗ trợ EME. Vui lòng dùng Chrome hoặc Edge qua localhost/HTTPS.',
          );
        session = await api('/playback', { episodeId, preview });
        created = session.id;
        if (cancelled) {
          await api(`/playback/${session.id}/close`, {});
          return;
        }
        setWatermark(session.watermark);
        setDemo(session.demo === true);
        setDrmEnabled(session.drmEnabled !== false);
        setOpacity(session.watermarkOpacity || 0.5);
        player = new shaka.Player();
        await player.attach(ref.current);
        player.configure({
          ...(session.drmEnabled !== false
            ? { drm: { servers: { 'org.w3.clearkey': location.origin + session.license } } }
            : {}),
          streaming: { bufferingGoal: 15, rebufferingGoal: 2 },
        });
        player.getNetworkingEngine().registerRequestFilter((type: number, request: any) => {
          request.allowCrossSiteCredentials = true;
          if (type === shaka.net.NetworkingEngine.RequestType.LICENSE) {
            request.headers['X-Playback-Session'] = session.id;
            request.headers['Content-Type'] = 'application/json';
          } else request.headers['X-Media-Token'] = session.mediaToken;
        });
        const me = await api('/auth/me');
        player.getNetworkingEngine().registerRequestFilter((type: number, request: any) => {
          if (type === shaka.net.NetworkingEngine.RequestType.LICENSE)
            request.headers['X-CSRF-Token'] = me.csrf;
        });
        player.addEventListener('error', () =>
          setError('Không thể phát video. Kiểm tra quyền xem hoặc thử tải lại.'),
        );
        await player.load(location.origin + session.manifest);
        if (cancelled) return;
        const ready = await api(`/playback/${session.id}/heartbeat`, {
          position: ref.current?.currentTime || 0,
          duration: Number.isFinite(ref.current?.duration) ? ref.current!.duration : 0,
        });
        session.mediaToken = ready.mediaToken;
        setLoading(false);
        onReady?.();
        timer = setInterval(async () => {
          setPosition((p) => (p + 1) % 4);
          try {
            const fresh = await api(`/playback/${session.id}/heartbeat`, {
              position: ref.current?.currentTime || 0,
              duration: Number.isFinite(ref.current?.duration) ? ref.current!.duration : 0,
            });
            session.mediaToken = fresh.mediaToken;
          } catch (e: any) {
            if (cancelled) return;
            setError(e.message);
            ref.current?.pause();
            clearInterval(timer);
            await player.unload().catch(() => {});
          }
        }, 15000);
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || 'Không thể mở video.');
          setLoading(false);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
      clearInterval(timer);
      void player?.destroy().catch(() => {});
      if (created) void api(`/playback/${created}/close`, {}).catch(() => {});
    };
    // Session lifecycle follows episode changes only.
  }, [episodeId, preview]);
  return (
    <Localized>
      {
        <div>
          <div className="video-wrap">
            <video
              ref={ref}
              controls
              playsInline
              controlsList="nodownload"
              aria-label="Trình phát ComNgon"
            />
            {watermark && (
              <span
                className={`watermark pos-${position}`}
                style={{ opacity: Math.max(0.2, opacity - (position % 2) * 0.12) }}
              >
                ComNgon · {watermark}
              </span>
            )}
            {loading && !error && (
              <div className="player-loading">
                <LoaderCircle className="spin" /> Đang xác thực quyền xem…
              </div>
            )}
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <p className="player-caption">
            <ShieldCheck size={16} />{' '}
            {drmEnabled
              ? 'MPEG-DASH · ClearKey · Nội dung mã hóa'
              : 'MPEG-DASH · Không DRM · Video không mã hóa'}{' '}
            {demo && <span>Video demo minh họa</span>}
          </p>
        </div>
      }
    </Localized>
  );
}
