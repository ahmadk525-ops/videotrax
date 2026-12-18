import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Link2, Loader2, Send } from 'lucide-react';
import {
  AI_CATEGORIES,
  CREDIT_MULTIPLIER,
  type AICategory,
  type ClassroomRecord,
  type UserProfile,
  type UserRole,
  type VideoSuggestion,
} from '../types';
import { fetchYouTubeMetadata, submitVideoSuggestion } from '../lib/api';
import {
  extractYouTubeVideoId,
  formatDurationHMS,
  parseDurationToSeconds,
} from '../utils/time';
import { loadYouTubeIframeApi } from './TrainingPlayerView';
import { YouTubeThumbnail } from './YouTubeThumbnail';

interface SuggestVideoViewProps {
  user: UserProfile;
  role: UserRole;
  activeClassroomId: string;
  classrooms: ClassroomRecord[];
  suggestions: VideoSuggestion[];
  onSuggestionSubmitted: () => Promise<void>;
}

export function SuggestVideoView({
  user,
  role,
  activeClassroomId,
  classrooms,
  suggestions,
  onSuggestionSubmitted,
}: SuggestVideoViewProps) {
  const [classroomId, setClassroomId] = useState(
    activeClassroomId || classrooms[0]?.classroomId || ''
  );
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [aiCategory, setAiCategory] = useState<AICategory>('AI Software & Models');
  const [durationInput, setDurationInput] = useState('');
  const [durationSeconds, setDurationSeconds] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionSource, setDetectionSource] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const hiddenProbeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeClassroomId) {
      setClassroomId(activeClassroomId);
    }
  }, [activeClassroomId]);

  const parsedVideoId = extractYouTubeVideoId(youtubeUrl);

  useEffect(() => {
    if (!parsedVideoId) {
      setDetectionSource(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsDetecting(true);
      setDetectionSource(null);
      try {
        const meta = await fetchYouTubeMetadata(youtubeUrl);
        if (cancelled) return;
        if (meta.title) {
          setVideoTitle(meta.title);
        }
        if (meta.durationSeconds && meta.durationSeconds > 0) {
          setDurationSeconds(meta.durationSeconds);
          setDurationInput(formatDurationHMS(meta.durationSeconds));
          setDetectionSource('Auto-detected via Google Apps Script');
          setIsDetecting(false);
          return;
        }

        // Free client-side YouTube IFrame Player API detection (no API key required)
        await loadYouTubeIframeApi();
        if (cancelled || !window.YT?.Player || !hiddenProbeRef.current) {
          setDetectionSource('Enter duration manually (e.g., 12m 30s)');
          setIsDetecting(false);
          return;
        }

        hiddenProbeRef.current.innerHTML = '';
        const target = document.createElement('div');
        hiddenProbeRef.current.appendChild(target);

        const probePlayer = new window.YT.Player(target, {
          videoId: parsedVideoId,
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const dur = Math.floor(event.target.getDuration() || 0);
              const playerTitle = event.target.getVideoData?.()?.title;
              if (playerTitle && !meta.title) {
                setVideoTitle(playerTitle);
              }
              if (dur > 0) {
                setDurationSeconds(dur);
                setDurationInput(formatDurationHMS(dur));
                setDetectionSource('Auto-detected via free YouTube Player API');
              } else {
                setDetectionSource('Enter duration manually (e.g., 12m 30s)');
              }
              try {
                probePlayer.destroy();
              } catch {
                // Ignore
              }
              setIsDetecting(false);
            },
          },
        });
      } catch {
        if (!cancelled) {
          setDetectionSource('Enter duration manually (e.g., 12m 30s)');
          setIsDetecting(false);
        }
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [parsedVideoId]);

  const handleDurationTextChange = (val: string) => {
    setDurationInput(val);
    const parsed = parseDurationToSeconds(val);
    setDurationSeconds(parsed);
  };

  const creditSeconds = durationSeconds * CREDIT_MULTIPLIER;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!classroomId) {
      setFeedback({ type: 'error', message: 'Please select or create a Classroom ID first.' });
      return;
    }
    if (!parsedVideoId) {
      setFeedback({ type: 'error', message: 'Please enter a valid YouTube video URL.' });
      return;
    }
    if (!videoTitle.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a Video Title.' });
      return;
    }
    if (durationSeconds <= 0) {
      setFeedback({
        type: 'error',
        message: 'Video duration must be greater than 0 (e.g., 15m 20s or 920).',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await submitVideoSuggestion({
        classroomId,
        username: user.name,
        userEmail: user.email,
        videoTitle: videoTitle.trim(),
        youtubeUrl: youtubeUrl.trim(),
        aiCategory,
        durationSeconds,
        notes: notes.trim(),
      });
      setFeedback({
        type: 'success',
        message: `Submitted "${created.videoTitle}" (${created.requestId}) to the Supervisor Approval Queue.`,
      });
      setYoutubeUrl('');
      setVideoTitle('');
      setDurationInput('');
      setDurationSeconds(0);
      setNotes('');
      setDetectionSource(null);
      await onSuggestionSubmitted();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to submit video suggestion.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const myRecentSuggestions = suggestions.filter(
    (s) => s.userEmail.toLowerCase() === user.email.toLowerCase()
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div ref={hiddenProbeRef} className="sr-only" aria-hidden="true" />

      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Suggest a Training Video</h2>
          <p className="mt-1 text-sm text-slate-600">
            Paste a YouTube link to auto-detect title and duration and compute 3x training credit.
            Approved videos appear in the Training Player catalog.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Classroom ID
              </label>
              {role === 'supervisor' && classrooms.length > 0 ? (
                <select
                  value={classroomId}
                  onChange={(e) => setClassroomId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  {classrooms.map((c) => (
                    <option key={c.classroomId} value={c.classroomId}>
                      {c.classroomId} — {c.classroomName}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={classroomId}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-700"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username / Staff Name
              </label>
              <input
                type="text"
                value={user.name}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                User Email
              </label>
              <input
                type="text"
                value={user.email}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-700 truncate"
              />
            </div>
          </div>

          <div>
            <label htmlFor="yt-url" className="block text-xs font-semibold text-slate-700 mb-1.5">
              YouTube Video Link
            </label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="yt-url"
                type="url"
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
              {isDetecting && (
                <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600 animate-spin" />
              )}
            </div>
            {detectionSource && (
              <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                {detectionSource}
              </p>
            )}
          </div>

          {parsedVideoId && (
            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <YouTubeThumbnail
                videoId={parsedVideoId}
                title={videoTitle || 'YouTube preview'}
                className="w-32 aspect-video rounded-lg shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">Thumbnail Preview</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                  {videoTitle || `Video ID: ${parsedVideoId}`}
                </p>
                <p className="mt-1 font-mono text-xs text-indigo-600 tabular-nums">
                  3x Credit: {formatDurationHMS(creditSeconds)}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="video-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Video Title
              </label>
              <input
                id="video-title"
                type="text"
                required
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="e.g., Intro to Transformer Architectures"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ai-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                AI Category
              </label>
              <select
                id="ai-category"
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value as AICategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                {AI_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="video-duration" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Video Duration (auto-detected or MM:SS / Xh Ym Zs)
              </label>
              <input
                id="video-duration"
                type="text"
                required
                value={durationInput}
                onChange={(e) => handleDurationTextChange(e.target.value)}
                placeholder="e.g., 14m 20s or 14:20"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Calculated 3x Credit Time
              </label>
              <div className="w-full rounded-xl border border-slate-200 bg-indigo-50/60 px-3.5 py-2.5 text-sm font-mono font-semibold text-indigo-700 tabular-nums">
                {formatDurationHMS(creditSeconds)}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="video-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              id="video-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Why this video is relevant for the training cohort..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isDetecting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>{isSubmitting ? 'Submitting to Queue...' : 'Submit Video Suggestion'}</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">
            Your Submitted Suggestions ({myRecentSuggestions.length})
          </h3>
        </div>

        {myRecentSuggestions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            You haven&apos;t suggested any videos yet. Submit a YouTube link to send it to your
            Supervisor for approval.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {myRecentSuggestions.map((s) => (
              <div key={s.requestId} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{s.videoTitle}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono">{s.requestId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{s.aiCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      3x: {formatDurationHMS(s.creditSeconds)}
                    </span>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    s.status === 'Approved'
                      ? 'text-emerald-700'
                      : s.status === 'Rejected'
                      ? 'text-red-600'
                      : 'text-amber-700'
                  }`}
                >
                  {s.status === 'Approved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
