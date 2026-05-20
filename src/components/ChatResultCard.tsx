'use client';

import React from 'react';
import { Paper, Typography, Box, Chip, Stack, LinearProgress, Tooltip } from '@mui/material';
import TimerIcon from '@mui/icons-material/Timer';
import TokenIcon from '@mui/icons-material/Token';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import type { ChatResult } from '@/types';

interface Props {
  result: ChatResult | null;
  streaming?: string;
  isLoading: boolean;
  modelLabel: string;
  accentColor: string;
}

function LatencyBar({ ms, max }: { ms: number; max: number }) {
  const pct = Math.min((ms / max) * 100, 100);
  const color = ms < 1000 ? '#00E676' : ms < 3000 ? '#FFB300' : '#FF1744';
  return (
    <Box sx={{ mt: 0.5 }}>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{
          height: 3,
          borderRadius: 1,
          background: 'rgba(255,255,255,0.05)',
          '& .MuiLinearProgress-bar': { background: color, borderRadius: 1 },
        }}
      />
    </Box>
  );
}

export default function ChatResultCard({ result, streaming, isLoading, modelLabel, accentColor }: Props) {
  return (
    <Paper
      sx={{
        p: 2,
        flex: 1,
        minWidth: 0,
        border: `1px solid ${accentColor}33`,
        background: `${accentColor}05`,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        transition: 'border-color 0.3s',
        ...(isLoading && { borderColor: `${accentColor}66` }),
      }}
    >
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Chip
          label={modelLabel}
          size="small"
          sx={{
            height: 20,
            fontSize: '0.65rem',
            fontFamily: '"JetBrains Mono", monospace',
            background: `${accentColor}22`,
            color: accentColor,
            border: `1px solid ${accentColor}44`,
          }}
        />
        {isLoading && (
          <Chip label="RUNNING" size="small" color="primary"
            sx={{ height: 20, fontSize: '0.6rem', animation: 'pulse 1s infinite',
              '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.5 } } }} />
        )}
        {result && !result.error && <CheckCircleIcon sx={{ fontSize: 16, color: 'success.main' }} />}
        {result?.error && <ErrorIcon sx={{ fontSize: 16, color: 'error.main' }} />}
      </Stack>

      {/* Response content */}
      <Box
        sx={{
          flex: 1,
          minHeight: 120,
          maxHeight: 240,
          overflowY: 'auto',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '0.75rem',
          lineHeight: 1.7,
          color: result?.error ? 'error.main' : 'text.primary',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          background: 'rgba(0,0,0,0.3)',
          p: 1.5,
          borderRadius: 1,
          border: '1px solid rgba(255,255,255,0.04)',
        }}
      >
        {isLoading && !streaming && (
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} sx={{
                width: 6, height: 6, borderRadius: '50%',
                background: accentColor,
                animation: 'bounce 0.8s infinite',
                animationDelay: `${i * 0.15}s`,
                '@keyframes bounce': {
                  '0%,100%': { transform: 'translateY(0)', opacity: 0.4 },
                  '50%': { transform: 'translateY(-6px)', opacity: 1 },
                },
              }} />
            ))}
          </Box>
        )}
        {streaming || result?.content || result?.error || (!isLoading && '—')}
        {isLoading && streaming && <Box component="span" sx={{ color: accentColor, animation: 'blink 0.8s infinite',
          '@keyframes blink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0 } } }}>▌</Box>}
      </Box>

      {/* Metrics */}
      {result && !result.error && (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
          <Tooltip title="Time to complete response">
            <Box sx={{ p: 1, background: 'rgba(0,0,0,0.3)', borderRadius: 1 }}>
              <Stack direction="row" alignItems="center" gap={0.5}>
                <TimerIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.6rem' }}>LATENCY</Typography>
              </Stack>
              <Typography sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.85rem', fontWeight: 600, color: accentColor }}>
                {result.latencyMs.toLocaleString()}
                <Typography component="span" variant="caption" sx={{ color: 'text.secondary', ml: 0.5 }}>ms</Typography>
              </Typography>
              <LatencyBar ms={result.latencyMs} max={10000} />
            </Box>
          </Tooltip>

          <Tooltip title="Token usage breakdown">
            <Box sx={{ p: 1, background: 'rgba(0,0,0,0.3)', borderRadius: 1 }}>
              <Stack direction="row" alignItems="center" gap={0.5}>
                <TokenIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.6rem' }}>TOKENS</Typography>
              </Stack>
              <Typography sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.85rem', fontWeight: 600 }}>
                {result.totalTokens}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.6rem', display: 'block' }}>
                ↑{result.promptTokens} ↓{result.completionTokens}
              </Typography>
            </Box>
          </Tooltip>
        </Box>
      )}
    </Paper>
  );
}
