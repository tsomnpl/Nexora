import { NextResponse } from "next/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import {
  beginPasskeyRegistration,
  finishPasskeyRegistration,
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
      response?: RegistrationResponseJSON;
      deviceLabel?: string;
    };

    if (body.phase === "options" || !body.phase) {
      const options = await beginPasskeyRegistration(user, request);
      return NextResponse.json({ options });
    }

    if (body.phase === "verify" && body.response) {
      const created = await finishPasskeyRegistration(
        user,
        request,
        body.response,
        body.deviceLabel,
      );
      return NextResponse.json({
        ok: true,
        passkey: {
          id: created.id,
          deviceLabel: created.deviceLabel,
          createdAt: created.createdAt.toISOString(),
        },
      });
    }

    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur passkey" },
      { status: 400 },
    );
  }
}
