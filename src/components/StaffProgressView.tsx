import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  ExternalLink,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  TARGET_TRAINING_HOURS,
  TARGET_TRAINING_SECONDS,
  type ClassroomRecord,
  type StaffProgressSummary,
  type UserRole,
} from '../types';
import { resetStaffCredits } from '../lib/api';
import { exportAllStaffProgressCsv, exportUserLogCsv } from '../lib/csvExport';
import { formatDurationHMS } from '../utils/time';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyStateIllustration } from './Illustrations';

interface StaffProgressViewProps {
  role: UserRole;
  activeClassroomId: string;
  currentUserEmail: string;
  classrooms: ClassroomRecord[];
  staffProgress: StaffProgressSummary[];
  onRefreshWorkspace: () => Promise<void>;
}

export function StaffProgressView({
  role,
  activeClassroomId,
  currentUserEmail,
  classrooms,
  staffProgress,
  onRefreshWorkspace,
}: StaffProgressViewProps) {
  const [classroomFilter, setClassroomFilter] = useState<string>(
    role === 'staff' ? activeClassroomId : activeClassroomId || 'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedStaff, setInspectedStaff] = useState<StaffProgressSummary | null>(null);
  const [resetTarget, setResetTarget] = useState<StaffProgressSummary | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const filteredStaff = useMemo(() => {
    return staffProgress.filter((s) => {
      if (role === 'staff' && activeClassroomId && s.classroomId !== activeClassroomId) {
        return false;
      }
      if (role === 'supervisor' && classroomFilter !== 'ALL' && s.classroomId !== classroomFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.username.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.classroomId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [staffProgress, role, activeClassroomId, classroomFilter, searchQuery]);

  const aggregateStats = useMemo(() => {
    const totalStaff = filteredStaff.length;
    const totalSeconds = filteredStaff.reduce((acc, s) => acc + s.totalCreditSeconds, 0);
    const totalVideos = filteredStaff.reduce((acc, s) => acc + s.completedVideos, 0);
    const avgPercent =
      totalStaff > 0
        ? Number(
            (
              filteredStaff.reduce((acc, s) => acc + s.completionPercentage, 0) / totalStaff
            ).toFixed(1)
          )
        : 0;
    return {
      totalStaff,
      totalSeconds,
      totalVideos,
      avgPercent,
    };
  }, [filteredStaff]);

  const handleConfirmReset = async () => {
    if (!resetTarget) return;
    setIsResetting(true);
    setBanner(null);
    try {
      const res = await resetStaffCredits({
        username: resetTarget.username,
      });
      setBanner({
        type: 'success',
        message: `Reset ${res.username}'s credit balance to ${res.totalCreditFormatted} and cleared credited video history.`,
      });
      if (inspectedStaff?.username === resetTarget.username) {
        setInspectedStaff(null);
      }
      setResetTarget(null);
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to reset staff credit time.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Certification Target</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {TARGET_TRAINING_HOURS}h
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {TARGET_TRAINING_SECONDS.toLocaleString()}s per member
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Registered Staff</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {aggregateStats.totalStaff}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {classroomFilter === 'ALL' ? 'Across all classrooms' : `In ${classroomFilter}`}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Earned Credits</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-indigo-600 tabular-nums">
            {formatDurationHMS(aggregateStats.totalSeconds)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {aggregateStats.totalVideos} completed videos
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Average 160h Completion</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {aggregateStats.avgPercent}%
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${Math.min(100, aggregateStats.avgPercent)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by staff name, email, or Classroom ID..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-sm text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {role === 'supervisor' && (
            <select
              value={classroomFilter}
              onChange={(e) => setClassroomFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
              aria-label="Filter staff progress by Classroom ID"
            >
              <option value="ALL">All Classrooms</option>
              {classrooms.map((c) => (
                <option key={c.classroomId} value={c.classroomId}>
                  {c.classroomId} · {c.classroomName}
                </option>
              ))}
            </select>
          )}

          {filteredStaff.length > 0 && (
            <button
              type="button"
              onClick={() => exportAllStaffProgressCsv(filteredStaff)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Summary CSV</span>
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {banner.message}
        </div>
      )}

      {filteredStaff.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <EmptyStateIllustration />
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No registered staff members match this view
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Assign staff members to a classroom in the Classrooms tab to track their 160-hour
            training progress.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Classroom ID</th>
                  <th className="py-3.5 px-4">Staff Member</th>
                  <th className="py-3.5 px-4 text-right">Videos</th>
                  <th className="py-3.5 px-4 text-right">Total Credit Time</th>
                  <th className="py-3.5 px-4 min-w-[200px]">160h Goal Progress</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStaff.map((member) => {
                  const isMe = member.email.toLowerCase() === currentUserEmail.toLowerCase();
                  return (
                    <tr
                      key={`${member.classroomId}-${member.email}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {member.classroomId}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {member.username}
                          {isMe && (
                            <span className="ml-2 text-xs font-medium text-indigo-600">
                              (You)
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-slate-500">{member.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                        {member.completedVideos}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {member.totalCreditFormatted}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                member.completionPercentage >= 100
                                  ? 'bg-emerald-600'
                                  : 'bg-indigo-600'
                              }`}
                              style={{ width: `${Math.min(100, member.completionPercentage)}%` }}
                            />
                          </div>
                          <span className="w-14 text-right font-mono text-xs font-semibold text-slate-700 tabular-nums">
                            {member.completionPercentage.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectedStaff(member)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <span>Logs</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>

                          {role === 'supervisor' && (
                            <button
                              type="button"
                              onClick={() => setResetTarget(member)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Reset Credit Time to 0h 0m 0s"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reset</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {inspectedStaff && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-slate-950/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-indigo-600">
                  User Tab: {inspectedStaff.username}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {inspectedStaff.username} — Training Log History
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {inspectedStaff.classroomId} · Total Credit: {inspectedStaff.totalCreditFormatted}{' '}
                  ({inspectedStaff.completionPercentage.toFixed(2)}% of 160h)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportUserLogCsv(inspectedStaff.username, inspectedStaff.logs)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export 9-Col CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedStaff(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  aria-label="Close log inspection"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {inspectedStaff.logs.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                  No completed video records logged for {inspectedStaff.username} yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                        <th className="py-3 px-3">Video Title</th>
                        <th className="py-3 px-3">AI Category</th>
                        <th className="py-3 px-3 text-right">Duration</th>
                        <th className="py-3 px-3 text-right">3x Credit</th>
                        <th className="py-3 px-3 text-right">Running Total</th>
                        <th className="py-3 px-3">Date &amp; Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inspectedStaff.logs.map((log, i) => (
                        <tr key={`${log.videoId}-${i}`} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 font-medium text-slate-900 max-w-[200px]">
                            <a
                              href={log.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:text-indigo-600"
                            >
                              <span className="truncate">{log.videoTitle}</span>
                              <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                            </a>
                          </td>
                          <td className="py-3 px-3 text-slate-600">{log.aiCategory}</td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {log.videoDurationFormatted}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-indigo-600 whitespace-nowrap">
                            {log.trainingTimeFormatted}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                            {log.totalTrainingTimeFormatted}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                            {log.dateTime}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(resetTarget)}
        title="Reset Staff Credit Time?"
        description={
          resetTarget
            ? `This will reset ${resetTarget.username}'s total credited training time back to 0h 0m 0s and clear all completed video rows so they can re-watch and re-earn credits.`
            : ''
        }
        confirmLabel="Reset to 0h 0m 0s"
        tone="danger"
        isBusy={isResetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetTarget(null)}
      />
    </div>
  );
}
