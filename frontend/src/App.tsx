import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  TextField,
  ThemeProvider,
  Typography,
} from '@mui/material';
import { Clapperboard, Menu } from 'lucide-react';
import { createClipMindTheme } from './theme/theme';
import {
  AppSettings,
  LanguageMode,
  ProcessingJob,
  ToastNotification,
  UsageInfo,
  VideoProject,
} from './types/project';
import {
  checkBackendHealth,
  deleteProjectById,
  fetchJobStatus,
  fetchProjectById,
  fetchProjects,
  fetchUsage,
  startFileUploadProcessing,
  startYoutubeProcessing,
} from './services/api';
import { SimpleSidebar } from './components/SimpleSidebar';
import { UsageDashboard } from './components/UsageDashboard';
import { HomeStudioPage } from './pages/HomeStudioPage';
import { WorkspacePage } from './pages/WorkspacePage';

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  defaultLanguage: 'english',
  whisperModel: 'small',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  demoModeFallback: false,
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem('clipmind_settings');
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [view, setView] = useState<'home' | 'workspace'>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);

  const [backendConnected, setBackendConnected] = useState(false);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [activeProject, setActiveProject] = useState<VideoProject | null>(null);

  const [pendingSource, setPendingSource] = useState('');
  const [pendingSourceType, setPendingSourceType] = useState<'youtube' | 'upload'>('youtube');
  const [localObjectUrl, setLocalObjectUrl] = useState<string | null>(null);
  const [activeJob, setActiveJob] = useState<ProcessingJob | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const [toast, setToast] = useState<ToastNotification>({
    open: false,
    message: '',
    severity: 'info',
  });

  const theme = useMemo(() => createClipMindTheme(settings.themeMode), [settings.themeMode]);

  const notify = useCallback(
    (message: string, severity: ToastNotification['severity'] = 'info') => {
      setToast({ open: true, message, severity });
    },
    []
  );

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem('clipmind_settings', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const refreshUsage = useCallback(async () => {
    try {
      const info = await fetchUsage();
      setUsage(info);
    } catch {
      // ignore if backend offline
    }
  }, []);

  const syncWithBackend = useCallback(async () => {
    const health = await checkBackendHealth();
    setBackendConnected(health.connected);
    if (health.connected) {
      try {
        const [remote, usageInfo] = await Promise.all([fetchProjects(), fetchUsage()]);
        setProjects(remote);
        setUsage(usageInfo);
      } catch {
        // ignore
      }
    } else {
      setProjects([]);
      setUsage(null);
    }
  }, []);

  useEffect(() => {
    syncWithBackend();
    return () => {
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, [syncWithBackend]);

  useEffect(() => {
    return () => {
      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
    };
  }, [localObjectUrl]);

  const pollJob = (jobId: string, projectId: string) => {
    if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    pollTimerRef.current = window.setInterval(async () => {
      try {
        const status = await fetchJobStatus(jobId);
        setActiveJob(status);

        if (status.status === 'completed') {
          if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
          const completed = await fetchProjectById(projectId);
          setProjects((prev) => [completed, ...prev.filter((p) => p.id !== completed.id)]);
          setActiveProject(completed);
          await refreshUsage();
          notify('Video summarized and ready for Q&A!', 'success');
        } else if (status.status === 'failed') {
          if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
          await refreshUsage();
          notify(status.error || 'Processing failed', 'error');
        }
      } catch (err) {
        if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
        notify(err instanceof Error ? err.message : 'Lost connection to backend', 'error');
      }
    }, 1500);
  };

  const handleProcessYoutube = async (url: string, language: LanguageMode) => {
    if (!backendConnected) {
      notify('FastAPI backend is offline. Please start it on port 8000.', 'error');
      return;
    }

    try {
      if (localObjectUrl) {
        URL.revokeObjectURL(localObjectUrl);
        setLocalObjectUrl(null);
      }
      setActiveProject(null);
      setPendingSource(url);
      setPendingSourceType('youtube');
      setView('workspace');

      const { job_id, project_id } = await startYoutubeProcessing(url, language);
      setActiveJob({
        job_id,
        project_id,
        stage: 'extracting_audio',
        progress: 8,
        status: 'processing',
      });
      pollJob(job_id, project_id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to start YouTube processing', 'error');
      setView('home');
    }
  };

  const handleProcessFile = async (file: File, language: LanguageMode) => {
    if (!backendConnected) {
      notify('FastAPI backend is offline. Please start it on port 8000.', 'error');
      return;
    }

    try {
      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
      const objUrl = URL.createObjectURL(file);
      setLocalObjectUrl(objUrl);

      setActiveProject(null);
      setPendingSource(file.name);
      setPendingSourceType('upload');
      setView('workspace');

      const { job_id, project_id } = await startFileUploadProcessing(file, language);
      setActiveJob({
        job_id,
        project_id,
        stage: 'extracting_audio',
        progress: 8,
        status: 'processing',
      });
      pollJob(job_id, project_id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to upload file', 'error');
      setView('home');
    }
  };

  const handleOpenProject = (project: VideoProject) => {
    if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    setActiveJob(null);
    setLocalObjectUrl(null);
    setActiveProject(project);
    setPendingSource(project.source);
    setPendingSourceType(project.sourceType);
    setView('workspace');
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await deleteProjectById(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProject?.id === id) {
        setActiveProject(null);
        setView('home');
      }
      notify('Video removed', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete video', 'error');
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
        <SimpleSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          projects={projects}
          activeProjectId={activeProject?.id}
          backendConnected={backendConnected}
          usage={usage}
          themeMode={settings.themeMode}
          onToggleTheme={() =>
            updateSettings({ themeMode: settings.themeMode === 'light' ? 'dark' : 'light' })
          }
          onNewVideo={() => {
            setActiveProject(null);
            setActiveJob(null);
            setView('home');
          }}
          onOpenProject={handleOpenProject}
          onDeleteProject={handleDeleteProject}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenUsage={() => setUsageOpen(true)}
        />

        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {/* Mobile-only menu bar */}
          <Box
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              gap: 1.25,
              px: 2,
              py: 1.25,
              borderBottom: `1px solid ${theme.palette.divider}`,
              bgcolor: 'background.paper',
            }}
          >
            <IconButton onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={20} />
            </IconButton>
            <Clapperboard size={18} color={theme.palette.primary.main} />
            <Typography variant="subtitle1" fontWeight={700} letterSpacing="-0.02em">
              ClipMind AI
            </Typography>
          </Box>

          <Box
            component="main"
            sx={{
              flex: 1,
              p: view === 'home' ? 0 : { xs: 2, md: 3.5 },
              overflowY: 'auto',
            }}
          >
            {view === 'home' ? (
              <HomeStudioPage
                defaultLanguage={settings.defaultLanguage}
                backendConnected={backendConnected}
                usage={usage}
                onOpenUsage={() => setUsageOpen(true)}
                onProcessYoutube={handleProcessYoutube}
                onProcessFile={handleProcessFile}
              />
            ) : (
              <WorkspacePage
                project={activeProject}
                pendingSource={pendingSource}
                pendingSourceType={pendingSourceType}
                localObjectUrl={localObjectUrl}
                activeJob={activeJob}
                backendConnected={backendConnected}
                usage={usage}
                onUsageRefresh={refreshUsage}
                onNotify={notify}
              />
            )}
          </Box>
        </Box>
      </Box>

      {/* Usage & Admin Access Dialog */}
      <Dialog open={usageOpen} onClose={() => setUsageOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Usage &amp; Limits</DialogTitle>
        <DialogContent sx={{ pt: '8px !important' }}>
          <UsageDashboard
            usage={usage}
            onRefreshUsage={refreshUsage}
            onNotify={notify}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUsageOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Lightweight Settings Modal */}
      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Settings</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '12px !important' }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Default Language</InputLabel>
            <Select
              label="Default Language"
              value={settings.defaultLanguage}
              onChange={(e) =>
                updateSettings({ defaultLanguage: e.target.value as LanguageMode })
              }
            >
              <MenuItem value="english">English (Whisper)</MenuItem>
              <MenuItem value="hinglish">Hinglish (Sarvam AI)</MenuItem>
            </Select>
          </FormControl>

          <TextField
            size="small"
            fullWidth
            label="FastAPI Backend URL"
            value={settings.apiBaseUrl}
            onChange={(e) => updateSettings({ apiBaseUrl: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={async () => {
              await syncWithBackend();
              setSettingsOpen(false);
            }}
          >
            Save &amp; Reconnect
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setToast((t) => ({ ...t, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ borderRadius: '14px' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};

export default App;
