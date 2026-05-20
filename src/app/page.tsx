'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Container, Typography, TextField, Button, Stack, Paper,
  Chip, Alert, CircularProgress, Divider, Tooltip, IconButton,
  Table, TableBody, TableCell, TableHead, TableRow, Grid,
} from '@mui/material';
import PlayArrowIcon      from '@mui/icons-material/PlayArrow';
import DeleteSweepIcon    from '@mui/icons-material/DeleteSweep';
import MemoryIcon         from '@mui/icons-material/Memory';
import CheckCircleIcon    from '@mui/icons-material/CheckCircle';
import WarningAmberIcon   from '@mui/icons-material/WarningAmber';
import AttachMoneyIcon    from '@mui/icons-material/AttachMoney';
import TimerIcon          from '@mui/icons-material/Timer';
import TokenIcon          from '@mui/icons-material/Token';
import type { ChatResult, EmbedResult } from '@/types';
import { MODEL_PRICING } from '@/types';
import type { ActiveModel } from '@/lib/model-registry';
import { getModelPricing } from '@/lib/model-registry';
import { monoSx } from '@/lib/theme';

// ─── types ───────────────────────────────────────────────────────────────────

interface ServerConfig {
  ready: boolean;
  credentialsSet: boolean;
  endpoint: string;
  apiVersion: string;
  embedApiVersion: string;
  chatModels: ActiveModel[];
  embedModel: ActiveModel | null;
}

interface RunRecord {
  id: string;
  timestamp: Date;
  prompt: string;
  chatResults: ChatResult[];
  embedResult: EmbedResult | null;
  totalCostUsd: number;
}

const EMPTY_CONFIG: ServerConfig = {
  ready: false,
  credentialsSet: false,
  endpoint: '',
  apiVersion: '',
  embedApiVersion: '',
  chatModels: [],
  embedModel: null,
};

const SAMPLE_PROMPTS = [
  'Explain transformer attention in 3 sentences.',
  'What is the capital of France? Answer in one word.',
  'List 5 benefits of TypeScript over JavaScript.',
  'Write a haiku about climate change.',
];

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatCost(usd: number): string {
  if (usd === 0) return '$0.00';
  if (usd < 0.0001) return `$${usd.toExponential(2)}`;
  if (usd < 0.01) return `$${usd.toFixed(5)}`;
  return `$${usd.toFixed(4)}`;
}

function formatLatency(ms: number): string {
  return `${ms.toLocaleString()} ms`;
}

function latencyColor(ms: number): string {
  if (ms < 1000) return '#00E676';
  if (ms < 3000) return '#FFB300';
  return '#FF5252';
}

async function postApi<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || (data && typeof data === 'object' && 'error' in data && data.error)) {
    throw new Error(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
    );
  }
  return data as T;
}

