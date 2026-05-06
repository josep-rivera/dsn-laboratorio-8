import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

export function requireFullAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, "Authentication required"));
    return;
  }
  if (!req.user.mfaVerified) {
    next(new AppError(403, "MFA verification required"));
    return;
  }
  next();
}
