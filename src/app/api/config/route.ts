import { NextResponse } from 'next/server';
import {
  getActiveChatModels,
  getActiveEmbedModel,
  isAzureConfigured,
  isCheckerReady,
} from '@/lib/model-registry';

export const runtime = 'nodejs';

/** Expose non-secret env config to the client (active deployments only). */
export async function GET(): Promise<NextResponse> {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT ?? '';
  const chatModels = getActiveChatModels();
  const embedModel = getActiveEmbedModel();

  return NextResponse.json({
    ready: isCheckerReady(),
    credentialsSet: isAzureConfigured(),
    endpoint: endpoint ? new URL(endpoint).hostname : '',
    apiVersion: process.env.AZURE_OPENAI_API_VERSION ?? '2024-12-01-preview',
    embedApiVersion:
      process.env.AZURE_OPENAI_EMBED_API_VERSION ?? '2025-01-01-preview',
    chatModels,
    embedModel,
  });
}
