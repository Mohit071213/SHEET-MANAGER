import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  CORE_EMPLOYEES,
  DATA_RETENTION_DAYS,
  EmployeeAccountConfig,
  EmployeeId,
  EmployeeName,
} from '../types/callsheet';
import { getAccountAccentStyles } from '../utils/accountTheme';
import { resetShortcutRules, clearShortcutHistory } from '../utils/shortcutDictionary';
import { clearLocalWorkspace, EmployeeWorkspacePreview } from '../utils/storage';
import {
  createOtherAccountWithPin,
  hasEmployeePin,
  isEmployeeUnlockedInSession,
  listOtherAccounts,
  lockEmployeeInSession,
  removeOtherAccountProfile,
  setEmployeePin,
  verifyEmployeePin,
} from '../utils/workspaceAuth';

interface EmployeeSelectorScreenProps {
  onSelectEmployee: (name: EmployeeName) => void;
  user: User | null;
  authLoading: boolean;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  previews: Record<EmployeeId, EmployeeWorkspacePreview> | null;
  onRefreshPreviews?: () => Promise<void>;
}

type PinGateTarget =
  | {
      mode: 'verify' | 'setup';
      account: EmployeeAccountConfig;
    }
  | {
      mode: 'create-other';
    };

export const EmployeeSelectorScreen: React.FC<EmployeeSelectorScreenProps> = ({
  onSelectEmployee,
  user,
  authLoading,
  onGoogleSignIn,
  onSignOut,
  previews,
  onRefreshPreviews,
}) => {
  const [pinTarget, setPinTarget] = useState<PinGateTarget | null>(null);
  const [otherNameInput, setOtherNameInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const otherAccounts = useMemo(() => {
    void refreshTick;
    return listOtherAccounts();
  }, [refreshTick]);

  const handleCardClick = (emp: EmployeeAccountConfig) => {
    setPinError(null);
    setPinInput('');
    setConfirmPinInput('');
    setConfirmRemoveId(null);

    const hasPin = hasEmployeePin(emp.id);
    if (hasPin && !isEmployeeUnlockedInSession(emp.id)) {
      setPinTarget({
        mode: 'verify',
        account: emp,
      });
      return;
    }

    if (!hasPin) {
      setPinTarget({
        mode: 'setup',
        account: emp,
      });
      return;
    }

    onSelectEmployee(emp.name);
  };

  const handleStartCreateOther = () => {
    setPinError(null);
    setOtherNameInput('');
    setPinInput('');
    setConfirmPinInput('');
    setConfirmRemoveId(null);
    setPinTarget({ mode: 'create-other' });
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTarget) return;
    setVerifying(true);
    setPinError(null);

    try {
      if (pinTarget.mode === 'create-other') {
        const trimmedPin = pinInput.trim();
        if (trimmedPin.length < 4 || trimmedPin.length > 16) {
          setPinError('PIN must be between 4 and 16 characters.');
          return;
        }
        if (trimmedPin !== confirmPinInput.trim()) {
          setPinError('PINs do not match. Re-enter the same PIN.');
          return;
        }
        const created = await createOtherAccountWithPin(otherNameInput, trimmedPin);
        setRefreshTick((t) => t + 1);
        await onRefreshPreviews?.();
        onSelectEmployee(created.name);
        return;
      }

      if (pinTarget.mode === 'verify') {
        const ok = await verifyEmployeePin(pinTarget.account.id, pinInput);
        if (!ok) {
          setPinError('Incorrect account PIN. Please try again.');
          return;
        }
        onSelectEmployee(pinTarget.account.name);
      } else {
        const trimmed = pinInput.trim();
        if (trimmed.length < 4 || trimmed.length > 16) {
          setPinError('PIN must be between 4 and 16 characters.');
          return;
        }
        if (trimmed !== confirmPinInput.trim()) {
          setPinError('PINs do not match. Re-enter the same PIN.');
          return;
        }
        await setEmployeePin(pinTarget.account.id, trimmed);
        onSelectEmployee(pinTarget.account.name);
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Account action failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLockCard = (e: React.MouseEvent, empId: EmployeeId) => {
    e.stopPropagation();
    lockEmployeeInSession(empId);
    setRefreshTick((t) => t + 1);
  };

  const handleDeleteOtherProfile = async (
    e: React.MouseEvent,
    emp: EmployeeAccountConfig
  ) => {
    e.stopPropagation();
    if (confirmRemoveId !== emp.id) {
      setConfirmRemoveId(emp.id);
      return;
    }
    removeOtherAccountProfile(emp.id);
    resetShortcutRules(emp.id);
    clearShortcutHistory(emp.id);
    await clearLocalWorkspace(emp.id);
    if (pinTarget && pinTarget.mode !== 'create-other' && pinTarget.account.id === emp.id) {
      setPinTarget(null);
    }
    setConfirmRemoveId(null);
    setRefreshTick((t) => t + 1);
    await onRefreshPreviews?.();
  };

  const renderAccountCard = (
    emp: EmployeeAccountConfig,
    labelText: string,
    isOtherProfile: boolean
  ) => {
    const hasPin = hasEmployeePin(emp.id);
    const unlocked = isEmployeeUnlockedInSession(emp.id);
    const locked = hasPin && !unlocked;
    const preview = previews?.[emp.id];
    const theme = getAccountAccentStyles(emp.accent);

    return (
      <div
        key={emp.id}
        role="button"
        tabIndex={0}
        onClick={() => handleCardClick(emp)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick(emp);
          }
        }}
        className={`group flex min-h-[140px] cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:shadow-sm focus:outline-none focus:ring-2 ${theme.cardTint} ${theme.cardBorder} ${theme.ringFocus}`}
      >
        <div className="flex items-start justify-between gap-3 w-full">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl font-bold text-base shrink-0 ${theme.avatarGradient}`}
            >
              {emp.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-mono font-medium text-slate-500 truncate">
                {labelText}
              </div>
              <h2 className="text-lg font-bold text-slate-900 truncate group-hover:text-slate-950">
                {emp.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {locked ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                <Lock className="h-3.5 w-3.5" />
                PIN Locked
              </span>
            ) : hasPin ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <UserCheck className="h-3.5 w-3.5" />
                  Unlocked
                </span>
                <button
                  type="button"
                  onClick={(e) => handleLockCard(e, emp.id)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Lock
                </button>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <KeyRound className="h-3.5 w-3.5" />
                Set PIN
              </span>
            )}

            {isOtherProfile && (
              <button
                type="button"
                onClick={(e) => void handleDeleteOtherProfile(e, emp)}
                title={
                  confirmRemoveId === emp.id
                    ? 'Click again to remove profile & local sheet'
                    : 'Remove outside profile'
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  confirmRemoveId === emp.id
                    ? 'border-red-300 bg-red-600 text-white hover:bg-red-700'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:text-red-700'
                }`}
              >
                <Trash2 className="h-3 w-3" />
                {confirmRemoveId === emp.id && <span>Confirm</span>}
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs w-full">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 min-w-0 truncate">
            <FileSpreadsheet className={`h-3.5 w-3.5 shrink-0 ${theme.badgeText}`} />
            <span className="truncate font-mono tabular-nums">
              {preview?.hasSheet
                ? `${preview.fileName} · ${preview.totalRecords} rows · ${preview.daysRemaining}d left`
                : 'No sheet uploaded yet'}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${theme.badgeText}`}
          >
            <span>{locked ? 'Unlock' : !hasPin ? 'Setup / Open' : 'Open'}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Top Brand Intro */}
        <div className="text-center space-y-2.5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#107C41] via-emerald-600 to-indigo-600 text-white font-bold text-base shadow-sm">
            CS
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            CallSheet Manager
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-600">
            Select one of the 4 core team accounts or create an outside user profile with your own PIN. Every account maintains its own uploaded workbook with {DATA_RETENTION_DAYS}-day retention.
          </p>
        </div>

        {/* Upfront Cloud Account Sign-In Bar */}
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-emerald-50/70 via-white to-indigo-50/70 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {user ? (
            <>
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    Signed in as {user.email}
                  </div>
                  <div className="text-xs text-slate-600">
                    Cloud sync active · Isolated workspaces for team &amp; outside users · {DATA_RETENTION_DAYS}-day auto-retention
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">
                  Cloud Sync &amp; Cross-Device Backup ({DATA_RETENTION_DAYS}-Day Retention)
                </div>
                <p className="text-xs text-slate-600">
                  Sign in with Google so each account&apos;s sheet, custom shortcuts, and shared Global Defaults stay synced across devices.
                </p>
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onGoogleSignIn()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#107C41] to-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </>
          )}
        </div>

        {/* Core 4 Employee Account Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-600">
              Core Team Accounts (01–04)
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              4 fixed profiles
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CORE_EMPLOYEES.map((emp, index) =>
              renderAccountCard(emp, `TEAM 0${index + 1}`, false)
            )}
          </div>
        </section>

        {/* Outside / Other Access Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-600">
              Other / Outside Person Access
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {otherAccounts.length} custom {otherAccounts.length === 1 ? 'profile' : 'profiles'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {otherAccounts.map((emp, idx) =>
              renderAccountCard(emp, `OUTSIDE 0${idx + 1} · CUSTOM`, true)
            )}

            <button
              type="button"
              onClick={handleStartCreateOther}
              className="group flex min-h-[140px] flex-col justify-between rounded-2xl border border-dashed border-indigo-300 bg-gradient-to-br from-indigo-50/70 via-violet-50/40 to-white p-5 text-left transition-all hover:border-indigo-500 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs shrink-0">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-medium text-indigo-700">
                      OUTSIDE ACCESS
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Other / New Person
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 shrink-0">
                  <KeyRound className="h-3.5 w-3.5" />
                  Set Name &amp; PIN
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-indigo-200/70 pt-3 text-xs w-full">
                <span className="text-slate-600 truncate">
                  Private sheet · Your name fills Excel &ldquo;Names&rdquo; column
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 whitespace-nowrap shrink-0">
                  <span>Create &amp; Open</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Inline PIN Verification, First-Time Setup, OR Outside Account Creation */}
        {pinTarget && (
          <form
            onSubmit={(e) => void handlePinSubmit(e)}
            className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white shrink-0">
                {pinTarget.mode === 'verify' ? (
                  <Lock className="h-4 w-4" />
                ) : pinTarget.mode === 'create-other' ? (
                  <UserPlus className="h-4 w-4" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {pinTarget.mode === 'create-other'
                    ? 'Create Outside Account (Other)'
                    : pinTarget.mode === 'verify'
                      ? `Unlock ${pinTarget.account.name}'s Account`
                      : `Set PIN for ${pinTarget.account.name}'s Account`}
                </div>
                <div className="text-xs text-slate-500">
                  {pinTarget.mode === 'create-other'
                    ? 'Enter your name (used in Excel Names column) and set a personal PIN.'
                    : pinTarget.mode === 'verify'
                      ? pinTarget.account.sheetLabel
                      : 'Create a 4–16 digit PIN to lock this workspace.'}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {pinTarget.mode === 'create-other' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Your Name (Shown on Sheet &amp; Excel Names Column)
                  </label>
                  <input
                    type="text"
                    autoFocus
                    maxLength={40}
                    value={otherNameInput}
                    onChange={(e) => setOtherNameInput(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {pinTarget.mode === 'verify'
                    ? 'Enter Account PIN'
                    : 'Set Personal PIN (4–16 chars)'}
                </label>
                <input
                  type="password"
                  autoFocus={pinTarget.mode !== 'create-other'}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter PIN"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#107C41] focus:outline-none focus:ring-2 focus:ring-[#107C41]/20"
                />
              </div>

              {(pinTarget.mode === 'setup' || pinTarget.mode === 'create-other') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Confirm PIN
                  </label>
                  <input
                    type="password"
                    value={confirmPinInput}
                    onChange={(e) => setConfirmPinInput(e.target.value)}
                    placeholder="Re-enter PIN"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#107C41] focus:outline-none focus:ring-2 focus:ring-[#107C41]/20"
                  />
                </div>
              )}

              {pinError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                >
                  {pinError}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {pinTarget.mode === 'setup' ? (
                <button
                  type="button"
                  onClick={() => onSelectEmployee(pinTarget.account.name)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                >
                  Open without PIN
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPinTarget(null);
                    setPinError(null);
                  }}
                  className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    verifying ||
                    !pinInput.trim() ||
                    (pinTarget.mode === 'create-other' && !otherNameInput.trim())
                  }
                  className="min-h-[40px] rounded-xl bg-gradient-to-r from-[#107C41] to-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60 whitespace-nowrap"
                >
                  {verifying
                    ? 'Saving...'
                    : pinTarget.mode === 'create-other'
                      ? 'Create & Open Sheet'
                      : pinTarget.mode === 'verify'
                        ? 'Unlock Account'
                        : 'Set PIN & Open'}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>
            Each user (core or outside) gets a private workspace with SHA-256 PIN lock and automatic {DATA_RETENTION_DAYS}-day retention.
          </span>
        </div>
      </div>
    </div>
  );
};
