import { prisma } from "../../db/client.js";
import { AppError } from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import type { CreateRoleDtoType, UpdateRoleDtoType } from "./roles.schema.js";

export async function listRoles() {
  return prisma.roles.findMany({
    orderBy: { fecha_creacion: "asc" },
    select: { id: true, nombre: true, descripcion: true, fecha_creacion: true },
  });
}

export async function createRole(dto: CreateRoleDtoType, requesterId?: string) {
  const existing = await prisma.roles.findUnique({ where: { nombre: dto.nombre } });
  if (existing) {
    throw new AppError(409, "Role name already exists");
  }
  const role = await prisma.roles.create({
    data: { nombre: dto.nombre, descripcion: dto.descripcion ?? null },
    select: { id: true, nombre: true, descripcion: true, fecha_creacion: true },
  });
  logAction({ userId: requesterId, action: "createRole", recursoTipo: "Roles", recursoId: role.id, resultado: "success" }, { nombre: role.nombre });
  return role;
}

export async function updateRole(id: string, dto: UpdateRoleDtoType, requesterId?: string) {
  const role = await prisma.roles.findUnique({ where: { id } });
  if (!role) {
    throw new AppError(404, "Role not found");
  }
  if (dto.nombre && dto.nombre !== role.nombre) {
    const conflict = await prisma.roles.findUnique({ where: { nombre: dto.nombre } });
    if (conflict) {
      throw new AppError(409, "Role name already exists");
    }
  }
  const updated = await prisma.roles.update({
    where: { id },
    data: {
      ...(dto.nombre !== undefined && { nombre: dto.nombre }),
      ...(dto.descripcion !== undefined && { descripcion: dto.descripcion }),
    },
    select: { id: true, nombre: true, descripcion: true, fecha_creacion: true },
  });
  logAction({ userId: requesterId, action: "updateRole", recursoTipo: "Roles", recursoId: id, resultado: "success" });
  return updated;
}

export async function deleteRole(id: string, requesterId?: string) {
  const role = await prisma.roles.findUnique({ where: { id } });
  if (!role) {
    throw new AppError(404, "Role not found");
  }
  const usageCount = await prisma.usuarioRoles.count({ where: { rol_id: id } });
  if (usageCount > 0) {
    throw new AppError(409, "Role is assigned to users and cannot be deleted");
  }
  await prisma.roles.delete({ where: { id } });
  logAction({ userId: requesterId, action: "deleteRole", recursoTipo: "Roles", recursoId: id, resultado: "success" }, { nombre: role.nombre });
  return { message: "Role deleted successfully" };
}
