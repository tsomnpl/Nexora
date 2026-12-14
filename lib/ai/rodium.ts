import { getRodiumConfig } from "@/lib/auth/config";

export interface RodiumChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface RodiumCallOptions {
  messages: RodiumChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export type RodiumErrorCode =
  | "NOT_CONFIGURED"
  | "INVALID_API_KEY"
  | "QUOTA_EXCEEDED"
  | "MODEL_NOT_ALLOWED"
  | "MAINTENANCE"
  | "TIMEOUT"
  | "PAYLOAD_TOO_LARGE"
  | "API_ERROR";

export type RodiumCallResult =
  | {
      ok: true;
      content: string;
      model: string;
      requestId: string | null;
      usage?: {
        promptTokens?: number;
        completionTokens?: number;
        totalTokens?: number;
      };
    }
  | {
      ok: false;
      code: RodiumErrorCode;
      status: number;
      message: string;
      requestId: string | null;
    };

const MAX_INPUT_CHARS = 32_000;

export async function callRodiumChat(
  options: RodiumCallOptions,
): Promise<RodiumCallResult> {
  const config = getRodiumConfig();

  if (!config.configured) {
    return {
      ok: false,
      code: "NOT_CONFIGURED",
      status: 503,
      message:
        "Rodium.AI n'est pas encore configuré. Définissez la variable d'environnement serveur RODIUM_API_KEY (clé rd_sk_...) pour activer l'intelligence artificielle.",
      requestId: null,
    };
  }

  const totalChars = options.messages.reduce(
    (sum, m) => sum + m.content.length,
    0,
  );
  if (totalChars > MAX_INPUT_CHARS) {
    return {
      ok: false,
      code: "PAYLOAD_TOO_LARGE",
      status: 413,
      message:
        "Le contexte envoyé à Rodium.AI dépasse la taille maximale autorisée par NEXORA.",
      requestId: null,
    };
  }

  const model = options.model?.trim() || config.defaultModel;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 45_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: options.messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 1400,
      }),
      signal: controller.signal,
    });

    const requestId = response.headers.get("x-request-id");
    const rawBody = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiCode = (rawBody?.error?.code as string | undefined) ?? "";
      const apiMessage =
        (rawBody?.error?.message as string | undefined) ??
        `Erreur Rodium.AI (HTTP ${response.status})`;

      if (response.status === 401 || apiCode === "invalid_api_key") {
        return {
          ok: false,
          code: "INVALID_API_KEY",
          status: 401,
          message:
            "Clé API Rodium.AI invalide, expirée ou révoquée. Vérifiez RODIUM_API_KEY.",
          requestId,
        };
      }
      if (apiCode === "api_key_quota_exceeded" || response.status === 402 || response.status === 429) {
        return {
          ok: false,
          code: "QUOTA_EXCEEDED",
          status: 429,
          message:
            "Quota Rodium.AI indisponible ou épuisé. Vérifiez le solde RODI de votre compte.",
          requestId,
        };
      }
      if (apiCode === "model_not_allowed") {
        return {
          ok: false,
          code: "MODEL_NOT_ALLOWED",
          status: 403,
          message: `Le modèle « ${model} » n'est pas autorisé pour cette clé API Rodium.AI.`,
          requestId,
        };
      }
      if (response.status === 503 || apiCode === "maintenance_active") {
        return {
          ok: false,
          code: "MAINTENANCE",
          status: 503,
          message: "Le service Rodium.AI est temporairement en maintenance.",
          requestId,
        };
      }

      return {
        ok: false,
        code: "API_ERROR",
        status: response.status,
        message: apiMessage,
        requestId,
      };
    }

    const content = rawBody?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim().length === 0) {
      return {
        ok: false,
        code: "API_ERROR",
        status: 502,
        message: "Réponse vide ou inattendue renvoyée par Rodium.AI.",
        requestId,
      };
    }

    return {
      ok: true,
      content: content.trim(),
      model: (rawBody?.model as string | undefined) ?? model,
      requestId,
      usage: rawBody?.usage
        ? {
            promptTokens: rawBody.usage.prompt_tokens,
            completionTokens: rawBody.usage.completion_tokens,
            totalTokens: rawBody.usage.total_tokens,
          }
        : undefined,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return {
        ok: false,
        code: "TIMEOUT",
        status: 504,
        message:
          "Délai d'attente dépassé lors de la communication avec Rodium.AI.",
        requestId: null,
      };
    }
    return {
      ok: false,
      code: "API_ERROR",
      status: 502,
      message: "Impossible de joindre l'API Rodium.AI depuis le serveur.",
      requestId: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function listRodiumModels(): Promise<{
  ok: boolean;
  models: string[];
  configured: boolean;
  defaultModel: string;
}> {
  const config = getRodiumConfig();
  try {
    const headers: Record<string, string> = {};
    if (config.configured) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }
    const res = await fetch(`${config.baseUrl}/models`, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        ok: false,
        models: [config.defaultModel],
        configured: config.configured,
        defaultModel: config.defaultModel,
      };
    }
    const data = (await res.json()) as { data?: { id?: string }[] };
    const ids = (data.data ?? [])
      .map((m) => m.id)
      .filter((id): id is string => Boolean(id))
      .slice(0, 30);

    return {
      ok: true,
      models: ids.length > 0 ? ids : [config.defaultModel],
      configured: config.configured,
      defaultModel: config.defaultModel,
    };
  } catch {
    return {
      ok: false,
      models: [config.defaultModel],
      configured: config.configured,
      defaultModel: config.defaultModel,
    };
  }
}
