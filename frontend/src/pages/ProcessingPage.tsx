import React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Typography,
  useTheme,
} from '@mui/material';
import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import { ProcessingJob, ProcessingStage } from '../types/project';

interface ProcessingPageProps {
  job: ProcessingJob | null;
  sourceLabel: string;
  isDemoRun: boolean;
  onCancel: () => void;
}

const STAGES: { key: ProcessingStage; label: string; description: string }[] = [
  {
    key: 'extracting_audio',
    label: 'Extracting Audio',
    description: 'Fetching stream via yt-dlp or reading uploaded media',
  },
  {
    key: 'converting_audio',
    label: 'Converting Audio',
    description: 'Normalizing to 16 kHz mono WAV and splitting into chunks',
  },
  {
    key: 'transcribing',
    label: 'Transcribing with Whisper',
    description: 'Converting speech into accurate text transcript',
  },
  {
    key: 'summarizing',
    label: 'Generating Summary',
    description: 'Creating title, summary, key points, and action items',
  },
  {
    key: 'creating_embeddings',
    label: 'Creating Embeddings',
    description: 'Encoding transcript chunks with Hugging Face all-MiniLM-L6-v2',
  },
  {
    key: 'saving_vector_db',
    label: 'Saving to Vector Database',
    description: 'Persisting vectors into ChromaDB for RAG Q&A',
  },
];

export const ProcessingPage: React.FC<ProcessingPageProps> = ({
  job,
  sourceLabel,
  isDemoRun,
  onCancel,
}) => {
  const theme = useTheme();
  const currentStage = job?.stage || 'extracting_audio';
  const currentIndex = STAGES.findIndex((s) => s.key === currentStage);
  const progress = job?.progress ?? 10;
  const isFailed = job?.status === 'failed';

  return (
    <Box sx={{ maxWidth: 680, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
          <Typography variant="h5" fontWeight={700}>
            Processing Media
          </Typography>
          {isDemoRun && <Chip size="small" label="Demo Simulation" color="info" variant="outlined" />}
        </Box>
        <Typography variant="body2" color="text.secondary" noWrap>
          Source: {sourceLabel}
        </Typography>
      </Box>

      {isDemoRun && (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          Running in <strong>Demo Mode</strong> because the Python FastAPI backend is offline.
          No real audio extraction is occurring; a sample analyzed project will open when complete.
        </Alert>
      )}

      {isFailed && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={onCancel}>
              Back
            </Button>
          }
        >
          Processing failed: {job?.error || 'An unexpected error occurred.'}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" fontWeight={600}>
                {isFailed ? 'Pipeline stopped' : 'Pipeline Progress'}
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={600}>
                {progress}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={progress}
              color={isFailed ? 'error' : 'primary'}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {STAGES.map((stage, index) => {
              const isCompleted =
                job?.status === 'completed' || (currentIndex > index && !isFailed);
              const isActive = !isFailed && job?.status !== 'completed' && currentIndex === index;
              const isStageError = isFailed && currentIndex === index;

              return (
                <Box
                  key={stage.key}
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 2,
                    p: 1.5,
                    borderRadius: 2.5,
                    border: `1px solid ${
                      isActive ? theme.palette.primary.main : 'transparent'
                    }`,
                    bgcolor: isActive
                      ? theme.palette.mode === 'light'
                        ? '#f1f6fe'
                        : 'rgba(138, 180, 248, 0.08)'
                      : 'transparent',
                  }}
                >
                  <Box sx={{ mt: 0.25, display: 'flex', alignItems: 'center' }}>
                    {isStageError ? (
                      <AlertCircle size={20} color={theme.palette.error.main} />
                    ) : isCompleted ? (
                      <CheckCircle2 size={20} color={theme.palette.success.main} />
                    ) : isActive ? (
                      <CircularProgress size={18} thickness={5} />
                    ) : (
                      <Circle size={20} color={theme.palette.text.disabled} />
                    )}
                  </Box>

                  <Box>
                    <Typography
                      variant="subtitle2"
                      fontWeight={isActive || isCompleted ? 600 : 500}
                      color={
                        isStageError
                          ? 'error.main'
                          : isActive || isCompleted
                          ? 'text.primary'
                          : 'text.secondary'
                      }
                    >
                      {index + 1}. {stage.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {stage.description}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};
