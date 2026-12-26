export const GATE_ENABLED = true;
export const GATE_REQUIRED = true;
export const GATE_REMEMBER_DAYS = 30;

export const GATE_STORAGE_KEY = 'sutravia_welcome_gate';

export interface CountryOption {
  code: 'IN' | 'US';
  dialCode: '+91' | '+1';
  label: string;
  flag: string;
}

export const COUNTRIES: readonly CountryOption[] = [
  { code: 'IN', dialCode: '+91', label: 'India', flag: '🇮🇳' },
  { code: 'US', dialCode: '+1', label: 'USA', flag: '🇺🇸' },
];

export interface StoredGateVisitor {
  name: string;
  email: string;
  phone: string;
  ts: number;
}

export function readStoredGateVisitor(): StoredGateVisitor | null {
  if (!GATE_ENABLED) return null;
  if (GATE_REMEMBER_DAYS <= 0) return null;

  try {
    const raw = window.localStorage.getItem(GATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredGateVisitor>;
    if (
      typeof parsed?.name !== 'string' ||
      typeof parsed?.email !== 'string' ||
      typeof parsed?.phone !== 'string' ||
      typeof parsed?.ts !== 'number'
    ) {
      return null;
    }
    const maxAgeMs = GATE_REMEMBER_DAYS * 24 * 60 * 60 * 1000;
    if (Date.now() - parsed.ts > maxAgeMs) {
      window.localStorage.removeItem(GATE_STORAGE_KEY);
      return null;
    }
    return {
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      ts: parsed.ts,
    };
  } catch {
    return null;
  }
}

export function saveGateVisitor(
  visitor: Omit<StoredGateVisitor, 'ts'>
): void {
  if (GATE_REMEMBER_DAYS <= 0) return;

  try {
    const record: StoredGateVisitor = {
      name: visitor.name,
      email: visitor.email,
      phone: visitor.phone,
      ts: Date.now(),
    };
    window.localStorage.setItem(GATE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors (e.g. private browsing or blocked storage)
  }
}
