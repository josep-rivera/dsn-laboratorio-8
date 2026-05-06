import { prisma } from "../../db/client.js";

interface ListAuditLogsParams {
  page: number;
  limit: number;
}

export async function listAuditLogs({ page, limit }: ListAuditLogsParams) {
  const skip = (page - 1) * limit;
  const [total, logs] = await Promise.all([
    prisma.auditLogs.count(),
    prisma.auditLogs.findMany({
      skip,
      take: limit,
      orderBy: { fecha: "desc" },
      select: {
        id: true,
        usuario_id: true,
        accion: true,
        recurso_tipo: true,
        recurso_id: true,
        detalle: true,
        resultado: true,
        fecha: true,
      },
    }),
  ]);

  return {
    data: logs,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  };
}
