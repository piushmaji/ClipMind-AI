import React from 'react';
import {
  Box,
  Button,
  Divider,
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
  LayoutDashboard,
  FolderOpen,
  Settings,
  HelpCircle,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Youtube,
  FileAudio,
} from 'lucide-react';
import { NavPage, VideoProject } from '../types/project';

interface SidebarProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  recentProjects: VideoProject[];
  activeProjectId?: string;
  onOpenProject: (project: VideoProject) => void;
}

export const DRAWER_WIDTH = 264;
export const DRAWER_COLLAPSED_WIDTH = 76;

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  recentProjects,
  activeProjectId,
  onOpenProject,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const effectiveCollapsed = isMobile ? false : collapsed;

  const navItems: { id: NavPage; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'library', label: 'My Library', icon: <FolderOpen size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
    { id: 'help', label: 'Help & Support', icon: <HelpCircle size={20} /> },
  ];

  const handleNavClick = (page: NavPage) => {
    onNavigate(page);
    if (isMobile) onCloseMobile();
  };

  const drawerContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        borderRight: `1px solid ${theme.palette.divider}`,
        px: effectiveCollapsed ? 1.25 : 2,
        py: 2,
        transition: 'padding 0.2s ease',
      }}
    >
      {/* Brand Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: effectiveCollapsed ? 'center' : 'space-between',
          mb: 2.5,
          minHeight: 40,
        }}
      >
        {!effectiveCollapsed && (
          <Box
            onClick={() => handleNavClick('dashboard')}
            sx={{ display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer' }}
          >
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={18} />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={700} lineHeight={1.15}>
                ClipMind AI
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                Video Intelligence
              </Typography>
            </Box>
          </Box>
        )}

        {!isMobile && (
          <Tooltip title={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <IconButton size="small" onClick={onToggleCollapse} aria-label="Toggle sidebar">
              {effectiveCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Primary New Project CTA (Google Drive / Gemini style pill) */}
      <Box sx={{ mb: 2.5 }}>
        {effectiveCollapsed ? (
          <Tooltip title="New Project" placement="right">
            <IconButton
              color="primary"
              onClick={() => handleNavClick('new-project')}
              sx={{
                width: 48,
                height: 48,
                mx: 'auto',
                display: 'flex',
                bgcolor: theme.palette.mode === 'light' ? '#e8f0fe' : 'rgba(138, 180, 248, 0.16)',
                '&:hover': {
                  bgcolor: theme.palette.mode === 'light' ? '#d2e3fc' : 'rgba(138, 180, 248, 0.24)',
                },
              }}
            >
              <Plus size={22} />
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            fullWidth
            variant="contained"
            startIcon={<Plus size={18} />}
            onClick={() => handleNavClick('new-project')}
            sx={{
              py: 1.2,
              justifyContent: 'flex-start',
              borderRadius: '14px',
              fontSize: '0.92rem',
            }}
          >
            New Project
          </Button>
        )}
      </Box>

      {/* Main Navigation */}
      <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {navItems.slice(0, 2).map((item) => {
          const selected = currentPage === item.id;
          return (
            <Tooltip
              key={item.id}
              title={effectiveCollapsed ? item.label : ''}
              placement="right"
            >
              <ListItemButton
                selected={selected}
                onClick={() => handleNavClick(item.id)}
                sx={{
                  borderRadius: '9999px',
                  px: effectiveCollapsed ? 1.5 : 2,
                  py: 1,
                  justifyContent: effectiveCollapsed ? 'center' : 'flex-start',
                  '&.Mui-selected': {
                    bgcolor:
                      theme.palette.mode === 'light'
                        ? '#e8f0fe'
                        : 'rgba(138, 180, 248, 0.16)',
                    color: 'primary.main',
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: effectiveCollapsed ? 'auto' : 36,
                    color: selected ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {!effectiveCollapsed && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.88rem',
                      fontWeight: selected ? 600 : 500,
                    }}
                  />
                )}
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>

      {/* Recent Projects */}
      {!effectiveCollapsed && (
        <Box sx={{ mt: 3, flex: 1, overflowY: 'auto', minHeight: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ px: 2, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}
          >
            Recent Projects
          </Typography>
          <List dense sx={{ mt: 0.75, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
            {recentProjects.length === 0 ? (
              <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 1 }}>
                No projects yet
              </Typography>
            ) : (
              recentProjects.slice(0, 5).map((project) => {
                const isSelected = currentPage === 'results' && activeProjectId === project.id;
                return (
                  <ListItemButton
                    key={project.id}
                    selected={isSelected}
                    onClick={() => {
                      onOpenProject(project);
                      if (isMobile) onCloseMobile();
                    }}
                    sx={{
                      borderRadius: '10px',
                      px: 1.5,
                      py: 0.75,
                      '&.Mui-selected': {
                        bgcolor:
                          theme.palette.mode === 'light'
                            ? '#e8f0fe'
                            : 'rgba(138, 180, 248, 0.16)',
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 28, color: 'text.secondary' }}>
                      {project.sourceType === 'youtube' ? (
                        <Youtube size={15} />
                      ) : (
                        <FileAudio size={15} />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={project.title}
                      primaryTypographyProps={{
                        noWrap: true,
                        fontSize: '0.82rem',
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    />
                  </ListItemButton>
                );
              })
            )}
          </List>
        </Box>
      )}

      {effectiveCollapsed && <Box sx={{ flex: 1 }} />}

      <Divider sx={{ my: 1.5 }} />

      {/* Bottom Navigation */}
      <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {navItems.slice(2).map((item) => {
          const selected = currentPage === item.id;
          return (
            <Tooltip
              key={item.id}
              title={effectiveCollapsed ? item.label : ''}
              placement="right"
            >
              <ListItemButton
                selected={selected}
                onClick={() => handleNavClick(item.id)}
                sx={{
                  borderRadius: '9999px',
                  px: effectiveCollapsed ? 1.5 : 2,
                  py: 0.9,
                  justifyContent: effectiveCollapsed ? 'center' : 'flex-start',
                  '&.Mui-selected': {
                    bgcolor:
                      theme.palette.mode === 'light'
                        ? '#e8f0fe'
                        : 'rgba(138, 180, 248, 0.16)',
                    color: 'primary.main',
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: effectiveCollapsed ? 'auto' : 36,
                    color: selected ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {!effectiveCollapsed && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.88rem',
                      fontWeight: selected ? 600 : 500,
                    }}
                  />
                )}
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onCloseMobile}
        ModalProps={{ keepMounted: true }}
        sx={{
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        {drawerContent}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: effectiveCollapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH,
        flexShrink: 0,
        transition: 'width 0.2s ease',
        '& .MuiDrawer-paper': {
          width: effectiveCollapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH,
          boxSizing: 'border-box',
          border: 'none',
          transition: 'width 0.2s ease',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};
