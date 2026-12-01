const DEVICE_ID_KEY = 'clipmind_device_id';
const ADMIN_TOKEN_KEY = 'clipmind_admin_token';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'dev-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.trim().length >= 6) {
      return existing;
    }
    const created = generateUuid();
    localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return generateUuid();
  }
}

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string): void {
  try {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token.trim());
  } catch {
    // ignore storage errors
  }
}

export function clearAdminToken(): void {
  try {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}
