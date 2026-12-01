import React from 'react';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Grid2 as Grid,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  Clock,
  FileAudio,
  Film,
  FolderOpen,
  Plus,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { NavPage, VideoProject } from '../types/project';

interface DashboardPageProps {
  projects: VideoProject[];
  backendConnected: boolean;
  onNavigate: (page: NavPage) => void;
  onOpenProject: (project: VideoProject) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  projects,
  backendConnected,
  onNavigate,
  onOpenProject,
}) => {
  const totalMinutes = projects.reduce((acc, p) => acc + (p.durationMinutes || 0), 0);

  return (
    <Box sx={{ maxWidth: 1120, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* Welcome Header */}
      <Card
        sx={{
          p: { xs: 2.5, md: 3.5 },
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 3,
        }}
      >
        <Box sx={{ maxWidth: 640 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Sparkles size={18} color="#1a73e8" />
            <Typography variant="caption" color="primary" fontWeight={600} letterSpacing="0.04em">
              CLIPMIND AI WORKSPACE
            </Typography>
          </Box>
          <Typography variant="h4" sx={{ fontSize: { xs: '1.5rem', md: '1.85rem' }, mb: 1 }}>
            Turn any video or audio into searchable knowledge
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            Paste a YouTube link or upload a local recording. ClipMind AI transcribes with Whisper,
            summarizes key insights, and lets you ask questions grounded in your transcript.
          </Typography>
          {!backendConnected && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Currently in Demo Mode. Start the FastAPI server to run live Whisper &amp; ChromaDB pipelines.
            </Typography>
          )}
        </Box>

        <Button
          variant="contained"
          size="large"
          startIcon={<Plus size={18} />}
          onClick={() => onNavigate('new-project')}
          sx={{ whiteSpace: 'nowrap', px: 3, py: 1.3 }}
        >
          New Video Analysis
        </Button>
      </Card>

      {/* Clean Metrics Row */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '12px',
                  bgcolor: 'primary.light',
                  color: '#1a73e8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Film size={22} />
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Videos Processed
                </Typography>
                <Typography variant="h5" fontWeight={700}>
                  {projects.length}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '12px',
                  bgcolor: 'primary.light',
                  color: '#1a73e8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Clock size={22} />
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Transcription Minutes
                </Typography>
                <Typography variant="h5" fontWeight={700}>
                  {totalMinutes} min
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardActionArea onClick={() => onNavigate('library')} sx={{ height: '100%' }}>
              <CardContent
                sx={{
                  p: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      bgcolor: 'primary.light',
                      color: '#1a73e8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <FolderOpen size={22} />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Knowledge Library
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={600}>
                      Browse all projects
                    </Typography>
                  </Box>
                </Box>
                <ArrowRight size={18} />
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Projects */}
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" fontWeight={600}>
            Recent Projects
          </Typography>
          <Button size="small" onClick={() => onNavigate('library')} endIcon={<ArrowRight size={15} />}>
            View all
          </Button>
        </Box>

        {projects.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
              No processed videos yet
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Start by analyzing a YouTube video or uploading an audio/video file.
            </Typography>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => onNavigate('new-project')}>
              New Video Analysis
            </Button>
          </Card>
        ) : (
          <Grid container spacing={2.5}>
            {projects.slice(0, 4).map((project) => (
              <Grid key={project.id} size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: '100%' }}>
                  <CardActionArea
                    onClick={() => onOpenProject(project)}
                    sx={{ height: '100%', display: 'flex', alignItems: 'stretch' }}
                  >
                    <CardContent sx={{ p: 2.5, width: '100%' }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          mb: 1.5,
                        }}
                      >
                        <Chip
                          size="small"
                          icon={
                            project.sourceType === 'youtube' ? (
                              <Youtube size={14} />
                            ) : (
                              <FileAudio size={14} />
                            )
                          }
                          label={project.sourceType === 'youtube' ? 'YouTube' : 'Uploaded File'}
                          variant="outlined"
                        />
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {project.isDemo && (
                            <Chip size="small" label="Demo" variant="outlined" />
                          )}
                          <Typography variant="caption" color="text.secondary">
                            {new Date(project.createdAt).toLocaleDateString()}
                          </Typography>
                        </Box>
                      </Box>

                      <Typography variant="subtitle1" fontWeight={600} noWrap sx={{ mb: 0.75 }}>
                        {project.title}
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          mb: 1.5,
                        }}
                      >
                        {project.summary.replace(/•/g, '').trim()}
                      </Typography>

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Chip size="small" label={`${project.durationMinutes} min`} />
                        <Chip
                          size="small"
                          label={project.language === 'hinglish' ? 'Hinglish' : 'English'}
                        />
                      </Box>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </Box>
  );
};
