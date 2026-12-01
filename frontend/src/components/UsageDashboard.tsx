import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  LinearProgress,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Clock,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { UsageInfo } from '../types/project';
import { verifyAdminToken } from '../services/api';
import { clearAdminToken, setAdminToken } from '../utils/deviceId';

interface UsageDashboardProps {
  usage: UsageInfo | null;
  onRefreshUsage: () => Promise<void>;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
}

function UsageBar({
  label,
  used,
  limit,
  remaining,
}: {
  label: string;
  used: number;
  limit: number;
  remaining: number;
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const isExhausted = remaining <= 0;
  const isNear = !isExhausted && remaining <= Math.max(1, Math.floor(limit * 0.25));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" fontWeight={600}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          {used}/{limit} used • {remaining} left
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={pct}
        color={isExhausted ? 'error' : isNear ? 'warning' : 'primary'}
        sx={{ height: 7, borderRadius: 4 }}
      />
    </Box>
  );
}

export const UsageDashboard: React.FC<UsageDashboardProps> = ({
  usage,
  onRefreshUsage,
  onNotify,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const [tokenInput, setTokenInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  const handleUnlockAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setAdminError('Enter your admin access token.');
      return;
    }

    setVerifying(true);
    setAdminError(null);
    try {
      const valid = await verifyAdminToken(trimmed);
      if (valid) {
        setAdminToken(trimmed);
        setTokenInput('');
        await onRefreshUsage();
        onNotify('Admin Mode – Unlimited enabled for this session.', 'success');
      } else {
        setAdminError('Invalid admin access token.');
      }
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Invalid admin access token.');
    } finally {
      setVerifying(false);
    }
  };

  const handleExitAdmin = async () => {
    clearAdminToken();
    await onRefreshUsage();
    onNotify('Exited Admin Mode.', 'info');
  };

  if (!usage) {
    return (
      <Typography variant="body2" color="text.secondary">
        Connect to the backend API to view live usage limits.
      </Typography>
    );
  }

  const videoLimitReached = !usage.is_admin && (usage.remaining.videos ?? 0) <= 0;
  const chatLimitReached = !usage.is_admin && (usage.remaining.chat_questions ?? 0) <= 0;
  const nearLimit =
    !usage.is_admin &&
    !videoLimitReached &&
    !chatLimitReached &&
    ((usage.remaining.videos ?? 99) <= 1 || (usage.remaining.chat_questions ?? 99) <= 2);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      {usage.is_admin ? (
        <Box
          sx={{
            p: 2.5,
            borderRadius: '16px',
            bgcolor: isLight ? '#ecfdf5' : 'rgba(16, 185, 129, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ShieldCheck size={20} color="#059669" />
            <Typography variant="subtitle1" fontWeight={700} color="#059669">
              Admin Mode – Unlimited
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Unlimited Access active. Daily video, duration, chat, and rate limits are bypassed for this session.
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
            <Chip size="small" icon={<Sparkles size={13} />} label="Unlimited Videos" color="success" variant="outlined" />
            <Chip size="small" icon={<Sparkles size={13} />} label="Unlimited Chat" color="success" variant="outlined" />
          </Box>
        </Box>
      ) : (
        <>
          {(videoLimitReached || chatLimitReached) && (
            <Alert severity="error" sx={{ borderRadius: '12px' }}>
              {videoLimitReached
                ? `Daily video limit reached (${usage.limits.videos_per_day}/day). `
                : `Daily chat limit reached (${usage.limits.chat_per_day}/day). `}
              Resets at <strong>{usage.reset_display}</strong>.
            </Alert>
          )}

          {nearLimit && (
            <Alert severity="warning" sx={{ borderRadius: '12px' }}>
              You are close to your daily quota. Limits reset at <strong>{usage.reset_display}</strong>.
            </Alert>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <UsageBar
              label="Videos Used Today"
              used={usage.used.videos + usage.used.active_video_jobs}
              limit={usage.limits.videos_per_day ?? 2}
              remaining={usage.remaining.videos ?? 0}
            />
            <UsageBar
              label="Chat Questions Used Today"
              used={usage.used.chat_questions}
              limit={usage.limits.chat_per_day ?? 10}
              remaining={usage.remaining.chat_questions ?? 0}
            />
            <UsageBar
              label="Gemini Requests / Minute"
              used={usage.used.gemini_requests_last_minute}
              limit={usage.limits.gemini_rpm ?? 5}
              remaining={usage.remaining.gemini_rpm ?? 0}
            />
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
              p: 1.5,
              borderRadius: '12px',
              bgcolor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.04)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Clock size={14} color={theme.palette.text.secondary} />
              <Typography variant="caption" color="text.secondary">
                Daily reset: <strong>{usage.reset_display}</strong>
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              Max {usage.limits.max_video_minutes} min • Max {usage.limits.max_upload_mb} MB
            </Typography>
          </Box>
        </>
      )}

      <Divider />

      {/* Admin Access Section */}
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.85, mb: 1 }}>
          <KeyRound size={15} color={theme.palette.primary.main} />
          <Typography variant="subtitle2" fontWeight={700}>
            Admin Access
          </Typography>
        </Box>

        {usage.is_admin ? (
          <Button
            size="small"
            color="inherit"
            variant="outlined"
            startIcon={<LogOut size={15} />}
            onClick={handleExitAdmin}
          >
            Exit Admin Mode
          </Button>
        ) : (
          <Box
            component="form"
            onSubmit={handleUnlockAdmin}
            sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}
          >
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                size="small"
                fullWidth
                type="password"
                placeholder="Enter admin access token..."
                value={tokenInput}
                onChange={(e) => {
                  setTokenInput(e.target.value);
                  if (adminError) setAdminError(null);
                }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={verifying}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {verifying ? 'Checking...' : 'Unlock'}
              </Button>
            </Box>
            {adminError && (
              <Typography variant="caption" color="error">
                {adminError}
              </Typography>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
};
