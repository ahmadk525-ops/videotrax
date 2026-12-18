import type { StaffProgressSummary, UserTrainingLogEntry } from '../types';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function triggerCsvDownload(filename: string, headers: string[], rows: (string | number)[][]) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportUserLogCsv(username: string, logs: UserTrainingLogEntry[]) {
  const headers = [
    'Classroom ID',
    'Username',
    'Video Title',
    'Link',
    'AI Category',
    'Video Duration',
    'Training Time',
    'Date and Time',
    'Total Training Time',
  ];
  const rows = logs.map((l) => [
    l.classroomId,
    l.username,
    l.videoTitle,
    l.link,
    l.aiCategory,
    l.videoDurationFormatted,
    l.trainingTimeFormatted,
    l.dateTime,
    l.totalTrainingTimeFormatted,
  ]);
  const safeName = username.replace(/[^a-zA-Z0-9_-]/g, '_') || 'staff';
  triggerCsvDownload(`${safeName}_training_log.csv`, headers, rows);
}

export function exportAllStaffProgressCsv(staffProgress: StaffProgressSummary[]) {
  const headers = [
    'Classroom ID',
    'Staff Name',
    'Google Account Email',
    'Completed Videos',
    'Total Credit Time',
    'Completion Percentage (160h Target)',
  ];
  const rows = staffProgress.map((s) => [
    s.classroomId,
    s.username,
    s.email,
    s.completedVideos,
    s.totalCreditFormatted,
    `${s.completionPercentage.toFixed(2)}%`,
  ]);
  triggerCsvDownload('videotrack_staff_progress_160h.csv', headers, rows);
}
