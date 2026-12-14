import { redirect } from "next/navigation";
import { History } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { isAdmin } from "@/lib/permissions/rbac";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!isAdmin(user)) redirect("/dashboard");

  const prisma = await getPrisma();
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
          Journal d&apos;activité & traçabilité
        </h1>
        <p className="text-sm text-[#64748B]">
          Toutes les opérations critiques sont journalisées sans jamais enregistrer de secrets, mots de passe ou clés API.
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
            <History className="h-4 w-4 text-[#00A8B8]" />
            Derniers événements d&apos;audit ({logs.length})
          </CardTitle>
          <CardDescription>
            Horodatage GMT (Africa/Lome, UTC+0). Réservé exclusivement aux administrateurs.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-[#F8FAFC]">
              <TableRow>
                <TableHead>Date (GMT / Lomé)</TableHead>
                <TableHead>Acteur</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entité</TableHead>
                <TableHead>Détails nettoyés</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    Aucune entrée dans le journal.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs font-mono text-slate-600 whitespace-nowrap">
                      {log.createdAt.toISOString().slice(0, 19).replace("T", " ")} GMT
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900">
                        {log.actorEmail ?? "Système"}
                      </div>
                      {log.actorRole && (
                        <div className="text-[10px] text-slate-500">
                          {log.actorRole}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">
                      {log.entityType}
                      {log.entityId ? ` (${log.entityId.slice(0, 14)})` : ""}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate font-mono text-[11px] text-slate-500">
                      {JSON.stringify(log.metadata ?? {})}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
