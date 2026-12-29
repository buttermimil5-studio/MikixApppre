'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Music,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Disc3,
  ChevronDown,
  ChevronUp,
  SkipForward,
  SkipBack,
  Video,
} from 'lucide-react';
import { playBubblePop } from '@/lib/soundEffects';
import { getActiveMusicTracks } from '@/lib/actions/adminActions';
import { isYouTubeUrl, extractYouTubeVideoId } from '@/lib/youtube';

interface YTPlayerInstance {
  loadVideoById?: (videoId: string) => void;
  cueVideoById?: (videoId: string) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  setVolume?: (volume: number) => void;
  mute?: () => void;
  unMute?: () => void;
}

interface YTEvent {
  target: YTPlayerInstance;
  data: number;
}

interface TrackItem {
  title: string;
  artist?: string;
  url: string;
}

declare global {
  interface Window {
    YT?: {
      Player?: new (
        elementId: string,
        config: {
          height: string;
          width: string;
          videoId: string;
          playerVars: Record<string, string | number>;
          events: {
            onReady: (event: YTEvent) => void;
            onStateChange: (event: YTEvent) => void;
            onError: (event: YTEvent) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const DEFAULT_PLAYLIST: TrackItem[] = [
  {
    title: 'Warm Cinnamon Bakery Lo-fi',
    artist: 'Miki Cafe Studio',
    url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
  },
  {
    title: 'Cozy Morning Coffee',
    artist: 'Miki Cafe Studio',
    url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=cozy-lounge-10284.mp3',
  },
];

export function BakeryMusicPlayer() {
  const [playlist, setPlaylist] = useState<TrackItem[]>(DEFAULT_PLAYLIST);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [isMuted, setIsMuted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef<boolean>(false);
  const ytInitStartedRef = useRef<boolean>(false);
  const pendingPlayYtIdRef = useRef<string | null>(null);
  const playlistRef = useRef<TrackItem[]>(DEFAULT_PLAYLIST);
  const isMutedRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(0.35);
  const isPlayingRef = useRef<boolean>(false);
  const errorStreakRef = useRef<number>(0);

  useEffect(() => {
    playlistRef.current = playlist;
  }, [playlist]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Load playlist from database
  useEffect(() => {
    let cancelled = false;
    getActiveMusicTracks()
      .then((tracks) => {
        if (!cancelled && tracks && tracks.length > 0) {
          setPlaylist(tracks);
        }
      })
      .catch((err) => {
        console.debug('Failed to load dynamic tracks, using fallback', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentTrack = playlist[trackIndex % playlist.length] || DEFAULT_PLAYLIST[0];
  const isCurrentYT = isYouTubeUrl(currentTrack?.url);
  const currentYtId = extractYouTubeVideoId(currentTrack?.url);

  // Initialize YouTube Iframe API whenever a YouTube track actually becomes active
  useEffect(() => {
    if (typeof window === 'undefined' || !isCurrentYT || !currentYtId) return;
    if (ytPlayerRef.current || ytInitStartedRef.current) return;

    let pollInterval: ReturnType<typeof setInterval> | null = null;
    ytInitStartedRef.current = true;

    const setupPlayer = () => {
      if (window.YT?.Player && !ytPlayerRef.current) {
        try {
          ytPlayerRef.current = new window.YT.Player('bakery-yt-player-iframe', {
            height: '200',
            width: '200',
            videoId: pendingPlayYtIdRef.current || currentYtId,
            playerVars: {
              autoplay: pendingPlayYtIdRef.current ? 1 : 0,
              controls: 0,
              disablekb: 1,
              fs: 0,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (event: YTEvent) => {
                ytReadyRef.current = true;
                if (isMutedRef.current) {
                  event.target.mute?.();
                } else {
                  event.target.unMute?.();
                  event.target.setVolume?.(volumeRef.current * 100);
                }
                if (pendingPlayYtIdRef.current) {
                  const idToPlay = pendingPlayYtIdRef.current;
                  pendingPlayYtIdRef.current = null;
                  event.target.loadVideoById?.(idToPlay);
                  event.target.playVideo?.();
                }
              },
              onStateChange: (event: YTEvent) => {
                const total = Math.max(1, playlistRef.current.length);
                if (event.data === 0) {
                  // ENDED
                  errorStreakRef.current = 0;
                  setTrackIndex((prev) => (prev + 1) % total);
                } else if (event.data === 1) {
                  // PLAYING
                  errorStreakRef.current = 0;
                  setStatusNotice(null);
                  setIsPlaying(true);
                } else if (event.data === 2) {
                  // PAUSED
                  setIsPlaying(false);
                }
              },
              onError: (err: YTEvent) => {
                console.warn('YouTube Player error code:', err.data);
                errorStreakRef.current += 1;
                const total = Math.max(1, playlistRef.current.length);
                if (errorStreakRef.current >= total) {
                  // Prevent infinite skip loop if all tracks forbid embedding
                  errorStreakRef.current = 0;
                  setIsPlaying(false);
                  setStatusNotice('เพลงนี้ถูกจำกัดการเล่นนอก YouTube');
                } else {
                  setStatusNotice('ข้ามเพลงที่เล่นไม่ได้อัตโนมัติ');
                  setTrackIndex((prev) => (prev + 1) % total);
                }
              },
            },
          });
        } catch (e) {
          ytInitStartedRef.current = false;
          console.debug('YouTube player init delayed', e);
        }
      }
    };

    if (!window.YT) {
      const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }
    }

    if (window.YT?.Player) {
      setupPlayer();
    } else {
      pollInterval = setInterval(() => {
        if (window.YT?.Player) {
          setupPlayer();
          if (pollInterval) clearInterval(pollInterval);
        }
      }, 200);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [isCurrentYT, currentYtId]);

  // Sync volume / mute across both players
  useEffect(() => {
    const targetVol = isMuted ? 0 : volume;
    if (audioRef.current) {
      audioRef.current.volume = targetVol;
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        if (isMuted) {
          ytPlayerRef.current.mute?.();
        } else {
          ytPlayerRef.current.unMute?.();
          ytPlayerRef.current.setVolume?.(volume * 100);
        }
      } catch (err) {
        console.debug('YT volume error', err);
      }
    }
  }, [volume, isMuted]);

  // Handle track index / playlist changes
  useEffect(() => {
    if (!currentTrack) return;

    if (isCurrentYT && currentYtId) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          if (isPlayingRef.current) {
            ytPlayerRef.current.loadVideoById?.(currentYtId);
            ytPlayerRef.current.playVideo?.();
          } else {
            ytPlayerRef.current.cueVideoById?.(currentYtId);
          }
        } catch (err) {
          console.debug('YT load video error', err);
        }
      } else if (isPlayingRef.current) {
        pendingPlayYtIdRef.current = currentYtId;
      }
    } else {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo?.();
        } catch (err) {
          console.debug('YT pause error', err);
        }
      }
      if (audioRef.current) {
        audioRef.current.src = currentTrack.url;
        if (isPlayingRef.current) {
          audioRef.current.play().catch(console.debug);
        }
      }
    }
  }, [trackIndex, playlist, currentTrack, isCurrentYT, currentYtId]);

  const togglePlay = () => {
    playBubblePop(600);
    setStatusNotice(null);

    if (isCurrentYT && currentYtId) {
      if (isPlaying) {
        pendingPlayYtIdRef.current = null;
        try {
          ytPlayerRef.current?.pauseVideo?.();
        } catch (e) {
          console.debug(e);
        }
        setIsPlaying(false);
      } else {
        if (audioRef.current) audioRef.current.pause();
        errorStreakRef.current = 0;

        if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.loadVideoById?.(currentYtId);
            ytPlayerRef.current.playVideo?.();
            setIsPlaying(true);
          } catch (e) {
            console.debug(e);
          }
        } else {
          // Player is still booting up — queue auto-play immediately upon onReady
          pendingPlayYtIdRef.current = currentYtId;
          setStatusNotice('กำลังโหลดเพลงจาก YouTube...');
          setIsPlaying(true);
        }
      }
    } else {
      if (!audioRef.current) return;
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        try {
          ytPlayerRef.current?.pauseVideo?.();
        } catch (e) {
          console.debug(e);
        }
        audioRef.current
          .play()
          .then(() => {
            setIsPlaying(true);
          })
          .catch((err) => {
            console.debug('Audio play deferred', err);
            setStatusNotice('ไม่สามารถเล่นไฟล์เสียงนี้ได้');
          });
      }
    }
  };

  const handleEnded = () => {
    setTrackIndex((prev) => (prev + 1) % playlist.length);
  };

  const handleNextTrack = () => {
    playBubblePop();
    setStatusNotice(null);
    errorStreakRef.current = 0;
    setTrackIndex((prev) => (prev + 1) % playlist.length);
  };

  const handlePrevTrack = () => {
    playBubblePop();
    setStatusNotice(null);
    errorStreakRef.current = 0;
    setTrackIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
  };

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 z-40">
      {/* HTML5 Audio Player for MP3 files */}
      <audio
        ref={audioRef}
        src={isCurrentYT ? undefined : currentTrack.url}
        loop={playlist.length === 1 && !isCurrentYT}
        onEnded={handleEnded}
        preload="none"
      />

      {/* Off-screen YouTube background player (200x200 so browsers allow audio playback reliably) */}
      <div
        className="fixed -left-[9999px] bottom-0 w-[200px] h-[200px] pointer-events-none"
        aria-hidden="true"
      >
        <div id="bakery-yt-player-iframe" />
      </div>

      {/* Expanded Control Box */}
      {isExpanded && (
        <div className="mb-2 p-3 bg-[#FDFBF7]/95 backdrop-blur-md rounded-2xl border border-[#5D4037]/15 shadow-xl w-64 text-[#5D4037] animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-[#5D4037]/10">
            <div className="flex items-center gap-2">
              <Disc3 className={`w-4 h-4 text-[#D97706] ${isPlaying ? 'animate-spin' : ''}`} />
              <span className="text-xs font-semibold">เพลงบรรเลงคาเฟ่</span>
            </div>
            <button
              onClick={() => {
                playBubblePop();
                setIsExpanded(false);
              }}
              className="text-[#8D6E63] hover:text-[#5D4037] p-1"
              aria-label="ย่อแผงควบคุม"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <div className="py-2 flex items-center justify-between">
            <div className="truncate flex-1 mr-2">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-medium truncate text-[#5D4037]">{currentTrack.title}</p>
                {isCurrentYT && (
                  <span className="text-[9px] font-extrabold text-red-600 bg-red-50 px-1.5 py-0.2 rounded-md border border-red-200 flex-shrink-0 flex items-center gap-0.5">
                    <Video className="w-2.5 h-2.5" />
                    <span>YouTube</span>
                  </span>
                )}
              </div>
              <p className="text-[10px] text-[#8D6E63]">{currentTrack.artist}</p>
              {statusNotice && (
                <p className="text-[10px] text-[#B6715C] font-medium mt-0.5">{statusNotice}</p>
              )}
            </div>
            {playlist.length > 1 && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={handlePrevTrack}
                  className="p-1 hover:bg-[#5D4037]/10 rounded-full text-[#8D6E63] hover:text-[#5D4037] transition-colors"
                  title="เพลงก่อนหน้า"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleNextTrack}
                  className="p-1 hover:bg-[#5D4037]/10 rounded-full text-[#8D6E63] hover:text-[#5D4037] transition-colors"
                  title="เพลงถัดไป"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Volume Slider */}
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => {
                playBubblePop();
                setIsMuted(!isMuted);
              }}
              className="text-[#8D6E63] hover:text-[#5D4037]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-full h-1 bg-[#5D4037]/20 rounded-lg appearance-none cursor-pointer accent-[#D97706]"
            />
            <span className="text-[10px] font-mono text-[#8D6E63] w-6 text-right">
              {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
            </span>
          </div>
        </div>
      )}

      {/* Main Pill Button */}
      <div className="flex items-center bg-[#FDFBF7]/95 backdrop-blur-md rounded-full border border-[#5D4037]/15 shadow-lg p-1.5 gap-1.5 text-[#5D4037]">
        <button
          onClick={togglePlay}
          className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 ${
            isPlaying
              ? 'bg-[#5D4037] text-white shadow-sm'
              : 'bg-[#5D4037]/10 text-[#5D4037] hover:bg-[#5D4037]/20'
          }`}
          title={isPlaying ? 'หยุดเพลงชั่วคราว' : 'เปิดเพลงคาเฟ่'}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 ml-0.5" />
          )}
        </button>

        <button
          onClick={() => {
            playBubblePop();
            setIsExpanded(!isExpanded);
          }}
          className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium hover:bg-[#5D4037]/5 rounded-full transition-colors"
        >
          {isCurrentYT ? (
            <Video className={`w-3.5 h-3.5 ${isPlaying ? 'text-[#DC2626]' : 'text-[#8D6E63]'}`} />
          ) : (
            <Music className={`w-3.5 h-3.5 ${isPlaying ? 'text-[#D97706]' : 'text-[#8D6E63]'}`} />
          )}
          <span className="hidden sm:inline text-xs">
            {isPlaying ? 'กำลังเล่นเพลง' : 'เปิดเพลง'}
          </span>
          {isExpanded ? (
            <ChevronDown className="w-3 h-3 text-[#8D6E63]" />
          ) : (
            <ChevronUp className="w-3 h-3 text-[#8D6E63]" />
          )}
        </button>
      </div>
    </div>
  );
}
