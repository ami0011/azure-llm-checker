import { NextRequest, NextResponse } from 'next/server';
import { getAzureEmbedClient } from '@/lib/azure';
import { findActiveEmbedModel, getModelPricing } from '@/lib/model-registry';
import type { EmbedRequestBody } from '@/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body: EmbedRequestBody = await req.json();
    const { deploymentName, modelId, text } = body;

    const active = findActiveEmbedModel(modelId);
    if (!active) {
      return NextResponse.json(
        { error: `Embedding model "${modelId}" is not enabled. Set AZURE_OPENAI_DEPLOYMENT_EMBED.` },
        { status: 400 },
      );
    }
    if (deploymentName !== active.deployment) {
      return NextResponse.json(
        { error: `Deployment mismatch for "${modelId}". Expected "${active.deployment}".` },
        { status: 400 },
      );
    }

    const client   = getAzureEmbedClient();
    const startTime = Date.now();

    const response = await client.embeddings.create({
      model: deploymentName,
      input: text,
    });

    const latencyMs = Date.now() - startTime;
    const vector    = response.data[0].embedding;
    const promptTokens = response.usage?.prompt_tokens ?? 0;

    const pricing = getModelPricing(modelId);
    const costUsd = (promptTokens / 1_000_000) * pricing.input;

    return NextResponse.json({
      modelId,
      deploymentName,
      dimensions:    vector.length,
      previewVector: vector.slice(0, 8),
      latencyMs,
      promptTokens,
      costUsd,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
