import React, { useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  ClipboardPaste,
  Clock3,
  Download,
  FileSpreadsheet,
  History,
  Layers,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import {
  AccountAccentKey,
  AppSection,
  CallRecord,
  DATA_RETENTION_DAYS,
  EmployeeName,
  GlobalEntryDefaults,
  WorkbookMetadata,
} from '../types/callsheet';
import { getAccountAccentStyles } from '../utils/accountTheme';
import { loadLocalAiConfig } from '../utils/aiRemarkEngine';
import { formatExpiryDateDDMMYYYY, getRetentionDaysRemaining } from '../utils/retention';
import { formatTodayDDMMYYYY } from '../utils/statusMapper';
import { SpreadsheetTable } from './SpreadsheetTable';

interface DashboardViewProps {
  employeeName: EmployeeName;
  accountAccent?: AccountAccentKey;
  isCustomAccount?: boolean;
  metadata: WorkbookMetadata | null;
  masterRecords: CallRecord[];
  addedRecords: CallRecord[];
  globalDefaults: GlobalEntryDefaults;
  onNavigate: (section: AppSection) => void;
  onSwitchUser: () => void;
  onQuickUploadFile: (file: File) => Promise<void>;
  onCreateBlankTemplate: () => Promise<void>;
  onQuickDownload: () => Promise<void>;
  onProcessBulkFromDashboard: (bulkText: string) => void;
  isExporting: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  employeeName,
  accountAccent = 'emerald',
  isCustomAccount = false,
  metadata,
  masterRecords,
  addedRecords,
  globalDefaults,
  onNavigate,
  onSwitchUser,
  onQuickUploadFile,
  onCreateBlankTemplate,
  onQuickDownload,
  onProcessBulkFromDashboard,
  isExporting,
}) => {
  const [quickBulkInput, setQuickBulkInput] = useState('');
  const localAiConfig = loadLocalAiConfig();
  const allRecords = [...masterRecords, ...addedRecords];
  const todayKey = formatTodayDDMMYYYY();
  const theme = getAccountAccentStyles(accountAccent);

  const totalCount = allRecords.length;
  const addedTodayCount = addedRecords.filter((r) => r.addedDateKey === todayKey).length;
  const totalResolved = allRecords.filter((r) => r.status === 'Resolved').length;
  const totalUnresolved = allRecords.filter((r) => r.status === 'Unresolved').length;
  const duplicateCount = addedRecords.filter(
    (r) => r.isDuplicateMobile || r.isDuplicateSerial
  ).length;
  const resolutionPct =
    totalCount > 0 ? Math.round((totalResolved / totalCount) * 100) : 0;

  const latest10Added = [...addedRecords].reverse().slice(0, 10);
  const latestRowsToShow =
    latest10Added.length > 0 ? latest10Added : [...allRecords].reverse().slice(0, 10);

  const retentionTimestamp = metadata?.lastUpdatedAt || metadata?.loadedAt;
  const retentionDaysLeft = getRetentionDaysRemaining(retentionTimestamp);
  const expiryDateStr = formatExpiryDateDDMMYYYY(retentionTimestamp);

  const formattedUpdated = metadata?.lastUpdatedAt
    ? new Date(metadata.lastUpdatedAt).toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Not loaded';

  return (
    <div className="space-y-6">
      {/* Multi-Accent Active Workspace Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-emerald-50/75 via-white to-indigo-50/75 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl font-bold text-base shrink-0 ${theme.avatarGradient}`}
          >
            {employeeName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-slate-600">
              <span>{isCustomAccount ? 'OUTSIDE ACCESS' : 'CORE TEAM ACCOUNT'}</span>
              <span aria-hidden="true">·</span>
              <span>{DATA_RETENTION_DAYS}-DAY SAVING</span>
              <span aria-hidden="true">·</span>
              <span>Excel Names: {employeeName}</span>
            </div>
            <h1 className="text-lg font-bold text-slate-900 truncate">
              {employeeName} Master Sheet
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
            <span>Defaults &amp; PIN</span>
          </button>
          <button
            type="button"
            onClick={onSwitchUser}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Users className="h-3.5 w-3.5 text-emerald-700" />
            <span>Switch Account</span>
          </button>
        </div>
      </div>

      {!metadata ? (
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-emerald-50/40 to-sky-50/60 p-6 md:p-8 space-y-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Upload {employeeName}&apos;s Calling Sheet
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              No preloaded data is stored. Upload {employeeName}&apos;s own{' '}
              <span className="font-mono font-semibold text-slate-800">.xlsx</span> sheet or start a fresh blank 10-column sheet. New rows automatically stamp{' '}
              <span className="font-semibold text-slate-900">{employeeName}</span> in the Names column and stay saved for {DATA_RETENTION_DAYS} days.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#107C41] to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 whitespace-nowrap">
              <Upload className="h-4 w-4" />
              <span>Upload {employeeName}&apos;s Sheet (.xlsx)</span>
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void onQuickUploadFile(file);
                    e.target.value = '';
                  }
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => void onCreateBlankTemplate()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50/60 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
              <span>Start Blank {employeeName} Sheet</span>
            </button>
          </div>

          <div className="border-t border-slate-200/80 pt-4 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Global Defaults: {globalDefaults.defaultCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{globalDefaults.defaultSubcategory}</span>
            <span aria-hidden="true">·</span>
            <span>{globalDefaults.defaultEscalations}</span>
            <span aria-hidden="true">·</span>
            <span>{globalDefaults.defaultChannels}</span>
          </div>
        </div>
      ) : (
        <>
          {/* Loaded Workbook Action Strip */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <h2 className="truncate text-base font-bold text-slate-900">
                  {metadata.fileName}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span>Sheet: {metadata.sheetName}</span>
                <span aria-hidden="true">·</span>
                <span>Date format: {metadata.dateFormat}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Updated: {formattedUpdated}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium tabular-nums text-emerald-700">
                  {retentionDaysLeft}d retention left (exp {expiryDateStr})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('add')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#107C41] to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Add Records</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => void onQuickDownload()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-sm font-semibold text-indigo-800 transition-colors hover:bg-indigo-100/70 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4 text-indigo-600" />
                <span>{isExporting ? 'Generating...' : 'Download Excel'}</span>
              </button>
            </div>
          </div>

          {/* 4 Colorful Jewel-Accent KPI Metric Cards */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {/* KPI 1: Sapphire Blue */}
            <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 via-white to-white p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-blue-900">
                  Total Sheet Records
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {totalCount}
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                {metadata.originalRecordCount} uploaded + {addedRecords.length} added
              </div>
            </div>

            {/* KPI 2: Emerald Green */}
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-white p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-900">
                  Added Today
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0">
                  <Plus className="h-4 w-4" />
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {addedTodayCount}
              </div>
              <div className="text-xs text-slate-600 font-mono tabular-nums truncate">
                {todayKey} · Names: {employeeName}
              </div>
            </div>

            {/* KPI 3: Violet / Indigo */}
            <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white to-white p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-violet-900">
                  Resolved Calls
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-violet-700 tabular-nums">
                {totalResolved}
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                {resolutionPct}% resolved · {duplicateCount} duplicates
              </div>
            </div>

            {/* KPI 4: Warm Amber */}
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-white p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-900">
                  Unresolved / Follow-up
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-white shrink-0">
                  <Clock3 className="h-4 w-4" />
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {totalUnresolved}
              </div>
              <div className="text-xs text-slate-600">CX NOT RESPONSE</div>
            </div>
          </div>

          {/* Colorful Quick Bulk Calling Data Processor */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-slate-200 bg-gradient-to-r from-indigo-50/75 via-emerald-50/50 to-amber-50/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-emerald-600 text-white shrink-0 mt-0.5">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Quick Bulk Calling Data Processor
                  </h3>
                  <p className="text-xs text-slate-600">
                    Paste messy calling lines (phone + remark, Serial ID + remark, combined pairs, timestamps) using{' '}
                    <span className="font-semibold text-slate-800">
                      {localAiConfig.enabled
                        ? `On-Device Semantic AI + Local Ollama (${localAiConfig.modelName})`
                        : 'On-Device Semantic AI (Free Local Engine)'}
                    </span>
                    .
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('shortcuts')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>Add / Manage Shortcuts</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Defaults / AI Settings</span>
                </button>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <textarea
                rows={4}
                value={quickBulkInput}
                onChange={(e) => setQuickBulkInput(e.target.value)}
                placeholder={
                  '9876543210 busy\n92801385 rejected\n94147470,6006838660 Not Available\n8962714926 Resolved; Pay Link'
                }
                className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] p-3.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Defaults: {globalDefaults.defaultCategory} · {globalDefaults.defaultSubcategory} · {globalDefaults.defaultEscalations} · {globalDefaults.defaultChannels} · Names: {employeeName}
                </span>
                <button
                  type="button"
                  disabled={!quickBulkInput.trim()}
                  onClick={() => onProcessBulkFromDashboard(quickBulkInput)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#107C41] via-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <ClipboardPaste className="h-4 w-4" />
                  <span>Analyse &amp; Process with AI</span>
                </button>
              </div>
            </div>
          </div>

          {/* Latest 10 Added Records */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {latest10Added.length > 0
                    ? `Latest ${latest10Added.length} Added Records`
                    : 'Latest Records from Uploaded Sheet'}
                </h3>
                <p className="text-xs text-slate-500">
                  {latest10Added.length > 0
                    ? `Appended in exact submission order at the bottom of your sheet (Names stamped as "${employeeName}").`
                    : 'Showing recent rows from your uploaded workbook. Add new calls to append rows.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 whitespace-nowrap shrink-0"
              >
                <History className="h-3.5 w-3.5" />
                <span>View All ({totalCount})</span>
              </button>
            </div>

            <SpreadsheetTable
              records={latestRowsToShow}
              emptyMessage="No records added yet. Paste bulk records above or tap Add Records."
            />
          </div>
        </>
      )}
    </div>
  );
};
