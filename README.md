# Azure OpenAI Checker

A small **Next.js** app to smoke-test your Azure OpenAI deployments: response time, token usage, estimated cost, and embedding vectors — side by side.

Credentials stay in `.env.local` on the server. The browser never sees your API key.

## What it does

- Runs **parallel** requests against every deployment you enable in env
- Shows **response time**, **token counts**, and **estimated USD cost** per model
- Compares **chat** deployments (e.g. GPT-4.1 vs GPT-5.2) when both are configured
- Tests **embeddings** when `AZURE_OPENAI_DEPLOYMENT_EMBED` is set
- Keeps a **run history** (last 20 runs) with session totals

## Prerequisites

- Node.js 18+
- An [Azure OpenAI](https://azure.microsoft.com/products/ai-services/openai-service) resource with deployments created in the Azure portal
- Deployment names and API versions that match your resource (see below)

## Quick start

```bash
git clone <your-repo-url>
cd azure-llm-checker
cp .env.local.example .env.local
```

Edit `.env.local` with your endpoint, API key, and **only the deployment variables for models you want to test**.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The **Connection** panel lists exactly which models are active.

## Environment variables

### Required (resource access)

| Variable | Description |
|----------|-------------|
| `AZURE_OPENAI_ENDPOINT` | Resource URL, e.g. `https://your-resource.openai.azure.com` |
| `AZURE_OPENAI_API_KEY` | Key from Azure portal → Keys and Endpoint |

### API versions

| Variable | Used for | Typical value |
|----------|----------|----------------|
| `AZURE_OPENAI_API_VERSION` | Chat / completion deployments | `2024-12-01-preview` |
| `AZURE_OPENAI_EMBED_API_VERSION` | Embedding deployments | `2025-01-01-preview` |

Use the API version shown in Azure for each deployment type. Chat and embeddings often differ.

### Deployments (enable per model)

The UI is built from **whatever you set in `.env.local`** — no hardcoded model list.

| Pattern | Type | Example |
|---------|------|---------|
| `AZURE_OPENAI_DEPLOYMENT_<NAME>=<azure-deployment-name>` | Chat | `AZURE_OPENAI_DEPLOYMENT_GPT54=gpt-5.4` |
| `AZURE_OPENAI_DEPLOYMENT_EMBED=<azure-deployment-name>` | Embedding | `AZURE_OPENAI_DEPLOYMENT_EMBED=text-embedding-3-large` |

- **Chat:** every env var starting with `AZURE_OPENAI_DEPLOYMENT_` except `..._EMBED`, with a non-empty value, becomes one column on the dashboard.
- **Embedding:** only `AZURE_OPENAI_DEPLOYMENT_EMBED`.
- The **value** must match the deployment name in the Azure portal (e.g. `gpt-5.4`). That value is also the model id used in API calls and pricing lookup.

**Examples**

Add GPT-5.4 alongside existing models:

```env
AZURE_OPENAI_DEPLOYMENT_GPT41=gpt-4.1
AZURE_OPENAI_DEPLOYMENT_GPT52=gpt-5.2
AZURE_OPENAI_DEPLOYMENT_GPT54=gpt-5.4
AZURE_OPENAI_DEPLOYMENT_EMBED=text-embedding-3-large
```

Test **only one chat model** — set a single `AZURE_OPENAI_DEPLOYMENT_*` line and omit the others.

**Restart the dev server** after any `.env.local` change (`npm run dev`).

## How models are resolved

Logic in `src/lib/model-registry.ts`:

1. Scans `process.env` for `AZURE_OPENAI_DEPLOYMENT_*` keys
2. Skips empty values and treats `AZURE_OPENAI_DEPLOYMENT_EMBED` as embedding
3. `/api/config` returns `chatModels` and `embedModel` for the UI
4. GPT-5.x deployments automatically use `max_completion_tokens` (Azure requirement)

Optional: add per-million pricing for new deployment names in `src/types/index.ts` → `MODEL_PRICING` (unknown models show `$0` estimates until you add a row).

## API routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/config` | GET | Active deployments, API versions, readiness |
| `/api/chat` | POST | `{ deploymentName, modelId, prompt }` |
| `/api/embed` | POST | `{ deploymentName, modelId, text }` |

## GPT-5.2 note

Azure requires `max_completion_tokens` instead of `max_tokens` for GPT-5.x. The registry sets `usesMaxCompletionTokens: true` for `gpt-5.2`; the chat route applies the correct parameter automatically.

## Cost estimates

Reference prices are in `src/types/index.ts` (`MODEL_PRICING`). The UI labels all dollar amounts as **estimated** — they are not pulled from Azure billing. Update `MODEL_PRICING` if your rates change.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run type-check` | TypeScript without emit |

## Project structure

```
src/
  app/
    api/chat/      # Chat completion proxy
    api/embed/     # Embedding proxy
    api/config/    # Public config for UI
    page.tsx       # Dashboard
  lib/
    azure.ts       # Azure OpenAI clients (chat vs embed API version)
    model-registry.ts  # Env → active models (single source of truth)
    theme.ts       # MUI theme
  types/index.ts # Result types + pricing table
```

## Troubleshooting

| Symptom | What to check |
|---------|----------------|
| **Not configured** | `AZURE_OPENAI_ENDPOINT` and `AZURE_OPENAI_API_KEY` set; restart dev server |
| **Credentials set but no models** | At least one `AZURE_OPENAI_DEPLOYMENT_*` is non-empty |
| **Deployment not found** | Deployment name in env matches Azure portal exactly |
| **400 on API version** | Use chat version for GPT vars, embed version for `DEPLOYMENT_EMBED` |
| **max_tokens error on GPT-5.2** | Should be handled automatically; ensure `modelId` is `gpt-5.2` in registry |

## Security

- Do not commit `.env.local`
- Do not expose `AZURE_OPENAI_API_KEY` to the client
- `/api/config` returns hostnames and deployment names only

## License

Private / internal use unless otherwise specified by the repository owner.
