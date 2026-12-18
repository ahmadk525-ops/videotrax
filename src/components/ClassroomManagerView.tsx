import { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  FolderPlus,
  ShieldPlus,
  Upload,
  UserPlus,
} from 'lucide-react';
import type {
  ClassroomRecord,
  MemberRecord,
  StorageMode,
  SupervisorRecord,
} from '../types';
import {
  addClassroomMember,
  addSupervisor,
  connectAppsScriptBridge,
  createClassroom,
  disconnectAppsScriptBridge,
  exportWorkspaceJsonBundle,
  importWorkspaceJsonBundle,
} from '../lib/api';
import { FREE_APPS_SCRIPT_CODE } from '../lib/appsScriptTemplate';

interface ClassroomManagerViewProps {
  supervisorEmail: string;
  storageMode: StorageMode;
  appsScriptUrl: string;
  activeClassroomId: string;
  classrooms: ClassroomRecord[];
  members: MemberRecord[];
  supervisors: SupervisorRecord[];
  onSelectClassroom: (classroomId: string) => void;
  onRefreshWorkspace: () => Promise<void>;
}

export function ClassroomManagerView({
  supervisorEmail,
  storageMode,
  appsScriptUrl,
  activeClassroomId,
  classrooms,
  members,
  supervisors,
  onSelectClassroom,
  onRefreshWorkspace,
}: ClassroomManagerViewProps) {
  const [classroomName, setClassroomName] = useState('');
  const [classroomNotes, setClassroomNotes] = useState('');
  const [isCreatingClassroom, setIsCreatingClassroom] = useState(false);

  const [memberClassroomId, setMemberClassroomId] = useState(
    activeClassroomId || classrooms[0]?.classroomId || ''
  );
  const [memberUsername, setMemberUsername] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);

  const [supEmail, setSupEmail] = useState('');
  const [supName, setSupName] = useState('');
  const [isAddingSup, setIsAddingSup] = useState(false);

  const [scriptUrlInput, setScriptUrlInput] = useState(appsScriptUrl);
  const [isConnectingScript, setIsConnectingScript] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomName.trim()) return;
    setIsCreatingClassroom(true);
    setFeedback(null);
    try {
      const created = await createClassroom({
        supervisorEmail,
        classroomName: classroomName.trim(),
        notes: classroomNotes.trim(),
      });
      setClassroomName('');
      setClassroomNotes('');
      setMemberClassroomId(created.classroomId);
      onSelectClassroom(created.classroomId);
      setFeedback({
        type: 'success',
        message: `Created classroom "${created.classroomName}" with Classroom ID ${created.classroomId}.`,
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not create classroom.',
      });
    } finally {
      setIsCreatingClassroom(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = memberClassroomId || activeClassroomId || classrooms[0]?.classroomId || '';
    if (!targetCls || !memberUsername.trim() || !memberEmail.trim()) return;
    setIsAddingMember(true);
    setFeedback(null);
    try {
      const added = await addClassroomMember({
        addedBy: supervisorEmail,
        classroomId: targetCls,
        username: memberUsername.trim(),
        email: memberEmail.trim(),
      });
      setMemberUsername('');
      setMemberEmail('');
      setFeedback({
        type: 'success',
        message: `Assigned ${added.username} (${added.email}) to Classroom ${added.classroomId}.`,
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not assign staff member.',
      });
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleAddSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supEmail.trim()) return;
    setIsAddingSup(true);
    setFeedback(null);
    try {
      const added = await addSupervisor({
        addedBy: supervisorEmail,
        email: supEmail.trim(),
        name: supName.trim(),
      });
      setSupEmail('');
      setSupName('');
      setFeedback({
        type: 'success',
        message: `Added ${added.email} to Supervisors.`,
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not add supervisor.',
      });
    } finally {
      setIsAddingSup(false);
    }
  };

  const handleConnectScript = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConnectingScript(true);
    setFeedback(null);
    try {
      const res = await connectAppsScriptBridge(scriptUrlInput);
      setFeedback({
        type: 'success',
        message: `Connected to free Google Sheets Web App (${res.workspaceName}).`,
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not connect Apps Script Web App.',
      });
    } finally {
      setIsConnectingScript(false);
    }
  };

  const handleDisconnectScript = async () => {
    disconnectAppsScriptBridge();
    setScriptUrlInput('');
    setFeedback({
      type: 'success',
      message: 'Switched back to Free Browser Storage mode.',
    });
    await onRefreshWorkspace();
  };

  const handleExportJson = () => {
    const json = exportWorkspaceJsonBundle();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'videotrack_workspace_backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        importWorkspaceJsonBundle(String(reader.result || ''));
        setFeedback({ type: 'success', message: 'Imported VIDEOTRACK workspace backup.' });
        await onRefreshWorkspace();
      } catch (err: unknown) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : 'Invalid backup file.',
        });
      }
    };
    reader.readAsText(file);
  };

  const inviteUrl =
    typeof window !== 'undefined'
      ? appsScriptUrl
        ? `${window.location.origin}/?script=${encodeURIComponent(appsScriptUrl)}`
        : window.location.origin
      : '';

  return (
    <div className="space-y-6">
      {/* Free Google Sheets Bridge & Backup Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              <span>Free Google Sheets Sync &amp; Workspace Backup ($0)</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              VIDEOTRACK runs 100% free in your browser. To sync multi-user tabs directly into a
              real Google Sheet without paid Cloud Run or OAuth billing, paste a free Google Apps
              Script Web App URL below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(inviteUrl, 'invite')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              {copiedId === 'invite' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedId === 'invite' ? 'Copied Invite Link' : 'Copy Invite Link'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Backup JSON</span>
            </button>

            <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" />
              <span>Restore JSON</span>
              <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>
        </div>

        <form onSubmit={handleConnectScript} className="flex flex-col sm:flex-row gap-3 pt-2">
          <input
            type="url"
            value={scriptUrlInput}
            onChange={(e) => setScriptUrlInput(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec (Free Google Apps Script Web App URL)"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isConnectingScript}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isConnectingScript ? 'Connecting...' : 'Connect Free Sheet URL'}
          </button>
          {storageMode === 'apps-script' && (
            <button
              type="button"
              onClick={handleDisconnectScript}
              className="rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer whitespace-nowrap"
            >
              Disconnect
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowScriptCode((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{showScriptCode ? 'Hide Code.gs' : 'Get Free Code.gs'}</span>
          </button>
        </form>

        {showScriptCode && (
          <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-300">
                Open a free Google Sheet → <strong className="text-white">Extensions → Apps Script</strong>{' '}
                → paste into <span className="font-mono text-indigo-300">Code.gs</span> →{' '}
                <strong className="text-white">Deploy → Web app</strong> (Anyone).
              </p>
              <button
                type="button"
                onClick={() => handleCopy(FREE_APPS_SCRIPT_CODE, 'codegs')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                {copiedId === 'codegs' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedId === 'codegs' ? 'Copied Code.gs' : 'Copy Code.gs'}</span>
              </button>
            </div>
            <pre className="max-h-64 overflow-auto text-[11px] font-mono leading-relaxed text-slate-200">
              {FREE_APPS_SCRIPT_CODE}
            </pre>
          </div>
        )}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Create Classroom Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Create New Classroom</h3>
          </div>

          <form onSubmit={handleCreateClassroom} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Classroom Name
              </label>
              <input
                type="text"
                required
                value={classroomName}
                onChange={(e) => setClassroomName(e.target.value)}
                placeholder="e.g., Q1 Applied AI Cohort"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Supervisor Notes (Optional)
              </label>
              <input
                type="text"
                value={classroomNotes}
                onChange={(e) => setClassroomNotes(e.target.value)}
                placeholder="Department, schedule, or curriculum focus"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isCreatingClassroom}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <FolderPlus className="h-4 w-4" />
              <span>{isCreatingClassroom ? 'Generating ID...' : 'Create Classroom'}</span>
            </button>
          </form>

          <div className="border-t border-slate-100 pt-5">
            <h4 className="text-xs font-semibold text-slate-600 mb-3">
              Active Classrooms ({classrooms.length})
            </h4>
            {classrooms.length === 0 ? (
              <p className="text-sm text-slate-500">
                No classrooms created yet. Create your first classroom above to generate a unique
                Classroom ID.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {classrooms.map((cls) => {
                  const isActive = cls.classroomId === activeClassroomId;
                  const count = members.filter((m) => m.classroomId === cls.classroomId).length;
                  return (
                    <div
                      key={cls.classroomId}
                      className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'border-indigo-600 bg-indigo-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-indigo-700">
                            {cls.classroomId}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {count} staff
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {cls.classroomName}
                        </p>
                        {cls.notes && (
                          <p className="text-xs text-slate-500 truncate">{cls.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(cls.classroomId, cls.classroomId)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                          title="Copy Classroom ID"
                        >
                          {copiedId === cls.classroomId ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectClassroom(cls.classroomId)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isActive ? 'Active' : 'Switch'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Assign Staff Members & Co-Supervisors */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">
                Assign Staff Member to Classroom
              </h3>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Classroom ID
                </label>
                <select
                  required
                  value={memberClassroomId || activeClassroomId || classrooms[0]?.classroomId || ''}
                  onChange={(e) => setMemberClassroomId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  {classrooms.length === 0 && <option value="">Create a classroom first</option>}
                  {classrooms.map((c) => (
                    <option key={c.classroomId} value={c.classroomId}>
                      {c.classroomId} — {c.classroomName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Staff Name / Username
                  </label>
                  <input
                    type="text"
                    required
                    value={memberUsername}
                    onChange={(e) => setMemberUsername(e.target.value)}
                    placeholder="e.g., Alex Kim"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isAddingMember || classrooms.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                <span>{isAddingMember ? 'Assigning...' : 'Register Staff Member'}</span>
              </button>
            </form>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="text-xs font-semibold text-slate-600 mb-2.5">
                Registered Roster ({members.length})
              </h4>
              {members.length === 0 ? (
                <p className="text-sm text-slate-500">No staff assigned yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {members.map((m, idx) => (
                    <div
                      key={`${m.classroomId}-${m.email}-${idx}`}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">{m.username}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-mono text-slate-500">{m.email}</span>
                      </div>
                      <span className="font-mono text-indigo-600 shrink-0">{m.classroomId}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldPlus className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">Supervisors List</h3>
            </div>

            <form onSubmit={handleAddSupervisor} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="email"
                required
                value={supEmail}
                onChange={(e) => setSupEmail(e.target.value)}
                placeholder="Co-supervisor email"
                className="sm:col-span-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
              <input
                type="text"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Full name"
                className="sm:col-span-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAddingSup}
                className="rounded-xl border border-slate-200 bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isAddingSup ? 'Adding...' : 'Add Supervisor'}
              </button>
            </form>

            <div className="divide-y divide-slate-100 max-h-36 overflow-y-auto">
              {supervisors.map((sup) => (
                <div
                  key={sup.email}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-slate-900">{sup.name}</span>
                  <span className="font-mono text-slate-500">{sup.email}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
