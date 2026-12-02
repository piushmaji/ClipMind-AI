import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  InputAdornment,
  LinearProgress,
  Menu,
  MenuItem,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  FileText,
  ListChecks,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import { ProcessingJob, ProcessingStage, UsageInfo, VideoProject } from '../types/project';
import { VideoPlayer } from '../components/VideoPlayer';
import { VideoChatbot } from '../components/VideoChatbot';
import { downloadProjectExport } from '../services/api';
import { buildSummaryText, downloadSummaryPdf, downloadTextFile } from '../utils/exportUtils';

interface WorkspacePageProps {
  project: VideoProject | null;
  pendingSource: string;
  pendingSourceType: 'youtube' | 'upload';
  localObjectUrl: string | null;
  activeJob: ProcessingJob | null;
  backendConnected: boolean;
  usage: UsageInfo | null;
  onUsageRefresh: () => Promise<void>;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
}

const STAGES: { key: ProcessingStage; label: string; color: string }[] = [
  { key: 'extracting_audio', label: 'Extracting Audio', color: '#3b82f6' },
  { key: 'converting_audio', label: 'Converting Audio', color: '#8b5cf6' },
  { key: 'transcribing', label: 'Transcribing with Whisper', color: '#ec4899' },
  { key: 'summarizing', label: 'Generating Summary', color: '#f97316' },
  { key: 'creating_embeddings', label: 'Creating Embeddings', color: '#06b6d4' },
  { key: 'saving_vector_db', label: 'Saving to ChromaDB', color: '#10b981' },
];

function renderFormattedInline(text: string): React.ReactNode {
  // Convert **bold** segments cleanly and strip any stray asterisks
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Box key={i} component="strong" sx={{ fontWeight: 600 }}>
          {part.slice(2, -2).replace(/\*/g, '')}
        </Box>
      );
    }
    const cleaned = part.replace(/\*/g, '');
    return <React.Fragment key={i}>{cleaned}</React.Fragment>;
  });
}

function FormattedSummary({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.35 }}>
      {lines.map((line, idx) => {
        const isBullet = /^[-*•]+\s+/.test(line);
        const numberedMatch = line.match(/^(\d+)[.)]\s+(.*)$/);

        if (isBullet) {
          const clean = line.replace(/^[-*•]+\s+/, '');
          return (
            <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, pl: 0.5 }}>
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  mt: 1,
                  flexShrink: 0,
                }}
              />
              <Typography variant="body2" sx={{ lineHeight: 1.75, fontSize: '0.94rem' }}>
                {renderFormattedInline(clean)}
              </Typography>
            </Box>
          );
        }

        if (numberedMatch) {
          return (
            <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, pl: 0.25 }}>
              <Typography
                variant="body2"
                fontWeight={600}
                color="primary"
                sx={{ minWidth: 20, lineHeight: 1.75, fontSize: '0.92rem' }}
              >
                {numberedMatch[1]}.
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.75, fontSize: '0.94rem' }}>
                {renderFormattedInline(numberedMatch[2])}
              </Typography>
            </Box>
          );
        }

        return (
          <Typography key={idx} variant="body2" sx={{ lineHeight: 1.75, fontSize: '0.94rem' }}>
            {renderFormattedInline(line)}
          </Typography>
        );
      })}
    </Box>
  );
}

