import React, { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  InputBase,
  MenuItem,
  Select,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ArrowUp,
  AudioLines,
  BrainCircuit,
  Clapperboard,
  Gauge,
  Paperclip,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { LanguageMode, UsageInfo } from '../types/project';
import { isValidYouTubeUrl } from '../utils/youtube';

interface HomeStudioPageProps {
  defaultLanguage: LanguageMode;
  backendConnected: boolean;
  usage: UsageInfo | null;
  onOpenUsage: () => void;
  onProcessYoutube: (url: string, language: LanguageMode) => void;
  onProcessFile: (file: File, language: LanguageMode) => void;
}

const SUPPORTED_EXT = ['mp3', 'wav', 'mp4', 'mov', 'webm'];

export const HomeStudioPage: React.FC<HomeStudioPageProps> = ({
  defaultLanguage,
  backendConnected,
  usage,
  onOpenUsage,
  onProcessYoutube,
  onProcessFile,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const [urlInput, setUrlInput] = useState('');
  const [language, setLanguage] = useState<LanguageMode>(defaultLanguage);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError('Paste a YouTube link or attach an audio/video file.');
      return;
    }
    if (!isValidYouTubeUrl(trimmed)) {
      setError('Please enter a valid YouTube URL (youtube.com/watch?v=... or youtu.be/...).');
      return;
    }
    setError(null);
    onProcessYoutube(trimmed, language);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!SUPPORTED_EXT.includes(ext)) {
      setError(`Unsupported format ".${ext}". Use MP3, WAV, MP4, MOV, or WEBM.`);
      return;
    }
    const maxMb = usage?.limits.max_upload_mb ?? 100;
    if (file.size > maxMb * 1024 * 1024) {
      setError(`File exceeds the ${maxMb} MB upload limit.`);
      return;
    }
    setError(null);
    onProcessFile(file, language);
  };

  const videosExhausted = Boolean(usage && !usage.is_admin && (usage.remaining.videos ?? 0) <= 0);

  return (
    <Box
      sx={{
        minHeight: { xs: 'calc(100vh - 58px)', md: '100vh' },
        display: 'flex',
        flexDirection: 'column',
        px: 3,
        py: 2.5,
        backgroundImage: isLight
          ? 'radial-gradient(circle at 50% 25%, rgba(26, 115, 232, 0.06) 0%, rgba(248, 249, 250, 0) 60%), radial-gradient(#d1d5db 1px, transparent 1px)'
          : 'radial-gradient(circle at 50% 25%, rgba(59, 130, 246, 0.1) 0%, rgba(17, 19, 23, 0) 60%), radial-gradient(#2d3139 1px, transparent 1px)',
        backgroundSize: '100% 100%, 24px 24px',
      }}
    >
      {/* Top Modern Usage Pill Bar */}
      {usage && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%', mb: 2 }}>
          <Box
            onClick={onOpenUsage}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 0.85,
              borderRadius: '9999px',
              bgcolor: 'background.paper',
              border: `1px solid ${
                usage.is_admin
                  ? 'rgba(16, 185, 129, 0.35)'
                  : videosExhausted
                  ? 'rgba(239, 68, 68, 0.35)'
                  : isLight
                  ? '#e5e7eb'
                  : '#2d3139'
              }`,
              boxShadow: isLight
                ? '0 2px 10px rgba(15, 23, 42, 0.05)'
                : '0 2px 10px rgba(0, 0, 0, 0.3)',
              cursor: 'pointer',
              transition: 'transform 0.15s ease, border-color 0.15s ease',
              '&:hover': {
                transform: 'translateY(-1px)',
                borderColor: theme.palette.primary.main,
              },
            }}
          >
            {usage.is_admin ? (
              <>
                <ShieldCheck size={16} color="#059669" />
                <Typography variant="caption" fontWeight={700} color="#059669">
                  Admin Mode – Unlimited
                </Typography>
              </>
            ) : (
              <>
                <Gauge size={15} color={videosExhausted ? '#ef4444' : theme.palette.primary.main} />
                <Typography variant="caption" fontWeight={600} color="text.primary">
                  {usage.remaining.videos}/{usage.limits.videos_per_day} videos left
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  •
                </Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  {usage.remaining.chat_questions}/{usage.limits.chat_per_day} chat left
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: 'none', sm: 'inline' } }}
                >
                  • Max {usage.limits.max_video_minutes}m / {usage.limits.max_upload_mb}MB
                </Typography>
              </>
            )}
          </Box>
        </Box>
      )}

      {/* Centered Hero */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 700,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Chip
            icon={<Clapperboard size={15} color={theme.palette.primary.main} />}
            label="ClipMind AI Studio"
            size="small"
            sx={{
              mb: 2,
              px: 0.75,
              fontWeight: 600,
              bgcolor: isLight ? '#e8f0fe' : 'rgba(59, 130, 246, 0.16)',
              color: theme.palette.primary.main,
            }}
          />

          <Typography
            variant="h4"
            fontWeight={700}
            textAlign="center"
            sx={{ fontSize: { xs: '1.7rem', md: '2.25rem' }, mb: 1 }}
          >
            Understand any video in seconds
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            sx={{ mb: 4, maxWidth: 480, lineHeight: 1.6 }}
          >
            Paste a YouTube link or upload an audio/video file to play, summarize, and ask questions with AI.
          </Typography>

          {/* Elevated Input Box */}
          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              width: '100%',
              bgcolor: 'background.paper',
              borderRadius: '22px',
              border: `1px solid ${isLight ? '#e5e7eb' : '#2d3139'}`,
              px: 2.5,
              py: 1.75,
              boxShadow: isLight
                ? '0 8px 30px rgba(15, 23, 42, 0.06)'
                : '0 8px 30px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              mb: 2.5,
            }}
          >
            <InputBase
              inputRef={inputRef}
              fullWidth
              placeholder="Paste a YouTube URL here (e.g. https://youtu.be/...)"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (error) setError(null);
              }}
              sx={{ fontSize: '0.98rem', py: 0.5 }}
            />

            <input
              ref={fileRef}
              type="file"
              hidden
              accept=".mp3,.wav,.mp4,.mov,.webm"
              onChange={handleFileChange}
            />

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Tooltip title="Upload MP3, WAV, MP4, MOV, or WEBM">
                  <Button
                    size="small"
                    startIcon={<Paperclip size={15} />}
                    onClick={() => fileRef.current?.click()}
                    sx={{
                      borderRadius: '9999px',
                      bgcolor: isLight ? '#f1f5f9' : 'rgba(255,255,255,0.08)',
                      color: 'text.primary',
                      px: 1.75,
                      fontSize: '0.8rem',
                    }}
                  >
                    Upload file
                  </Button>
                </Tooltip>

                <Select
                  size="small"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageMode)}
                  variant="standard"
                  disableUnderline
                  sx={{
                    fontSize: '0.8rem',
                    color: 'text.secondary',
                    bgcolor: isLight ? '#f1f5f9' : 'rgba(255,255,255,0.08)',
                    borderRadius: '9999px',
                    px: 1.5,
                    py: 0.4,
                  }}
                >
                  <MenuItem value="english">English</MenuItem>
                  <MenuItem value="hinglish">Hinglish</MenuItem>
                </Select>
              </Box>

              <IconButton
                type="submit"
                aria-label="Process video"
                sx={{
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  width: 38,
                  height: 38,
                  '&:hover': { bgcolor: 'primary.dark' },
                }}
              >
                <ArrowUp size={18} />
              </IconButton>
            </Box>
          </Box>

          {error && (
            <Alert severity="error" sx={{ width: '100%', borderRadius: '14px', mb: 2 }}>
              {error}
            </Alert>
          )}

          {!backendConnected && (
            <Alert severity="warning" sx={{ width: '100%', borderRadius: '14px', mb: 2 }}>
              Backend API is offline. Start FastAPI on port 8000 to process videos.
            </Alert>
          )}

          {videosExhausted && (
            <Alert severity="error" sx={{ width: '100%', borderRadius: '14px', mb: 2 }}>
              Daily video limit reached ({usage?.limits.videos_per_day}/day). Resets at{' '}
              <strong>{usage?.reset_display}</strong>.
            </Alert>
          )}

          {/* 3-Step Subtle Workflow Pills */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              flexWrap: 'wrap',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.85,
                px: 1.5,
                py: 0.7,
                borderRadius: '9999px',
                bgcolor: 'background.paper',
                border: `1px solid ${isLight ? '#e5e7eb' : '#2d3139'}`,
              }}
            >
              <PlayCircle size={15} color="#ef4444" />
              <Typography variant="caption" fontWeight={500}>
                Watch &amp; Pause
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.85,
                px: 1.5,
                py: 0.7,
                borderRadius: '9999px',
                bgcolor: 'background.paper',
                border: `1px solid ${isLight ? '#e5e7eb' : '#2d3139'}`,
              }}
            >
              <AudioLines size={15} color="#4f46e5" />
              <Typography variant="caption" fontWeight={500}>
                Whisper Transcript
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.85,
                px: 1.5,
                py: 0.7,
                borderRadius: '9999px',
                bgcolor: 'background.paper',
                border: `1px solid ${isLight ? '#e5e7eb' : '#2d3139'}`,
              }}
            >
              <BrainCircuit size={15} color="#0284c7" />
              <Typography variant="caption" fontWeight={500}>
                Summary &amp; RAG Chat
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Subtle SEO Attribution Footer */}
      <Box component="footer" sx={{ textAlign: 'center', pt: 2 }}>
        <Typography variant="caption" color="text.secondary">
          ClipMind AI — Video to AI Search &amp; Audio to AI Search • Built by <strong>Piush Maji</strong>
        </Typography>
      </Box>
    </Box>
  );
};
