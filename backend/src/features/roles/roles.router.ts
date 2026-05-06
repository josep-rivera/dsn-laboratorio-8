import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireFullAuth } from "../../middlewares/requireFullAuth.js";
import { requireRole } from "../../middlewares/requireRole.js";
import {
  handleListRoles,
  handleCreateRole,
  handleUpdateRole,
  handleDeleteRole,
} from "./roles.controller.js";

export const rolesRouter = Router();

rolesRouter.get("/", requireFullAuth, asyncHandler(handleListRoles));
rolesRouter.post("/", requireFullAuth, requireRole("Admin"), asyncHandler(handleCreateRole));
rolesRouter.put("/:id", requireFullAuth, requireRole("Admin"), asyncHandler(handleUpdateRole));
rolesRouter.delete("/:id", requireFullAuth, requireRole("Admin"), asyncHandler(handleDeleteRole));
