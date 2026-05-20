'use client';

import React from 'react';
import { Paper, Typography, Box, Chip, Stack, Tooltip } from '@mui/material';
import DataArrayIcon from '@mui/icons-material/DataArray';
import TimerIcon from '@mui/icons-material/Timer';
import TokenIcon from '@mui/icons-material/Token';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import type { EmbedResult } from '@/types';

interface Props {
  result: EmbedResult | null;
  isLoading: boolean;
}

const ACCENT = '#00E676';

export default function EmbedResultCard({ result, isLoading }: Props) {
  return (
    <Paper
      sx={{
        p: 2,
        border: `1px solid ${ACCENT}33`,
        background: `${ACCENT}05`,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        transition: 'border-color 0.3s',
        ...(isLoading && { borderColor: `${ACCENT}66` }),
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Stack direction="row" gap={1} alignItems="center">
          <DataArrayIcon sx={{ color: ACCENT, fontSize: 16 }} />
          <Chip
            label="text-embedding-3-large"
            size="small"
            sx={{ height: 20, fontSize: '0.65rem', background: `${ACCENT}22`, color: ACCENT, border: `1px solid ${ACCENT}44` }}
          />
        </Stack>
        {isLoading && <Chip label="RUNNING" size="small" color="success" sx={{ height: 20, fontSize: '0.6rem' }} />}
        {result && !result.error && <CheckCircleIcon sx={{ fontSize: 16, color: 'success.main' }} />}
        {result?.error && <ErrorIcon sx={{ fontSize: 16, color: 'error.main' }} />}
      </Stack>

      {/* Vector preview */}
      <Box sx={{ p: 1.5, background: 'rgba(0,0,0,0.3)', borderRadius: 1, border: '1px solid rgba(255,255,255,0.04)', minHeight: 80 }}>
        {isLoading && (
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} sx={{
                width: 6, height: 6, borderRadius: '50%', background: ACCENT,
                animation: 'bounce 0.8s infinite', animationDelay: `${i * 0.15}s`,
                '@keyframes bounce': { '0%,100%': { transform: 'translateY(0)', opacity: 0.4 }, '50%': { transform: 'translateY(-6px)', opacity: 1 } },
              }} />
            ))}
          </Box>
        )}
        {result?.error && (
          <Typography sx={{ color: 'error.main', fontFamily: '"JetBrains Mono"', fontSize: '0.75rem' }}>
            {result.error}
          </Typography>
        )}
        {result && !result.error && (
          <>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.6rem', display: 'block', mb: 1 }}>
              VECTOR PREVIEW (first 8 of {result.dimensions} dims)
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {result.previewVector.map((v, i) => (
                <Tooltip key={i} title={`dim[${i}] = ${v}`}>
                  <Box sx={{
                    px: 0.75, py: 0.25,
                    borderRadius: 0.5,
                    fontSize: '0.65rem',
                    fontFamily: '"JetBrains Mono"',
                    background: `rgba(0, 230, 118, ${Math.abs(v) * 0.3 + 0.05})`,
                    border: '1px solid rgba(0,230,118,0.2)',
                    color: v > 0 ? '#00E676' : '#FF6B35',
                    minWidth: 70,
                    textAlign: 'right',
                  }}>
                    {v.toFixed(5)}
                  </Box>
                </Tooltip>
              ))}
            </Box>
          </>
        )}
        {!isLoading && !result && (
          <Typography sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.75rem', color: 'text.secondary' }}>—</Typography>
        )}
      </Box>

      {/* Metrics */}
      {result && !result.error && (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1 }}>
          {[
            { icon: <DataArrayIcon sx={{ fontSize: 12 }} />, label: 'DIMS', value: result.dimensions.toLocaleString() },
            { icon: <TimerIcon sx={{ fontSize: 12 }} />, label: 'LATENCY', value: `${result.latencyMs.toLocaleString()} ms` },
            { icon: <TokenIcon sx={{ fontSize: 12 }} />, label: 'TOKENS', value: result.promptTokens.toString() },
          ].map(({ icon, label, value }) => (
            <Box key={label} sx={{ p: 1, background: 'rgba(0,0,0,0.3)', borderRadius: 1 }}>
              <Stack direction="row" alignItems="center" gap={0.5} sx={{ color: 'text.secondary' }}>
                {icon}
                <Typography variant="caption" sx={{ fontSize: '0.6rem' }}>{label}</Typography>
              </Stack>
              <Typography sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.8rem', fontWeight: 600, color: ACCENT }}>
                {value}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Paper>
  );
}