export const WorkspacePage: React.FC<WorkspacePageProps> = ({
  project,
  pendingSource,
  pendingSourceType,
  localObjectUrl,
  activeJob,
  backendConnected,
  usage,
  onUsageRefresh,
  onNotify,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const [summaryTab, setSummaryTab] = useState<'concise' | 'insights' | 'transcript'>('concise');
  const [searchQuery, setSearchQuery] = useState('');
  const [shareAnchor, setShareAnchor] = useState<null | HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  const isProcessing = Boolean(activeJob && activeJob.status === 'processing');
  const isFailed = Boolean(activeJob && activeJob.status === 'failed');

  const displaySource = project?.source || pendingSource;
  const displaySourceType = project?.sourceType || pendingSourceType;
  const displayTitle = project?.title || (isProcessing ? 'Analyzing Video...' : 'Video Workspace');

  const filteredTranscript = useMemo(() => {
    if (!project) return '';
    if (!searchQuery.trim()) return project.transcript;
    const q = searchQuery.toLowerCase();
    return (
      project.transcript
        .split('\n')
        .filter((line) => line.toLowerCase().includes(q))
        .join('\n') || `No matches found for "${searchQuery}".`
    );
  }, [project, searchQuery]);

  const handleCopy = async () => {
    if (!project) return;
    await navigator.clipboard.writeText(buildSummaryText(project));
    setCopied(true);
    onNotify('Summary copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 1800);
    setShareAnchor(null);
  };

  const handleExport = async (format: 'txt' | 'pdf', include: 'summary' | 'transcript') => {
    if (!project) return;
    setShareAnchor(null);
    if (backendConnected && !project.isDemo) {
      try {
        await downloadProjectExport(project.id, format, include);
        onNotify(`Downloaded ${include}.${format}`, 'success');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Export failed', 'error');
      }
      return;
    }
    if (format === 'pdf') {
      downloadSummaryPdf(project);
    } else {
      const content =
        include === 'transcript'
          ? `${project.title}\n\n${project.transcript}`
          : buildSummaryText(project);
      downloadTextFile(`${project.id}_${include}.txt`, content);
    }
    onNotify(`Downloaded ${include}.${format}`, 'success');
  };

  const currentStageIndex = STAGES.findIndex((s) => s.key === activeJob?.stage);

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          md: 'minmax(0, 1.35fr) minmax(350px, 0.95fr)',
        },
        gap: 3,
        alignItems: 'start',
        maxWidth: 1380,
        mx: 'auto',
      }}
    >
      {/* LEFT COLUMN: Video Summary / Insights / Transcript */}
      <Box
        sx={{
          minWidth: 0,
          borderRadius: '22px',
          bgcolor: 'background.paper',
          boxShadow: isLight
            ? '0 4px 24px rgba(15, 23, 42, 0.06)'
            : '0 4px 24px rgba(0, 0, 0, 0.35)',
          p: { xs: 2.5, md: 3.5 },
          height: { md: 'calc(100vh - 56px)' },
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <Box
          sx={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            mb: 2.5,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" fontWeight={700} sx={{ lineHeight: 1.3 }}>
              {displayTitle}
            </Typography>
            {project && (
              <Typography variant="caption" color="text.secondary">
                {project.durationMinutes} min • {project.language === 'hinglish' ? 'Hinglish' : 'English'}
              </Typography>
            )}
          </Box>

          {project && (
            <>
              <Button
                size="small"
                startIcon={copied ? <Check size={15} /> : <Share2 size={15} />}
                onClick={(e) => setShareAnchor(e.currentTarget)}
                sx={{
                  borderRadius: '9999px',
                  bgcolor: isLight ? '#f1f5f9' : 'rgba(255,255,255,0.08)',
                  color: 'text.primary',
                  px: 2,
                  flexShrink: 0,
                }}
              >
                Export
              </Button>
              <Menu
                anchorEl={shareAnchor}
                open={Boolean(shareAnchor)}
                onClose={() => setShareAnchor(null)}
              >
                <MenuItem onClick={handleCopy}>
                  <Copy size={15} style={{ marginRight: 8 }} /> Copy Summary
                </MenuItem>
                <MenuItem onClick={() => handleExport('txt', 'summary')}>
                  <Download size={15} style={{ marginRight: 8 }} /> Download Summary (.TXT)
                </MenuItem>
                <MenuItem onClick={() => handleExport('pdf', 'summary')}>
                  <Download size={15} style={{ marginRight: 8 }} /> Download Summary (.PDF)
                </MenuItem>
                <MenuItem onClick={() => handleExport('txt', 'transcript')}>
                  <FileText size={15} style={{ marginRight: 8 }} /> Download Transcript (.TXT)
                </MenuItem>
              </Menu>
            </>
          )}
        </Box>

        {/* Processing View inside Workspace */}
        {isProcessing || isFailed ? (
          <Box sx={{ py: 2 }}>
            {isFailed && (
              <Alert severity="error" sx={{ mb: 2.5, borderRadius: '14px' }}>
                {activeJob?.error || 'Processing failed. Please check your API keys or video URL.'}
              </Alert>
            )}

            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" fontWeight={600}>
                  {isFailed ? 'Pipeline stopped' : 'Processing your video with AI...'}
                </Typography>
                <Typography variant="body2" fontWeight={700} color="primary">
                  {activeJob?.progress ?? 0}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={activeJob?.progress ?? 5}
                color={isFailed ? 'error' : 'primary'}
                sx={{ height: 8, borderRadius: 4 }}
              />
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              {STAGES.map((s, idx) => {
                const done = currentStageIndex > idx && !isFailed;
                const active = currentStageIndex === idx && !isFailed;
                return (
                  <Box
                    key={s.key}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      p: 1.5,
                      borderRadius: '14px',
                      bgcolor: active
                        ? isLight
                          ? '#eff6ff'
                          : 'rgba(59, 130, 246, 0.12)'
                        : isLight
                        ? '#f8fafc'
                        : 'rgba(255,255,255,0.03)',
                    }}
                  >
                    {done ? (
                      <CheckCircle2 size={19} color="#10b981" />
                    ) : active ? (
                      <CircularProgress size={17} thickness={5} />
                    ) : (
                      <Circle size={19} color={theme.palette.text.disabled} />
                    )}
                    <Typography
                      variant="body2"
                      fontWeight={active || done ? 600 : 500}
                      sx={{ color: active ? s.color : 'text.primary' }}
                    >
                      {s.label}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        ) : project ? (
          <>
            {/* Colorful Summary Style Switcher */}
            <Box sx={{ flexShrink: 0, display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2.5 }}>
              <Chip
                icon={<Sparkles size={15} color={summaryTab === 'concise' ? '#fff' : '#3b82f6'} />}
                label="Summary"
                onClick={() => setSummaryTab('concise')}
                sx={{
                  bgcolor: summaryTab === 'concise' ? '#3b82f6' : isLight ? '#eff6ff' : 'rgba(59,130,246,0.14)',
                  color: summaryTab === 'concise' ? '#fff' : isLight ? '#1d4ed8' : '#93c5fd',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              />
              <Chip
                icon={<ListChecks size={15} color={summaryTab === 'insights' ? '#fff' : '#8b5cf6'} />}
                label="Action Items & Decisions"
                onClick={() => setSummaryTab('insights')}
                sx={{
                  bgcolor: summaryTab === 'insights' ? '#8b5cf6' : isLight ? '#f5f3ff' : 'rgba(139,92,246,0.14)',
                  color: summaryTab === 'insights' ? '#fff' : isLight ? '#6d28d9' : '#c4b5fd',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              />
              <Chip
                icon={<FileText size={15} color={summaryTab === 'transcript' ? '#fff' : '#10b981'} />}
                label="Full Transcript"
                onClick={() => setSummaryTab('transcript')}
                sx={{
                  bgcolor: summaryTab === 'transcript' ? '#10b981' : isLight ? '#ecfdf5' : 'rgba(16,185,129,0.14)',
                  color: summaryTab === 'transcript' ? '#fff' : isLight ? '#047857' : '#6ee7b7',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              />
            </Box>

            {/* Scrollable Tab Content */}
            <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
              {summaryTab === 'concise' && <FormattedSummary text={project.summary} />}

              {summaryTab === 'insights' && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  <Box
                    sx={{
                      p: 2.25,
                      borderRadius: '16px',
                      bgcolor: isLight ? '#f5f3ff' : 'rgba(139,92,246,0.1)',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={700} color="#7c3aed" mb={1}>
                      Action Items
                    </Typography>
                    <FormattedSummary text={project.actionItems || 'No action items found.'} />
                  </Box>

                  <Box
                    sx={{
                      p: 2.25,
                      borderRadius: '16px',
                      bgcolor: isLight ? '#ecfdf5' : 'rgba(16,185,129,0.1)',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={700} color="#059669" mb={1}>
                      Key Decisions
                    </Typography>
                    <FormattedSummary text={project.keyDecisions || 'No key decisions found.'} />
                  </Box>

                  <Box
                    sx={{
                      p: 2.25,
                      borderRadius: '16px',
                      bgcolor: isLight ? '#fff7ed' : 'rgba(249,115,22,0.1)',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={700} color="#ea580c" mb={1}>
                      Open Questions
                    </Typography>
                    <FormattedSummary text={project.openQuestions || 'No open questions found.'} />
                  </Box>
                </Box>
              )}

              {summaryTab === 'transcript' && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Search transcript..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search size={16} />
                        </InputAdornment>
                      ),
                      sx: {
                        borderRadius: '9999px',
                        bgcolor: isLight ? '#f1f5f9' : 'rgba(255,255,255,0.06)',
                        '& fieldset': { border: 'none' },
                      },
                    }}
                  />
                  <Box
                    sx={{
                      p: 2.25,
                      borderRadius: '16px',
                      bgcolor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
                    }}
                  >
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
                      {filteredTranscript}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          </>
        ) : null}
      </Box>

      {/* RIGHT COLUMN: Playable Video Player + Video AI Assistant Chatbot */}
      <Box
        sx={{
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 2.5,
          position: { md: 'sticky' },
          top: { md: 24 },
          height: { md: 'calc(100vh - 56px)' },
        }}
      >
        <Box sx={{ flexShrink: 0 }}>
          <VideoPlayer
            source={displaySource}
            sourceType={displaySourceType}
            title={displayTitle}
            localObjectUrl={localObjectUrl}
          />
        </Box>

        <VideoChatbot
          project={project}
          isProcessing={isProcessing}
          usage={usage}
          onUsageRefresh={onUsageRefresh}
          onNotify={onNotify}
        />
      </Box>
    </Box>
  );
};
