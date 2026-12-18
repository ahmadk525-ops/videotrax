import {
  AI_CATEGORIES,
  COMPLETION_THRESHOLD,
  CREDIT_MULTIPLIER,
  TARGET_TRAINING_SECONDS,
  type AICategory,
  type ClassroomRecord,
  type LocalWorkspaceStore,
  type MemberRecord,
  type StaffProgressSummary,
  type SuggestionStatus,
  type SupervisorRecord,
  type UserProfile,
  type UserRole,
  type UserTrainingLogEntry,
  type VideoSuggestion,
  type WorkspaceBootstrapData,
  type YouTubeMetadataResponse,
} from '../types';
import {
  extractYouTubeVideoId,
  formatDateTimeReadable,
  formatDurationHMS,
  parseDurationToSeconds,
} from '../utils/time';
import {
  getSavedAppsScriptUrl,
  readLocalWorkspace,
  saveAppsScriptUrl,
  writeLocalWorkspace,
} from './storage';

function generateClassroomId(existing: ClassroomRecord[]): string {
  const existingIds = new Set(existing.map((c) => c.classroomId));
  const year = new Date().getFullYear();
  let candidate = `CLS-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
  while (existingIds.has(candidate)) {
    candidate = `CLS-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return candidate;
}

function generateRequestId(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `REQ-${stamp}-${rand}`;
}

function normalizeCategory(raw: string): AICategory {
  return AI_CATEGORIES.find((c) => c === raw) || 'Other AI Topics';
}

function normalizeStatus(raw: string): SuggestionStatus {
  if (raw === 'Approved' || raw === 'Rejected' || raw === 'Pending') return raw;
  return 'Pending';
}

async function callAppsScript<T>(
  scriptUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  const parsed = JSON.parse(text) as { error?: string } & T;
  if (!res.ok || parsed.error) {
    throw new Error(parsed.error || `Apps Script request failed (${res.status})`);
  }
  return parsed;
}

