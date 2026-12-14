// Clé publique Clerk (publishable key non secrète) — instance Development « topical-grui-7581 ».
// Surchargeable par NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY en production (ex: pk_live_...).
const DEFAULT_CLERK_PUBLISHABLE_KEY =
  "pk_test_dG9waWNhbC1ncnVpLTc1ODEuY2xlcmsuYWNjb3VudHMuZGV2JA";

export function getClerkPublishableKey(): string {
  return (
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    DEFAULT_CLERK_PUBLISHABLE_KEY
  );
}

export function isClerkConfigured(): boolean {
  const pk = getClerkPublishableKey();
  const sk = process.env.CLERK_SECRET_KEY?.trim() ?? "";
  return pk.startsWith("pk_") && sk.startsWith("sk_");
}

/** App publiée / hébergée par Cursor (identité Cursor déjà vérifiée en amont). */
export function isCursorHostedApp(): boolean {
  return Boolean(process.env.CURSOR_APP_ID?.trim());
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
