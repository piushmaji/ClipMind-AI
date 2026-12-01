import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { FileAudio, FolderOpen, Plus, Search, Trash2, Youtube } from 'lucide-react';
import { NavPage, VideoProject } from '../types/project';

interface LibraryPageProps {
  projects: VideoProject[];
  onOpenProject: (project: VideoProject) => void;
  onDeleteProject: (projectId: string) => void;
  onNavigate: (page: NavPage) => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({
  projects,
  onOpenProject,
  onDeleteProject,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<VideoProject | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.source.toLowerCase().includes(q) ||
        p.topics.some((t) => t.toLowerCase().includes(q))
    );
  }, [projects, search]);

  return (
    <Box sx={{ maxWidth: 1120, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            My Library
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'} indexed in your workspace
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Plus size={18} />}
          onClick={() => onNavigate('new-project')}
        >
          New Project
        </Button>
      </Box>

      {/* Search Bar (Google Drive style) */}
      <TextField
        fullWidth
        size="small"
        placeholder="Search in Library by title, source, or topic..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search size={18} />
            </InputAdornment>
          ),
          sx: { borderRadius: '9999px', bgcolor: 'background.paper' },
        }}
      />

      {filtered.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5, color: 'text.secondary' }}>
            <FolderOpen size={36} />
          </Box>
          <Typography variant="subtitle1" fontWeight={600} mb={0.5}>
            {search ? 'No matching projects found' : 'Your library is empty'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2.5}>
            {search
              ? `Try a different keyword instead of "${search}".`
              : 'Upload a video/audio file or paste a YouTube URL to get started.'}
          </Typography>
          {!search && (
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => onNavigate('new-project')}>
              Analyze First Video
            </Button>
          )}
        </Card>
      ) : (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Processed Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Duration</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((project) => (
                  <TableRow
                    key={project.id}
                    hover
                    sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
                    onClick={() => onOpenProject(project)}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: '10px',
                            bgcolor: 'primary.light',
                            color: '#1a73e8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {project.sourceType === 'youtube' ? (
                            <Youtube size={18} />
                          ) : (
                            <FileAudio size={18} />
                          )}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle2" fontWeight={600} noWrap sx={{ maxWidth: 360 }}>
                            {project.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ maxWidth: 360 }}>
                            {project.source}
                          </Typography>
                        </Box>
                        {project.isDemo && <Chip size="small" label="Demo" variant="outlined" />}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={project.sourceType === 'youtube' ? 'YouTube' : 'Local File'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(project.createdAt).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {project.durationMinutes} min
                      </Typography>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Open project">
                        <Button size="small" onClick={() => onOpenProject(project)}>
                          Open
                        </Button>
                      </Tooltip>
                      <Tooltip title="Delete project">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(project)}
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete project?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove <strong>{deleteTarget?.title}</strong> from your library?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (deleteTarget) onDeleteProject(deleteTarget.id);
              setDeleteTarget(null);
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
