// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LEXY_MOTION_CLIPS, type LexyMotionId } from './lexyMotionLibrary';
import './lexy-motion-video.css';

export interface LexyMotionVideoProps {
  clip?: LexyMotionId;
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Change to replay a one-shot without changing its clip. */
  playbackKey?: number | string;
  autoPlay?: boolean;
  forcePoster?: boolean;
  loop?: boolean;
  /** Omit for a decorative mascot. */
  label?: string;
  onComplete?: () => void;
}

/** Transparent Blender animation with visibility, reduced-motion and image fallbacks. */
export function LexyMotionVideo({
  clip = 'idle', size = 320, className = '', style, playbackKey = 0,
  autoPlay = true, forcePoster = false, loop, label, onComplete,
}: LexyMotionVideoProps) {
  const config = LEXY_MOTION_CLIPS[clip];
  const host = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const completion = useRef(onComplete);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const shouldLoop = loop ?? config.loop;
  const allowed = autoPlay && inView && pageVisible && !reduced && !forcePoster;

  useEffect(() => { completion.current = onComplete; }, [onComplete]);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update(); query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState !== 'hidden');
    update(); document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  useEffect(() => {
    if (!host.current) return;
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: '120px', threshold: 0.01,
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { setReady(false); setFailed(false); }, [clip, playbackKey]);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (allowed) void element.play().catch(() => { /* Keep the poster if autoplay is unavailable. */ });
    else element.pause();
  }, [allowed, clip, playbackKey, failed]);
  useEffect(() => {
    if (!failed || !allowed || shouldLoop) return;
    const timer = window.setTimeout(() => completion.current?.(), config.duration * 1000);
    return () => window.clearTimeout(timer);
  }, [failed, allowed, shouldLoop, config.duration, clip, playbackKey]);

  const staticOnly = reduced || forcePoster || !autoPlay;
  const hideLoadingPoster = !staticOnly && (clip === 'portal' || clip === 'exit');
  return (
    <div ref={host} className={`lexy-motion-video ${className}`} style={{ width: size, ...style }}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <img className="lexy-motion-video__media lexy-motion-video__poster" src={config.poster}
        width={1080} height={1080} alt="" decoding="async" loading="lazy"
        style={{ opacity: ready && !staticOnly ? 0 : hideLoadingPoster ? 0 : 1 }} />
      {!staticOnly && inView && !failed && (
        <video key={`${clip}:${playbackKey}`} ref={video} className="lexy-motion-video__media"
          src={config.video} poster={hideLoadingPoster ? undefined : config.poster}
          muted playsInline loop={shouldLoop} autoPlay={allowed} preload="metadata"
          onLoadedData={() => setReady(true)} onError={() => setFailed(true)}
          onEnded={() => completion.current?.()} tabIndex={-1} aria-hidden="true"
          style={{ opacity: ready ? 1 : 0 }} />
      )}
      {!staticOnly && failed && allowed && (
        <img key={`${clip}:${playbackKey}:fallback`} className="lexy-motion-video__media"
          src={config.fallback} width={640} height={640} alt="" onLoad={() => setReady(true)} />
      )}
    </div>
  );
}

export interface LexyInteractiveMascotProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}

/** Entrance → idle; hover → wink; focus → invitation; click → celebration. */
export function LexyInteractiveMascot({ size = 320, className = '', style }: LexyInteractiveMascotProps) {
  const [clip, setClip] = useState<LexyMotionId>('portal');
  const [playbackKey, setPlaybackKey] = useState(0);
  const play = (next: LexyMotionId) => { setClip(next); setPlaybackKey(key => key + 1); };
  return (
    <button type="button" className={`lexy-interactive-mascot ${className}`}
      style={{ width: size, ...style }} aria-label={tr("Fai festeggiare Lexy")}
      onPointerEnter={() => { if (clip === 'idle') play('wink'); }}
      onFocus={() => { if (clip === 'idle') play('invite'); }}
      onClick={() => play('celebrate')}>
      <LexyMotionVideo clip={clip} size="100%" playbackKey={playbackKey}
        onComplete={() => setClip('idle')} />
    </button>
  );
}
