import type { Request, Response } from "express";
import { z } from "zod";
import { UpdateUserDto, AssignRoleDto } from "./users.schema.js";
import { listUsers, getUser, updateUser, deleteUser, assignRole, removeRole } from "./users.service.js";

const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export async function handleListUsers(req: Request, res: Response) {
  const { page, limit } = PaginationSchema.parse(req.query);
  const result = await listUsers(page, limit);
  res.json({ status: "ok", data: result });
}

export async function handleGetUser(req: Request, res: Response) {
  const user = await getUser(req.params["id"] as string);
  res.json({ status: "ok", data: user });
}

export async function handleUpdateUser(req: Request, res: Response) {
  const dto = UpdateUserDto.parse(req.body);
  const user = await updateUser(req.params["id"] as string, dto, req.user?.sub);
  res.json({ status: "ok", data: user });
}

export async function handleDeleteUser(req: Request, res: Response) {
  const requesterId = req.user!.sub;
  const result = await deleteUser(req.params["id"] as string, requesterId);
  res.json({ status: "ok", data: result });
}

export async function handleAssignRole(req: Request, res: Response) {
  const dto = AssignRoleDto.parse(req.body);
  const assignedBy = req.user!.sub;
  const result = await assignRole(req.params["id"] as string, dto.rolId, assignedBy);
  res.status(201).json({ status: "ok", data: result });
}

export async function handleRemoveRole(req: Request, res: Response) {
  const result = await removeRole(req.params["id"] as string, req.params["rolId"] as string, req.user?.sub);
  res.json({ status: "ok", data: result });
}
