import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  Grid2 as Grid,
  IconButton,
  InputAdornment,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { ChatMessage, VideoProject } from '../types/project';
import {
  askProjectQuestion,
  generateDemoRagAnswer,
  getExportDownloadUrl,
} from '../services/api';
import {
  buildSummaryText,
  downloadSummaryPdf,
  downloadTextFile,
} from '../utils/exportUtils';

interface ResultsPageProps {
  project: VideoProject;
  backendConnected: boolean;
  onBack: () => void;
  onNotify: (message: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
}

const SUGGESTED_QUESTIONS = [
  'What is this video about?',
  'Summarize the main points.',
  'Explain the important concepts.',
  'What are the key takeaways?',
];

export const ResultsPage: React.FC<ResultsPageProps> = ({
  project,
  backendConnected,
  onBack,
  onNotify,
}) => {
  const theme = useTheme();
  const [tab, setTab] = useState<'overview' | 'transcript' | 'chat' | 'export'>('overview');

  // Transcript search
  const [searchQuery, setSearchQuery] = useState('');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi! I've indexed "${project.title}". Ask me anything about the transcript, key takeaways, or specific details.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [questionInput, setQuestionInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [expandedRefs, setExpandedRefs] = useState<Record<string, boolean>>({});

  // Export state
  const [copied, setCopied] = useState(false);

  const filteredSegments = useMemo(() => {
    const segments = project.segments || [];
    if (!searchQuery.trim()) return segments;
    const q = searchQuery.toLowerCase();
    return segments.filter(
      (s) =>
        s.text.toLowerCase().includes(q) ||
        (s.speaker && s.speaker.toLowerCase().includes(q)) ||
        s.timestamp.includes(q)
    );
  }, [project.segments, searchQuery]);

  const handleSendQuestion = async (rawQuestion?: string) => {
    const q = (rawQuestion ?? questionInput).trim();
    if (!q || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!rawQuestion) setQuestionInput('');
    setChatLoading(true);

    try {
      let response: { answer: string; references: string[] };
      if (backendConnected && !project.isDemo) {
        response = await askProjectQuestion(project.id, q);
      } else {
        await new Promise((r) => setTimeout(r, 450));
        response = generateDemoRagAnswer(project, q);
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        references: response.references,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to get an answer from the RAG pipeline.',
        'error'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText(project));
      setCopied(true);
      onNotify('Summary copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Could not copy to clipboard', 'error');
    }
  };

  const handleDownloadTxt = (include: 'summary' | 'transcript') => {
    if (backendConnected && !project.isDemo) {
      window.open(getExportDownloadUrl(project.id, 'txt', include), '_blank');
      return;
    }
    const content =
      include === 'transcript'
        ? `${project.title}\n\nTRANSCRIPT\n${'='.repeat(40)}\n\n${project.transcript}`
        : buildSummaryText(project);
    downloadTextFile(`${project.id}_${include}.txt`, content);
    onNotify(`Downloaded ${include}.txt`, 'success');
  };

  const handleDownloadPdf = () => {
    if (backendConnected && !project.isDemo) {
      window.open(getExportDownloadUrl(project.id, 'pdf', 'summary'), '_blank');
      return;
    }
    downloadSummaryPdf(project);
    onNotify('Downloaded summary PDF', 'success');
  };

  return (
    <Box sx={{ maxWidth: 1080, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box>
          <Button size="small" startIcon={<ArrowLeft size={16} />} onClick={onBack}>
            Back to Library
          </Button>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
              <Typography variant="h5" fontWeight={700}>
                {project.title}
              </Typography>
              {project.isDemo && <Chip size="small" label="Demo Data" variant="outlined" />}
            </Box>
            <Typography variant="caption" color="text.secondary">
              {project.sourceType === 'youtube' ? 'YouTube' : 'Uploaded File'} •{' '}
              {project.durationMinutes} min • Processed{' '}
              {new Date(project.createdAt).toLocaleDateString()}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Tabs */}
      <Card>
        <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}`, px: 2 }}>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab value="overview" icon={<Sparkles size={16} />} iconPosition="start" label="Overview" />
            <Tab value="transcript" icon={<FileText size={16} />} iconPosition="start" label="Transcript" />
            <Tab value="chat" icon={<MessageSquare size={16} />} iconPosition="start" label="AI Chat" />
            <Tab value="export" icon={<Download size={16} />} iconPosition="start" label="Export" />
          </Tabs>
        </Box>

        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 8 }} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={600} mb={1}>
                    AI-Generated Summary
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: 'pre-line', lineHeight: 1.75, color: 'text.primary' }}
                  >
                    {project.summary}
                  </Typography>
                </Box>

                <Divider />

                <Box>
                  <Typography variant="subtitle1" fontWeight={600} mb={1.25}>
                    Key Points
                  </Typography>
                  <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {project.keyPoints.map((point, idx) => (
                      <Typography key={idx} component="li" variant="body2" sx={{ lineHeight: 1.6 }}>
                        {point}
                      </Typography>
                    ))}
                  </Box>
                </Box>

                {(project.actionItems || project.keyDecisions) && (
                  <>
                    <Divider />
                    <Grid container spacing={2.5}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="subtitle2" fontWeight={600} mb={0.75}>
                          Action Items
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                          {project.actionItems}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="subtitle2" fontWeight={600} mb={0.75}>
                          Key Decisions
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                          {project.keyDecisions}
                        </Typography>
                      </Grid>
                    </Grid>
                  </>
                )}
              </Grid>

              {/* Sidebar Info */}
              <Grid size={{ xs: 12, md: 4 }} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={600} mb={1.5}>
                    Important Topics
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {project.topics.length > 0 ? (
                      project.topics.map((topic, idx) => (
                        <Chip key={idx} size="small" label={topic} />
                      ))
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        No topics extracted
                      </Typography>
                    )}
                  </Box>
                </Box>

                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={600} mb={1.5}>
                    Processing Information
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      <strong>Speech-to-Text:</strong> {project.modelInfo.transcription}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <strong>LLM:</strong> {project.modelInfo.llm}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <strong>Embeddings:</strong> {project.modelInfo.embeddings}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <strong>Vector Store:</strong> {project.modelInfo.vectorDb}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          )}

          {/* TRANSCRIPT TAB */}
          {tab === 'transcript' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search transcript by keyword, speaker, or timestamp..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search size={17} />
                    </InputAdornment>
                  ),
                }}
              />

              {project.segments && project.segments.length > 0 ? (
                filteredSegments.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                    No transcript segments match "{searchQuery}".
                  </Typography>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {filteredSegments.map((seg, idx) => (
                      <Box
                        key={idx}
                        sx={{
                          display: 'flex',
                          gap: 2,
                          p: 1.75,
                          borderRadius: 2.5,
                          border: `1px solid ${theme.palette.divider}`,
                        }}
                      >
                        <Chip
                          size="small"
                          label={seg.timestamp}
                          color="primary"
                          variant="outlined"
                          sx={{ fontFamily: 'monospace', height: 24 }}
                        />
                        <Box>
                          {seg.speaker && (
                            <Typography variant="caption" fontWeight={600} color="text.secondary" display="block" mb={0.25}>
                              {seg.speaker}
                            </Typography>
                          )}
                          <Typography variant="body2" sx={{ lineHeight: 1.65 }}>
                            {seg.text}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )
              ) : (
                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: 2.5,
                    border: `1px solid ${theme.palette.divider}`,
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.75,
                  }}
                >
                  <Typography variant="body2">
                    {searchQuery.trim()
                      ? project.transcript
                          .split('\n')
                          .filter((line) => line.toLowerCase().includes(searchQuery.toLowerCase()))
                          .join('\n') || `No matches for "${searchQuery}".`
                      : project.transcript}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* AI CHAT TAB (Gemini-inspired) */}
          {tab === 'chat' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {project.isDemo && (
                <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                  Demo RAG responses are simulated from sample transcript segments. Connect the FastAPI backend for live ChromaDB + Gemini answers.
                </Alert>
              )}

              {/* Suggested Prompts */}
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <Chip
                    key={q}
                    label={q}
                    clickable
                    variant="outlined"
                    onClick={() => handleSendQuestion(q)}
                    sx={{ borderRadius: '9999px' }}
                  />
                ))}
              </Box>

              {/* Message Thread */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  minHeight: 320,
                  maxHeight: 480,
                  overflowY: 'auto',
                  p: 1,
                }}
              >
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const refsOpen = Boolean(expandedRefs[msg.id]);

                  return (
                    <Box
                      key={msg.id}
                      sx={{
                        display: 'flex',
                        justifyContent: isUser ? 'flex-end' : 'flex-start',
                        gap: 1.5,
                      }}
                    >
                      {!isUser && (
                        <Box
                          sx={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            bgcolor: 'primary.light',
                            color: '#1a73e8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Bot size={17} />
                        </Box>
                      )}

                      <Box
                        sx={{
                          maxWidth: '80%',
                          p: 2,
                          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                          bgcolor: isUser
                            ? 'primary.main'
                            : theme.palette.mode === 'light'
                            ? '#f1f3f4'
                            : '#252932',
                          color: isUser ? 'primary.contrastText' : 'text.primary',
                        }}
                      >
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                          {msg.content}
                        </Typography>

                        {msg.references && msg.references.length > 0 && (
                          <Box sx={{ mt: 1.25 }}>
                            <Button
                              size="small"
                              onClick={() =>
                                setExpandedRefs((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                              }
                              endIcon={refsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              sx={{ px: 1, py: 0.25, fontSize: '0.75rem' }}
                            >
                              {refsOpen ? 'Hide' : 'View'} transcript references ({msg.references.length})
                            </Button>
                            <Collapse in={refsOpen}>
                              <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                                {msg.references.map((ref, idx) => (
                                  <Box
                                    key={idx}
                                    sx={{
                                      p: 1,
                                      borderRadius: 1.5,
                                      bgcolor: theme.palette.background.paper,
                                      border: `1px solid ${theme.palette.divider}`,
                                    }}
                                  >
                                    <Typography variant="caption" color="text.secondary">
                                      {ref}
                                    </Typography>
                                  </Box>
                                ))}
                              </Box>
                            </Collapse>
                          </Box>
                        )}
                      </Box>

                      {isUser && (
                        <Box
                          sx={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            bgcolor: 'action.selected',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <User size={16} />
                        </Box>
                      )}
                    </Box>
                  );
                })}

                {chatLoading && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <CircularProgress size={18} />
                    <Typography variant="caption" color="text.secondary">
                      Searching transcript &amp; generating answer...
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Input Bar */}
              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendQuestion();
                }}
                sx={{ display: 'flex', gap: 1 }}
              >
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Ask a question about this video..."
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  disabled={chatLoading}
                  InputProps={{
                    sx: { borderRadius: '9999px', px: 1 },
                  }}
                />
                <IconButton
                  type="submit"
                  color="primary"
                  disabled={!questionInput.trim() || chatLoading}
                  aria-label="Send question"
                  sx={{
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': { bgcolor: 'primary.dark' },
                    '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
                  }}
                >
                  <Send size={18} />
                </IconButton>
              </Box>
            </Box>
          )}

          {/* EXPORT TAB */}
          {tab === 'export' && (
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Card variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                  <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
                    Download Summary (TXT)
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={2}>
                    Plain text file containing the title, summary, key points, and action items.
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<Download size={16} />}
                    onClick={() => handleDownloadTxt('summary')}
                  >
                    Download TXT
                  </Button>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Card variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                  <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
                    Download Summary (PDF)
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={2}>
                    Formatted PDF report ready to share with your team.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Download size={16} />}
                    onClick={handleDownloadPdf}
                  >
                    Download PDF
                  </Button>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Card variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                  <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
                    Copy Summary
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={2}>
                    Copy the structured summary and key takeaways to your clipboard.
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={copied ? <Check size={16} /> : <Copy size={16} />}
                    onClick={handleCopySummary}
                  >
                    {copied ? 'Copied' : 'Copy Summary'}
                  </Button>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Card variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                  <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
                    Download Full Transcript
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={2}>
                    Export the complete Whisper / Sarvam AI transcription as a TXT file.
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<FileText size={16} />}
                    onClick={() => handleDownloadTxt('transcript')}
                  >
                    Download Transcript
                  </Button>
                </Card>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};
