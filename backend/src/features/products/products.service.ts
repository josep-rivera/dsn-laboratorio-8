/*
 * Manual ABAC verification scenarios to test:
 *
 * SELECT:
 *   - Admin sees products from all tiendas
 *   - Auditor sees products from all tiendas
 *   - Gerente/Empleado see only their own tienda
 *
 * INSERT:
 *   - Admin can create in any tienda with es_premium=true
 *   - Gerente can create in own tienda with es_premium=true
 *   - Empleado can create in own tienda with es_premium=false only
 *   - Empleado creating es_premium=true → 403
 *   - Auditor → 403
 *
 * UPDATE:
 *   - Admin can update all fields including categoria
 *   - Gerente can update all fields EXCEPT categoria
 *   - Gerente updating categoria → 403
 *   - Empleado can only update stock field
 *   - Empleado updating nombre → 403
 *   - Updating product in another tienda → 403 for Gerente/Empleado
 *
 * DELETE:
 *   - Admin can delete any product
 *   - Gerente can delete non-premium in own tienda
 *   - Gerente deleting es_premium=true → 403
 *   - Gerente deleting from another tienda → 403
 *   - Empleado → 403
 *   - Auditor → 403
 */

import { prisma } from "../../db/client.js";
import { AppError } from "../../utils/AppError.js";
import { evaluateAbac } from "../../utils/abac.js";
import { logAction } from "../../utils/audit.js";
import type { CreateProductDtoType, UpdateProductDtoType } from "./products.schema.js";
import type { JWTPayload } from "../../utils/jwt.js";
import type { Prisma } from "@prisma/client";

async function resolveRoleName(roleIds: string[]): Promise<string> {
  if (roleIds.length === 0) throw new AppError(403, "No roles assigned");
  const roles = await prisma.roles.findMany({
    where: { id: { in: roleIds } },
    select: { nombre: true },
  });
  if (roles.length === 0) throw new AppError(403, "No valid roles found");
  return roles[0]!.nombre;
}

export async function listProducts(user: JWTPayload, page = 1, limit = 20) {
  const roleIds = user.roleIds ?? [];
  const roleName = await resolveRoleName(roleIds);

  const where =
    roleName === "Admin" || roleName === "Auditor"
      ? {}
      : { tienda_id: user.tiendaId ?? "" };

  const skip = (page - 1) * limit;
  const [total, data] = await Promise.all([
    prisma.productos.count({ where }),
    prisma.productos.findMany({
      where,
      orderBy: { fecha_creacion: "asc" },
      skip,
      take: limit,
    }),
  ]);

  return { data, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getProduct(id: string, user: JWTPayload) {
  const roleIds = user.roleIds ?? [];
  const roleName = await resolveRoleName(roleIds);
  const product = await prisma.productos.findUnique({ where: { id } });
  if (!product) throw new AppError(404, "Product not found");

  const allowed = evaluateAbac({
    roleName,
    operation: "SELECT",
    product: { tienda_id: product.tienda_id, es_premium: product.es_premium },
    user: { tiendaId: user.tiendaId, roleName },
  });
  if (!allowed) throw new AppError(403, "Forbidden");
  return product;
}

export async function createProduct(dto: CreateProductDtoType, user: JWTPayload) {
  const roleIds = user.roleIds ?? [];
  const roleName = await resolveRoleName(roleIds);

  const allowed = evaluateAbac({
    roleName,
    operation: "INSERT",
    product: { tienda_id: dto.tienda_id, es_premium: dto.es_premium ?? false },
    user: { tiendaId: user.tiendaId, roleName },
  });
  if (!allowed) throw new AppError(403, "Forbidden");

  const createData: Prisma.ProductosUncheckedCreateInput = {
    nombre: dto.nombre,
    precio: dto.precio,
    stock: dto.stock,
    tienda_id: dto.tienda_id,
    es_premium: dto.es_premium !== undefined ? dto.es_premium : false,
    creado_por: user.sub,
    categoria: dto.categoria !== undefined ? dto.categoria : "",
    descripcion: dto.descripcion !== undefined ? dto.descripcion : null,
  };

  const product = await prisma.productos.create({ data: createData });

  logAction(
    { userId: user.sub, action: "createProduct", recursoTipo: "Productos", recursoId: product.id, resultado: "success" },
    { nombre: product.nombre, tienda_id: product.tienda_id }
  );

  return product;
}

export async function updateProduct(id: string, dto: UpdateProductDtoType, user: JWTPayload) {
  const roleIds = user.roleIds ?? [];
  const roleName = await resolveRoleName(roleIds);
  const product = await prisma.productos.findUnique({ where: { id } });
  if (!product) throw new AppError(404, "Product not found");

  const updateFields = Object.keys(dto);

  const allowed = evaluateAbac({
    roleName,
    operation: "UPDATE",
    product: { tienda_id: product.tienda_id, es_premium: product.es_premium },
    user: { tiendaId: user.tiendaId, roleName },
    updateFields,
  });
  if (!allowed) throw new AppError(403, "Forbidden");

  const updated = await prisma.productos.update({
    where: { id },
    data: {
      ...(dto.nombre !== undefined && { nombre: dto.nombre }),
      ...(dto.descripcion !== undefined && { descripcion: dto.descripcion }),
      ...(dto.precio !== undefined && { precio: dto.precio }),
      ...(dto.stock !== undefined && { stock: dto.stock }),
      ...(dto.categoria !== undefined && { categoria: dto.categoria }),
      ...(dto.tienda_id !== undefined && { tienda_id: dto.tienda_id }),
      ...(dto.es_premium !== undefined && { es_premium: dto.es_premium }),
    },
  });

  logAction(
    { userId: user.sub, action: "updateProduct", recursoTipo: "Productos", recursoId: id, resultado: "success" },
    { fields: updateFields }
  );

  return updated;
}

export async function deleteProduct(id: string, user: JWTPayload) {
  const roleIds = user.roleIds ?? [];
  const roleName = await resolveRoleName(roleIds);
  const product = await prisma.productos.findUnique({ where: { id } });
  if (!product) throw new AppError(404, "Product not found");

  const allowed = evaluateAbac({
    roleName,
    operation: "DELETE",
    product: { tienda_id: product.tienda_id, es_premium: product.es_premium },
    user: { tiendaId: user.tiendaId, roleName },
  });
  if (!allowed) throw new AppError(403, "Forbidden");

  await prisma.productos.delete({ where: { id } });

  logAction(
    { userId: user.sub, action: "deleteProduct", recursoTipo: "Productos", recursoId: id, resultado: "success" },
    { nombre: product.nombre }
  );

  return { message: "Product deleted successfully" };
}
