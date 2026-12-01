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
  Paperclip,
  PlayCircle,
} from 'lucide-react';
import { LanguageMode } from '../types/project';
import { isValidYouTubeUrl } from '../utils/youtube';

interface HomeStudioPageProps {
  defaultLanguage: LanguageMode;
  backendConnected: boolean;
  onProcessYoutube: (url: string, language: LanguageMode) => void;
  onProcessFile: (file: File, language: LanguageMode) => void;
}

const SUPPORTED_EXT = ['mp3', 'wav', 'mp4', 'mov', 'webm'];

export const HomeStudioPage: React.FC<HomeStudioPageProps> = ({
  defaultLanguage,
  backendConnected,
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
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!SUPPORTED_EXT.includes(ext)) {
      setError(`Unsupported format ".${ext}". Use MP3, WAV, MP4, MOV, or WEBM.`);
      return;
    }
    setError(null);
    onProcessFile(file, language);
  };

  return (
    <Box
      sx={{
        minHeight: { xs: 'calc(100vh - 58px)', md: '100vh' },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        px: 3,
        py: 4,
        backgroundImage: isLight
          ? 'radial-gradient(circle at 50% 25%, rgba(26, 115, 232, 0.06) 0%, rgba(248, 249, 250, 0) 60%), radial-gradient(#d1d5db 1px, transparent 1px)'
          : 'radial-gradient(circle at 50% 25%, rgba(59, 130, 246, 0.1) 0%, rgba(17, 19, 23, 0) 60%), radial-gradient(#2d3139 1px, transparent 1px)',
        backgroundSize: '100% 100%, 24px 24px',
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
  );
};
