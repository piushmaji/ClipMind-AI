import React from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { FileAudio, Youtube } from 'lucide-react';
import { extractYouTubeId } from '../utils/youtube';

interface VideoPlayerProps {
  source: string;
  sourceType: 'youtube' | 'upload';
  title?: string;
  localObjectUrl?: string | null;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  source,
  sourceType,
  title,
  localObjectUrl,
}) => {
  const theme = useTheme();
  const youtubeId = sourceType === 'youtube' ? extractYouTubeId(source) : null;

  if (youtubeId) {
    return (
      <Box
        sx={{
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: '18px',
          overflow: 'hidden',
          bgcolor: '#0f172a',
          boxShadow:
            theme.palette.mode === 'light'
              ? '0 10px 30px rgba(15, 23, 42, 0.12)'
              : '0 10px 30px rgba(0, 0, 0, 0.45)',
        }}
      >
        <iframe
          width="100%"
          height="100%"
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
          title={title || 'YouTube Video Player'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ border: 0, display: 'block' }}
        />
      </Box>
    );
  }

  if (localObjectUrl) {
    const isAudio = /\.(mp3|wav|m4a)$/i.test(source);
    return (
      <Box
        sx={{
          width: '100%',
          borderRadius: '18px',
          overflow: 'hidden',
          bgcolor: theme.palette.mode === 'light' ? '#0f172a' : '#181b22',
          p: isAudio ? 2.5 : 0,
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
        }}
      >
        {isAudio ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, color: '#fff' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <FileAudio size={20} color="#60a5fa" />
              <Typography variant="body2" fontWeight={600} noWrap>
                {title || source}
              </Typography>
            </Box>
            <audio controls src={localObjectUrl} style={{ width: '100%' }} />
          </Box>
        ) : (
          <video
            controls
            src={localObjectUrl}
            style={{ width: '100%', aspectRatio: '16 / 9', display: 'block', background: '#000' }}
          />
        )}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        aspectRatio: '16 / 9',
        borderRadius: '18px',
        bgcolor: theme.palette.mode === 'light' ? '#eef2ff' : '#1e222d',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        p: 3,
        textAlign: 'center',
      }}
    >
      {sourceType === 'youtube' ? (
        <Youtube size={34} color="#ef4444" />
      ) : (
        <FileAudio size={34} color="#6366f1" />
      )}
      <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: '90%' }}>
        {title || source}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {sourceType === 'upload'
          ? 'Uploaded media file processed on backend'
          : 'YouTube video ready'}
      </Typography>
    </Box>
  );
};
