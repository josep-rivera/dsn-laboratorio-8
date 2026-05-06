import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth.js";
import { requireFullAuth } from "../../middlewares/requireFullAuth.js";
import { requireRole } from "../../middlewares/requireRole.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { listAuditLogs } from "./audit.service.js";
import { AppError } from "../../utils/AppError.js";
import { z } from "zod";

export const auditRouter = Router();

const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

auditRouter.get(
  "/",
  requireAuth,
  requireFullAuth,
  requireRole("Admin"),
  asyncHandler(async (req, res) => {
    if (!req.user) throw new AppError(401, "Authentication required");
    const { page, limit } = PaginationSchema.parse(req.query);
    const result = await listAuditLogs({ page, limit });
    res.json(result);
  })
);
