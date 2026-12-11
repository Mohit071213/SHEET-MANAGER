import {
  AccountAccentKey,
  CORE_EMPLOYEES,
  EmployeeAccountConfig,
  EmployeeId,
  EmployeeName,
} from '../types/callsheet';

const SESSION_EMPLOYEE_KEY = 'callsheet_active_employee';
const SESSION_UNLOCK_PREFIX = 'callsheet_unlocked_emp_';
const PIN_STORAGE_PREFIX = 'callsheet_emp_pin_v1_';
const OTHER_PROFILES_STORAGE_KEY = 'callsheet_other_profiles_v1';

const CUSTOM_ACCENTS: ReadonlyArray<AccountAccentKey> = [
  'violet',
  'rose',
  'sky',
  'indigo',
  'amber',
  'teal',
  'emerald',
];

interface StoredPinRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

export function listOtherAccounts(): EmployeeAccountConfig[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OTHER_PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is EmployeeAccountConfig =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as EmployeeAccountConfig).id === 'string' &&
          typeof (item as EmployeeAccountConfig).name === 'string'
      )
      .map((item, idx) => ({
        id: item.id,
        name: item.name.trim(),
        sheetLabel: `${item.name.trim()} Master Sheet`,
        isCustom: true,
        accent: CUSTOM_ACCENTS.includes(item.accent)
          ? item.accent
          : CUSTOM_ACCENTS[idx % CUSTOM_ACCENTS.length],
        createdAt: item.createdAt,
      }));
  } catch {
    return [];
  }
}

function saveOtherAccounts(list: EmployeeAccountConfig[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(OTHER_PROFILES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function listAllAccounts(): EmployeeAccountConfig[] {
  return [...CORE_EMPLOYEES, ...listOtherAccounts()];
}

export function resolveAccountByName(name: string | null): EmployeeAccountConfig | null {
  if (!name) return null;
  const target = name.trim().toLowerCase();
  if (!target) return null;
  return (
    listAllAccounts().find((acc) => acc.name.toLowerCase() === target) ?? null
  );
}

export function isValidEmployeeName(val: string | null): val is EmployeeName {
  return Boolean(resolveAccountByName(val));
}

export function getActiveEmployeeSession(): EmployeeName | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_EMPLOYEE_KEY);
    const resolved = resolveAccountByName(raw);
    return resolved ? resolved.name : null;
  } catch {
    return null;
  }
}

export function setActiveEmployeeSession(name: EmployeeName): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_EMPLOYEE_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export function clearActiveEmployeeSession(): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(SESSION_EMPLOYEE_KEY);
  } catch {
    // ignore
  }
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for restricted non-WebCrypto test runtimes
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function hasEmployeePin(employeeId: EmployeeId): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(`${PIN_STORAGE_PREFIX}${employeeId}`));
  } catch {
    return false;
  }
}

export function isEmployeeUnlockedInSession(employeeId: EmployeeId): boolean {
  if (!hasEmployeePin(employeeId)) return true;
  if (typeof sessionStorage === 'undefined') return false;
  try {
    return sessionStorage.getItem(`${SESSION_UNLOCK_PREFIX}${employeeId}`) === '1';
  } catch {
    return false;
  }
}

export function markEmployeeUnlockedInSession(employeeId: EmployeeId): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(`${SESSION_UNLOCK_PREFIX}${employeeId}`, '1');
  } catch {
    // ignore
  }
}

export function lockEmployeeInSession(employeeId: EmployeeId): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(`${SESSION_UNLOCK_PREFIX}${employeeId}`);
  } catch {
    // ignore
  }
}

export async function setEmployeePin(employeeId: EmployeeId, pin: string): Promise<void> {
  const cleaned = pin.trim();
  if (cleaned.length < 4 || cleaned.length > 16) {
    throw new Error('Workspace PIN must be between 4 and 16 characters.');
  }
  const salt = `${employeeId}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const hash = await sha256Hex(`${salt}:${cleaned}`);
  const record: StoredPinRecord = {
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(`${PIN_STORAGE_PREFIX}${employeeId}`, JSON.stringify(record));
  markEmployeeUnlockedInSession(employeeId);
}

export async function verifyEmployeePin(employeeId: EmployeeId, pin: string): Promise<boolean> {
  if (typeof localStorage === 'undefined') return true;
  const raw = localStorage.getItem(`${PIN_STORAGE_PREFIX}${employeeId}`);
  if (!raw) return true;
  try {
    const parsed = JSON.parse(raw) as StoredPinRecord;
    const candidateHash = await sha256Hex(`${parsed.salt}:${pin.trim()}`);
    const valid = candidateHash === parsed.hash;
    if (valid) {
      markEmployeeUnlockedInSession(employeeId);
    }
    return valid;
  } catch {
    return false;
  }
}

export function removeEmployeePin(employeeId: EmployeeId): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(`${PIN_STORAGE_PREFIX}${employeeId}`);
  markEmployeeUnlockedInSession(employeeId);
}

export async function createOtherAccountWithPin(
  rawName: string,
  rawPin: string
): Promise<EmployeeAccountConfig> {
  const cleanName = rawName.trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2 || cleanName.length > 40) {
    throw new Error('Please enter a name between 2 and 40 characters.');
  }
  if (cleanName.toLowerCase() === 'other') {
    throw new Error('Enter your own name (for example "Rahul" or "Priya"), not "Other".');
  }
  const existing = resolveAccountByName(cleanName);
  if (existing) {
    throw new Error(`An account named "${existing.name}" already exists. Tap it to unlock.`);
  }

  const cleanPin = rawPin.trim();
  if (cleanPin.length < 4 || cleanPin.length > 16) {
    throw new Error('PIN must be between 4 and 16 characters.');
  }

  const slug =
    cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 18) || 'guest';
  const suffix = Math.random().toString(36).slice(2, 6);
  const id = `other_${slug}_${suffix}`;

  const existingOthers = listOtherAccounts();
  const accent = CUSTOM_ACCENTS[existingOthers.length % CUSTOM_ACCENTS.length];
  const created: EmployeeAccountConfig = {
    id,
    name: cleanName,
    sheetLabel: `${cleanName} Master Sheet`,
    isCustom: true,
    accent,
    createdAt: new Date().toISOString(),
  };

  saveOtherAccounts([...existingOthers, created]);
  await setEmployeePin(id, cleanPin);
  return created;
}

export function removeOtherAccountProfile(employeeId: EmployeeId): void {
  const existingOthers = listOtherAccounts();
  const target = existingOthers.find((a) => a.id === employeeId);
  if (!target) return;

  saveOtherAccounts(existingOthers.filter((a) => a.id !== employeeId));
  removeEmployeePin(employeeId);
  lockEmployeeInSession(employeeId);
  if (getActiveEmployeeSession()?.toLowerCase() === target.name.toLowerCase()) {
    clearActiveEmployeeSession();
  }
}
