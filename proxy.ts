import { NextResponse, type NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  getClerkPublishableKey,
  isClerkConfigured,
  isCursorHostedApp,
} from "@/lib/auth/config";

const PUBLIC_PATTERNS = [
  /^\/$/,
  /^\/sign-in(\/.*)?$/,
  /^\/sign-up(\/.*)?$/,
  /^\/legal\/.*$/,
  /^\/public(\/.*)?$/,
  /^\/evenements(\/.*)?$/,
  /^\/communautes(\/.*)?$/,
  /^\/institut(\/.*)?$/,
  /^\/proposer(\/.*)?$/,
  /^\/support\/suivi(\/.*)?$/,
  /^\/api\/public\/.*$/,
  /^\/api\/support\/tickets$/,
  /^\/api\/support\/tickets\/guest$/,
  /^\/api\/webhooks\/clerk(\/.*)?$/,
  /^\/api\/health(\/.*)?$/,
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATTERNS.some((pattern) => pattern.test(pathname));
}

function hasCursorIdentityHeader(req: NextRequest): boolean {
  const v2 = req.headers.get("x-cursor-identity-v2");
  const v1 = req.headers.get("x-cursor-identity");
  return Boolean((v2 && v2.length > 0) || (v1 && v1.length > 0));
}

const clerkHandler = clerkMiddleware(
  async (auth, req) => {
    if (!isPublicPath(req.nextUrl.pathname)) {
      await auth.protect();
    }
  },
  { publishableKey: getClerkPublishableKey() },
);

export default function proxy(req: NextRequest, event: unknown) {
  if (!isClerkConfigured()) {
    return NextResponse.next();
  }

  // Sur une app privée Cursor, le gate a déjà authentifié le viewer.
  // Forcer Clerk ici provoque une boucle sign-in ↔ dashboard.
  // getCurrentUser résout alors la session Clerk (si cookie) OU l'identité Cursor.
  if (isCursorHostedApp() || hasCursorIdentityHeader(req)) {
    return NextResponse.next();
  }

  return clerkHandler(req, event as never);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
