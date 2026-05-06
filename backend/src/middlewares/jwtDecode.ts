import type { NextFunction, Request, Response } from "express";
import { verifyJwt } from "../utils/jwt.js";

export async function jwtDecode(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    next();
    return;
  }
  const token = authHeader.slice(7);
  try {
    req.user = await verifyJwt(token);
  } catch {
    // Invalid token — leave req.user undefined; downstream auth guards will reject
  }
  next();
}
