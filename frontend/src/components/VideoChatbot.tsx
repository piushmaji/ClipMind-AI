import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  CircularProgress,
  IconButton,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Bot,
  MessageSquare,
  Send,
  User,
} from 'lucide-react';
import { ChatMessage, UsageInfo, VideoProject } from '../types/project';
import { askProjectQuestion } from '../services/api';

interface VideoChatbotProps {
  project: VideoProject | null;
  isProcessing: boolean;
  usage: UsageInfo | null;
  onUsageRefresh: () => Promise<void>;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
}

const SUGGESTED_PROMPTS = [
  { emoji: '📌', text: 'Summarize this video', bg: '#eff6ff', color: '#1d4ed8' },
  { emoji: '🔍', text: 'Explain in simple terms', bg: '#f5f3ff', color: '#6d28d9' },
  { emoji: '🧠', text: 'Quiz me on this video', bg: '#ecfdf5', color: '#047857' },
  { emoji: '📝', text: 'Generate key takeaways', bg: '#fff7ed', color: '#c2410c' },
];

export const VideoChatbot: React.FC<VideoChatbotProps> = ({
  project,
  isProcessing,
  usage,
  onUsageRefresh,
  onNotify,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([]);
  }, [project?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || !project || loading || isProcessing) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const res = await askProjectQuestion(project.id, q);
      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        references: res.references,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
      await onUsageRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to get answer from RAG chatbot',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: { xs: 420, md: 0 },
        maxHeight: { xs: 500, md: '100%' },
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '20px',
        bgcolor: 'background.paper',
        boxShadow: isLight
          ? '0 4px 24px rgba(15, 23, 42, 0.06)'
          : '0 4px 24px rgba(0, 0, 0, 0.35)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: 2.5,
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          bgcolor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
        }}
      >
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: '10px',
            bgcolor: isLight ? '#eef2ff' : 'rgba(99, 102, 241, 0.2)',
            color: isLight ? '#4f46e5' : '#a5b4fc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MessageSquare size={15} />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ fontSize: '0.95rem' }}>
            Video AI Assistant
          </Typography>
          {usage && (
            <Typography variant="caption" color={usage.is_admin ? 'success.main' : 'text.secondary'} fontWeight={600}>
              {usage.is_admin
                ? 'Unlimited'
                : `${usage.remaining.chat_questions}/${usage.limits.chat_per_day} left`}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Chat Area */}
      <Box
        ref={scrollRef}
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          p: 2.25,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.75,
        }}
      >
        {messages.length === 0 ? (
          <Box
            sx={{
              my: 'auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 1.25,
              py: 2,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                bgcolor: isLight ? '#eef2ff' : 'rgba(99, 102, 241, 0.18)',
                color: '#6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={22} />
            </Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Chat with the Video AI
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 280, lineHeight: 1.5 }}>
              {isProcessing
                ? 'Chatbot will unlock as soon as transcription & indexing finish...'
                : 'Ask anything about this video! Get insights, clarify concepts, or break it down.'}
            </Typography>

            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 1,
                mt: 1,
                width: '100%',
              }}
            >
              {SUGGESTED_PROMPTS.map((item) => (
                <Box
                  key={item.text}
                  onClick={() => handleSend(item.text)}
                  sx={{
                    px: 1.5,
                    py: 0.9,
                    borderRadius: '9999px',
                    bgcolor: isLight ? item.bg : 'rgba(255,255,255,0.06)',
                    color: isLight ? item.color : 'text.primary',
                    cursor: isProcessing || !project ? 'not-allowed' : 'pointer',
                    opacity: isProcessing || !project ? 0.5 : 1,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.75,
                    whiteSpace: 'nowrap',
                    transition: 'transform 0.15s ease',
                    '&:hover': {
                      transform: isProcessing || !project ? 'none' : 'translateY(-1px)',
                    },
                  }}
                >
                  <span>{item.emoji}</span>
                  <span>{item.text}</span>
                </Box>
              ))}
            </Box>
          </Box>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';

            return (
              <Box
                key={msg.id}
                sx={{
                  display: 'flex',
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                  gap: 1,
                }}
              >
                {!isUser && (
                  <Box
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      bgcolor: isLight ? '#eef2ff' : 'rgba(99,102,241,0.2)',
                      color: '#6366f1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      mt: 0.25,
                    }}
                  >
                    <Bot size={15} />
                  </Box>
                )}

                <Box
                  sx={{
                    maxWidth: '82%',
                    px: 1.75,
                    py: 1.25,
                    borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    bgcolor: isUser
                      ? '#4f46e5'
                      : isLight
                      ? '#f1f5f9'
                      : 'rgba(255,255,255,0.07)',
                    color: isUser ? '#fff' : 'text.primary',
                  }}
                >
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.55, fontSize: '0.84rem' }}>
                    {msg.content.replace(/\*\*/g, '').replace(/^\*\s+/gm, '• ')}
                  </Typography>
                </Box>

                {isUser && (
                  <Box
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      bgcolor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      mt: 0.25,
                    }}
                  >
                    <User size={14} />
                  </Box>
                )}
              </Box>
            );
          })
        )}

        {loading && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={16} />
            <Typography variant="caption" color="text.secondary">
              Thinking with RAG...
            </Typography>
          </Box>
        )}
      </Box>

      {/* Input */}
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        sx={{
          p: 1.5,
          display: 'flex',
          gap: 1,
          bgcolor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder={
            isProcessing ? 'Waiting for transcript...' : 'Ask anything about this video...'
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isProcessing || !project || loading}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '9999px',
              bgcolor: 'background.paper',
              '& fieldset': { border: 'none' },
            },
          }}
        />
        <IconButton
          type="submit"
          disabled={!input.trim() || isProcessing || !project || loading}
          aria-label="Send message"
          sx={{
            bgcolor: '#4f46e5',
            color: '#fff',
            width: 38,
            height: 38,
            '&:hover': { bgcolor: '#4338ca' },
            '&.Mui-disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled' },
          }}
        >
          <Send size={16} />
        </IconButton>
      </Box>
    </Box>
  );
};
