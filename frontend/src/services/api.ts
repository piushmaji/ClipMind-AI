import { LanguageMode, ProcessingJob, UsageInfo, VideoProject } from '../types/project';
import { getAdminToken, getOrCreateDeviceId } from '../utils/deviceId';

const DEFAULT_API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem('clipmind_settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.apiBaseUrl) return parsed.apiBaseUrl.replace(/\/+$/, '');
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_BASE.replace(/\/+$/, '');
}

function buildAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Device-Id': getOrCreateDeviceId(),
    ...extra,
  };
  const adminToken = getAdminToken();
  if (adminToken) {
    headers['X-Admin-Token'] = adminToken;
  }
  return headers;
}

async function parseErrorMessage(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const parsed = JSON.parse(text);
    if (parsed?.detail) return String(parsed.detail);
  } catch {
    // fallback to raw text
  }
  return text || `Request failed with status ${res.status}`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const mergedHeaders = buildAuthHeaders(
    (init?.headers as Record<string, string>) || undefined
  );
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: mergedHeaders,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json() as Promise<T>;
}

export async function checkBackendHealth(): Promise<{ connected: boolean; models?: Record<string, string> }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`${getApiBaseUrl()}/api/health`, {
      signal: controller.signal,
      headers: buildAuthHeaders(),
    });
    clearTimeout(timeout);
    if (!res.ok) return { connected: false };
    const data = await res.json();
    return { connected: true, models: data.models };
  } catch {
    return { connected: false };
  }
}

export async function fetchUsage(): Promise<UsageInfo> {
  return requestJson('/api/usage');
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/verify`, {
    method: 'POST',
    headers: buildAuthHeaders({
      'Content-Type': 'application/json',
      'X-Admin-Token': token.trim(),
    }),
    body: JSON.stringify({ token: token.trim() }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  const data = await res.json();
  return Boolean(data?.valid);
}

export async function startYoutubeProcessing(
  url: string,
  language: LanguageMode
): Promise<{ job_id: string; project_id: string }> {
  return requestJson('/api/projects/youtube', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, language }),
  });
}

export async function startFileUploadProcessing(
  file: File,
  language: LanguageMode
): Promise<{ job_id: string; project_id: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', language);

  return requestJson('/api/projects/upload', {
    method: 'POST',
    body: formData,
  });
}

export async function fetchJobStatus(jobId: string): Promise<ProcessingJob> {
  return requestJson(`/api/jobs/${jobId}`);
}

export async function fetchProjects(): Promise<VideoProject[]> {
  return requestJson('/api/projects');
}

export async function fetchProjectById(projectId: string): Promise<VideoProject> {
  return requestJson(`/api/projects/${projectId}`);
}

export async function deleteProjectById(projectId: string): Promise<void> {
  await requestJson(`/api/projects/${projectId}`, { method: 'DELETE' });
}

export async function askProjectQuestion(
  projectId: string,
  question: string
): Promise<{ answer: string; references: string[] }> {
  return requestJson(`/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
}

export async function downloadProjectExport(
  projectId: string,
  format: 'txt' | 'pdf',
  include: 'summary' | 'transcript'
): Promise<void> {
  const url = `${getApiBaseUrl()}/api/projects/${projectId}/export?format=${format}&include=${include}`;
  const res = await fetch(url, { headers: buildAuthHeaders() });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = `${projectId}_${include}.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objUrl);
}
