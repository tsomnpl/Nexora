import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listMyTickets } from "@/lib/support/tickets";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }
    const tickets = await listMyTickets(user);
    return NextResponse.json({ tickets });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 },
    );
  }
}
