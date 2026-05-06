import type { Request, Response } from "express";
import { CreateRoleDto, UpdateRoleDto } from "./roles.schema.js";
import { listRoles, createRole, updateRole, deleteRole } from "./roles.service.js";

export async function handleListRoles(_req: Request, res: Response) {
  const roles = await listRoles();
  res.json({ status: "ok", data: roles });
}

export async function handleCreateRole(req: Request, res: Response) {
  const dto = CreateRoleDto.parse(req.body);
  const role = await createRole(dto, req.user?.sub);
  res.status(201).json({ status: "ok", data: role });
}

export async function handleUpdateRole(req: Request, res: Response) {
  const dto = UpdateRoleDto.parse(req.body);
  const role = await updateRole(req.params["id"] as string, dto, req.user?.sub);
  res.json({ status: "ok", data: role });
}

export async function handleDeleteRole(req: Request, res: Response) {
  const result = await deleteRole(req.params["id"] as string, req.user?.sub);
  res.json({ status: "ok", data: result });
}
