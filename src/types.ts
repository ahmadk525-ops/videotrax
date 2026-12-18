export const TARGET_TRAINING_HOURS = 160;
export const TARGET_TRAINING_SECONDS = TARGET_TRAINING_HOURS * 3600; // 576,000 seconds
export const CREDIT_MULTIPLIER = 3;
export const COMPLETION_THRESHOLD = 0.9; // 90% active watch threshold

export const AI_CATEGORIES = [
  'AI Hardware & Edge Devices',
  'AI Software & Models',
  'AI Web Apps & Automation',
  'AI Data, Ethics & Governance',
  'Other AI Topics',
] as const;

export type AICategory = (typeof AI_CATEGORIES)[number];

export type UserRole = 'supervisor' | 'staff';

export type SuggestionStatus = 'Pending' | 'Approved' | 'Rejected';

export type StorageMode = 'local' | 'apps-script';

export interface UserProfile {
  email: string;
  name: string;
}

export interface SupervisorRecord {
  email: string;
  name: string;
  addedBy: string;
  addedAt: string;
}

export interface ClassroomRecord {
  classroomId: string;
  classroomName: string;
  supervisorEmail: string;
  notes: string;
  createdAt: string;
}

export interface MemberRecord {
  classroomId: string;
  username: string;
  email: string;
  addedBy: string;
  addedAt: string;
}

export interface VideoSuggestion {
  requestId: string;
  classroomId: string;
  username: string;
  userEmail: string;
  videoTitle: string;
  youtubeUrl: string;
  videoId: string;
  aiCategory: AICategory;
  durationSeconds: number;
  creditSeconds: number;
  notes: string;
  status: SuggestionStatus;
  submittedAt: string;
  reviewedBy: string;
  reviewedAt: string;
}

export interface UserTrainingLogEntry {
  classroomId: string;
  username: string;
  videoTitle: string;
  link: string;
  videoId: string;
  aiCategory: string;
  videoDurationFormatted: string;
  videoDurationSeconds: number;
  trainingTimeFormatted: string;
  trainingTimeSeconds: number;
  dateTime: string;
  totalTrainingTimeFormatted: string;
  totalTrainingTimeSeconds: number;
}

export interface StaffProgressSummary {
  classroomId: string;
  username: string;
  email: string;
  completedVideos: number;
  totalCreditSeconds: number;
  totalCreditFormatted: string;
  completionPercentage: number;
  logs: UserTrainingLogEntry[];
}

export interface LocalWorkspaceStore {
  workspaceName: string;
  supervisors: SupervisorRecord[];
  classrooms: ClassroomRecord[];
  members: MemberRecord[];
  suggestions: VideoSuggestion[];
  userLogs: Record<string, UserTrainingLogEntry[]>;
}

export interface WorkspaceBootstrapData {
  storageMode: StorageMode;
  workspaceName: string;
  appsScriptUrl: string;
  user: UserProfile;
  role: UserRole;
  activeClassroomId: string;
  supervisors: SupervisorRecord[];
  classrooms: ClassroomRecord[];
  members: MemberRecord[];
  suggestions: VideoSuggestion[];
  staffProgress: StaffProgressSummary[];
  myLogs: UserTrainingLogEntry[];
}

export interface YouTubeMetadataResponse {
  videoId: string;
  canonicalUrl: string;
  title: string;
  author: string;
  durationSeconds: number | null;
  thumbnailUrl: string;
}