async function syncFromAppsScriptIfConfigured(): Promise<{
  mode: 'local' | 'apps-script';
  scriptUrl: string;
  store: LocalWorkspaceStore;
}> {
  const scriptUrl = getSavedAppsScriptUrl();
  if (!scriptUrl) {
    return { mode: 'local', scriptUrl: '', store: readLocalWorkspace() };
  }

  try {
    const snap = await callAppsScript<{
      workspaceName: string;
      supervisors: unknown[][];
      classrooms: unknown[][];
      members: unknown[][];
      suggestions: unknown[][];
      userLogs: Record<string, unknown[][]>;
    }>(scriptUrl, { action: 'snapshot' });

    const store: LocalWorkspaceStore = {
      workspaceName: snap.workspaceName || 'VIDEOTRACK Google Sheet',
      supervisors: (snap.supervisors || []).map((r) => ({
        email: String(r[0] || '').trim(),
        name: String(r[1] || '').trim(),
        addedBy: String(r[2] || '').trim(),
        addedAt: String(r[3] || '').trim(),
      })),
      classrooms: (snap.classrooms || []).map((r) => ({
        classroomId: String(r[0] || '').trim(),
        classroomName: String(r[1] || '').trim(),
        supervisorEmail: String(r[2] || '').trim(),
        notes: String(r[3] || '').trim(),
        createdAt: String(r[4] || '').trim(),
      })),
      members: (snap.members || []).map((r) => ({
        classroomId: String(r[0] || '').trim(),
        username: String(r[1] || '').trim(),
        email: String(r[2] || '').trim(),
        addedBy: String(r[3] || '').trim(),
        addedAt: String(r[4] || '').trim(),
      })),
      suggestions: (snap.suggestions || []).map((r) => {
        const durationSeconds = parseDurationToSeconds(String(r[8] || ''));
        const creditSeconds =
          parseDurationToSeconds(String(r[9] || '')) || durationSeconds * CREDIT_MULTIPLIER;
        const youtubeUrl = String(r[5] || '').trim();
        return {
          requestId: String(r[0] || '').trim(),
          classroomId: String(r[1] || '').trim(),
          username: String(r[2] || '').trim(),
          userEmail: String(r[3] || '').trim(),
          videoTitle: String(r[4] || '').trim(),
          youtubeUrl,
          videoId: String(r[6] || '').trim() || extractYouTubeVideoId(youtubeUrl) || '',
          aiCategory: normalizeCategory(String(r[7] || '')),
          durationSeconds,
          creditSeconds,
          notes: String(r[10] || '').trim(),
          status: normalizeStatus(String(r[11] || '')),
          submittedAt: String(r[12] || '').trim(),
          reviewedBy: String(r[13] || '').trim(),
          reviewedAt: String(r[14] || '').trim(),
        };
      }),
      userLogs: Object.fromEntries(
        Object.entries(snap.userLogs || {}).map(([uname, rows]) => [
          uname,
          rows.map((r) => {
            const link = String(r[3] || '').trim();
            const durSec = parseDurationToSeconds(String(r[5] || ''));
            const trainSec = parseDurationToSeconds(String(r[6] || ''));
            const totSec = parseDurationToSeconds(String(r[8] || ''));
            return {
              classroomId: String(r[0] || '').trim(),
              username: String(r[1] || '').trim(),
              videoTitle: String(r[2] || '').trim(),
              link,
              videoId: extractYouTubeVideoId(link) || '',
              aiCategory: String(r[4] || '').trim(),
              videoDurationFormatted: String(r[5] || '') || formatDurationHMS(durSec),
              videoDurationSeconds: durSec,
              trainingTimeFormatted: String(r[6] || '') || formatDurationHMS(trainSec),
              trainingTimeSeconds: trainSec,
              dateTime: String(r[7] || '').trim(),
              totalTrainingTimeFormatted: String(r[8] || '') || formatDurationHMS(totSec),
              totalTrainingTimeSeconds: totSec,
            };
          }),
        ])
      ),
    };

    writeLocalWorkspace(store);
    return { mode: 'apps-script', scriptUrl, store };
  } catch (err) {
    console.warn('Apps Script sync fallback to local cache:', err);
    return { mode: 'apps-script', scriptUrl, store: readLocalWorkspace() };
  }
}

export async function connectAppsScriptBridge(url: string): Promise<{
  workspaceName: string;
  activeEmail: string;
}> {
  const cleanUrl = url.trim();
  if (!cleanUrl.startsWith('https://script.google.com/')) {
    throw new Error('Please enter a valid Google Apps Script Web App URL (https://script.google.com/...).');
  }
  const res = await fetch(`${cleanUrl}?action=session`);
  if (!res.ok) {
    throw new Error('Could not reach that Google Apps Script Web App URL.');
  }
  const data = (await res.json()) as { ok?: boolean; workspaceName?: string; activeEmail?: string };
  saveAppsScriptUrl(cleanUrl);
  await syncFromAppsScriptIfConfigured();
  return {
    workspaceName: data.workspaceName || 'Google Sheets Workspace',
    activeEmail: data.activeEmail || '',
  };
}

export function disconnectAppsScriptBridge(): void {
  saveAppsScriptUrl('');
}

export async function previewFreeWorkspace(userEmail?: string): Promise<{
  storageMode: 'local' | 'apps-script';
  appsScriptUrl: string;
  workspaceName: string;
  classrooms: ClassroomRecord[];
  supervisors: SupervisorRecord[];
  assignedClassrooms: string[];
}> {
  const { mode, scriptUrl, store } = await syncFromAppsScriptIfConfigured();
  const lower = (userEmail || '').trim().toLowerCase();
  const assignedClassrooms = lower
    ? store.members
        .filter((m) => m.email.toLowerCase() === lower)
        .map((m) => m.classroomId)
    : [];

  return {
    storageMode: mode,
    appsScriptUrl: scriptUrl,
    workspaceName: store.workspaceName,
    classrooms: store.classrooms,
    supervisors: store.supervisors,
    assignedClassrooms,
  };
}

