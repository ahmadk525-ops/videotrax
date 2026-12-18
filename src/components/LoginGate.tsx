import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import type { ClassroomRecord, UserProfile, UserRole } from '../types';
import {
  connectAppsScriptBridge,
  disconnectAppsScriptBridge,
  previewFreeWorkspace,
} from '../lib/api';
import { HeroTrainingIllustration } from './Illustrations';
import { ProposalInfographic } from './ProposalInfographic';

interface LoginGateProps {
  initialUser: UserProfile | null;
  initialScriptUrlFromQuery: string;
  onEnterWorkspace: (params: {
    user: UserProfile;
    role: UserRole;
    classroomId: string;
  }) => Promise<void>;
}

export function LoginGate({
  initialUser,
  initialScriptUrlFromQuery,
  onEnterWorkspace,
}: LoginGateProps) {
  const [name, setName] = useState(initialUser?.name || '');
  const [email, setEmail] = useState(initialUser?.email || '');
  const [selectedRole, setSelectedRole] = useState<UserRole>('supervisor');
  const [selectedClassroomId, setSelectedClassroomId] = useState('');
  const [manualClassroomId, setManualClassroomId] = useState('');

  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>([]);
  const [assignedClassrooms, setAssignedClassrooms] = useState<string[]>([]);
  const [supervisorCount, setSupervisorCount] = useState(0);
  const [storageMode, setStorageMode] = useState<'local' | 'apps-script'>('local');
  const [appsScriptUrl, setAppsScriptUrl] = useState('');
  const [workspaceName, setWorkspaceName] = useState('VIDEOTRACK Free Workspace');

  const [showBridgePanel, setShowBridgePanel] = useState(false);
  const [showInfographic, setShowInfographic] = useState(false);
  const [bridgeInput, setBridgeInput] = useState('');
  const [isSyncingBridge, setIsSyncingBridge] = useState(false);
  const [isEntering, setIsEntering] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const loadPreview = async (emailVal?: string) => {
    const preview = await previewFreeWorkspace(emailVal);
    setClassrooms(preview.classrooms);
    setAssignedClassrooms(preview.assignedClassrooms);
    setSupervisorCount(preview.supervisors.length);
    setStorageMode(preview.storageMode);
    setAppsScriptUrl(preview.appsScriptUrl);
    setBridgeInput(preview.appsScriptUrl);
    setWorkspaceName(preview.workspaceName);

    if (preview.supervisors.length > 0 && preview.assignedClassrooms.length > 0) {
      setSelectedRole('staff');
      setSelectedClassroomId((prev) => prev || preview.assignedClassrooms[0]);
    } else if (preview.classrooms.length > 0 && !selectedClassroomId) {
      setSelectedClassroomId(preview.classrooms[0].classroomId);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (initialScriptUrlFromQuery) {
        try {
          await connectAppsScriptBridge(initialScriptUrlFromQuery);
        } catch {
          // Ignore malformed query script URL
        }
      }
      await loadPreview(email);
    };
    init();
  }, [initialScriptUrlFromQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      previewFreeWorkspace(email).then((res) => {
        setAssignedClassrooms(res.assignedClassrooms);
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [email]);

  const handleConnectBridge = async () => {
    setIsSyncingBridge(true);
    setGateError(null);
    try {
      await connectAppsScriptBridge(bridgeInput);
      await loadPreview(email);
      setShowBridgePanel(false);
    } catch (err: unknown) {
      setGateError(err instanceof Error ? err.message : 'Could not connect Apps Script Web App.');
    } finally {
      setIsSyncingBridge(false);
    }
  };

  const handleDisconnectBridge = async () => {
    disconnectAppsScriptBridge();
    setBridgeInput('');
    await loadPreview(email);
    setShowBridgePanel(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);

    const classroomToUse = (manualClassroomId.trim() || selectedClassroomId).trim();
    if (selectedRole === 'staff' && !classroomToUse) {
      setGateError('Please select or enter your assigned Classroom ID.');
      return;
    }

    setIsEntering(true);
    try {
      await onEnterWorkspace({
        user: { name: name.trim(), email: email.trim().toLowerCase() },
        role: selectedRole,
        classroomId: classroomToUse,
      });
    } catch (err: unknown) {
      setGateError(err instanceof Error ? err.message : 'Access verification failed.');
    } finally {
      setIsEntering(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className={`${showInfographic ? 'print:hidden' : ''} w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-xs`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            VIDEOTRACK
          </span>
          <div className="hidden md:flex items-center gap-6 text-sm text-slate-500">
            <span className="whitespace-nowrap shrink-0">100% Free Static App</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">3x Watch Credits</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowInfographic(true)}
              className="text-indigo-600 font-medium hover:text-indigo-700 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Proposal Infographic
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowBridgePanel((prev) => !prev)}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {storageMode === 'apps-script' ? 'Sheets Synced' : 'Connect Free Sheet'}
          </button>
        </div>
      </header>

      <main className={`${showInfographic ? 'print:hidden' : ''} flex-1 flex items-center py-10 px-4 sm:px-8`}>
        <div className="mx-auto w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Panel: Free Login & Classroom Gate */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-indigo-600">
                Free Training Video &amp; Credit Tracker
              </p>
              <h1 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-[1.15]">
                Track AI video training with verified 3x credits.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Runs completely free in your browser with instant CSV export—or connect a free
                Google Apps Script sheet URL for multi-user cloud logging with zero server or
                billing fees.
              </p>

              {/* Optional Free Google Apps Script Connection Drawer */}
              {showBridgePanel && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                      Optional Free Google Sheets Bridge (Apps Script Web App)
                    </span>
                    {appsScriptUrl && (
                      <button
                        type="button"
                        onClick={handleDisconnectBridge}
                        className="text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        Use Local Mode
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    Paste a free Google Apps Script Web App URL from your Supervisor, or enter as a
                    Supervisor first to copy the ready-made <span className="font-mono">Code.gs</span>{' '}
                    script.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={bridgeInput}
                      onChange={(e) => setBridgeInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConnectBridge}
                      disabled={isSyncingBridge}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      {isSyncingBridge ? 'Connecting...' : 'Sync URL'}
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="login-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Staff Name / Username
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="login-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Alex Kim"
                        className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex@company.com"
                        className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:font-sans focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    1. Choose Your Role
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole('staff');
                        setGateError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all cursor-pointer ${
                        selectedRole === 'staff'
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Users className="h-4 w-4 shrink-0" />
                      <span className="whitespace-nowrap">User (Staff)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole('supervisor');
                        setGateError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all cursor-pointer ${
                        selectedRole === 'supervisor'
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span className="whitespace-nowrap">Supervisor</span>
                    </button>
                  </div>

                  {selectedRole === 'supervisor' && supervisorCount === 0 && (
                    <p className="mt-2 text-xs text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      First-time workspace setup: signing in as Supervisor registers you as the
                      initial Supervisor.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="classroom-select"
                    className="block text-xs font-semibold text-slate-700 mb-2"
                  >
                    {selectedRole === 'staff'
                      ? '2. Select or Enter Assigned Classroom ID (Required)'
                      : '2. Starting Classroom (Optional if creating first classroom)'}
                  </label>

                  {classrooms.length > 0 && (
                    <select
                      id="classroom-select"
                      value={selectedClassroomId}
                      onChange={(e) => {
                        setSelectedClassroomId(e.target.value);
                        setManualClassroomId('');
                        setGateError(null);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    >
                      <option value="">
                        {selectedRole === 'staff'
                          ? 'Select your Classroom ID...'
                          : 'All / Create new classroom inside'}
                      </option>
                      {classrooms.map((cls) => (
                        <option key={cls.classroomId} value={cls.classroomId}>
                          {cls.classroomId} — {cls.classroomName}
                          {assignedClassrooms.includes(cls.classroomId) ? ' (Assigned to you)' : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className={classrooms.length > 0 ? 'mt-3' : ''}>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={manualClassroomId}
                        onChange={(e) => {
                          setManualClassroomId(e.target.value);
                          setGateError(null);
                        }}
                        placeholder="Enter Classroom ID (e.g., CLS-2026-8492)"
                        className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {gateError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                    {gateError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isEntering}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {isEntering
                      ? 'Verifying Access...'
                      : selectedRole === 'supervisor'
                      ? 'Enter Supervisor Workspace'
                      : 'Verify & Enter Classroom'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Mode:{' '}
                <strong className="font-medium text-slate-800">
                  {storageMode === 'apps-script'
                    ? `Free Google Sheets Bridge (${workspaceName})`
                    : 'Free Browser Storage + CSV Export'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setShowInfographic(true)}
                className="md:hidden font-medium text-indigo-600 hover:text-indigo-700 underline underline-offset-4 cursor-pointer"
              >
                Proposal Infographic
              </button>
              <span className="hidden sm:inline">$0 Hosting · No Cloud Billing Required</span>
            </div>
          </div>

          {/* Right Panel: Geometric Illustration & Key Mechanics */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
            <HeroTrainingIllustration />

            <div className="mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-500">Credit Multiplier</span>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  3x Video Duration
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-500">Completion Threshold</span>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  90% Active Play
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-500">Staff Certification Target</span>
                <span className="font-mono text-sm font-semibold text-indigo-600 tabular-nums">
                  160h (576,000s)
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showInfographic && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 backdrop-blur-xs p-4 sm:p-8 print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
        >
          <ProposalInfographic onClose={() => setShowInfographic(false)} />
        </div>
      )}
    </div>
  );
}
