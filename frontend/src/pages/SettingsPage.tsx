import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Cpu, Info, Palette, RefreshCw, Sliders } from 'lucide-react';
import { AppSettings, LanguageMode } from '../types/project';

interface SettingsPageProps {
  settings: AppSettings;
  backendConnected: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onRecheckBackend: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  backendConnected,
  onUpdateSettings,
  onRecheckBackend,
}) => {
  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Settings
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage appearance, transcription preferences, and FastAPI backend connection.
        </Typography>
      </Box>

      {/* Appearance */}
      <Card>
        <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Palette size={18} color="#1a73e8" />
            <Typography variant="subtitle1" fontWeight={600}>
              Appearance
            </Typography>
          </Box>
          <Divider />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="body2" fontWeight={500}>
                Theme Mode
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Choose between Google Light (default) and Dark theme
              </Typography>
            </Box>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <Select
                value={settings.themeMode}
                onChange={(e) =>
                  onUpdateSettings({ themeMode: e.target.value as 'light' | 'dark' })
                }
              >
                <MenuItem value="light">Light</MenuItem>
                <MenuItem value="dark">Dark</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </CardContent>
      </Card>

      {/* Application & Backend Preferences */}
      <Card>
        <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Sliders size={18} color="#1a73e8" />
            <Typography variant="subtitle1" fontWeight={600}>
              Application &amp; Backend Preferences
            </Typography>
          </Box>
          <Divider />

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="body2" fontWeight={500}>
                Default Transcription Language
              </Typography>
              <Typography variant="caption" color="text.secondary">
                English uses local Whisper; Hinglish uses Sarvam AI
              </Typography>
            </Box>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Default Language</InputLabel>
              <Select
                label="Default Language"
                value={settings.defaultLanguage}
                onChange={(e) =>
                  onUpdateSettings({ defaultLanguage: e.target.value as LanguageMode })
                }
              >
                <MenuItem value="english">English</MenuItem>
                <MenuItem value="hinglish">Hinglish</MenuItem>
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <TextField
              fullWidth
              size="small"
              label="FastAPI Backend URL"
              value={settings.apiBaseUrl}
              onChange={(e) => onUpdateSettings({ apiBaseUrl: e.target.value })}
              helperText={
                backendConnected
                  ? 'Connected to FastAPI backend.'
                  : 'Backend not reachable. Start uvicorn api:app --reload or use Demo Mode.'
              }
            />
            <Button
              variant="outlined"
              startIcon={<RefreshCw size={15} />}
              onClick={onRecheckBackend}
              sx={{ whiteSpace: 'nowrap', mb: 2.5 }}
            >
              Test
            </Button>
          </Box>

          <FormControlLabel
            control={
              <Switch
                checked={settings.demoModeFallback}
                onChange={(e) => onUpdateSettings({ demoModeFallback: e.target.checked })}
              />
            }
            label={
              <Box>
                <Typography variant="body2" fontWeight={500}>
                  Allow Demo Mode Fallback
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Automatically use sample data when the Python backend is offline
                </Typography>
              </Box>
            }
          />
        </CardContent>
      </Card>

      {/* AI Model Information */}
      <Card>
        <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Cpu size={18} color="#1a73e8" />
            <Typography variant="subtitle1" fontWeight={600}>
              AI Model Pipeline
            </Typography>
          </Box>
          <Divider />
          <Typography variant="body2" color="text.secondary">
            • <strong>Speech-to-Text:</strong> OpenAI Whisper (<code>small</code>) &amp; Sarvam AI (<code>saaras:v2.5</code>)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            • <strong>Summarization &amp; RAG LLM:</strong> Google Gemini (<code>gemini-3.5-flash-lite</code> via LangChain)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            • <strong>Embeddings:</strong> Hugging Face <code>all-MiniLM-L6-v2</code>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            • <strong>Vector Database:</strong> ChromaDB (local persistent storage)
          </Typography>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Info size={18} color="#1a73e8" />
            <Typography variant="subtitle1" fontWeight={600}>
              About ClipMind AI
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
            ClipMind AI is an AI-powered video and audio understanding platform combining Whisper
            speech recognition, LangChain summarization, ChromaDB vector search, and RAG-based Q&amp;A.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Version 1.0.0 • React + TypeScript + Material UI + FastAPI
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};
