import { useCallback, useState } from 'react';
import { Menu, RefreshCw, X } from 'lucide-react';
import type { UserProfile, UserRole, WorkspaceBootstrapData } from './types';
import { fetchWorkspaceData, verifyRoleAndClassroom } from './lib/api';
import { getSavedUserProfile, saveUserProfile } from './lib/storage';
import { formatDurationHMS } from './utils/time';
import { LoginGate } from './components/LoginGate';
import { TrainingPlayerView } from './components/TrainingPlayerView';
import { SuggestVideoView } from './components/SuggestVideoView';
import { ApprovalQueueView } from './components/ApprovalQueueView';
import { StaffProgressView } from './components/StaffProgressView';
import { ClassroomManagerView } from './components/ClassroomManagerView';
import { ProposalInfographic } from './components/ProposalInfographic';

type ActiveTab = 'player' | 'suggest' | 'progress' | 'queue' | 'classrooms' | 'infographic';

export default function App() {
  const [savedUser, setSavedUser] = useState<UserProfile | null>(() => getSavedUserProfile());
  const [initialScriptUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('script') || '';
  });

  const [sessionGate, setSessionGate] = useState<{
    user: UserProfile;
    role: UserRole;
    classroomId: string;
  } | null>(null);

  const [workspace, setWorkspace] = useState<WorkspaceBootstrapData | null>(null);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('player');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadWorkspace = useCallback(
    async (gate: { user: UserProfile; role: UserRole; classroomId: string }) => {
      setIsLoadingWorkspace(true);
      setWorkspaceError(null);
      try {
        const data = await fetchWorkspaceData(gate);
        setWorkspace(data);
      } catch (err: unknown) {
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to load workspace.');
      } finally {
        setIsLoadingWorkspace(false);
      }
    },
    []
  );

  const handleEnterWorkspace = async (params: {
    user: UserProfile;
    role: UserRole;
    classroomId: string;
  }) => {
    const verified = await verifyRoleAndClassroom(params);
    saveUserProfile(verified.user);
    setSavedUser(verified.user);
    const gate = {
      user: verified.user,
      role: verified.role,
      classroomId: verified.activeClassroomId,
    };
    setSessionGate(gate);
    if (verified.role === 'supervisor' && !verified.activeClassroomId) {
      setActiveTab('classrooms');
    } else {
      setActiveTab('player');
    }
    await loadWorkspace(gate);
  };

  const handleRefreshWorkspace = useCallback(async () => {
    if (!sessionGate) return;
    await loadWorkspace(sessionGate);
  }, [sessionGate, loadWorkspace]);

  const handleSwitchClassroom = async (classroomId: string) => {
    if (!sessionGate) return;
    const nextGate = { ...sessionGate, classroomId };
    setSessionGate(nextGate);
    await loadWorkspace(nextGate);
  };

  const handleSignOut = () => {
    setSessionGate(null);
    setWorkspace(null);
  };

  if (!sessionGate || !workspace) {
    return (
      <LoginGate
        initialUser={savedUser}
        initialScriptUrlFromQuery={initialScriptUrl}
        onEnterWorkspace={handleEnterWorkspace}
      />
    );
  }

  const pendingQueueCount = workspace.suggestions.filter((s) => s.status === 'Pending').length;
  const myTotalSeconds = workspace.myLogs.reduce((acc, l) => acc + l.trainingTimeSeconds, 0);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'player', label: 'Training Player' },
    { id: 'suggest', label: 'Suggest Video' },
    { id: 'progress', label: '160h Progress' },
    ...(workspace.role === 'supervisor'
      ? [
          {
            id: 'queue' as const,
            label: pendingQueueCount > 0 ? `Approval Queue (${pendingQueueCount})` : 'Approval Queue',
          },
          { id: 'classrooms' as const, label: 'Classrooms' },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="print:hidden w-full bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('player')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            VIDEOTRACK
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'text-indigo-600 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Workspace Context Bar */}
      <div className="print:hidden border-b border-slate-200/70 bg-white/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <span className="font-semibold text-slate-900">{workspace.user.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-500">{workspace.user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-indigo-700 capitalize">{workspace.role}</span>
            {workspace.activeClassroomId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-slate-800">
                  {workspace.activeClassroomId}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-700 font-medium">
              My Credits: {formatDurationHMS(myTotalSeconds)} / 160h
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">
              {workspace.storageMode === 'apps-script'
                ? 'Google Sheets Bridge (Free)'
                : 'Free Local Storage'}
            </span>

            {workspace.role === 'supervisor' && workspace.classrooms.length > 0 && (
              <select
                value={workspace.activeClassroomId}
                onChange={(e) => handleSwitchClassroom(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-indigo-600 focus:outline-none"
                aria-label="Switch active classroom"
              >
                {workspace.classrooms.map((cls) => (
                  <option key={cls.classroomId} value={cls.classroomId}>
                    {cls.classroomId} · {cls.classroomName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('infographic')}
              className={`text-xs font-medium underline underline-offset-4 whitespace-nowrap cursor-pointer ${
                activeTab === 'infographic'
                  ? 'text-indigo-700 font-semibold'
                  : 'text-indigo-600 hover:text-indigo-700'
              }`}
            >
              Proposal Infographic
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Switch Role / Classroom
            </button>

            <button
              type="button"
              onClick={handleRefreshWorkspace}
              disabled={isLoadingWorkspace}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingWorkspace ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-8 py-8">
        {workspaceError && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            {workspaceError}
          </div>
        )}

        {activeTab === 'player' && (
          <TrainingPlayerView
            user={workspace.user}
            role={workspace.role}
            activeClassroomId={workspace.activeClassroomId}
            classrooms={workspace.classrooms}
            suggestions={workspace.suggestions}
            myLogs={workspace.myLogs}
            onRefreshWorkspace={handleRefreshWorkspace}
            onNavigateSuggest={() => setActiveTab('suggest')}
          />
        )}

        {activeTab === 'suggest' && (
          <SuggestVideoView
            user={workspace.user}
            role={workspace.role}
            activeClassroomId={workspace.activeClassroomId}
            classrooms={workspace.classrooms}
            suggestions={workspace.suggestions}
            onSuggestionSubmitted={handleRefreshWorkspace}
          />
        )}

        {activeTab === 'progress' && (
          <StaffProgressView
            role={workspace.role}
            activeClassroomId={workspace.activeClassroomId}
            currentUserEmail={workspace.user.email}
            classrooms={workspace.classrooms}
            staffProgress={workspace.staffProgress}
            onRefreshWorkspace={handleRefreshWorkspace}
          />
        )}

        {activeTab === 'queue' && workspace.role === 'supervisor' && (
          <ApprovalQueueView
            reviewerEmail={workspace.user.email}
            activeClassroomId={workspace.activeClassroomId}
            classrooms={workspace.classrooms}
            suggestions={workspace.suggestions}
            onRefreshWorkspace={handleRefreshWorkspace}
          />
        )}

        {activeTab === 'classrooms' && workspace.role === 'supervisor' && (
          <ClassroomManagerView
            supervisorEmail={workspace.user.email}
            storageMode={workspace.storageMode}
            appsScriptUrl={workspace.appsScriptUrl}
            activeClassroomId={workspace.activeClassroomId}
            classrooms={workspace.classrooms}
            members={workspace.members}
            supervisors={workspace.supervisors}
            onSelectClassroom={handleSwitchClassroom}
            onRefreshWorkspace={handleRefreshWorkspace}
          />
        )}

        {activeTab === 'infographic' && (
          <ProposalInfographic onClose={() => setActiveTab('player')} />
        )}
      </main>
    </div>
  );
}
