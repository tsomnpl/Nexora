export function isClerkConfigured(): boolean {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
  const sk = process.env.CLERK_SECRET_KEY?.trim() ?? "";
  return pk.startsWith("pk_") && sk.startsWith("sk_");
}

export function isRodiumConfigured(): boolean {
  const key =
    process.env.RODIUM_API_KEY?.trim() ||
    process.env.RODIUMAI_API_KEY?.trim() ||
    "";
  return key.length > 0;
}

export function getRodiumConfig() {
  const apiKey =
    process.env.RODIUM_API_KEY?.trim() ||
    process.env.RODIUMAI_API_KEY?.trim() ||
    "";
  const baseUrl = (
    process.env.RODIUM_BASE_URL?.trim() || "https://api.rodiumai.io/v1"
  ).replace(/\/+$/, "");
  const defaultModel = process.env.RODIUM_MODEL?.trim() || "rodium/auto";

  return {
    configured: apiKey.length > 0,
    apiKey,
    baseUrl,
    defaultModel,
  };
}
