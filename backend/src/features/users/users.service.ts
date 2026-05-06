import { prisma } from "../../db/client.js";
import { AppError } from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import type { UpdateUserDtoType } from "./users.schema.js";
import type { Prisma } from "@prisma/client";

const USER_SELECT = {
  id: true,
  email: true,
  nombre_completo: true,
  tienda_id: true,
  mfa_habilitado: true,
  activo: true,
  failed_attempts: true,
  fecha_creacion: true,
  usuario_roles: {
    select: {
      rol: { select: { id: true, nombre: true } },
      fecha_asignacion: true,
    },
  },
} as const;

export async function listUsers(page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, data] = await Promise.all([
    prisma.usuarios.count(),
    prisma.usuarios.findMany({
      orderBy: { fecha_creacion: "asc" },
      skip,
      take: limit,
      select: USER_SELECT,
    }),
  ]);
  return { data, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getUser(id: string) {
  const user = await prisma.usuarios.findUnique({ where: { id }, select: USER_SELECT });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  return user;
}

export async function updateUser(id: string, dto: UpdateUserDtoType, requesterId?: string) {
  const user = await prisma.usuarios.findUnique({ where: { id } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  const data: Prisma.UsuariosUncheckedUpdateInput = {};
  if (dto.nombre_completo !== undefined) {
    data.nombre_completo = dto.nombre_completo;
  }
  if (dto.activo !== undefined) {
    data.activo = dto.activo;
  }
  const updated = await prisma.usuarios.update({
    where: { id },
    data,
    select: USER_SELECT,
  });
  logAction({ userId: requesterId, action: "updateUser", recursoTipo: "Usuarios", recursoId: id, resultado: "success" });
  return updated;
}

export async function deleteUser(id: string, requesterId: string) {
  if (id === requesterId) {
    throw new AppError(403, "Cannot delete your own account");
  }
  const user = await prisma.usuarios.findUnique({ where: { id } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  await prisma.usuarios.delete({ where: { id } });
  logAction({ userId: requesterId, action: "deleteUser", recursoTipo: "Usuarios", recursoId: id, resultado: "success" });
  return { message: "User deleted successfully" };
}

export async function assignRole(userId: string, rolId: string, assignedBy: string) {
  const user = await prisma.usuarios.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  const role = await prisma.roles.findUnique({ where: { id: rolId } });
  if (!role) {
    throw new AppError(404, "Role not found");
  }
  const existing = await prisma.usuarioRoles.findFirst({
    where: { usuario_id: userId, rol_id: rolId },
  });
  if (existing) {
    throw new AppError(409, "Role already assigned to this user");
  }
  await prisma.usuarioRoles.create({
    data: { usuario_id: userId, rol_id: rolId, asignado_por: assignedBy },
  });
  logAction({ userId: assignedBy, action: "assignRole", recursoTipo: "UsuarioRoles", recursoId: userId, resultado: "success" }, { rolId });
  return { message: "Role assigned successfully" };
}

export async function removeRole(userId: string, rolId: string, requesterId?: string) {
  const user = await prisma.usuarios.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  const assignment = await prisma.usuarioRoles.findFirst({
    where: { usuario_id: userId, rol_id: rolId },
  });
  if (!assignment) {
    throw new AppError(404, "Role assignment not found");
  }
  await prisma.usuarioRoles.delete({ where: { id: assignment.id } });
  logAction({ userId: requesterId, action: "removeRole", recursoTipo: "UsuarioRoles", recursoId: userId, resultado: "success" }, { rolId });
  return { message: "Role removed successfully" };
}