function avgLatency(records: RunRecord[], modelId: string): number | null {
  const values = records
    .map(r => r.chatResults.find(x => x.modelId === modelId))
    .filter((r): r is ChatResult => Boolean(r && !r.error && r.latencyMs > 0))
    .map(r => r.latencyMs);
  if (!values.length) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

function runSummary(chatCount: number, hasEmbed: boolean): string {
  const parts: string[] = [];
  if (chatCount) parts.push(`${chatCount} chat`);
  if (hasEmbed) parts.push('1 embedding');
  return parts.join(' + ') + ' request' + (parts.length === 1 && !hasEmbed ? '' : 's') + ' in parallel';
}

// ─── sub-components ──────────────────────────────────────────────────────────

function ConnectionPanel({ config }: { config: ServerConfig | null }) {
  if (!config) {
    return (
      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" alignItems="center" gap={1}>
          <CircularProgress size={18} />
          <Typography color="text.secondary">Loading Azure configuration…</Typography>
        </Stack>
      </Paper>
    );
  }

  const rows = [
    ...config.chatModels.map(m => ({
      model: m.label,
      type: 'Chat',
      deployment: m.deployment,
      api: m.apiVersion,
      envKey: m.deploymentEnvKey,
    })),
    ...(config.embedModel
      ? [{
          model: config.embedModel.label,
          type: 'Embedding',
          deployment: config.embedModel.deployment,
          api: config.embedModel.apiVersion,
          envKey: config.embedModel.deploymentEnvKey,
        }]
      : []),
  ];

  return (
    <Paper sx={{ p: 2.5, mb: 3 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={2}>
        <Typography variant="h6" sx={{ color: 'text.primary', textTransform: 'none', fontSize: '1rem', letterSpacing: 0 }}>
          Connection
        </Typography>
        <Chip
          size="small"
          icon={config.ready ? <CheckCircleIcon /> : <WarningAmberIcon />}
          label={config.ready ? 'Ready' : 'Not configured'}
          color={config.ready ? 'success' : 'warning'}
          sx={{ fontWeight: 600 }}
        />
      </Stack>

      {!config.credentialsSet ? (
        <Alert severity="warning" sx={{ fontSize: '0.875rem' }}>
          Copy <strong>.env.local.example</strong> to <strong>.env.local</strong>, set <code>AZURE_OPENAI_ENDPOINT</code> and <code>AZURE_OPENAI_API_KEY</code>, then restart the dev server.
        </Alert>
      ) : rows.length === 0 ? (
        <Alert severity="warning" sx={{ fontSize: '0.875rem' }}>
          Credentials are set, but no deployments are enabled. Add at least one <code>AZURE_OPENAI_DEPLOYMENT_*</code> variable for a model you want to test (see README).
        </Alert>
      ) : (
        <Stack gap={1.5}>
          <Typography variant="body2" color="text.secondary">
            Resource: <Box component="span" sx={{ ...monoSx, color: 'text.primary' }}>{config.endpoint}</Box>
          </Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Model</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Azure deployment</TableCell>
                  <TableCell>API version</TableCell>
                  <TableCell>Env variable</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map(row => (
                  <TableRow key={row.envKey}>
                    <TableCell sx={{ fontWeight: 600 }}>{row.model}</TableCell>
                    <TableCell>{row.type}</TableCell>
                    <TableCell sx={monoSx}>{row.deployment}</TableCell>
                    <TableCell sx={monoSx}>{row.api}</TableCell>
                    <TableCell sx={{ ...monoSx, color: 'text.secondary', fontSize: '0.75rem' }}>{row.envKey}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Only models with a deployment env var set appear here. Omit variables for models you do not want to test.
          </Typography>
        </Stack>
      )}
    </Paper>
  );
}

function MetricBox({
  icon, label, value, detail, color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail?: string;
  color?: string;
}) {
  return (
    <Box sx={{ p: 1.5, background: 'rgba(0,0,0,0.28)', borderRadius: 1, flex: 1, minWidth: 0 }}>
      <Stack direction="row" alignItems="center" gap={0.75} mb={0.5}>
        <Box sx={{ color: 'text.secondary', display: 'flex', fontSize: 16 }}>{icon}</Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.75rem' }}>
          {label}
        </Typography>
      </Stack>
      <Typography sx={{ ...monoSx, fontWeight: 700, fontSize: '1.0625rem', color: color ?? 'text.primary', lineHeight: 1.2 }}>
        {value}
      </Typography>
      {detail && (
        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem', display: 'block', mt: 0.25, lineHeight: 1.35 }}>
          {detail}
        </Typography>
      )}
    </Box>
  );
}

function ChatCard({
  model,
  result,
  loading,
}: {
  model: ActiveModel;
  result: ChatResult | null;
  loading: boolean;
}) {
  const { id: modelId, label, deployment, color } = model;
  const pricing = getModelPricing(modelId);

  return (
    <Paper sx={{
      p: 2.5, flex: 1, minWidth: 0,
      border: `1px solid ${color}40`,
      background: `${color}06`,
      display: 'flex', flexDirection: 'column', gap: 1.5,
    }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
        <Box>
          <Typography sx={{ fontWeight: 700, fontSize: '1.0625rem', color }}>
            {label}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ ...monoSx, display: 'block', mt: 0.25 }}>
            Deployment: {result?.deploymentName ?? deployment}
          </Typography>
        </Box>
        {loading && <CircularProgress size={20} sx={{ color }} />}
        {result && !loading && !result.error && (
          <CheckCircleIcon sx={{ fontSize: 20, color: 'success.main' }} />
        )}
        {result?.error && !loading && (
          <Chip label="Failed" size="small" color="error" sx={{ height: 24 }} />
        )}
      </Stack>

      <Box sx={{
        minHeight: 110, maxHeight: 220, overflowY: 'auto',
        p: 1.75, borderRadius: 1,
        background: 'rgba(0,0,0,0.32)',
        border: '1px solid rgba(255,255,255,0.06)',
        fontSize: '0.875rem',
        lineHeight: 1.65,
        color: result?.error ? 'error.main' : 'text.primary',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        ...(result?.error ? monoSx : {}),
      }}>
        {loading && (
          <Typography color="text.secondary" variant="body2">Waiting for response…</Typography>
        )}
        {!loading && (result?.error ?? result?.content ?? 'Run a test to see the model response here.')}
      </Box>

      {result && !result.error && (
        <Stack direction="row" gap={1} flexWrap="wrap">
          <MetricBox
            icon={<TimerIcon fontSize="small" />}
            label="Response time"
            value={formatLatency(result.latencyMs)}
            color={latencyColor(result.latencyMs)}
          />
          <MetricBox
            icon={<TokenIcon fontSize="small" />}
            label="Token usage"
            value={result.totalTokens.toLocaleString()}
            detail={`Prompt ${result.promptTokens.toLocaleString()} · Completion ${result.completionTokens.toLocaleString()}`}
          />
          <MetricBox
            icon={<AttachMoneyIcon fontSize="small" />}
            label="Est. cost (this run)"
            value={formatCost(result.costUsd)}
            detail={pricing ? `Rates: $${pricing.input}/M input · $${pricing.output}/M output` : undefined}
            color="#FFB300"
          />
        </Stack>
      )}
    </Paper>
  );
}

function EmbedCard({
  model,
  result,
  loading,
}: {
  model: ActiveModel;
  result: EmbedResult | null;
  loading: boolean;
}) {
  const { id: modelId, label, deployment, color } = model;
  const pricing = getModelPricing(modelId);

  return (
    <Paper sx={{
      p: 2.5, mt: 2,
      border: `1px solid ${color}40`,
      background: `${color}06`,
      display: 'flex', flexDirection: 'column', gap: 1.5,
    }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box>
          <Typography sx={{ fontWeight: 700, fontSize: '1.0625rem', color }}>
            {label}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ ...monoSx, display: 'block', mt: 0.25 }}>
            Deployment: {result?.deploymentName ?? deployment}
          </Typography>
        </Box>
        {loading && <CircularProgress size={20} sx={{ color }} />}
        {result && !loading && !result.error && (
          <CheckCircleIcon sx={{ fontSize: 20, color: 'success.main' }} />
        )}
        {result?.error && !loading && (
          <Chip label="Failed" size="small" color="error" sx={{ height: 24 }} />
        )}
      </Stack>

      {result?.error && (
        <Alert severity="error" sx={{ ...monoSx, fontSize: '0.8125rem' }}>{result.error}</Alert>
      )}

      {result && !result.error && (
        <>
          <Stack direction="row" gap={1} flexWrap="wrap">
            <MetricBox
              icon={<TimerIcon fontSize="small" />}
              label="Response time"
              value={formatLatency(result.latencyMs)}
              color={latencyColor(result.latencyMs)}
            />
            <MetricBox
              icon={<TokenIcon fontSize="small" />}
              label="Input tokens"
              value={result.promptTokens.toLocaleString()}
              detail={`Vector size: ${result.dimensions.toLocaleString()} dimensions`}
            />
            <MetricBox
              icon={<AttachMoneyIcon fontSize="small" />}
              label="Est. cost (this run)"
              value={formatCost(result.costUsd)}
              detail={pricing ? `Rate: $${pricing.input}/M input tokens` : undefined}
              color="#FFB300"
            />
          </Stack>
          <Box sx={{ p: 1.5, background: 'rgba(0,0,0,0.28)', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontSize: '0.75rem' }}>
              First 8 embedding values (of {result.dimensions.toLocaleString()})
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75}>
              {result.previewVector.map((v, i) => (
                <Tooltip key={i} title={`Dimension ${i}: ${v}`}>
                  <Box sx={{
                    px: 1, py: 0.5, borderRadius: 0.75,
                    fontSize: '0.8125rem',
                    ...monoSx,
                    background: `rgba(0,230,118,${Math.abs(v) * 0.2 + 0.08})`,
                    border: '1px solid rgba(0,230,118,0.25)',
                    color: v > 0 ? '#00E676' : '#FF6B35',
                    minWidth: 88,
                    textAlign: 'right',
                  }}>
                    {v.toFixed(5)}
                  </Box>
                </Tooltip>
              ))}
            </Stack>
          </Box>
        </>
      )}

      {!result && !loading && (
        <Typography variant="body2" color="text.secondary">
          Run a test to generate an embedding for the text below.
        </Typography>
      )}
    </Paper>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export default function HomePage() {
  const [config, setConfig]           = useState<ServerConfig | null>(null);
  const [prompt, setPrompt]           = useState(SAMPLE_PROMPTS[0]);
  const [embedText, setEmbedText]     = useState('Azure OpenAI powers enterprise AI workloads at scale.');

  const [chatResults, setChatResults] = useState<Record<string, ChatResult>>({});
  const [embedResult, setEmbedResult] = useState<EmbedResult | null>(null);
  const [chatLoading, setChatLoading] = useState<Record<string, boolean>>({});
  const [embedLoading, setEmbedLoading] = useState(false);
  const [history, setHistory]         = useState<RunRecord[]>([]);

  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(setConfig)
      .catch(() => setConfig(EMPTY_CONFIG));
  }, []);

  const chatModels = config?.chatModels ?? [];
  const embedModel = config?.embedModel ?? null;

  const anyLoading =
    Object.values(chatLoading).some(Boolean) || embedLoading;

  const activeModelIds = useMemo(() => {
    const ids = chatModels.map(m => m.id);
    if (embedModel) ids.push(embedModel.id);
    return ids;
  }, [chatModels, embedModel]);

  const sessionStats = useMemo(() => {
    const totalEst = history.reduce((s, r) => s + r.totalCostUsd, 0);
    const chatAvgs = chatModels.map(m => ({
      id: m.id,
      label: m.label,
      color: m.color,
      avg: avgLatency(history, m.id),
    }));
    const embedLatencies = history
      .map(r => r.embedResult)
      .filter((r): r is EmbedResult => Boolean(r && !r.error && r.latencyMs > 0))
      .map(r => r.latencyMs);
    const avgEmbed = embedLatencies.length
      ? Math.round(embedLatencies.reduce((a, b) => a + b, 0) / embedLatencies.length)
      : null;
    return { totalEst, chatAvgs, avgEmbed, embedColor: embedModel?.color ?? '#00E676', embedLabel: embedModel?.label ?? 'Embedding' };
  }, [history, chatModels, embedModel]);

  const run = useCallback(async () => {
    if (!config?.ready) return;
    setChatResults({});
    setEmbedResult(null);

    const loadingMap: Record<string, boolean> = {};
    chatModels.forEach(m => { loadingMap[m.id] = true; });
    setChatLoading(loadingMap);
    if (embedModel) setEmbedLoading(true);

    const newChatResults: Record<string, ChatResult> = {};
    const embedOut: { result: EmbedResult | null } = { result: null };

    const tasks: Promise<void>[] = chatModels.map(async (model) => {
      try {
        const data = await postApi<ChatResult>('/api/chat', {
          deploymentName: model.deployment,
          modelId: model.id,
          prompt,
        });
        newChatResults[model.id] = data;
        setChatResults(prev => ({ ...prev, [model.id]: data }));
      } catch (e) {
        const r: ChatResult = {
          modelId: model.id,
          deploymentName: model.deployment,
          content: '',
          error: e instanceof Error ? e.message : 'Request failed',
          latencyMs: 0,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          costUsd: 0,
        };
        newChatResults[model.id] = r;
        setChatResults(prev => ({ ...prev, [model.id]: r }));
      } finally {
        setChatLoading(prev => ({ ...prev, [model.id]: false }));
      }
    });

    if (embedModel) {
      tasks.push((async () => {
        try {
          const data = await postApi<EmbedResult>('/api/embed', {
            deploymentName: embedModel.deployment,
            modelId: embedModel.id,
            text: embedText,
          });
          embedOut.result = data;
          setEmbedResult(data);
        } catch (e) {
          const r: EmbedResult = {
            modelId: embedModel.id,
            deploymentName: embedModel.deployment,
            dimensions: 0,
            previewVector: [],
            latencyMs: 0,
            promptTokens: 0,
            costUsd: 0,
            error: e instanceof Error ? e.message : 'Request failed',
          };
          embedOut.result = r;
          setEmbedResult(r);
        } finally {
          setEmbedLoading(false);
        }
      })());
    }

    await Promise.all(tasks);

    const embed = embedOut.result;
    const embedCost = embed && !embed.error ? embed.costUsd : 0;
    const totalCost =
      Object.values(newChatResults).reduce((s, r) => s + (r.error ? 0 : r.costUsd), 0) +
      embedCost;

    setHistory(prev => [{
      id: crypto.randomUUID(),
      timestamp: new Date(),
      prompt,
      chatResults: Object.values(newChatResults),
      embedResult: embed,
      totalCostUsd: totalCost,
    }, ...prev].slice(0, 20));
  }, [config, chatModels, embedModel, prompt, embedText]);

  const chatLabels = chatModels.map(m => m.label).join(', ') || 'no chat models';

  return (
    <Box sx={{ minHeight: '100vh', background: '#0A0E14', py: { xs: 3, md: 4 } }}>
      <Box sx={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        backgroundImage: 'linear-gradient(rgba(0,229,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.025) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }} />

      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
        <Stack direction="row" alignItems="center" gap={1.5} mb={3}>
          <MemoryIcon sx={{ color: 'primary.main', fontSize: 32 }} />
          <Box>
            <Typography variant="h4" component="h1">
              Azure OpenAI Checker
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Compare latency, token usage, and estimated cost for deployments defined in your environment
            </Typography>
          </Box>
        </Stack>

        <ConnectionPanel config={config} />

        {config?.ready && (
          <>
            <Paper sx={{ p: 2.5, mb: 3 }}>
              <Typography variant="h6" sx={{ color: 'text.primary', textTransform: 'none', fontSize: '1rem', letterSpacing: 0, mb: 2 }}>
                Test inputs
              </Typography>

              <Stack gap={2.5}>
                {chatModels.length > 0 && (
                  <>
                    <TextField
                      label={`Chat prompt (sent to ${chatLabels})`}
                      helperText="The same prompt is used for every enabled chat deployment in parallel."
                      multiline minRows={2} maxRows={6} fullWidth
                      value={prompt}
                      onChange={e => setPrompt(e.target.value)}
                    />
                    <Stack direction="row" gap={1} flexWrap="wrap">
                      {SAMPLE_PROMPTS.map(p => (
                        <Chip
                          key={p}
                          label={p.length > 42 ? `${p.slice(0, 42)}…` : p}
                          size="small"
                          onClick={() => setPrompt(p)}
                          variant={prompt === p ? 'filled' : 'outlined'}
                          color={prompt === p ? 'primary' : 'default'}
                          sx={{ cursor: 'pointer', maxWidth: 320 }}
                        />
                      ))}
                    </Stack>
                  </>
                )}

                {embedModel && (
                  <TextField
                    label={`Embedding input (${embedModel.label})`}
                    helperText={`Sent to deployment "${embedModel.deployment}".`}
                    multiline minRows={2} fullWidth
                    value={embedText}
                    onChange={e => setEmbedText(e.target.value)}
                  />
                )}
              </Stack>

              <Stack direction="row" alignItems="center" gap={2} mt={2.5} flexWrap="wrap">
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<PlayArrowIcon />}
                  onClick={run}
                  disabled={anyLoading}
                >
                  {anyLoading ? 'Running…' : 'Run all tests'}
                </Button>
                {anyLoading && (
                  <Typography variant="body2" color="text.secondary">
                    {runSummary(chatModels.length, Boolean(embedModel))}
                  </Typography>
                )}
              </Stack>
            </Paper>

            {(chatModels.length > 0 || embedModel) && (
              <Typography variant="h6" sx={{ color: 'text.primary', textTransform: 'none', fontSize: '1rem', letterSpacing: 0, mb: 1.5 }}>
                Latest results
              </Typography>
            )}

            {chatModels.length > 0 && (
              <Stack direction={{ xs: 'column', md: 'row' }} gap={2} mb={0}>
                {chatModels.map(model => (
                  <ChatCard
                    key={model.id}
                    model={model}
                    result={chatResults[model.id] ?? null}
                    loading={chatLoading[model.id] ?? false}
                  />
                ))}
              </Stack>
            )}

            {embedModel && (
              <EmbedCard
                model={embedModel}
                result={embedResult}
                loading={embedLoading}
              />
            )}
          </>
        )}

        {history.length > 0 && (
          <Paper sx={{ mt: 3, p: 2.5 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
              <Typography variant="h6" sx={{ color: 'text.primary', textTransform: 'none', fontSize: '1rem', letterSpacing: 0 }}>
                Run history ({history.length})
              </Typography>
              <Tooltip title="Clear history">
                <IconButton size="small" onClick={() => setHistory([])} aria-label="Clear history">
                  <DeleteSweepIcon />
                </IconButton>
              </Tooltip>
            </Stack>

            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Time</TableCell>
                    <TableCell>Chat prompt</TableCell>
                    {chatModels.map(m => (
                      <TableCell key={m.id} sx={{ color: m.color, whiteSpace: 'nowrap' }}>
                        {m.label} · time
                      </TableCell>
                    ))}
                    {chatModels.map(m => (
                      <TableCell key={`${m.id}-tok`} sx={{ whiteSpace: 'nowrap' }}>
                        {m.label} · tokens
                      </TableCell>
                    ))}
                    {embedModel && (
                      <TableCell sx={{ color: embedModel.color, whiteSpace: 'nowrap' }}>
                        {embedModel.label} · time
                      </TableCell>
                    )}
                    {embedModel && <TableCell>Embed · tokens</TableCell>}
                    <TableCell sx={{ color: '#FFB300', whiteSpace: 'nowrap' }}>Est. total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map(rec => {
                    const embed = rec.embedResult;
                    return (
                      <TableRow key={rec.id} hover>
                        <TableCell sx={{ ...monoSx, whiteSpace: 'nowrap', color: 'text.secondary' }}>
                          {rec.timestamp.toLocaleTimeString()}
                        </TableCell>
                        <TableCell sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <Tooltip title={rec.prompt}>
                            <span>{rec.prompt}</span>
                          </Tooltip>
                        </TableCell>
                        {chatModels.map(m => {
                          const r = rec.chatResults.find(x => x.modelId === m.id);
                          return (
                            <TableCell
                              key={m.id}
                              sx={{ ...monoSx, color: r?.error ? 'error.main' : latencyColor(r?.latencyMs ?? 0) }}
                            >
                              {r?.error ? 'Error' : r ? formatLatency(r.latencyMs) : '—'}
                            </TableCell>
                          );
                        })}
                        {chatModels.map(m => {
                          const r = rec.chatResults.find(x => x.modelId === m.id);
                          return (
                            <TableCell key={`${m.id}-tok`} sx={monoSx}>
                              {r?.error ? '—' : r?.totalTokens.toLocaleString() ?? '—'}
                            </TableCell>
                          );
                        })}
                        {embedModel && (
                          <TableCell sx={{ ...monoSx, color: embed?.error ? 'error.main' : latencyColor(embed?.latencyMs ?? 0) }}>
                            {embed?.error ? 'Error' : embed ? formatLatency(embed.latencyMs) : '—'}
                          </TableCell>
                        )}
                        {embedModel && (
                          <TableCell sx={monoSx}>
                            {embed?.error ? '—' : embed?.promptTokens.toLocaleString() ?? '—'}
                          </TableCell>
                        )}
                        <TableCell sx={{ ...monoSx, color: '#FFB300', fontWeight: 700 }}>
                          {formatCost(rec.totalCostUsd)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>

            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2} justifyContent="flex-end">
              <Grid item xs={6} sm={3}>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.75rem' }}>
                    Session est. cost
                  </Typography>
                  <Typography sx={{ ...monoSx, fontWeight: 700, color: '#FFB300', fontSize: '1.125rem' }}>
                    {formatCost(sessionStats.totalEst)}
                  </Typography>
                </Box>
              </Grid>
              {sessionStats.chatAvgs.map(({ id, label, color, avg }) => (
                <Grid item xs={6} sm={3} key={id}>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.75rem' }}>
                      Avg response · {label}
                      <Box component="span" sx={{ display: 'block', fontSize: '0.6875rem', opacity: 0.85 }}>
                        excludes failed runs
                      </Box>
                    </Typography>
                    <Typography sx={{ ...monoSx, fontWeight: 700, color, fontSize: '1.125rem' }}>
                      {avg != null ? formatLatency(avg) : '—'}
                    </Typography>
                  </Box>
                </Grid>
              ))}
              {embedModel && (
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.75rem' }}>
                      Avg response · {sessionStats.embedLabel}
                      <Box component="span" sx={{ display: 'block', fontSize: '0.6875rem', opacity: 0.85 }}>
                        excludes failed runs
                      </Box>
                    </Typography>
                    <Typography sx={{ ...monoSx, fontWeight: 700, color: sessionStats.embedColor, fontSize: '1.125rem' }}>
                      {sessionStats.avgEmbed != null ? formatLatency(sessionStats.avgEmbed) : '—'}
                    </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>
          </Paper>
        )}

        {activeModelIds.length > 0 && (
          <Paper sx={{ mt: 3, p: 2.5 }}>
            <Typography variant="h6" sx={{ color: 'text.primary', textTransform: 'none', fontSize: '1rem', letterSpacing: 0, mb: 1.5 }}>
              Reference pricing (USD per 1M tokens)
            </Typography>
            <Stack direction="row" gap={2} flexWrap="wrap">
              {activeModelIds.map(modelId => {
                const p = MODEL_PRICING[modelId];
                if (!p) return null;
                const meta = [...chatModels, ...(embedModel ? [embedModel] : [])].find(m => m.id === modelId);
                const color = meta?.color ?? '#00E5FF';
                const label = meta?.label ?? modelId;
                return (
                  <Box
                    key={modelId}
                    sx={{
                      p: 2, border: `1px solid ${color}40`, borderRadius: 1,
                      background: `${color}08`, minWidth: 220,
                    }}
                  >
                    <Typography sx={{ fontWeight: 600, color, mb: 1 }}>{label}</Typography>
                    <Stack direction="row" gap={3}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Input</Typography>
                        <Typography sx={{ ...monoSx, fontSize: '1rem', color: '#00E676', fontWeight: 600 }}>
                          ${p.input.toFixed(2)}
                        </Typography>
                      </Box>
                      {p.output > 0 && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Output</Typography>
                          <Typography sx={{ ...monoSx, fontSize: '1rem', color: '#FF6B35', fontWeight: 600 }}>
                            ${p.output.toFixed(2)}
                          </Typography>
                        </Box>
                      )}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block', lineHeight: 1.5 }}>
              Costs shown during tests are estimates from these reference rates, not live Azure billing. Confirm current pricing in the Azure portal before budgeting.
            </Typography>
          </Paper>
        )}
      </Container>
    </Box>
  );
}
