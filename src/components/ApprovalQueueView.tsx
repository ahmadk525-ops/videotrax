import { useMemo, useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import type { ClassroomRecord, SuggestionStatus, VideoSuggestion } from '../types';
import { reviewVideoSuggestion } from '../lib/api';
import { formatDurationHMS } from '../utils/time';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyStateIllustration } from './Illustrations';
import { YouTubeThumbnail } from './YouTubeThumbnail';

interface ApprovalQueueViewProps {
  reviewerEmail: string;
  activeClassroomId: string;
  classrooms: ClassroomRecord[];
  suggestions: VideoSuggestion[];
  onRefreshWorkspace: () => Promise<void>;
}

export function ApprovalQueueView({
  reviewerEmail,
  activeClassroomId,
  classrooms,
  suggestions,
  onRefreshWorkspace,
}: ApprovalQueueViewProps) {
  const [classroomFilter, setClassroomFilter] = useState<string>(activeClassroomId || 'ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SuggestionStatus>('Pending');
  const [pendingAction, setPendingAction] = useState<{
    suggestion: VideoSuggestion;
    decision: 'Approved' | 'Rejected';
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return suggestions.filter((s) => {
      if (classroomFilter !== 'ALL' && s.classroomId !== classroomFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      return true;
    });
  }, [suggestions, classroomFilter, statusFilter]);

  const counts = useMemo(() => {
    const scoped =
      classroomFilter === 'ALL'
        ? suggestions
        : suggestions.filter((s) => s.classroomId === classroomFilter);
    return {
      ALL: scoped.length,
      Pending: scoped.filter((s) => s.status === 'Pending').length,
      Approved: scoped.filter((s) => s.status === 'Approved').length,
      Rejected: scoped.filter((s) => s.status === 'Rejected').length,
    };
  }, [suggestions, classroomFilter]);

  const handleConfirmReview = async () => {
    if (!pendingAction) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      await reviewVideoSuggestion({
        requestId: pendingAction.suggestion.requestId,
        reviewedBy: reviewerEmail,
        decision: pendingAction.decision,
      });
      setPendingAction(null);
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update suggestion status.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(['Pending', 'Approved', 'Rejected', 'ALL'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'ALL' ? 'All' : status} ({counts[status]})
            </button>
          ))}
        </div>

        <select
          value={classroomFilter}
          onChange={(e) => setClassroomFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
          aria-label="Filter queue by Classroom ID"
        >
          <option value="ALL">All Classrooms</option>
          {classrooms.map((c) => (
            <option key={c.classroomId} value={c.classroomId}>
              {c.classroomId} · {c.classroomName}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <EmptyStateIllustration />
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} suggestions
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Switch the status filter or classroom filter above to inspect other submissions.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100">
          {filtered.map((item) => (
            <div
              key={item.requestId}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                <YouTubeThumbnail
                  videoId={item.videoId}
                  title={item.videoTitle}
                  className="w-full sm:w-40 aspect-video rounded-xl shrink-0"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">{item.requestId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{item.classroomId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.aiCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        item.status === 'Approved'
                          ? 'text-emerald-700'
                          : item.status === 'Rejected'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {item.videoTitle}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span>
                      Submitted by <strong className="font-medium">{item.username}</strong> (
                      {item.userEmail})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Duration: {formatDurationHMS(item.durationSeconds)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-indigo-600 tabular-nums">
                      3x Credit: {formatDurationHMS(item.creditSeconds)}
                    </span>
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700"
                    >
                      <span>Watch on YouTube</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {item.notes && <p className="text-xs text-slate-500 pt-0.5">{item.notes}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {item.status !== 'Approved' && (
                  <button
                    type="button"
                    onClick={() => setPendingAction({ suggestion: item, decision: 'Approved' })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {item.status !== 'Rejected' && (
                  <button
                    type="button"
                    onClick={() => setPendingAction({ suggestion: item, decision: 'Rejected' })}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.decision === 'Approved'
            ? 'Approve Training Video?'
            : 'Reject Video Suggestion?'
        }
        description={
          pendingAction
            ? `Update "${pendingAction.suggestion.videoTitle}" (${pendingAction.suggestion.requestId}) to ${pendingAction.decision}?`
            : ''
        }
        confirmLabel={
          pendingAction?.decision === 'Approved' ? 'Approve Video' : 'Reject Video'
        }
        tone={pendingAction?.decision === 'Rejected' ? 'danger' : 'primary'}
        isBusy={isBusy}
        onConfirm={handleConfirmReview}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
