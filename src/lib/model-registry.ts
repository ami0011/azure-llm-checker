import { MODEL_PRICING } from '@/types';

const DEPLOYMENT_PREFIX = 'AZURE_OPENAI_DEPLOYMENT_';
const EMBED_ENV_KEY = 'AZURE_OPENAI_DEPLOYMENT_EMBED';

/** Accent colors assigned in stable env-key order for chat models. */
const CHAT_COLORS = ['#00E5FF', '#FF6B35', '#B388FF', '#FFB300', '#F06292', '#00E676'];
const EMBED_COLOR = '#00E676';

export interface ActiveModel {
  id: string;
  label: string;
  type: 'chat' | 'embedding';
  deployment: string;
  deploymentEnvKey: string;
  color: string;
  apiVersion: string;
  usesMaxCompletionTokens?: boolean;
}

interface DeploymentEnvEntry {
  deploymentEnvKey: string;
  deployment: string;
}

/** All AZURE_OPENAI_DEPLOYMENT_* vars with non-empty values (except embed). */
function getChatDeploymentEntries(): DeploymentEnvEntry[] {
  return Object.keys(process.env)
    .filter(
      key =>
        key.startsWith(DEPLOYMENT_PREFIX) &&
        key !== EMBED_ENV_KEY &&
        key.length > DEPLOYMENT_PREFIX.length,
    )
    .sort()
    .map(deploymentEnvKey => ({
      deploymentEnvKey,
      deployment: process.env[deploymentEnvKey]!.trim(),
    }))
    .filter(entry => entry.deployment.length > 0);
}

function deploymentLabel(deployment: string): string {
  if (/^gpt-/i.test(deployment)) {
    const rest = deployment.slice(4);
    return `GPT-${rest}`;
  }
  return deployment;
}

/** Azure GPT-5.x chat models use max_completion_tokens instead of max_tokens. */
function inferUsesMaxCompletionTokens(deployment: string): boolean {
  return /^gpt-5\./i.test(deployment);
}

function buildChatModel(entry: DeploymentEnvEntry, index: number): ActiveModel {
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? '2024-12-01-preview';
  return {
    id: entry.deployment,
    label: deploymentLabel(entry.deployment),
    type: 'chat',
    deployment: entry.deployment,
    deploymentEnvKey: entry.deploymentEnvKey,
    color: CHAT_COLORS[index % CHAT_COLORS.length],
    apiVersion,
    usesMaxCompletionTokens: inferUsesMaxCompletionTokens(entry.deployment),
  };
}

export function getActiveChatModels(): ActiveModel[] {
  return getChatDeploymentEntries().map(buildChatModel);
}

export function getActiveEmbedModel(): ActiveModel | null {
  const deployment = process.env[EMBED_ENV_KEY]?.trim();
  if (!deployment) return null;

  return {
    id: deployment,
    label: deployment,
    type: 'embedding',
    deployment,
    deploymentEnvKey: EMBED_ENV_KEY,
    color: EMBED_COLOR,
    apiVersion: process.env.AZURE_OPENAI_EMBED_API_VERSION ?? '2025-01-01-preview',
  };
}

export function getActiveModels(): ActiveModel[] {
  const chat = getActiveChatModels();
  const embed = getActiveEmbedModel();
  return embed ? [...chat, embed] : chat;
}

export function findActiveChatModel(modelId: string): ActiveModel | undefined {
  return getActiveChatModels().find(
    m => m.id === modelId || m.deployment === modelId,
  );
}

export function findActiveEmbedModel(modelId: string): ActiveModel | undefined {
  const embed = getActiveEmbedModel();
  if (!embed) return undefined;
  return embed.id === modelId || embed.deployment === modelId ? embed : undefined;
}

export function getModelPricing(modelId: string) {
  return MODEL_PRICING[modelId] ?? { input: 0, output: 0 };
}

export function isAzureConfigured(): boolean {
  return Boolean(
    process.env.AZURE_OPENAI_ENDPOINT?.trim() &&
    process.env.AZURE_OPENAI_API_KEY?.trim(),
  );
}

export function isCheckerReady(): boolean {
  return isAzureConfigured() && getActiveModels().length > 0;
}
