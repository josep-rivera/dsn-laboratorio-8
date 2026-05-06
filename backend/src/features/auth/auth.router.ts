import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireFullAuth } from "../../middlewares/requireFullAuth.js";
import { requireRole } from "../../middlewares/requireRole.js";
import { RegisterDto, LoginDto } from "./auth.schema.js";
import { registerUser, loginUser, reactivateUser } from "./auth.service.js";

export const authRouter = Router();

authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const dto = RegisterDto.parse(req.body);
    const user = await registerUser(dto);
    res.status(201).json({ status: "ok", data: user });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const dto = LoginDto.parse(req.body);
    const result = await loginUser(dto);
    res.json({ status: "ok", data: result });
  })
);

authRouter.post(
  "/reactivate/:userId",
  requireFullAuth,
  requireRole("Admin"),
  asyncHandler(async (req, res) => {
    const result = await reactivateUser(req.params["userId"] as string, req.user?.sub);
    res.json({ status: "ok", data: result });
  })
);
