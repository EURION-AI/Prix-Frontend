'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const SPEEDS = [1, 1.25, 1.5, 2] as const;

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function ShowreelRing({ idSuffix }: { idSuffix: string }) {
  return (
    <svg className="reel-ring" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <path
          id={`reel-circle-${idSuffix}`}
          d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"
        />
      </defs>
      <text textLength="236" lengthAdjust="spacing">
        <textPath href={`#reel-circle-${idSuffix}`} startOffset="0%">
          PLAY DEMO • WATCH REEL •{' '}
        </textPath>
      </text>
    </svg>
  );
}

/**
 * Cinema-grade floating PRIX demo video player:
 * - Intercepts clicks on #demo ("Watch demo") and renders a compact matte-glass showreel launcher.
 * - Auto-selects faststart 16:9 desktop or 9:16 mobile MP4 (preload="metadata").
 * - Frameless edge-to-edge video with auto-hiding glass chrome, razor-thin ambient progress line,
 *   hover seek tooltip, speed cycling, buffering indicator, replay state, and smooth open/close + PiP transitions.
 * - Zero-jank 60fps direct-DOM dragging from top bar or stage (>5px drag threshold).
 */
export function DemoModal() {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<'opening' | 'open' | 'closing'>('opening');
  const [isMobile, setIsMobile] = useState(false);
  const [pip, setPip] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [idle, setIdle] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hoverTime, setHoverTime] = useState<{ pct: number; sec: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const winRef = useRef<HTMLDivElement | null>(null);
  const idleTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{
    pointerId: number;
    px: number;
    py: number;
    ox: number;
    oy: number;
    moved: boolean;
    fromStage: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const applyTransform = useCallback((x: number, y: number) => {
    const el = winRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  const resetPosition = useCallback(() => {
    offsetRef.current = { x: 0, y: 0 };
    applyTransform(0, 0);
  }, [applyTransform]);

  const scheduleIdle = useCallback((isPlaying: boolean) => {
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    setIdle(false);
    if (isPlaying) {
      idleTimer.current = window.setTimeout(() => setIdle(true), 2100);
    }
  }, []);

  // Match viewport orientation so desktop gets 16:9 and mobile gets 9:16
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const apply = () => setIsMobile(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // Lock background scroll only while modal is open in full mode (not PiP)
  useEffect(() => {
    if (!mounted || pip || phase === 'closing') {
      document.body.style.overflow = '';
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mounted, pip, phase]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  const openDemo = useCallback(() => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    offsetRef.current = { x: 0, y: 0 };
    setPip(false);
    setEnded(false);
    setCurrent(0);
    setSpeedIdx(0);
    setIdle(false);
    setMounted(true);
    setPhase('opening');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPhase('open');
        const v = videoRef.current;
        if (v) {
          v.playbackRate = 1;
          v.play().then(() => {
            setPlaying(true);
            scheduleIdle(true);
          }).catch(() => {
            setPlaying(false);
          });
        }
      });
    });
  }, [scheduleIdle]);

  const closeDemo = useCallback(() => {
    const v = videoRef.current;
    if (v) {
      v.pause();
    }
    setPlaying(false);
    setPhase('closing');
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    closeTimer.current = window.setTimeout(() => {
      if (videoRef.current) videoRef.current.currentTime = 0;
      setMounted(false);
      setPip(false);
      setEnded(false);
      setCurrent(0);
      offsetRef.current = { x: 0, y: 0 };
    }, 280);
  }, []);

  // Intercept every click on #demo ("Watch demo") anywhere on the page
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('#demo, [data-watch-demo]');
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      openDemo();
    };
    document.addEventListener('click', onDocClick, true);
    return () => document.removeEventListener('click', onDocClick, true);
  }, [openDemo]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (ended) {
      v.currentTime = 0;
      setEnded(false);
    }
    if (v.paused) {
      v.play().then(() => {
        setPlaying(true);
        scheduleIdle(true);
      }).catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
      scheduleIdle(false);
    }
  }, [ended, scheduleIdle]);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    scheduleIdle(!v.paused);
  }, [scheduleIdle]);

  const toggleFullscreen = useCallback(() => {
    const el = winRef.current;
    const v = videoRef.current;
    if (!el && !v) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => v?.requestFullscreen?.().catch(() => {}));
    } else if (v?.requestFullscreen) {
      v.requestFullscreen().catch(() => {});
    }
  }, []);

  const cycleSpeed = useCallback(() => {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (videoRef.current) videoRef.current.playbackRate = SPEEDS[nextIdx];
    scheduleIdle(playing);
  }, [speedIdx, playing, scheduleIdle]);

  const togglePip = useCallback(() => {
    resetPosition();
    setPip((prev) => !prev);
    scheduleIdle(playing);
  }, [playing, resetPosition, scheduleIdle]);

  // Keyboard shortcuts while mounted
  useEffect(() => {
    if (!mounted || phase === 'closing') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input,textarea,select')) return;
      if (e.key === 'Escape') {
        if (document.fullscreenElement) return;
        closeDemo();
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        const v = videoRef.current;
        if (v) {
          v.currentTime = Math.min(v.duration || 51, v.currentTime + 5);
          scheduleIdle(!v.paused);
        }
      } else if (e.key === 'ArrowLeft') {
        const v = videoRef.current;
        if (v) {
          v.currentTime = Math.max(0, v.currentTime - 5);
          scheduleIdle(!v.paused);
        }
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'p') {
        togglePip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mounted, phase, closeDemo, togglePlay, toggleMute, toggleFullscreen, togglePip, scheduleIdle]);

  // Zero-jank direct-DOM pointer dragging from top scrim or video stage (desktop)
  const onPointerDown = (fromStage: boolean) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobile || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      px: e.clientX,
      py: e.clientY,
      ox: offsetRef.current.x,
      oy: offsetRef.current.y,
      moved: false,
      fromStage,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
    }
    const maxX = Math.max(120, window.innerWidth * 0.44);
    const maxY = Math.max(100, window.innerHeight * 0.42);
    const nx = Math.max(-maxX, Math.min(maxX, d.ox + dx));
    const ny = Math.max(-maxY, Math.min(maxY, d.oy + dy));
    offsetRef.current = { x: nx, y: ny };
    applyTransform(nx, ny);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (d.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 40);
      setDragging(false);
    }
    dragRef.current = null;
  };

  const onStageClick = () => {
    if (suppressClickRef.current) return;
    togglePlay();
  };

  const onScrubMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime({ pct: ratio * 100, sec: ratio * (duration || 51) });
  };

  const src = isMobile
    ? '/assets/video/prix-demo-9x16.mp4'
    : '/assets/video/prix-demo-16x9.mp4';
  const totalDur = duration || 51;
  const pct = Math.min(100, (current / totalDur) * 100);
  const showIdle = idle && playing && !dragging;

  return (
    <>
      <button
        type="button"
        className={`reel-fab${mounted && phase !== 'closing' ? ' is-hidden' : ''}`}
        aria-label="Play PRIX demo video"
        onClick={openDemo}
      >
        <ShowreelRing idSuffix="fab" />
        <span className="reel-fab-dot" aria-hidden="true" />
        <svg className="reel-play-tri" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 4.8a.8.8 0 0 1 1.2-.7l11.2 7.2a.8.8 0 0 1 0 1.4L8.2 19.9a.8.8 0 0 1-1.2-.7Z" />
        </svg>
      </button>

      {mounted && (
        <div
          className={`demo-backdrop${phase === 'open' ? ' is-open' : ''}${phase === 'closing' ? ' is-closing' : ''}${pip ? ' is-pip' : ''}`}
          role="dialog"
          aria-modal={!pip}
          aria-label="PRIX product demo video"
          onClick={(e) => {
            if (!pip && e.target === e.currentTarget) closeDemo();
          }}
        >
          <div
            ref={winRef}
            className={`demo-window${isMobile ? ' is-vertical' : ''}${pip ? ' is-pip' : ''}${dragging ? ' is-dragging' : ''}${showIdle ? ' is-idle' : ''}`}
            onPointerMove={() => scheduleIdle(playing)}
            onPointerLeave={() => {
              if (playing && !dragging) {
                if (idleTimer.current) window.clearTimeout(idleTimer.current);
                idleTimer.current = window.setTimeout(() => setIdle(true), 600);
              }
            }}
          >
            <div
              className="demo-stage"
              onClick={onStageClick}
              onPointerDown={onPointerDown(true)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <video
                key={src}
                ref={videoRef}
                className="demo-video"
                src={src}
                poster={isMobile ? undefined : '/assets/video/poster.jpg'}
                playsInline
                preload="metadata"
                onPlay={() => {
                  setPlaying(true);
                  setEnded(false);
                  scheduleIdle(true);
                }}
                onPause={() => {
                  setPlaying(false);
                  scheduleIdle(false);
                }}
                onEnded={() => {
                  setPlaying(false);
                  setEnded(true);
                  scheduleIdle(false);
                }}
                onWaiting={() => setBuffering(true)}
                onPlaying={() => setBuffering(false)}
                onCanPlay={() => setBuffering(false)}
                onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              />

              {/* Floating top vignette bar — fades away smoothly during playback */}
              <div
                className="demo-top-chrome"
                onPointerDown={onPointerDown(false)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onDoubleClick={resetPosition}
                title={isMobile ? undefined : 'Drag to move · Double-click to center'}
              >
                <div className="dm-meta">
                  <span className="demo-live-dot" aria-hidden="true" />
                  <span className="demo-title">
                    PRIX Demo · {isMobile ? '9:16' : '16:9'}
                  </span>
                </div>

                {!isMobile && <span className="demo-grip-pill" aria-hidden="true" />}

                <div className="demo-win-actions">
                  <button
                    type="button"
                    className="demo-icon-btn"
                    aria-label={pip ? 'Expand player' : 'Minimize to corner'}
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePip();
                    }}
                  >
                    {pip ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 3H3v6m12-6h6v6m0 6v6h-6M3 15v6h6" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <rect x="12" y="12" width="7" height="6" rx="1" fill="currentColor" stroke="none" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    className="demo-icon-btn close"
                    aria-label="Close demo video"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeDemo();
                    }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m6 6 12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Buffering spinner */}
              {buffering && playing && <span className="demo-buffering" aria-hidden="true" />}

              {/* Center play / replay glass trigger */}
              {(!playing || ended) && (
                <button
                  type="button"
                  className="demo-center-btn"
                  aria-label={ended ? 'Replay demo video' : 'Play demo video'}
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                  }}
                >
                  {ended ? (
                    <svg className="is-replay" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 4.8a.8.8 0 0 1 1.2-.7l11.2 7.2a.8.8 0 0 1 0 1.4L8.2 19.9a.8.8 0 0 1-1.2-.7Z" />
                    </svg>
                  )}
                </button>
              )}

              {/* Ambient bottom progress hairline visible when controls auto-hide */}
              <div className="demo-ambient-progress" aria-hidden="true">
                <div className="demo-ambient-fill" style={{ width: `${pct}%` }} />
              </div>

              {/* Floating bottom glass controls overlay */}
              <div
                className="demo-bottom-chrome"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div
                  className="demo-scrub-wrap"
                  onMouseMove={onScrubMove}
                  onMouseLeave={() => setHoverTime(null)}
                >
                  {hoverTime && (
                    <span
                      className="demo-scrub-tip"
                      style={{ left: `${Math.max(4, Math.min(96, hoverTime.pct))}%` }}
                    >
                      {fmtTime(hoverTime.sec)}
                    </span>
                  )}
                  <input
                    type="range"
                    min={0}
                    max={totalDur}
                    step={0.05}
                    value={current}
                    aria-label="Seek demo video"
                    style={{ '--progress': `${pct}%` } as React.CSSProperties}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setCurrent(next);
                      setEnded(false);
                      if (videoRef.current) videoRef.current.currentTime = next;
                      scheduleIdle(playing);
                    }}
                  />
                </div>

                <div className="demo-controls-row">
                  <div className="demo-ctrl-left">
                    <button
                      type="button"
                      className="demo-ctrl-btn"
                      aria-label={playing ? 'Pause' : 'Play'}
                      onClick={togglePlay}
                    >
                      {playing ? (
                        <svg className="filled" viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="6" y="5" width="4" height="14" rx="1" />
                          <rect x="14" y="5" width="4" height="14" rx="1" />
                        </svg>
                      ) : (
                        <svg className="filled" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M7 4.8a.8.8 0 0 1 1.2-.7l11.2 7.2a.8.8 0 0 1 0 1.4L8.2 19.9a.8.8 0 0 1-1.2-.7Z" />
                        </svg>
                      )}
                    </button>

                    <button
                      type="button"
                      className="demo-ctrl-btn"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                      onClick={toggleMute}
                    >
                      {muted ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M11 5 6 9H2v6h4l5 4V5ZM22 9l-6 6m0-6 6 6" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M11 5 6 9H2v6h4l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
                        </svg>
                      )}
                    </button>

                    <span className="demo-time">
                      {fmtTime(current)} <span>/ {fmtTime(totalDur)}</span>
                    </span>
                  </div>

                  <div className="demo-ctrl-right">
                    <button
                      type="button"
                      className="demo-speed-btn"
                      aria-label={`Playback speed ${SPEEDS[speedIdx]}x`}
                      onClick={cycleSpeed}
                    >
                      {SPEEDS[speedIdx]}×
                    </button>

                    <button
                      type="button"
                      className="demo-ctrl-btn"
                      aria-label="Fullscreen"
                      onClick={toggleFullscreen}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
