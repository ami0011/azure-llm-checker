/** Known model ids; registry may expose a subset based on env. */
export type ModelId = string;

// Per-million-token pricing (input / output) in USD
export const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4.1':                { input: 2.00,  output: 8.00  },
  'gpt-5.2':                { input: 10.00, output: 30.00 },
  'gpt-5.4':                { input: 10.00, output: 30.00 },
  'text-embedding-3-large': { input: 0.13,  output: 0     },
};

export interface ChatResult {
  modelId: ModelId;
  deploymentName: string;
  content: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number;
  error?: string;
}

export interface EmbedResult {
  modelId: ModelId;
  deploymentName: string;
  dimensions: number;
  previewVector: number[];
  latencyMs: number;
  promptTokens: number;
  costUsd: number;
  error?: string;
}

export interface ChatRequestBody {
  deploymentName: string;
  modelId: ModelId;
  prompt: string;
}

export interface EmbedRequestBody {
  deploymentName: string;
  modelId: ModelId;
  text: string;
}
