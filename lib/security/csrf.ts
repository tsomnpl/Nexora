import { AuthorizationError } from "@/lib/permissions/rbac";

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function assertSameOriginWrite(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return;
  }

  // Intentionnel : une requête SANS Sec-Fetch-Site n'est pas refusée
  // (clients locaux, outils, certains proxys). On bloque uniquement les
  // écritures explicitement marquées cross-site / same-site.
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new AuthorizationError(
      403,
      "CSRF_BLOCKED",
      "Requête inter-site refusée pour des raisons de sécurité.",
    );
  }
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): void {
  const now = Date.now();
  const current = rateBuckets.get(key);

  if (!current || now > current.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (current.count >= maxRequests) {
    throw new AuthorizationError(
      429,
      "RATE_LIMITED",
      "Limite de requêtes atteinte. Veuillez patienter avant de réessayer.",
    );
  }

  current.count += 1;
}
