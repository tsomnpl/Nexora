import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { deletePasskey, listUserPasskeys } from "@/lib/auth/passkeys";

export async function GET(request: Request) {
  const user = await getCurrentUser(request);
  if (!user || !isAdmin(user)) {
    return NextResponse.json({ error: "Réservé aux administrateurs." }, { status: 403 });
  }
  const passkeys = await listUserPasskeys(user.id);
  return NextResponse.json({
    passkeys: passkeys.map((p) => ({
      ...p,
      lastUsedAt: p.lastUsedAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}

export async function DELETE(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await getCurrentUser(request);
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: "Réservé aux administrateurs." }, { status: 403 });
    }
    const { id } = (await request.json()) as { id?: string };
    if (!id) {
      return NextResponse.json({ error: "id requis" }, { status: 400 });
    }
    await deletePasskey(user, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 400 },
    );
  }
}
