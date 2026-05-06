import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middlewares/requireAuth.js";
import { MfaVerifyDto } from "./mfa.schema.js";
import { setupMfa, verifyMfa } from "./mfa.service.js";

export const mfaRouter = Router();

mfaRouter.post(
  "/mfa/setup",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user!.sub;
    const result = await setupMfa(userId);
    res.json({ status: "ok", data: result });
  })
);

mfaRouter.post(
  "/mfa/verify",
  requireAuth,
  asyncHandler(async (req, res) => {
    const dto = MfaVerifyDto.parse(req.body);
    const userId = req.user!.sub;
    const result = await verifyMfa(userId, dto.token);
    res.json({ status: "ok", data: result });
  })
);
