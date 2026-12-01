export type NavPage =
  | 'dashboard'
  | 'new-project'
  | 'processing'
  | 'results'
  | 'library'
  | 'settings'
  | 'help';

export type SourceType = 'youtube' | 'upload';
export type LanguageMode = 'english' | 'hinglish';

export type ProcessingStage =
  | 'extracting_audio'
  | 'converting_audio'
  | 'transcribing'
  | 'summarizing'
  | 'creating_embeddings'
  | 'saving_vector_db'
  | 'completed'
  | 'failed';

export interface ProcessingJob {
  job_id: string;
  project_id: string;
  stage: ProcessingStage;
  progress: number;
  status: 'processing' | 'completed' | 'failed';
  error?: string | null;
}

export interface TranscriptSegment {
  timestamp: string;
  speaker?: string;
  text: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  references?: string[];
  timestamp: string;
}

export interface ProjectModelInfo {
  transcription: string;
  llm: string;
  embeddings: string;
  vectorDb: string;
}

export interface VideoProject {
  id: string;
  title: string;
  source: string;
  sourceType: SourceType;
  language: LanguageMode;
  createdAt: string;
  durationMinutes: number;
  transcript: string;
  segments?: TranscriptSegment[];
  summary: string;
  keyPoints: string[];
  topics: string[];
  actionItems: string;
  keyDecisions: string;
  openQuestions: string;
  modelInfo: ProjectModelInfo;
  isDemo?: boolean;
}

export interface AppSettings {
  themeMode: 'light' | 'dark';
  defaultLanguage: LanguageMode;
  whisperModel: 'tiny' | 'base' | 'small' | 'medium';
  apiBaseUrl: string;
  demoModeFallback: boolean;
}

export interface ToastNotification {
  open: boolean;
  message: string;
  severity: 'success' | 'info' | 'warning' | 'error';
}

export interface UsageInfo {
  device_id: string;
  is_admin: boolean;
  timezone: string;
  usage_date: string;
  reset_at_ist: string;
  reset_display: string;
  seconds_until_reset: number;
  limits: {
    videos_per_day: number | null;
    chat_per_day: number | null;
    gemini_rpm: number | null;
    max_video_minutes: number | null;
    max_upload_mb: number;
  };
  used: {
    videos: number;
    active_video_jobs: number;
    chat_questions: number;
    gemini_requests_last_minute: number;
  };
  remaining: {
    videos: number | null;
    chat_questions: number | null;
    gemini_rpm: number | null;
  };
}
