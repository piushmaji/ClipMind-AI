import React from 'react';
import {
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  AudioLines,
  Clapperboard,
  Gauge,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Video,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { UsageInfo, VideoProject } from '../types/project';

interface SimpleSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  projects: VideoProject[];
  activeProjectId?: string | null;
  backendConnected: boolean;
  usage: UsageInfo | null;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
  onNewVideo: () => void;
  onOpenProject: (project: VideoProject) => void;
  onDeleteProject: (id: string) => void;
  onOpenSettings: () => void;
  onOpenUsage: () => void;
}

export const SIDEBAR_WIDTH = 264;
export const SIDEBAR_COLLAPSED_WIDTH = 74;

export const SimpleSidebar: React.FC<SimpleSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  projects,
  activeProjectId,
  backendConnected,
  usage,
  themeMode,
  onToggleTheme,
  onNewVideo,
  onOpenProject,
  onDeleteProject,
  onOpenSettings,
  onOpenUsage,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const effectiveCollapsed = isMobile ? false : collapsed;

  const content = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: isLight ? '#ffffff' : '#181b22',
        borderRight: `1px solid ${isLight ? '#e5e7eb' : '#2a2f3a'}`,
        px: effectiveCollapsed ? 1.25 : 2.25,
        py: 2.25,
        transition: 'padding 0.2s ease',
      }}
    >
      {/* Brand */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: effectiveCollapsed ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: effectiveCollapsed ? 'center' : 'space-between',
          gap: effectiveCollapsed ? 1.25 : 0,
          mb: 2.5,
        }}
      >
        <Box
          onClick={() => {
            onNewVideo();
            if (isMobile) onCloseMobile();
          }}
          sx={{ display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer' }}
        >
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: '10px',
              bgcolor: isLight ? '#eef2ff' : 'rgba(99, 102, 241, 0.2)',
              color: isLight ? '#4f46e5' : '#a5b4fc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Clapperboard size={18} />
          </Box>
          {!effectiveCollapsed && (
            <Typography variant="subtitle1" fontWeight={700} letterSpacing="-0.02em">
              ClipMind AI
            </Typography>
          )}
        </Box>

        {!isMobile && (
          <Tooltip title={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <IconButton size="small" onClick={onToggleCollapse} aria-label="Toggle sidebar">
              {effectiveCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Subtle Solid Create New Button */}
      <Box sx={{ mb: 3 }}>
        {effectiveCollapsed ? (
          <Tooltip title="New Video" placement="right">
            <IconButton
              onClick={onNewVideo}
              sx={{
                width: 44,
                height: 44,
                mx: 'auto',
                display: 'flex',
                bgcolor: isLight ? '#eef2ff' : 'rgba(99, 102, 241, 0.22)',
                color: isLight ? '#4f46e5' : '#a5b4fc',
                '&:hover': {
                  bgcolor: isLight ? '#e0e7ff' : 'rgba(99, 102, 241, 0.3)',
                },
              }}
            >
              <Plus size={20} />
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            fullWidth
            startIcon={<Plus size={17} />}
            onClick={() => {
              onNewVideo();
              if (isMobile) onCloseMobile();
            }}
            sx={{
              py: 1.15,
              borderRadius: '12px',
              bgcolor: isLight ? '#1a73e8' : '#3b82f6',
              color: '#ffffff',
              fontWeight: 600,
              boxShadow: 'none',
              '&:hover': {
                bgcolor: isLight ? '#1557b0' : '#2563eb',
                boxShadow: 'none',
              },
            }}
          >
            New Video
          </Button>
        )}
      </Box>

      {/* Recent Summaries */}
      {!effectiveCollapsed ? (
        <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ px: 1, fontWeight: 600, fontSize: '0.7rem', letterSpacing: '0.06em' }}
          >
            RECENT VIDEOS
          </Typography>

          <List dense sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.4 }}>
            {projects.length === 0 ? (
              <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 1 }}>
                No videos yet. Paste a link to start.
              </Typography>
            ) : (
              projects.map((p) => {
                const selected = p.id === activeProjectId;
                return (
                  <ListItemButton
                    key={p.id}
                    selected={selected}
                    onClick={() => {
                      onOpenProject(p);
                      if (isMobile) onCloseMobile();
                    }}
                    sx={{
                      borderRadius: '10px',
                      px: 1.25,
                      py: 0.85,
                      '&.Mui-selected': {
                        bgcolor: isLight ? '#eff6ff' : 'rgba(59, 130, 246, 0.14)',
                        color: isLight ? '#1d4ed8' : '#93c5fd',
                      },
                      '& .delete-btn': { opacity: 0 },
                      '&:hover .delete-btn': { opacity: 1 },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>
                      {p.sourceType === 'youtube' ? (
                        <Video size={16} color={selected ? '#2563eb' : '#64748b'} />
                      ) : (
                        <AudioLines size={16} color={selected ? '#2563eb' : '#64748b'} />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={p.title}
                      primaryTypographyProps={{
                        noWrap: true,
                        fontSize: '0.83rem',
                        fontWeight: selected ? 600 : 500,
                      }}
                    />
                    <IconButton
                      className="delete-btn"
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(p.id);
                      }}
                      aria-label="Delete project"
                      sx={{ p: 0.4, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </ListItemButton>
                );
              })
            )}
          </List>
        </Box>
      ) : (
        <Box sx={{ flex: 1 }} />
      )}

      {/* Usage & Admin Pill */}
      {usage && (
        <Box sx={{ mb: 1.25 }}>
          {effectiveCollapsed ? (
            <Tooltip
              title={
                usage.is_admin
                  ? 'Admin Mode – Unlimited'
                  : `Videos: ${usage.used.videos}/${usage.limits.videos_per_day} • Chat: ${usage.used.chat_questions}/${usage.limits.chat_per_day}`
              }
              placement="right"
            >
              <IconButton
                size="small"
                onClick={onOpenUsage}
                sx={{
                  width: 40,
                  height: 40,
                  mx: 'auto',
                  display: 'flex',
                  bgcolor: usage.is_admin
                    ? isLight
                      ? '#ecfdf5'
                      : 'rgba(16,185,129,0.16)'
                    : isLight
                    ? '#f1f5f9'
                    : 'rgba(255,255,255,0.06)',
                  color: usage.is_admin ? '#059669' : 'text.primary',
                }}
              >
                {usage.is_admin ? <ShieldCheck size={17} /> : <Gauge size={17} />}
              </IconButton>
            </Tooltip>
          ) : (
            <Box
              onClick={onOpenUsage}
              sx={{
                p: 1.25,
                borderRadius: '12px',
                cursor: 'pointer',
                bgcolor: usage.is_admin
                  ? isLight
                    ? '#ecfdf5'
                    : 'rgba(16,185,129,0.14)'
                  : isLight
                  ? '#f8fafc'
                  : 'rgba(255,255,255,0.05)',
                border: `1px solid ${
                  usage.is_admin
                    ? 'rgba(16,185,129,0.3)'
                    : isLight
                    ? '#e2e8f0'
                    : '#2a2f3a'
                }`,
                transition: 'border-color 0.15s ease',
                '&:hover': { borderColor: theme.palette.primary.main },
              }}
            >
              {usage.is_admin ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <ShieldCheck size={15} color="#059669" />
                  <Typography variant="caption" fontWeight={700} color="#059669">
                    Admin Mode – Unlimited
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="caption" fontWeight={700}>
                      Daily Usage
                    </Typography>
                    <Gauge size={13} color={theme.palette.text.secondary} />
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    Videos: {usage.used.videos}/{usage.limits.videos_per_day} • Chat: {usage.used.chat_questions}/{usage.limits.chat_per_day}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>
      )}

      {/* Bottom Controls */}
      <Box
        sx={{
          pt: 1.5,
          borderTop: `1px solid ${isLight ? '#f1f5f9' : '#262b36'}`,
          display: 'flex',
          flexDirection: effectiveCollapsed ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        {!effectiveCollapsed && (
          <Chip
            size="small"
            icon={backendConnected ? <Wifi size={13} /> : <WifiOff size={13} />}
            label={backendConnected ? 'Connected' : 'Offline'}
            sx={{
              fontSize: '0.72rem',
              fontWeight: 600,
              bgcolor: backendConnected
                ? isLight
                  ? '#ecfdf5'
                  : 'rgba(16, 185, 129, 0.16)'
                : isLight
                ? '#f1f5f9'
                : 'rgba(255,255,255,0.08)',
              color: backendConnected
                ? isLight
                  ? '#047857'
                  : '#6ee7b7'
                : 'text.secondary',
            }}
          />
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title={themeMode === 'light' ? 'Dark mode' : 'Light mode'}>
            <IconButton size="small" onClick={onToggleTheme} aria-label="Toggle theme">
              {themeMode === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Settings">
            <IconButton size="small" onClick={onOpenSettings} aria-label="Settings">
              <Settings size={17} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onCloseMobile}
        ModalProps={{ keepMounted: true }}
        sx={{ '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, border: 'none' } }}
      >
        {content}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: effectiveCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
        flexShrink: 0,
        transition: 'width 0.2s ease',
        '& .MuiDrawer-paper': {
          width: effectiveCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
          border: 'none',
          transition: 'width 0.2s ease',
        },
      }}
    >
      {content}
    </Drawer>
  );
};
