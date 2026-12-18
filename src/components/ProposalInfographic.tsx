import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  DollarSign,
  Eye,
  FileSpreadsheet,
  FolderCheck,
  Layers,
  Printer,
  ShieldCheck,
  Target,
  Users,
  Workflow,
  X,
} from 'lucide-react';

interface ProposalInfographicProps {
  onClose?: () => void;
}

export function ProposalInfographic({ onClose }: ProposalInfographicProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-slate-50 print:bg-white text-slate-900">
      <div className="mx-auto max-w-6xl space-y-8 print:space-y-6">
        {/* Top Action Strip (hidden when printing) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 px-6 py-4 shadow-xs">
          <div>
            <p className="text-xs font-medium text-indigo-600">Management Presentation View</p>
            <h2 className="text-base font-bold text-slate-900">
              VIDEOTRACK Executive Proposal Infographic
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save PDF</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="h-4 w-4" />
                <span>Close</span>
              </button>
            )}
          </div>
        </div>

        {/* Infographic Poster Canvas */}
        <div className="bg-white rounded-3xl border border-slate-200 print:border-0 shadow-sm print:shadow-none overflow-hidden">
          {/* Hero Header */}
          <div className="bg-slate-900 text-white px-6 sm:px-10 py-9 relative overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8">
                <p className="text-xs font-semibold tracking-wider text-indigo-300">
                  VIDEOTRACK · ANNUAL AI UPSKILLING PROPOSAL
                </p>
                <h1 className="mt-2.5 text-2xl sm:text-4xl font-bold tracking-tight text-balance leading-[1.15]">
                  Fulfilling the 160-Hour AI Training KPI at $0 Software &amp; Course Cost
                </h1>
                <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  Replace expensive physical seminars and recurring LMS subscriptions with
                  Supervisor-vetted free YouTube &amp; vendor talks—verified by active-watch
                  tracking and auditable Google Sheets logs.
                </p>
              </div>

              {/* Hero KPI Summary Box */}
              <div className="lg:col-span-4 rounded-2xl bg-slate-800/90 border border-slate-700 p-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-300">Platform &amp; Course Cost</span>
                  <span className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                    $0
                  </span>
                </div>
                <div className="h-px bg-slate-700" />
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-300">Annual Staff KPI Target</span>
                  <span className="font-mono text-xl font-bold text-white tabular-nums">
                    160h
                  </span>
                </div>
                <div className="h-px bg-slate-700" />
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-300">Schedule Disruption</span>
                  <span className="font-mono text-sm font-semibold text-indigo-300">
                    Async · 0 Days Lost
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10 space-y-10">
            {/* Section 1: Cost & Disruption Comparison */}
            <section>
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  01. Why VIDEOTRACK vs. Traditional Training Options
                </h2>
                <span className="text-xs text-slate-500">Cost, Schedule &amp; Measurability</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Physical Workshops</span>
                    <DollarSign className="h-4 w-4 text-red-600" />
                  </div>
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Direct Cost</span>
                      <strong className="font-semibold text-red-700">High (Trainers &amp; Venue)</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Project Impact</span>
                      <strong className="font-semibold text-red-700">High Disruption</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>KPI Tracking</span>
                      <strong className="font-semibold text-slate-700">Manual Attendance</strong>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full w-11/12 bg-red-500 rounded-full" />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">Highest cost &amp; schedule friction</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Paid Online LMS</span>
                    <DollarSign className="h-4 w-4 text-amber-600" />
                  </div>
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Direct Cost</span>
                      <strong className="font-semibold text-amber-700">Per-Seat Subscription</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Project Impact</span>
                      <strong className="font-semibold text-emerald-700">Low (Self-Paced)</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>KPI Tracking</span>
                      <strong className="font-semibold text-slate-700">Built-In LMS</strong>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full w-7/12 bg-amber-500 rounded-full" />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">Recurring annual licensing cost</p>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-indigo-600 bg-indigo-50/35 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-indigo-950">VIDEOTRACK (Proposed)</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex justify-between">
                      <span>Direct Cost</span>
                      <strong className="font-mono font-bold text-emerald-700">$0 Free</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Project Impact</span>
                      <strong className="font-semibold text-emerald-700">Zero Disruption (Async)</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>KPI Tracking</span>
                      <strong className="font-semibold text-indigo-700">90% Active-Play + Sheets</strong>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="h-2 w-full rounded-full bg-indigo-100 overflow-hidden">
                      <div className="h-full w-1/12 bg-emerald-600 rounded-full" />
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-indigo-700">
                      Lowest cost with verified measurement
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: The 160-Hour KPI Measurement Formula */}
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  02. How Free Videos Are Measured &amp; Credited
                </h2>
                <span className="font-mono text-xs text-indigo-600 font-semibold tabular-nums">
                  160h = 576,000s Target
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                <div className="md:col-span-1 rounded-xl bg-white border border-slate-200 p-4 text-center">
                  <Eye className="h-5 w-5 text-indigo-600 mx-auto" />
                  <p className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    53.3h
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Vetted Video Duration Watched
                  </p>
                </div>

                <div className="hidden md:flex justify-center text-slate-400">
                  <ArrowRight className="h-5 w-5" />
                </div>

                <div className="md:col-span-1 rounded-xl bg-white border border-slate-200 p-4 text-center">
                  <Clock className="h-5 w-5 text-emerald-600 mx-auto" />
                  <p className="mt-2 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                    90% + 3x
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Active Visible Play × 3x Study Credit
                  </p>
                </div>

                <div className="hidden md:flex justify-center text-slate-400">
                  <ArrowRight className="h-5 w-5" />
                </div>

                <div className="md:col-span-1 rounded-xl bg-indigo-600 text-white p-4 text-center">
                  <Target className="h-5 w-5 text-indigo-200 mx-auto" />
                  <p className="mt-2 font-mono text-xl font-bold tabular-nums">160h</p>
                  <p className="mt-1 text-xs text-indigo-100">
                    Annual Staff Training KPI Fulfilled
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200/80 pt-4 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Tab-Visibility Lock:</strong> Watch timer
                    stops immediately when paused, buffering, or switching browser tabs.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">First-Time-Only Rule:</strong> Rewatching a
                    completed video awards 0 additional credit.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">9-Column Audit Log:</strong> Records exact
                    timestamp, URL, duration, 3x credit, and running total per staff member.
                  </span>
                </div>
              </div>
            </section>

            {/* Section 3: 5-Step Operational Workflow */}
            <section>
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  03. End-to-End Platform Workflow
                </h2>
                <span className="text-xs text-slate-500">Supervisor Governance + Staff Autonomy</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  {
                    step: '01',
                    title: 'Classroom Gate',
                    desc: 'Supervisor creates CLS-ID and registers staff emails.',
                    icon: Users,
                  },
                  {
                    step: '02',
                    title: 'Suggest Videos',
                    desc: 'Staff paste free YouTube talks; duration auto-detects.',
                    icon: Layers,
                  },
                  {
                    step: '03',
                    title: 'Approval Queue',
                    desc: 'Supervisor approves only relevant, high-value videos.',
                    icon: ShieldCheck,
                  },
                  {
                    step: '04',
                    title: 'Active Player',
                    desc: '90% active-play timer verifies real watch completion.',
                    icon: FolderCheck,
                  },
                  {
                    step: '05',
                    title: 'Sheets & KPI',
                    desc: 'Logs to per-user tabs, CSV exports, and 160h dashboard.',
                    icon: FileSpreadsheet,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-indigo-600">
                            {item.step}
                          </span>
                          <Icon className="h-4 w-4 text-slate-400" />
                        </div>
                        <h3 className="mt-2.5 text-sm font-bold text-slate-900">{item.title}</h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 4: 5 Standardized AI Curriculum Categories */}
            <section>
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  04. Five Standardized AI Training Tracks
                </h2>
                <span className="text-xs text-slate-500">Classified at Video Submission</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  { name: 'AI Hardware & Edge Devices', icon: Cpu },
                  { name: 'AI Software & Models', icon: Layers },
                  { name: 'AI Web Apps & Automation', icon: Workflow },
                  { name: 'AI Data, Ethics & Governance', icon: Database },
                  { name: 'Other AI Topics', icon: Target },
                ].map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <div
                      key={cat.name}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 flex items-center gap-2.5"
                    >
                      <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800">{cat.name}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 5: Advantages vs. Limitations Matrix */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  <h2 className="text-base font-bold text-slate-900">Key Business Advantages</h2>
                </div>
                <ul className="space-y-3 text-xs text-slate-700 leading-relaxed">
                  <li>
                    <strong className="text-slate-900">$0 Cost Footprint:</strong> No LMS license,
                    no trainer fees, and $0 static hosting or free Google Sheets integration.
                  </li>
                  <li>
                    <strong className="text-slate-900">Zero Project Delays:</strong> Staff learn
                    asynchronously between sprints instead of blocking multi-day project schedules.
                  </li>
                  <li>
                    <strong className="text-slate-900">Quality &amp; Fraud Controls:</strong>{' '}
                    Supervisor approval queue + 90% visible-tab active watch + 1x credit per video.
                  </li>
                  <li>
                    <strong className="text-slate-900">Audit-Ready Reporting:</strong> 1-click CSV
                    exports and per-user Google Sheet tabs with exact timestamps and totals.
                  </li>
                  <li>
                    <strong className="text-slate-900">Scalable Curriculum:</strong> Staff propose
                    current vendor talks, keeping training fresh as AI evolves.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-700" />
                  <h2 className="text-base font-bold text-slate-900">
                    Limitations &amp; Recommended Mitigations
                  </h2>
                </div>
                <ul className="space-y-3 text-xs text-slate-700 leading-relaxed">
                  <li>
                    <strong className="text-slate-900">Watch Time vs. Comprehension:</strong>{' '}
                    Verifies active screen playback, not quiz mastery.{' '}
                    <em className="text-slate-600">
                      Mitigation: Pair with brief team summaries or Supervisor check-ins.
                    </em>
                  </li>
                  <li>
                    <strong className="text-slate-900">YouTube-Focused Player:</strong> External
                    paywalled portals cannot be auto-timed.{' '}
                    <em className="text-slate-600">
                      Mitigation: Curate official vendor YouTube channels (Google, NVIDIA, etc.).
                    </em>
                  </li>
                  <li>
                    <strong className="text-slate-900">Multi-Device Sync Setup:</strong> Default
                    browser mode saves locally unless synced.{' '}
                    <em className="text-slate-600">
                      Mitigation: Enable the built-in free Google Apps Script (Code.gs) bridge once.
                    </em>
                  </li>
                  <li>
                    <strong className="text-slate-900">3x Credit Policy Approval:</strong> Needs
                    management sign-off that 1h watched = 3h KPI credit for practice &amp; notes.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 6: 3-Step Rollout Plan */}
            <section className="rounded-2xl border border-slate-200 bg-slate-900 text-white p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-bold">05. Recommended 3-Step Rollout</h2>
                <span className="text-xs text-indigo-300">Ready for immediate pilot</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4">
                  <p className="font-mono text-indigo-300 font-semibold">Step 1 · Policy</p>
                  <p className="mt-1.5 text-slate-200">
                    Approve the 3x multiplier rule (53.3h curated video = 160h KPI) and appoint
                    team Supervisors.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4">
                  <p className="font-mono text-indigo-300 font-semibold">Step 2 · Pilot</p>
                  <p className="mt-1.5 text-slate-200">
                    Launch one pilot Classroom ID, link a free Google Sheet via Code.gs, and approve
                    10–15 starter AI talks.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4">
                  <p className="font-mono text-indigo-300 font-semibold">Step 3 · Scale</p>
                  <p className="mt-1.5 text-slate-200">
                    Onboard all departments and track 160-hour KPI attainment monthly via CSV &amp;
                    progress dashboards.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
