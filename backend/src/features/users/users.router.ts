import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireFullAuth } from "../../middlewares/requireFullAuth.js";
import { requireRole } from "../../middlewares/requireRole.js";
import {
  handleListUsers,
  handleGetUser,
  handleUpdateUser,
  handleDeleteUser,
  handleAssignRole,
  handleRemoveRole,
} from "./users.controller.js";

export const usersRouter = Router();

usersRouter.use(requireFullAuth, requireRole("Admin"));

usersRouter.get("/", asyncHandler(handleListUsers));
usersRouter.get("/:id", asyncHandler(handleGetUser));
usersRouter.put("/:id", asyncHandler(handleUpdateUser));
usersRouter.delete("/:id", asyncHandler(handleDeleteUser));

usersRouter.post("/:id/roles", asyncHandler(handleAssignRole));
usersRouter.delete("/:id/roles/:rolId", asyncHandler(handleRemoveRole));
