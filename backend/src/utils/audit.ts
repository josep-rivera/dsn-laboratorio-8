import type { Prisma } from "@prisma/client";
import { prisma } from "../db/client.js";

export function logAction(
  base: {
    userId: string | undefined;
    action: string;
    recursoTipo: string;
    recursoId: string | undefined;
    resultado: string;
  },
  detalle?: Prisma.InputJsonValue
): void {
  const data: Prisma.AuditLogsUncheckedCreateInput = {
    usuario_id: base.userId !== undefined ? base.userId : null,
    accion: base.action,
    recurso_tipo: base.recursoTipo,
    recurso_id: base.recursoId !== undefined ? base.recursoId : null,
    resultado: base.resultado,
  };

  if (detalle !== undefined) {
    data.detalle = detalle;
  }

  prisma.auditLogs
    .create({ data })
    .catch(() => {
      // fire-and-forget: audit failures must never propagate
    });
}
