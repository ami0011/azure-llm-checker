import { NextRequest, NextResponse } from 'next/server';
import { getAzureClient } from '@/lib/azure';
import { findActiveChatModel, getModelPricing } from '@/lib/model-registry';
import type { ChatRequestBody } from '@/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body: ChatRequestBody = await req.json();
    const { deploymentName, modelId, prompt } = body;

    const active = findActiveChatModel(modelId);
    if (!active) {
      return NextResponse.json(
        { error: `Model "${modelId}" is not enabled. Set its AZURE_OPENAI_DEPLOYMENT_* env var.` },
        { status: 400 },
      );
    }
    if (deploymentName !== active.deployment) {
      return NextResponse.json(
        { error: `Deployment mismatch for "${modelId}". Expected "${active.deployment}".` },
        { status: 400 },
      );
    }

    const client = getAzureClient();
    const startTime = Date.now();

    const completion = await client.chat.completions.create({
      model: deploymentName,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      ...(active.usesMaxCompletionTokens
        ? { max_completion_tokens: 512 }
        : { max_tokens: 512 }),
    });

    const latencyMs = Date.now() - startTime;
    const choice    = completion.choices[0];
    const usage     = completion.usage;

    const pricing  = getModelPricing(modelId);
    const costUsd  =
      ((usage?.prompt_tokens     ?? 0) / 1_000_000) * pricing.input +
      ((usage?.completion_tokens ?? 0) / 1_000_000) * pricing.output;

    return NextResponse.json({
      modelId,
      deploymentName,
      content:          choice.message?.content ?? '',
      latencyMs,
      promptTokens:     usage?.prompt_tokens     ?? 0,
      completionTokens: usage?.completion_tokens ?? 0,
      totalTokens:      usage?.total_tokens      ?? 0,
      costUsd,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
