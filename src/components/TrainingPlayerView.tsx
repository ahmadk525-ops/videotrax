import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  AI_CATEGORIES,
  COMPLETION_THRESHOLD,
  CREDIT_MULTIPLIER,
  type ClassroomRecord,
  type UserProfile,
  type UserRole,
  type UserTrainingLogEntry,
  type VideoSuggestion,
} from '../types';
import { logTrainingCompletion } from '../lib/api';
import { formatClockTimer, formatDurationHMS } from '../utils/time';
import { EmptyStateIllustration } from './Illustrations';
import { YouTubeThumbnail } from './YouTubeThumbnail';

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: { target: YTPlayer }) => void;
            onStateChange?: (event: { data: number; target: YTPlayer }) => void;
          };
        }
      ) => YTPlayer;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayer {
  getDuration: () => number;
  getPlayerState: () => number;
  getVideoData?: () => { title?: string; author?: string; video_id?: string };
  pauseVideo: () => void;
  destroy: () => void;
}

let ytApiLoadPromise: Promise<void> | null = null;

export function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) {
    return Promise.resolve();
  }
  if (ytApiLoadPromise) return ytApiLoadPromise;

  ytApiLoadPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    } else if (window.YT && window.YT.Player) {
      resolve();
    }
  });

  return ytApiLoadPromise;
}

interface TrainingPlayerViewProps {
  user: UserProfile;
  role: UserRole;
  activeClassroomId: string;
  classrooms: ClassroomRecord[];
  suggestions: VideoSuggestion[];
  myLogs: UserTrainingLogEntry[];
  onRefreshWorkspace: () => Promise<void>;
  onNavigateSuggest: () => void;
}

type PlayerStatusLabel =
  | 'Ready to Play'
  | 'Tracking Active'
  | 'Paused'
  | 'Buffering'
  | 'Paused — Tab Hidden'
  | 'Completed'
  | 'Already Credited — Replay';

