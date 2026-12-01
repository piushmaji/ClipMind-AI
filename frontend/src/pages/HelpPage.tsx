import React from 'react';
import { Box, Card, CardContent, Divider, Typography } from '@mui/material';
import { HelpCircle, Terminal, Youtube, MessageSquare } from 'lucide-react';

export const HelpPage: React.FC = () => {
  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Help &amp; Support
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Quick guide to using ClipMind AI and connecting your Python backend.
        </Typography>
      </Box>

      <Card>
        <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Youtube size={20} color="#1a73e8" />
            <Box>
              <Typography variant="subtitle2" fontWeight={600}>
                1. Add a YouTube URL or Local File
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Click <strong>New Project</strong> in the sidebar. Paste any YouTube link or drag and drop
                MP3, WAV, MP4, MOV, or WEBM files.
              </Typography>
            </Box>
          </Box>

          <Divider />

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <HelpCircle size={20} color="#1a73e8" />
            <Box>
              <Typography variant="subtitle2" fontWeight={600}>
                2. Automatic Transcription &amp; Indexing
              </Typography>
              <Typography variant="body2" color="text.secondary">
                ClipMind AI converts audio to 16 kHz mono WAV, transcribes with Whisper (or Sarvam AI for
                Hinglish), generates a summary and action items, and stores embeddings in ChromaDB.
              </Typography>
            </Box>
          </Box>

          <Divider />

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <MessageSquare size={20} color="#1a73e8" />
            <Box>
              <Typography variant="subtitle2" fontWeight={600}>
                3. Ask Questions with RAG Chat
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Open any project in your Library and switch to the <strong>AI Chat</strong> tab to ask
                questions grounded in the video transcript, with source references.
              </Typography>
            </Box>
          </Box>

          <Divider />

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Terminal size={20} color="#1a73e8" />
            <Box>
              <Typography variant="subtitle2" fontWeight={600}>
                Running the FastAPI Backend Locally
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                From the project root, activate your Python virtual environment and run:
              </Typography>
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  fontSize: '0.8rem',
                  overflowX: 'auto',
                }}
              >
                uvicorn api:app --reload --port 8000
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};
