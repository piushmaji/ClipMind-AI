import React from 'react';
import {
  AppBar,
  Box,
  Chip,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { Menu, Moon, Sun, Wifi, WifiOff } from 'lucide-react';
import { NavPage } from '../types/project';

interface TopBarProps {
  currentPage: NavPage;
  backendConnected: boolean;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  'new-project': 'New Project',
  processing: 'Processing Pipeline',
  results: 'Video Insights',
  library: 'My Library',
  settings: 'Settings',
  help: 'Help & Support',
};

export const TopBar: React.FC<TopBarProps> = ({
  currentPage,
  backendConnected,
  themeMode,
  onToggleTheme,
  onOpenMobileMenu,
}) => {
  const theme = useTheme();

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'background.default',
        color: 'text.primary',
        borderBottom: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: 64, px: { xs: 2, md: 4 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <IconButton
            onClick={onOpenMobileMenu}
            sx={{ display: { md: 'none' } }}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </IconButton>
          <Typography variant="h6" fontWeight={600} sx={{ fontSize: '1.05rem' }}>
            {PAGE_TITLES[currentPage]}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Tooltip
            title={
              backendConnected
                ? 'Connected to FastAPI Python backend'
                : 'Backend offline — running in Demo Mode with sample data'
            }
          >
            <Chip
              size="small"
              icon={backendConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
              label={backendConnected ? 'Backend Connected' : 'Demo Mode'}
              color={backendConnected ? 'success' : 'default'}
              variant={backendConnected ? 'filled' : 'outlined'}
              sx={{
                fontSize: '0.75rem',
                px: 0.5,
              }}
            />
          </Tooltip>

          <Tooltip title={themeMode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}>
            <IconButton onClick={onToggleTheme} size="small" aria-label="Toggle theme">
              {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
};
