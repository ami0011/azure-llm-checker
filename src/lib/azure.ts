import { AzureOpenAI } from 'openai';

let _chatClient: AzureOpenAI | null = null;
let _embedClient: AzureOpenAI | null = null;

function createAzureClient(apiVersion: string): AzureOpenAI {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey   = process.env.AZURE_OPENAI_API_KEY;

  if (!endpoint || !apiKey) {
    throw new Error(
      'Missing AZURE_OPENAI_ENDPOINT or AZURE_OPENAI_API_KEY in environment. ' +
      'Copy .env.local.example to .env.local and fill in your values.'
    );
  }

  return new AzureOpenAI({ endpoint, apiKey, apiVersion });
}

/** Chat / completion deployments (GPT-4.1, GPT-5.2). */
export function getAzureClient(): AzureOpenAI {
  if (!_chatClient) {
    const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? '2024-12-01-preview';
    _chatClient = createAzureClient(apiVersion);
  }
  return _chatClient;
}

/** Embedding deployments (text-embedding-3-large). Often uses a different API version. */
export function getAzureEmbedClient(): AzureOpenAI {
  if (!_embedClient) {
    const apiVersion =
      process.env.AZURE_OPENAI_EMBED_API_VERSION ?? '2025-01-01-preview';
    _embedClient = createAzureClient(apiVersion);
  }
  return _embedClient;
}