export async function verifyRoleAndClassroom(params: {
  user: UserProfile;
  role: UserRole;
  classroomId: string;
}): Promise<{
  verified: boolean;
  role: UserRole;
  activeClassroomId: string;
  user: UserProfile;
}> {
  const email = params.user.email.trim().toLowerCase();
  const name = params.user.name.trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!name) {
    throw new Error('Please enter your Name / Username.');
  }

  const { scriptUrl, store } = await syncFromAppsScriptIfConfigured();

  if (params.role === 'supervisor') {
    // Free first-run bootstrap: if no supervisors exist yet, register this user as initial Supervisor
    if (store.supervisors.length === 0) {
      const addedAt = formatDateTimeReadable();
      const firstSup: SupervisorRecord = {
        email,
        name,
        addedBy: email,
        addedAt,
      };
      store.supervisors.push(firstSup);
      writeLocalWorkspace(store);
      if (scriptUrl) {
        await callAppsScript(scriptUrl, {
          action: 'addSupervisor',
          email,
          name,
          addedBy: email,
        });
      }
    } else {
      const allowed = store.supervisors.some((s) => s.email.toLowerCase() === email);
      if (!allowed) {
        throw new Error(
          `Access denied: ${email} is not registered in the _Supervisors list. Ask an existing Supervisor to add your email.`
        );
      }
    }

    const selectedClassroom = params.classroomId.trim()
      ? store.classrooms.find(
          (c) => c.classroomId.toUpperCase() === params.classroomId.trim().toUpperCase()
        )?.classroomId || ''
      : store.classrooms[0]?.classroomId || '';

    return {
      verified: true,
      role: 'supervisor',
      activeClassroomId: selectedClassroom,
      user: { email, name },
    };
  }

  // Staff Login Gate: Mandatory Classroom ID
  const cid = params.classroomId.trim();
  if (!cid) {
    throw new Error('Classroom ID is required for staff sign-in. Please select or enter your assigned Classroom ID.');
  }

  const classroom = store.classrooms.find(
    (c) => c.classroomId.toUpperCase() === cid.toUpperCase()
  );
  if (!classroom) {
    throw new Error(`Classroom ID "${cid}" does not exist. Ask your Supervisor to create it first.`);
  }

  const member = store.members.find(
    (m) =>
      m.classroomId.toUpperCase() === classroom.classroomId.toUpperCase() &&
      m.email.toLowerCase() === email
  );
  if (!member) {
    throw new Error(
      `Access denied: ${email} is not assigned to Classroom ID ${classroom.classroomId}. Ask your Supervisor to add your email under this classroom.`
    );
  }

  return {
    verified: true,
    role: 'staff',
    activeClassroomId: classroom.classroomId,
    user: {
      email,
      name: member.username || name,
    },
  };
}

export async function fetchWorkspaceData(params: {
  user: UserProfile;
  role: UserRole;
  classroomId: string;
}): Promise<WorkspaceBootstrapData> {
  const { mode, scriptUrl, store } = await syncFromAppsScriptIfConfigured();

  const relevantMembers =
    params.role === 'supervisor'
      ? store.members
      : store.members.filter((m) => m.classroomId === params.classroomId);

  const staffProgress: StaffProgressSummary[] = relevantMembers.map((m) => {
    const allLogs = store.userLogs[m.username] || [];
    const classroomLogs = allLogs.filter(
      (l) => !l.classroomId || l.classroomId === m.classroomId
    );
    const totalCreditSeconds = classroomLogs.reduce((acc, l) => acc + l.trainingTimeSeconds, 0);
    const completionPercentage = Math.min(
      100,
      Number(((totalCreditSeconds / TARGET_TRAINING_SECONDS) * 100).toFixed(2))
    );
    return {
      classroomId: m.classroomId,
      username: m.username,
      email: m.email,
      completedVideos: classroomLogs.length,
      totalCreditSeconds,
      totalCreditFormatted: formatDurationHMS(totalCreditSeconds),
      completionPercentage,
      logs: classroomLogs,
    };
  });

  const myLogs = store.userLogs[params.user.name] || [];

  return {
    storageMode: mode,
    workspaceName: store.workspaceName,
    appsScriptUrl: scriptUrl,
    user: params.user,
    role: params.role,
    activeClassroomId: params.classroomId,
    supervisors: store.supervisors,
    classrooms: store.classrooms,
    members: relevantMembers,
    suggestions:
      params.role === 'supervisor'
        ? store.suggestions
        : store.suggestions.filter((s) => s.classroomId === params.classroomId),
    staffProgress,
    myLogs,
  };
}

