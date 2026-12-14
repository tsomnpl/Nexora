import { NextResponse } from "next/server";
import { requireAuth, requireRole, handleApiError } from "@/lib/permissions/rbac";
import { listRodiumModels } from "@/lib/ai/rodium";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);
    const info = await listRodiumModels();
    return NextResponse.json(info);
  } catch (error) {
    return handleApiError(error);
  }
}
