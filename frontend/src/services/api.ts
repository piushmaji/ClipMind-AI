import { LanguageMode, ProcessingJob, VideoProject } from '../types/project';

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

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function checkBackendHealth(): Promise<{ connected: boolean; models?: Record<string, string> }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`${getApiBaseUrl()}/api/health`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return { connected: false };
    const data = await res.json();
    return { connected: true, models: data.models };
  } catch {
    return { connected: false };
  }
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

export function getExportDownloadUrl(
  projectId: string,
  format: 'txt' | 'pdf',
  include: 'summary' | 'transcript'
): string {
  return `${getApiBaseUrl()}/api/projects/${projectId}/export?format=${format}&include=${include}`;
}

/**
 * Generates a grounded demo RAG response when running in Demo Mode
 * (only used when the FastAPI backend is unavailable).
 */
export function generateDemoRagAnswer(
  project: VideoProject,
  question: string
): { answer: string; references: string[] } {
  const q = question.toLowerCase();
  const segments = project.segments || [];

  const matchedSegments = segments.filter((seg) => {
    const words = q.split(/\s+/).filter((w) => w.length > 3);
    return words.some((w) => seg.text.toLowerCase().includes(w));
  });

  if (q.includes('about') || q.includes('overview')) {
    return {
      answer: `Based on "${project.title}", here is an overview:\n\n${project.summary}`,
      references: segments.slice(0, 2).map((s) => `[${s.timestamp}] ${s.text}`),
    };
  }

  if (q.includes('summarize') || q.includes('main point') || q.includes('takeaway')) {
    return {
      answer: `Key takeaways from this recording:\n\n${project.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
      references: segments.slice(0, 3).map((s) => `[${s.timestamp}] ${s.text}`),
    };
  }

  if (q.includes('action') || q.includes('decision')) {
    return {
      answer: `Action Items:\n${project.actionItems}\n\nKey Decisions:\n${project.keyDecisions}`,
      references: segments.slice(-2).map((s) => `[${s.timestamp}] ${s.text}`),
    };
  }

  if (matchedSegments.length > 0) {
    return {
      answer: `From the transcript, ${matchedSegments[0].text}${
        matchedSegments[1] ? ` Additionally, ${matchedSegments[1].text}` : ''
      }`,
      references: matchedSegments.slice(0, 2).map((s) => `[${s.timestamp}] ${s.text}`),
    };
  }

  return {
    answer: `In "${project.title}", the discussion covers ${project.topics.join(', ')}. ${project.keyPoints[0] || ''}`,
    references: segments.slice(0, 2).map((s) => `[${s.timestamp}] ${s.text}`),
  };
}
