const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 20_000;

export class GeminiRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}
export interface GeminiGenerateOptions {
  systemInstruction: string;
  userContent: string;
  maxOutputTokens?: number;
  apiKeyIndex?: number;
}

function logCall(fields: Record<string, unknown>): void {
  console.log(JSON.stringify({ severity: 'INFO', event: 'gemini_call', ...fields }));
}

export async function generateJsonContent(options: GeminiGenerateOptions): Promise<unknown> {
  const apiKeys = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
  ].filter((key, index, keys): key is string => Boolean(key?.trim()) && keys.indexOf(key) === index);
  if (apiKeys.length === 0) throw new GeminiRequestError('No Gemini API key is configured.');

  const keyIndex = (options.apiKeyIndex ?? 0) % apiKeys.length;
  const apiKey = apiKeys[keyIndex]!;
  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

  const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${apiKey}`;
  const body = {
    system_instruction: { parts: [{ text: options.systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: options.userContent }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      maxOutputTokens: options.maxOutputTokens ?? 2048,
      temperature: 0.4,
    },
  };

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutHandle = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      logCall({
        model,
        keyIndex,
        ok: false,
        reason: 'http',
        status: response.status,
        ms: Date.now() - startedAt,
      });
      throw new GeminiRequestError(`Gemini API returned ${response.status}: ${text.slice(0, 300)}`, response.status);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        finishReason?: string;
        content?: { parts?: Array<{ text?: unknown }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        thoughtsTokenCount?: number;
      };
    };
    const candidate = data?.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text;
    const finishReason = candidate?.finishReason ?? 'unknown';

    logCall({
      model,
      keyIndex,
      ok: typeof text === 'string',
      finishReason,
      promptTokens: data?.usageMetadata?.promptTokenCount,
      outputTokens: data?.usageMetadata?.candidatesTokenCount,
      thoughtTokens: data?.usageMetadata?.thoughtsTokenCount,
      maxOutputTokens: body.generationConfig.maxOutputTokens,
      ms: Date.now() - startedAt,
    });

    if (typeof text !== 'string') {
      throw new GeminiRequestError(`Gemini response had no text content (finishReason=${finishReason}).`);
    }

    try {
      return JSON.parse(text);
    } catch {
      throw new GeminiRequestError(`Gemini response was not valid JSON (finishReason=${finishReason}).`);
    }
  } catch (err) {
    if (err instanceof GeminiRequestError) throw err;

    const aborted = (err as Error).name === 'AbortError';
    logCall({
      model,
      keyIndex,
      ok: false,
      reason: aborted ? 'timeout' : 'network',
      ms: Date.now() - startedAt,
    });
    throw new GeminiRequestError(aborted
      ? `Gemini request timed out after ${REQUEST_TIMEOUT_MS}ms.`
      : `Gemini request failed: ${(err as Error).message}`
    );
  } finally {
    clearTimeout(timeoutHandle);
  }
}
