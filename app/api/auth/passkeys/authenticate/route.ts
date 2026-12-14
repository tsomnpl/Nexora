import { NextResponse } from "next/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import {
  beginPasskeyAuthentication,
  finishPasskeyAuthentication,
} from "@/lib/auth/passkeys";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await getCurrentUser(request);
    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { error: "Passkeys réservées aux administrateurs Institut." },
        { status: 403 },
      );
    }

    const body = (await request.json()) as {
      phase?: "options" | "verify";
      response?: AuthenticationResponseJSON;
    };

    if (body.phase === "options" || !body.phase) {
      const options = await beginPasskeyAuthentication(user, request);
      return NextResponse.json({ options });
    }

    if (body.phase === "verify" && body.response) {
      const result = await finishPasskeyAuthentication(
        user,
        request,
        body.response,
      );
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur passkey" },
      { status: 400 },
    );
  }
}