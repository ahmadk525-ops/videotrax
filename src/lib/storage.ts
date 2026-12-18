import type { LocalWorkspaceStore } from '../types';

const WORKSPACE_STORAGE_KEY = 'videotrack_free_workspace_v1';
const APPS_SCRIPT_URL_KEY = 'videotrack_apps_script_url_v1';
const SESSION_USER_KEY = 'videotrack_user_profile_v1';

export function getSavedAppsScriptUrl(): string {
  try {
    return localStorage.getItem(APPS_SCRIPT_URL_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAppsScriptUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(APPS_SCRIPT_URL_KEY, trimmed);
    } else {
      localStorage.removeItem(APPS_SCRIPT_URL_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getSavedUserProfile(): { name: string; email: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { name?: string; email?: string };
    if (parsed.email && parsed.name) {
      return { name: parsed.name, email: parsed.email };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserProfile(profile: { name: string; email: string } | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(SESSION_USER_KEY);
    } else {
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore
  }
}

export function readLocalWorkspace(): LocalWorkspaceStore {
  const empty: LocalWorkspaceStore = {
    workspaceName: 'VIDEOTRACK Free Workspace',
    supervisors: [],
    classrooms: [],
    members: [],
    suggestions: [],
    userLogs: {},
  };

  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceStore>;
    return {
      workspaceName: parsed.workspaceName || empty.workspaceName,
      supervisors: Array.isArray(parsed.supervisors) ? parsed.supervisors : [],
      classrooms: Array.isArray(parsed.classrooms) ? parsed.classrooms : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      userLogs:
        parsed.userLogs && typeof parsed.userLogs === 'object' ? parsed.userLogs : {},
    };
  } catch {
    return empty;
  }
}

export function writeLocalWorkspace(store: LocalWorkspaceStore): void {
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('Could not save workspace to localStorage:', err);
  }
}