export async function fetchYouTubeMetadata(url: string): Promise<YouTubeMetadataResponse> {
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    throw new Error('Please enter a valid YouTube video URL.');
  }

  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    try {
      return await callAppsScript<YouTubeMetadataResponse>(scriptUrl, {
        action: 'youtubeMetadata',
        url,
      });
    } catch {
      // Fall back to free client-side oEmbed + YouTube IFrame API
    }
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  let title = '';
  let author = '';

  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`
    );
    if (res.ok) {
      const data = (await res.json()) as { title?: string; author_name?: string };
      title = (data.title || '').trim();
      author = (data.author_name || '').trim();
    }
  } catch {
    // YouTube IFrame Player API will still supply title & duration in the browser
  }

  return {
    videoId,
    canonicalUrl,
    title,
    author,
    durationSeconds: null,
    thumbnailUrl,
  };
}

export async function createClassroom(params: {
  supervisorEmail: string;
  classroomName: string;
  notes: string;
}): Promise<ClassroomRecord> {
  const store = readLocalWorkspace();
  const scriptUrl = getSavedAppsScriptUrl();

  if (scriptUrl) {
    const created = await callAppsScript<ClassroomRecord>(scriptUrl, {
      action: 'createClassroom',
      email: params.supervisorEmail,
      classroomName: params.classroomName,
      notes: params.notes,
    });
    store.classrooms.push(created);
    writeLocalWorkspace(store);
    return created;
  }

  const created: ClassroomRecord = {
    classroomId: generateClassroomId(store.classrooms),
    classroomName: params.classroomName.trim(),
    supervisorEmail: params.supervisorEmail,
    notes: params.notes.trim(),
    createdAt: formatDateTimeReadable(),
  };
  store.classrooms.push(created);
  writeLocalWorkspace(store);
  return created;
}

export async function addClassroomMember(params: {
  addedBy: string;
  classroomId: string;
  username: string;
  email: string;
}): Promise<MemberRecord> {
  const store = readLocalWorkspace();
  const email = params.email.trim().toLowerCase();
  const username = params.username.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (
    store.members.some(
      (m) => m.classroomId === params.classroomId && m.email.toLowerCase() === email
    )
  ) {
    throw new Error(`${email} is already assigned to Classroom ${params.classroomId}.`);
  }

  const record: MemberRecord = {
    classroomId: params.classroomId,
    username,
    email,
    addedBy: params.addedBy,
    addedAt: formatDateTimeReadable(),
  };

  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    await callAppsScript(scriptUrl, {
      action: 'addMember',
      ...record,
    });
  }

  store.members.push(record);
  writeLocalWorkspace(store);
  return record;
}

export async function addSupervisor(params: {
  addedBy: string;
  email: string;
  name: string;
}): Promise<SupervisorRecord> {
  const store = readLocalWorkspace();
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim() || email.split('@')[0];

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (store.supervisors.some((s) => s.email.toLowerCase() === email)) {
    throw new Error(`${email} is already a Supervisor.`);
  }

  const record: SupervisorRecord = {
    email,
    name,
    addedBy: params.addedBy,
    addedAt: formatDateTimeReadable(),
  };

  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    await callAppsScript(scriptUrl, {
      action: 'addSupervisor',
      ...record,
    });
  }

  store.supervisors.push(record);
  writeLocalWorkspace(store);
  return record;
}

export async function submitVideoSuggestion(params: {
  classroomId: string;
  username: string;
  userEmail: string;
  videoTitle: string;
  youtubeUrl: string;
  aiCategory: AICategory;
  durationSeconds: number;
  notes: string;
}): Promise<VideoSuggestion> {
  const videoId = extractYouTubeVideoId(params.youtubeUrl);
  if (!videoId) {
    throw new Error('Please enter a valid YouTube video URL.');
  }
  const dur = Math.floor(params.durationSeconds);
  if (!Number.isFinite(dur) || dur <= 0) {
    throw new Error('Video duration must be greater than 0 seconds.');
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const creditSeconds = dur * CREDIT_MULTIPLIER;
  const store = readLocalWorkspace();
  let requestId = generateRequestId();

  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    const res = await callAppsScript<{ requestId?: string }>(scriptUrl, {
      action: 'suggestVideo',
      classroomId: params.classroomId,
      username: params.username,
      userEmail: params.userEmail,
      videoTitle: params.videoTitle.trim(),
      youtubeUrl: canonicalUrl,
      videoId,
      aiCategory: params.aiCategory,
      durationFormatted: formatDurationHMS(dur),
      creditFormatted: formatDurationHMS(creditSeconds),
      notes: params.notes.trim(),
    });
    if (res.requestId) requestId = res.requestId;
  }

  const created: VideoSuggestion = {
    requestId,
    classroomId: params.classroomId,
    username: params.username,
    userEmail: params.userEmail,
    videoTitle: params.videoTitle.trim(),
    youtubeUrl: canonicalUrl,
    videoId,
    aiCategory: params.aiCategory,
    durationSeconds: dur,
    creditSeconds,
    notes: params.notes.trim(),
    status: 'Pending',
    submittedAt: formatDateTimeReadable(),
    reviewedBy: '',
    reviewedAt: '',
  };

  store.suggestions.push(created);
  writeLocalWorkspace(store);
  return created;
}

export async function reviewVideoSuggestion(params: {
  requestId: string;
  reviewedBy: string;
  decision: Extract<SuggestionStatus, 'Approved' | 'Rejected'>;
}): Promise<void> {
  const store = readLocalWorkspace();
  const target = store.suggestions.find((s) => s.requestId === params.requestId);
  if (!target) {
    throw new Error('Suggestion not found.');
  }

  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    await callAppsScript(scriptUrl, {
      action: 'reviewSuggestion',
      requestId: params.requestId,
      decision: params.decision,
      reviewedBy: params.reviewedBy,
    });
  }

  target.status = params.decision;
  target.reviewedBy = params.reviewedBy;
  target.reviewedAt = formatDateTimeReadable();
  writeLocalWorkspace(store);
}

export async function logTrainingCompletion(params: {
  classroomId: string;
  username: string;
  requestId: string;
  activePlaySeconds: number;
  detectedDurationSeconds: number;
}): Promise<{
  alreadyCredited: boolean;
  entry: UserTrainingLogEntry;
  totalCreditSeconds: number;
  totalCreditFormatted: string;
}> {
  const store = readLocalWorkspace();
  const suggestion = store.suggestions.find(
    (s) => s.requestId === params.requestId && s.status === 'Approved'
  );
  if (!suggestion) {
    throw new Error('Approved training video not found.');
  }

  const effectiveDuration =
    params.detectedDurationSeconds > 0
      ? Math.floor(params.detectedDurationSeconds)
      : suggestion.durationSeconds;

  if (params.activePlaySeconds < COMPLETION_THRESHOLD * effectiveDuration) {
    throw new Error('Watch time has not reached the 90% active completion threshold.');
  }

  const existingLogs = store.userLogs[params.username] || [];
  const already = existingLogs.find((l) => l.videoId === suggestion.videoId);
  if (already) {
    const total = existingLogs.reduce((acc, l) => acc + l.trainingTimeSeconds, 0);
    return {
      alreadyCredited: true,
      entry: already,
      totalCreditSeconds: total,
      totalCreditFormatted: formatDurationHMS(total),
    };
  }

  const trainingTimeSeconds = effectiveDuration * CREDIT_MULTIPLIER;
  const priorTotal = existingLogs.reduce((acc, l) => acc + l.trainingTimeSeconds, 0);
  const newTotal = priorTotal + trainingTimeSeconds;
  const dateTime = formatDateTimeReadable();

  const newEntry: UserTrainingLogEntry = {
    classroomId: params.classroomId,
    username: params.username,
    videoTitle: suggestion.videoTitle,
    link: suggestion.youtubeUrl,
    videoId: suggestion.videoId,
    aiCategory: suggestion.aiCategory,
    videoDurationFormatted: formatDurationHMS(effectiveDuration),
    videoDurationSeconds: effectiveDuration,
    trainingTimeFormatted: formatDurationHMS(trainingTimeSeconds),
    trainingTimeSeconds,
    dateTime,
    totalTrainingTimeFormatted: formatDurationHMS(newTotal),
    totalTrainingTimeSeconds: newTotal,
  };

  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    const res = await callAppsScript<{ alreadyCredited?: boolean }>(scriptUrl, {
      action: 'logCompletion',
      classroomId: params.classroomId,
      username: params.username,
      videoId: suggestion.videoId,
      videoTitle: suggestion.videoTitle,
      link: suggestion.youtubeUrl,
      aiCategory: suggestion.aiCategory,
      videoDurationFormatted: newEntry.videoDurationFormatted,
      trainingTimeFormatted: newEntry.trainingTimeFormatted,
      dateTime,
      totalTrainingTimeFormatted: newEntry.totalTrainingTimeFormatted,
    });
    if (res.alreadyCredited) {
      return {
        alreadyCredited: true,
        entry: newEntry,
        totalCreditSeconds: priorTotal,
        totalCreditFormatted: formatDurationHMS(priorTotal),
      };
    }
  }

  store.userLogs[params.username] = [...existingLogs, newEntry];
  writeLocalWorkspace(store);

  return {
    alreadyCredited: false,
    entry: newEntry,
    totalCreditSeconds: newTotal,
    totalCreditFormatted: formatDurationHMS(newTotal),
  };
}

export async function resetStaffCredits(params: { username: string }): Promise<{
  reset: boolean;
  username: string;
  totalCreditSeconds: number;
  totalCreditFormatted: string;
}> {
  const store = readLocalWorkspace();
  const scriptUrl = getSavedAppsScriptUrl();
  if (scriptUrl) {
    await callAppsScript(scriptUrl, {
      action: 'resetCredits',
      username: params.username,
    });
  }

  store.userLogs[params.username] = [];
  writeLocalWorkspace(store);

  return {
    reset: true,
    username: params.username,
    totalCreditSeconds: 0,
    totalCreditFormatted: '0h 0m 0s',
  };
}

export function exportWorkspaceJsonBundle(): string {
  return JSON.stringify(readLocalWorkspace(), null, 2);
}

export function importWorkspaceJsonBundle(jsonText: string): LocalWorkspaceStore {
  const parsed = JSON.parse(jsonText) as Partial<LocalWorkspaceStore>;
  if (!parsed || !Array.isArray(parsed.classrooms) || !Array.isArray(parsed.members)) {
    throw new Error('Invalid VIDEOTRACK workspace JSON file.');
  }
  const normalized: LocalWorkspaceStore = {
    workspaceName: parsed.workspaceName || 'VIDEOTRACK Free Workspace',
    supervisors: Array.isArray(parsed.supervisors) ? parsed.supervisors : [],
    classrooms: parsed.classrooms,
    members: parsed.members,
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    userLogs: parsed.userLogs && typeof parsed.userLogs === 'object' ? parsed.userLogs : {},
  };
  writeLocalWorkspace(normalized);
  return normalized;
}
