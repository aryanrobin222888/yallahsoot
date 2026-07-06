"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import {
  Settings,
  Check,
  Maximize,
  Minimize,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RefreshCw,
} from "lucide-react";

export default function VideoPlayer({ signedUrl, slug, poster }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const hideTimerRef = useRef(null);
  const volBarRef = useRef(null);
  const currentUrlRef = useRef(signedUrl);
  const refreshAttemptsRef = useRef(0);
  const networkRetryCountRef = useRef(0);
  const retryTimeoutRef = useRef(null);
  const spinnerTimeoutRef = useRef(null);
  const stuckRetryTimeoutRef = useRef(null);
  const isBufferingRef = useRef(!!signedUrl);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(!!signedUrl);

  const setBuffering = useCallback((val) => {
    isBufferingRef.current = val;
    setIsBuffering(val);
  }, []);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showUnmuteHint, setShowUnmuteHint] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [controlsLocked, setControlsLocked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qualities, setQualities] = useState([]);
  const [currentQuality, setCurrentQuality] = useState(-1);
  const [streamError, setStreamError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showRetryHint, setShowRetryHint] = useState(false);

  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3500);
  }, [isPlaying]);

  const refreshSignedUrl = useCallback(async () => {
    try {
      const res = await fetch(`/api/refresh-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.url || null;
    } catch (e) {
      return null;
    }
  }, [slug]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setBuffering(true);
    setStreamError(false);
    setShowRetryHint(false);

    if (stuckRetryTimeoutRef.current) clearTimeout(stuckRetryTimeoutRef.current);

    if (spinnerTimeoutRef.current) clearTimeout(spinnerTimeoutRef.current);
    spinnerTimeoutRef.current = setTimeout(() => {
      if (isBufferingRef.current) {
        setBuffering(false);
        setStreamError(true);
      }
    }, 15000);

    const url = currentUrlRef.current;
    if (hlsRef.current) {
      hlsRef.current.loadSource(url);
      hlsRef.current.startLoad();
    } else {
      const video = videoRef.current;
      if (video) {
        video.load();
        video.play().catch(() => {});
      }
    }
    setTimeout(() => setIsRefreshing(false), 1200);
  }, [setBuffering]);

  // Initialize HLS
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !signedUrl) return;

    let cancelled = false;
    currentUrlRef.current = signedUrl;

    if (spinnerTimeoutRef.current) clearTimeout(spinnerTimeoutRef.current);
    spinnerTimeoutRef.current = setTimeout(() => {
      if (!cancelled && isBufferingRef.current) {
        setBuffering(false);
        setStreamError(true);
      }
    }, 15000);

    function initStream() {
      if (cancelled) return;

      if (Hls.isSupported()) {
        const hls = new Hls({
          capLevelToPlayerSize: true,
          abrEwmaDefaultEstimate: 5000000,
          maxBufferLength: 10,
          maxMaxBufferLength: 30,
          maxBufferSize: 30 * 1000 * 1000,
          liveSyncDurationCount: 2,
          liveMaxLatencyDurationCount: 5,
          fragLoadingMaxRetry: 3,
          manifestLoadingMaxRetry: 3,
          levelLoadingMaxRetry: 3,
        });

        hlsRef.current = hls;

        const win = window;
        const useP2P = typeof window !== "undefined" && win.P2PEngineHls?.isSupported();
        if (useP2P) {
          try {
            new win.P2PEngineHls(hls, {
              logLevel: 'none',
              token: 'ZRIuQBfvg',
              trackerZone: 'eu',
            });
            console.log("[P2P] CDNBye engine attached.");
          } catch (e) {
            console.error("[P2P] Attachment failed:", e);
          }
        }

        hls.loadSource(currentUrlRef.current);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          refreshAttemptsRef.current = 0;
          networkRetryCountRef.current = 0;

          if (spinnerTimeoutRef.current) {
            clearTimeout(spinnerTimeoutRef.current);
            spinnerTimeoutRef.current = null;
          }
          setBuffering(false);
          const availableQualities = data.levels.map((l, index) => ({
            id: index,
            height: l.height,
            bitrate: l.bitrate,
            label: l.height >= 720 ? "HD" : l.height >= 480 ? "SD" : "Low",
          }));
          setQualities(availableQualities.reverse());

          if (video) {
            video.muted = false;
            video.play()
              .then(() => {
                setIsPlaying(true);
              })
              .catch((err) => {
                console.log("[VideoPlayer] Play requires click interaction:", err);
              });
          }
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR: {
                const status = data.response?.code;
                if (status === 403 || status === 410) {
                  if (refreshAttemptsRef.current >= 3) {
                    setStreamError(true);
                    setBuffering(false);
                    return;
                  }
                  refreshAttemptsRef.current += 1;
                  
                  if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
                  retryTimeoutRef.current = setTimeout(() => {
                    refreshSignedUrl().then((newUrl) => {
                      if (newUrl && hlsRef.current && !cancelled) {
                        currentUrlRef.current = newUrl;
                        hlsRef.current.loadSource(newUrl);
                        hlsRef.current.startLoad();
                      } else {
                        setStreamError(true);
                        setBuffering(false);
                      }
                    });
                  }, 2000);
                  return;
                }
                
                if (networkRetryCountRef.current >= 5) {
                  setStreamError(true);
                  setBuffering(false);
                  return;
                }
                networkRetryCountRef.current += 1;
                
                if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = setTimeout(() => {
                  if (hlsRef.current && !cancelled) {
                    hlsRef.current.startLoad();
                  }
                }, 2500);
                break;
              }
              case Hls.ErrorTypes.MEDIA_ERROR:
                hls.recoverMediaError();
                break;
              default:
                hls.destroy();
                setStreamError(true);
                setBuffering(false);
                break;
            }
          }
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = currentUrlRef.current;
        video.muted = false;
        video.addEventListener("loadedmetadata", () => {
          setBuffering(false);
          setQualities([{ id: 0, height: 0, bitrate: 0, label: "Auto" }]);
          video.play()
            .then(() => {
              setIsPlaying(true);
            })
            .catch(() => {});
        });
      }
    }

    const onPlaying = () => {
      refreshAttemptsRef.current = 0;
      networkRetryCountRef.current = 0;
    };
    video.addEventListener("playing", onPlaying, { once: true });

    const win = window;
    if (typeof window !== "undefined" && !win.P2PEngineHls) {
      const existingScript = document.getElementById("cdnbye-p2p-script");
      if (!existingScript) {
        const script = document.createElement("script");
        script.id = "cdnbye-p2p-script";
        script.src = "/hlsjs-p2p-engine.min.js";
        script.async = true;
        script.onload = () => {
          if (!cancelled) initStream();
        };
        script.onerror = () => {
          if (!cancelled) initStream();
        };
        document.body.appendChild(script);
      } else {
        existingScript.addEventListener("load", () => {
          if (!cancelled) initStream();
        });
        existingScript.addEventListener("error", () => {
          if (!cancelled) initStream();
        });
      }
    } else {
      initStream();
    }

    return () => {
      cancelled = true;
      video.removeEventListener("playing", onPlaying);
      if (hlsRef.current) hlsRef.current.destroy();
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      if (spinnerTimeoutRef.current) clearTimeout(spinnerTimeoutRef.current);
      if (stuckRetryTimeoutRef.current) clearTimeout(stuckRetryTimeoutRef.current);
      if (video) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [signedUrl, refreshSignedUrl, setBuffering]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    resetHideTimer();
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    if (isMuted) {
      videoRef.current.muted = false;
      videoRef.current.volume = volume || 1;
      setIsMuted(false);
      setShowUnmuteHint(false);
    } else {
      videoRef.current.muted = true;
      videoRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const handleQualityChange = (levelIndex) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
      setCurrentQuality(levelIndex);
      setShowSettings(false);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      const container = containerRef.current;
      if (container?.requestFullscreen) {
        container.requestFullscreen();
      } else {
        const video = videoRef.current;
        if (video && video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      }
    } else {
      document.exitFullscreen();
    }
  };

  const toggleLandscapeFullscreen = async () => {
    const container = containerRef.current;
    if (!container) return;

    if (document.fullscreenElement) {
      try { screen.orientation?.unlock?.(); } catch (e) { /* ignore */ }
      document.exitFullscreen();
    } else {
      if (container.requestFullscreen) {
        await container.requestFullscreen();
        try {
          await screen.orientation?.lock?.("landscape");
        } catch (e) { /* ignore */ }
      } else {
        const video = videoRef.current;
        if (video && video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      }
    }
  };

  const handleContainerClick = (e) => {
    if (e.target.closest("[data-controls]")) return;
    if (!showControls) {
      resetHideTimer();
      return;
    }
    togglePlay();
  };

  const handleContainerTouch = (e) => {
    if (e.target.closest("[data-controls]")) return;
    if (!showControls && !controlsLocked) {
      setControlsLocked(true);
      resetHideTimer();
      setTimeout(() => setControlsLocked(false), 400);
    }
  };

  const handleContainerMove = () => resetHideTimer();

  if (streamError) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-[#0d1f2d] border border-slate-800 rounded-2xl">
        <p className="text-sm text-slate-400">تعذّر تحميل البث. يرجى المحاولة لاحقاً</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      dir="ltr"
      className="relative w-full h-full bg-black select-none font-sans cursor-pointer overflow-hidden rounded-2xl"
      onClick={handleContainerClick}
      onMouseMove={handleContainerMove}
      onTouchStart={handleContainerTouch}
    >
      <video
        ref={videoRef}
        poster={poster}
        className="w-full h-full object-contain aspect-video"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => {
          setBuffering(true);
          setShowRetryHint(false);
          if (stuckRetryTimeoutRef.current) clearTimeout(stuckRetryTimeoutRef.current);
          stuckRetryTimeoutRef.current = setTimeout(() => {
            if (isBufferingRef.current) {
              if (hlsRef.current) hlsRef.current.startLoad(-1);
              setShowRetryHint(true);
            }
          }, 8000);
        }}
        onPlaying={() => {
          setBuffering(false);
          setShowRetryHint(false);
          if (stuckRetryTimeoutRef.current) {
            clearTimeout(stuckRetryTimeoutRef.current);
            stuckRetryTimeoutRef.current = null;
          }
        }}
        playsInline
        muted={isMuted}
      />

      {/* Buffering spinner */}
      {isBuffering && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 gap-4">
          <div className="relative h-12 w-12 sm:h-14 sm:w-14">
            <div className="absolute inset-0 rounded-full border-[2.5px] border-white/5" />
            <div className="absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-emerald-500 animate-spin" />
          </div>
          {showRetryHint && (
            <button
              data-controls
              className="pointer-events-auto text-xs text-white/70 hover:text-white bg-black/60 hover:bg-black/80 px-4 py-2 rounded-full backdrop-blur-sm border border-white/15 hover:border-white/30 transition-all duration-200 flex items-center gap-2"
              onClick={(e) => { e.stopPropagation(); handleRefresh(); }}
            >
              <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
              التحميل بطيء — اضغط للمحاولة مجدداً
            </button>
          )}
        </div>
      )}

      {/* Unmute banner */}
      {showUnmuteHint && isMuted && (
        <button
          data-controls
          onClick={(e) => { e.stopPropagation(); toggleMute(); }}
          className="absolute top-3 right-3 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 backdrop-blur-sm px-3 py-1.5 text-xs text-white/80 hover:text-white hover:bg-black/80 transition-all"
          aria-label="Unmute"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>اضغط لتشغيل الصوت</span>
        </button>
      )}

      {!isPlaying && !isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="flex h-14 w-14 sm:h-18 sm:w-18 items-center justify-center rounded-full bg-emerald-500/90 shadow-[0_0_30px_rgba(16,185,129,0.4)] backdrop-blur-sm transition-transform duration-200 hover:scale-105 pointer-events-auto cursor-pointer focus:outline-none"
            aria-label="Play stream"
          >
            <Play className="h-5 w-5 sm:h-7 sm:w-7 fill-white text-white ml-0.5" />
          </button>
        </div>
      )}

      {/* Mobile landscape fullscreen button */}
      {!isFullscreen && (
        <button
          data-controls
          onClick={(e) => {
            e.stopPropagation();
            toggleLandscapeFullscreen();
          }}
          className="absolute top-3 left-3 z-30 flex sm:hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 backdrop-blur-sm text-white/80 active:bg-white/15 transition-all"
          aria-label="Landscape fullscreen"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4.5 h-4.5"
          >
            <rect
              x="5"
              y="3"
              width="14"
              height="18"
              rx="2.5"
              transform="rotate(-45 12 12)"
            />
            <path d="M17.5 3.5a6 6 0 0 1 3 3" />
            <polyline
              points="20.5 3.5 20.5 6.5 17.5 6.5"
              transform="translate(0 -1)"
            />
            <path d="M6.5 20.5a6 6 0 0 1-3-3" />
            <polyline
              points="3.5 20.5 3.5 17.5 6.5 17.5"
              transform="translate(0 1)"
            />
          </svg>
        </button>
      )}

      {/* Bottom controls */}
      <div
        data-controls
        className={`absolute bottom-0 left-0 right-0 z-20 transition-all duration-300 ${
          showControls
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-2 pointer-events-none"
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

        <div className="relative px-3 pb-3 pt-10 sm:px-5 sm:pb-4 sm:pt-14">
          <div className="flex items-center justify-between gap-2">
            {/* Left controls */}
            <div className="flex items-center gap-1.5 sm:gap-3">
              {/* Play/Pause */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/90 hover:text-white hover:bg-white/10 active:bg-white/15 transition-all"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <Pause className="w-4.5 h-4.5 sm:w-5 sm:h-5 fill-current" />
                ) : (
                  <Play className="w-4.5 h-4.5 sm:w-5 sm:h-5 fill-current" />
                )}
              </button>

              {/* Volume */}
              <div className="flex items-center gap-1.5 group/vol">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMute();
                  }}
                  className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center text-white/90 hover:text-white transition-colors"
                  aria-label={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  ) : (
                    <Volume2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  )}
                </button>
                <div className="hidden sm:flex items-center overflow-hidden w-0 group-hover/vol:w-28 transition-all duration-300">
                  <div
                    ref={volBarRef}
                    className="relative w-24 mx-2 h-8 flex items-center cursor-pointer"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      const updateVolume = (clientX) => {
                        const bar = volBarRef.current;
                        if (!bar) return;
                        const rect = bar.getBoundingClientRect();
                        const val = Math.min(
                          Math.max((clientX - rect.left) / rect.width, 0),
                          1
                        );
                        setVolume(val);
                        setIsMuted(val === 0);
                        if (videoRef.current) videoRef.current.volume = val;
                      };
                      updateVolume(e.clientX);
                      const onMove = (ev) => updateVolume(ev.clientX);
                      const onUp = () => {
                        document.removeEventListener("mousemove", onMove);
                        document.removeEventListener("mouseup", onUp);
                      };
                      document.addEventListener("mousemove", onMove);
                      document.addEventListener("mouseup", onUp);
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="absolute left-0 right-0 h-1 rounded-full bg-white/15" />
                    <div
                      className="absolute left-0 h-1 rounded-full bg-emerald-500"
                      style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                    />
                    <div
                      className="absolute w-3 h-3 rounded-full bg-white shadow-[0_0_6px_rgba(16,185,129,0.6)] -translate-x-1/2 transition-transform hover:scale-125"
                      style={{ left: `${(isMuted ? 0 : volume) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="flex items-center gap-1.5 rounded-md bg-red-500/15 border border-red-500/20 px-2 py-1 sm:px-2.5 sm:py-1">
                <div className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse shadow-[0_0_6px_rgba(248,113,113,0.6)]" />
                <span className="text-red-400 text-[10px] sm:text-[11px] font-bold font-mono tracking-wider">
                  LIVE
                </span>
              </div>

              {/* Refresh button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRefresh();
                }}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10 active:bg-white/15 transition-all"
                aria-label="Refresh stream"
                title="Refresh stream"
              >
                <RefreshCw
                  className={`w-4 h-4 sm:w-4.5 sm:h-4.5 transition-transform ${
                    isRefreshing ? "animate-spin" : ""
                  }`}
                />
              </button>

              {/* Quality picker */}
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSettings(!showSettings);
                  }}
                  className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-all ${
                    showSettings
                      ? "text-emerald-400 bg-white/10"
                      : "text-white/70 hover:text-white hover:bg-white/10"
                  }`}
                  aria-label="Quality settings"
                >
                  <Settings className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </button>

                {showSettings && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute bottom-12 right-0 w-44 rounded-xl border border-white/10 bg-[#0c0e18]/95 backdrop-blur-xl shadow-[0_8px_40px_rgba(0,0,0,0.7)] z-50 overflow-hidden"
                  >
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-white/6">
                      <span className="text-[10px] font-semibold text-white/40 uppercase tracking-widest font-mono">
                        الجودة
                      </span>
                      <button
                        onClick={() => setShowSettings(false)}
                        className="text-white/30 hover:text-white text-xs transition-colors"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => handleQualityChange(-1)}
                        className="w-full text-left px-3.5 py-2 flex items-center justify-between text-xs hover:bg-white/6 transition-colors"
                      >
                        <span
                          className={
                            currentQuality === -1
                              ? "text-emerald-400 font-semibold"
                              : "text-white/70"
                          }
                        >
                          تلقائي
                        </span>
                        {currentQuality === -1 && (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </button>

                      {qualities.map((q) => (
                        <button
                          key={q.id}
                          onClick={() => handleQualityChange(q.id)}
                          className="w-full text-left px-3.5 py-2 flex items-center justify-between text-xs hover:bg-white/6 transition-colors"
                        >
                          <span
                            className={
                              currentQuality === q.id
                                ? "text-emerald-400 font-semibold"
                                : "text-white/70"
                            }
                          >
                            {q.height}p
                            {q.label === "HD" && (
                              <span className="inline-block ml-1.5 text-[9px] font-bold text-emerald-400 bg-emerald-500/10 rounded px-1.5 py-0.5">
                                HD
                              </span>
                            )}
                          </span>
                          {currentQuality === q.id && (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Fullscreen */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFullscreen();
                }}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10 active:bg-white/15 transition-all"
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                ) : (
                  <Maximize className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
