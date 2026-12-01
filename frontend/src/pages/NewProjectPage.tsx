import React, { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ClipboardPaste,
  FileAudio,
  Link2,
  Sparkles,
  Trash2,
  UploadCloud,
  Youtube,
} from 'lucide-react';
import { LanguageMode } from '../types/project';

interface NewProjectPageProps {
  defaultLanguage: LanguageMode;
  backendConnected: boolean;
  onProcessYoutube: (url: string, language: LanguageMode) => void;
  onProcessFile: (file: File, language: LanguageMode) => void;
}

const SUPPORTED_EXTENSIONS = ['mp3', 'wav', 'mp4', 'mov', 'webm'];
const MAX_FILE_SIZE_MB = 500;

function isValidYoutubeUrl(url: string): boolean {
  const pattern = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)[\w-]{6,}/i;
  return pattern.test(url.trim());
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const NewProjectPage: React.FC<NewProjectPageProps> = ({
  defaultLanguage,
  backendConnected,
  onProcessYoutube,
  onProcessFile,
}) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<'youtube' | 'upload'>('youtube');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [language, setLanguage] = useState<LanguageMode>(defaultLanguage);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePasteUrl = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setYoutubeUrl(text.trim());
        setUrlError(null);
      }
    } catch {
      setUrlError('Clipboard access denied. Please paste the URL manually.');
    }
  };

  const handleYoutubeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = youtubeUrl.trim();
    if (!trimmed) {
      setUrlError('Please enter a YouTube video URL.');
      return;
    }
    if (!isValidYoutubeUrl(trimmed)) {
      setUrlError('Please enter a valid YouTube URL (e.g., https://youtu.be/... or https://youtube.com/watch?v=...).');
      return;
    }
    setUrlError(null);
    onProcessYoutube(trimmed, language);
  };

  const validateAndSetFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
      setFileError(`Unsupported format ".${ext}". Supported formats: MP3, WAV, MP4, MOV, WEBM.`);
      return;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setFileError(`File exceeds ${MAX_FILE_SIZE_MB} MB limit.`);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSetFile(file);
  };

  const handleFileSubmit = () => {
    if (!selectedFile) {
      setFileError('Please select or drop an audio/video file first.');
      return;
    }
    onProcessFile(selectedFile, language);
  };

  return (
    <Box sx={{ maxWidth: 760, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h5" fontWeight={700} mb={0.5}>
          Analyze a New Video or Audio
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Extract audio, transcribe speech with Whisper, generate AI summaries, and index into ChromaDB for Q&amp;A.
        </Typography>
      </Box>

      {!backendConnected && (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          <strong>Demo Mode active:</strong> FastAPI backend is not detected at your configured API URL.
          Processing will demonstrate the 6-stage pipeline with sample output rather than real Whisper transcription.
        </Alert>
      )}

      <Card>
        <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}`, px: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            aria-label="Input source tabs"
          >
            <Tab
              value="youtube"
              icon={<Youtube size={18} />}
              iconPosition="start"
              label="YouTube URL"
              sx={{ minHeight: 54 }}
            />
            <Tab
              value="upload"
              icon={<UploadCloud size={18} />}
              iconPosition="start"
              label="Upload File"
              sx={{ minHeight: 54 }}
            />
          </Tabs>
        </Box>

        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          {/* Language Selection */}
          <Box sx={{ mb: 3 }}>
            <FormControl size="small" sx={{ minWidth: 240 }}>
              <InputLabel id="language-select-label">Transcription Language</InputLabel>
              <Select
                labelId="language-select-label"
                value={language}
                label="Transcription Language"
                onChange={(e) => setLanguage(e.target.value as LanguageMode)}
              >
                <MenuItem value="english">English (OpenAI Whisper)</MenuItem>
                <MenuItem value="hinglish">Hinglish (Sarvam AI Translate)</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {activeTab === 'youtube' ? (
            <Box component="form" onSubmit={handleYoutubeSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <TextField
                fullWidth
                label="YouTube Video URL"
                placeholder="https://www.youtube.com/watch?v=..."
                value={youtubeUrl}
                onChange={(e) => {
                  setYoutubeUrl(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                error={Boolean(urlError)}
                helperText={urlError || 'Supports standard YouTube links, youtu.be short links, and Shorts.'}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Link2 size={18} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <Button
                        size="small"
                        startIcon={<ClipboardPaste size={15} />}
                        onClick={handlePasteUrl}
                        type="button"
                      >
                        Paste
                      </Button>
                    </InputAdornment>
                  ),
                }}
              />

              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  startIcon={<Sparkles size={18} />}
                >
                  Process Video
                </Button>
              </Box>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept=".mp3,.wav,.mp4,.mov,.webm"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) validateAndSetFile(file);
                }}
              />

              <Box
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                sx={{
                  border: `2px dashed ${
                    isDragging ? theme.palette.primary.main : theme.palette.divider
                  }`,
                  borderRadius: 3,
                  p: 4,
                  textAlign: 'center',
                  cursor: 'pointer',
                  bgcolor: isDragging
                    ? theme.palette.mode === 'light'
                      ? 'rgba(26, 115, 232, 0.04)'
                      : 'rgba(138, 180, 248, 0.06)'
                    : 'transparent',
                  transition: 'all 0.15s ease',
                  '&:hover': {
                    borderColor: theme.palette.primary.main,
                  },
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    bgcolor: 'primary.light',
                    color: '#1a73e8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 1.5,
                  }}
                >
                  <UploadCloud size={24} />
                </Box>
                <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
                  Drag and drop your audio or video file
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={1.5}>
                  or click to browse from your computer
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                  {SUPPORTED_EXTENSIONS.map((ext) => (
                    <Chip key={ext} size="small" label={ext.toUpperCase()} variant="outlined" />
                  ))}
                </Box>
              </Box>

              {fileError && <Alert severity="error">{fileError}</Alert>}

              {selectedFile && (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    p: 2,
                    borderRadius: 2.5,
                    border: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <FileAudio size={22} color="#1a73e8" />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" noWrap fontWeight={600}>
                        {selectedFile.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatFileSize(selectedFile.size)} •{' '}
                        {selectedFile.name.split('.').pop()?.toUpperCase()}
                      </Typography>
                    </Box>
                  </Box>
                  <Button
                    color="error"
                    size="small"
                    startIcon={<Trash2 size={15} />}
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                  >
                    Remove
                  </Button>
                </Box>
              )}

              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="contained"
                  size="large"
                  disabled={!selectedFile}
                  startIcon={<Sparkles size={18} />}
                  onClick={handleFileSubmit}
                >
                  Process File
                </Button>
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};