export function TrainingPlayerView({
  user,
  role,
  activeClassroomId,
  classrooms,
  suggestions,
  myLogs,
  onRefreshWorkspace,
  onNavigateSuggest,
}: TrainingPlayerViewProps) {
  const [classroomFilter, setClassroomFilter] = useState<string>(activeClassroomId || 'ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');

  const [detectedDuration, setDetectedDuration] = useState<number>(0);
  const [activePlaySeconds, setActivePlaySeconds] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [isLoggingCompletion, setIsLoggingCompletion] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<{
    type: 'success' | 'replay' | 'error';
    message: string;
  } | null>(null);

  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerInstanceRef = useRef<YTPlayer | null>(null);
  const completionSubmittedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (activeClassroomId) {
      setClassroomFilter(activeClassroomId);
    }
  }, [activeClassroomId]);

  const approvedVideos = useMemo(() => {
    return suggestions.filter((s) => {
      if (s.status !== 'Approved') return false;
      if (role === 'staff' && activeClassroomId && s.classroomId !== activeClassroomId) {
        return false;
      }
      if (role === 'supervisor' && classroomFilter !== 'ALL' && s.classroomId !== classroomFilter) {
        return false;
      }
      if (categoryFilter !== 'ALL' && s.aiCategory !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.videoTitle.toLowerCase().includes(q) ||
          s.aiCategory.toLowerCase().includes(q) ||
          s.username.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [suggestions, role, activeClassroomId, classroomFilter, categoryFilter, searchQuery]);

  const activeVideo = useMemo(() => {
    if (approvedVideos.length === 0) return null;
    return approvedVideos.find((v) => v.requestId === selectedVideoId) || approvedVideos[0];
  }, [approvedVideos, selectedVideoId]);

  const creditedVideoIds = useMemo(() => {
    return new Set(myLogs.map((l) => l.videoId).filter(Boolean));
  }, [myLogs]);

  const isAlreadyCredited = Boolean(activeVideo && creditedVideoIds.has(activeVideo.videoId));

  useEffect(() => {
    const onVisibilityChange = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsTabHidden(hidden);
      if (hidden && playerInstanceRef.current) {
        try {
          playerInstanceRef.current.pauseVideo();
        } catch {
          // Ignore
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    if (!activeVideo || !playerMountRef.current) return;

    let cancelled = false;
    setActivePlaySeconds(0);
    setDetectedDuration(activeVideo.durationSeconds);
    setIsPlaying(false);
    setIsBuffering(false);
    setCompletionBanner(null);
    completionSubmittedForRef.current = null;

    const mountNode = playerMountRef.current;
    mountNode.innerHTML = '';
    const innerTarget = document.createElement('div');
    innerTarget.className = 'w-full h-full';
    mountNode.appendChild(innerTarget);

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !window.YT?.Player) return;

      const ytPlayer = new window.YT.Player(innerTarget, {
        videoId: activeVideo.videoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            const dur = Math.floor(event.target.getDuration() || 0);
            if (dur > 0) {
              setDetectedDuration(dur);
            }
          },
          onStateChange: (event) => {
            if (cancelled || !window.YT) return;
            const state = event.data;
            const dur = Math.floor(event.target.getDuration() || 0);
            if (dur > 0) {
              setDetectedDuration(dur);
            }

            if (state === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setIsBuffering(false);
            } else if (state === window.YT.PlayerState.BUFFERING) {
              setIsPlaying(false);
              setIsBuffering(true);
            } else {
              setIsPlaying(false);
              setIsBuffering(false);
            }
          },
        },
      });

      playerInstanceRef.current = ytPlayer;
    });

    return () => {
      cancelled = true;
      if (playerInstanceRef.current) {
        try {
          playerInstanceRef.current.destroy();
        } catch {
          // Ignore
        }
        playerInstanceRef.current = null;
      }
      mountNode.innerHTML = '';
    };
  }, [activeVideo?.requestId, activeVideo?.videoId]);

  useEffect(() => {
    if (!activeVideo || !isPlaying || isTabHidden || isBuffering) return;

    const timer = window.setInterval(() => {
      setActivePlaySeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeVideo?.requestId, isPlaying, isTabHidden, isBuffering]);

  const effectiveDuration = Math.max(1, detectedDuration || activeVideo?.durationSeconds || 1);
  const requiredSeconds = Math.ceil(effectiveDuration * COMPLETION_THRESHOLD);
  const creditSeconds = effectiveDuration * CREDIT_MULTIPLIER;
  const watchPercent = Math.min(100, Math.round((activePlaySeconds / requiredSeconds) * 100));

  useEffect(() => {
    if (!activeVideo || isAlreadyCredited) return;
    if (activePlaySeconds < requiredSeconds) return;
    if (completionSubmittedForRef.current === activeVideo.requestId) return;

    completionSubmittedForRef.current = activeVideo.requestId;
    setIsLoggingCompletion(true);

    logTrainingCompletion({
      classroomId: activeVideo.classroomId,
      username: user.name,
      requestId: activeVideo.requestId,
      activePlaySeconds,
      detectedDurationSeconds: effectiveDuration,
    })
      .then(async (res) => {
        if (res.alreadyCredited) {
          setCompletionBanner({
            type: 'replay',
            message:
              'Already Credited — Replay. This video was already logged (0 additional credit awarded).',
          });
        } else {
          setCompletionBanner({
            type: 'success',
            message: `90% watch threshold verified! Logged ${res.entry.trainingTimeFormatted} (3x credit) to ${user.name}'s training log. New total: ${res.totalCreditFormatted}.`,
          });
        }
        await onRefreshWorkspace();
      })
      .catch((err: unknown) => {
        completionSubmittedForRef.current = null;
        setCompletionBanner({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Could not log completion. Keep this tab open and try again.',
        });
      })
      .finally(() => {
        setIsLoggingCompletion(false);
      });
  }, [
    activeVideo,
    isAlreadyCredited,
    activePlaySeconds,
    requiredSeconds,
    user.name,
    effectiveDuration,
    onRefreshWorkspace,
  ]);

  let statusLabel: PlayerStatusLabel = 'Ready to Play';
  if (isAlreadyCredited) {
    statusLabel = 'Already Credited — Replay';
  } else if (activePlaySeconds >= requiredSeconds) {
    statusLabel = 'Completed';
  } else if (isTabHidden) {
    statusLabel = 'Paused — Tab Hidden';
  } else if (isBuffering) {
    statusLabel = 'Buffering';
  } else if (isPlaying) {
    statusLabel = 'Tracking Active';
  } else if (activePlaySeconds > 0) {
    statusLabel = 'Paused';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search approved AI training videos..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-sm text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {role === 'supervisor' && (
            <select
              value={classroomFilter}
              onChange={(e) => setClassroomFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
              aria-label="Filter by Classroom ID"
            >
              <option value="ALL">All Classrooms</option>
              {classrooms.map((c) => (
                <option key={c.classroomId} value={c.classroomId}>
                  {c.classroomId} · {c.classroomName}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Topics
            </button>
            {AI_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.replace('AI ', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!activeVideo ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <EmptyStateIllustration />
          <h3 className="mt-4 text-lg font-semibold text-slate-900">
            No approved training videos yet
          </h3>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Videos suggested by staff or supervisors appear here once a Supervisor approves them in
            the Approval Queue.
          </p>
          <button
            type="button"
            onClick={onNavigateSuggest}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            Suggest a Training Video
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="aspect-video w-full bg-slate-950">
              <div ref={playerMountRef} className="w-full h-full" />
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-slate-700">{activeVideo.classroomId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeVideo.aiCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span>Suggested by {activeVideo.username}</span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900 leading-snug">
                    {activeVideo.videoTitle}
                  </h2>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 ${
                    isAlreadyCredited
                      ? 'bg-slate-100 text-slate-700'
                      : statusLabel === 'Tracking Active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : statusLabel === 'Paused — Tab Hidden'
                      ? 'bg-amber-50 text-amber-800'
                      : statusLabel === 'Completed'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isAlreadyCredited ? (
                    <RotateCcw className="h-3.5 w-3.5" />
                  ) : statusLabel === 'Tracking Active' ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : statusLabel === 'Paused — Tab Hidden' ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : statusLabel === 'Completed' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                  <span>{statusLabel}</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700">
                    Active Watch Progress toward 90% Threshold
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatClockTimer(activePlaySeconds)} / {formatClockTimer(requiredSeconds)} (
                    {isAlreadyCredited ? 'Already Credited' : `${watchPercent}%`})
                  </span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isAlreadyCredited
                        ? 'bg-slate-400'
                        : watchPercent >= 100
                        ? 'bg-emerald-600'
                        : 'bg-indigo-600'
                    }`}
                    style={{ width: `${isAlreadyCredited ? 100 : watchPercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4 pt-2">
                  <div>
                    <p className="text-xs text-slate-500">Video Duration</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatDurationHMS(effectiveDuration)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">3x Credit Value</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-indigo-600 tabular-nums">
                      {isAlreadyCredited ? '0h 0m 0s (Replay)' : formatDurationHMS(creditSeconds)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Required Active Watch</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatDurationHMS(requiredSeconds)}
                    </p>
                  </div>
                </div>
              </div>

              {isLoggingCompletion && (
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-sm text-indigo-800">
                  Recording verified 3x training credit...
                </div>
              )}

              {completionBanner && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm ${
                    completionBanner.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : completionBanner.type === 'replay'
                      ? 'bg-slate-100 border-slate-200 text-slate-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {completionBanner.message}
                </div>
              )}

              {activeVideo.notes && (
                <div className="border-t border-slate-100 pt-4 text-sm text-slate-600">
                  <span className="font-medium text-slate-900">Notes: </span>
                  {activeVideo.notes}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Approved Catalog ({approvedVideos.length})
              </h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">3x Credits</span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
              {approvedVideos.map((video) => {
                const isSelected = video.requestId === activeVideo.requestId;
                const credited = creditedVideoIds.has(video.videoId);
                return (
                  <button
                    key={video.requestId}
                    type="button"
                    onClick={() => setSelectedVideoId(video.requestId)}
                    className={`w-full text-left p-3.5 flex gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <YouTubeThumbnail
                      videoId={video.videoId}
                      title={video.videoTitle}
                      className="w-28 aspect-video rounded-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
                        {video.videoTitle}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">
                          {formatDurationHMS(video.durationSeconds)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-indigo-600 font-medium tabular-nums">
                          +{formatDurationHMS(video.creditSeconds)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                        {credited ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Already Credited
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {video.aiCategory.replace('AI ', '')}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
