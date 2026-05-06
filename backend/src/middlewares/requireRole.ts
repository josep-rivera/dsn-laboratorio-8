import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/client.js";
import { AppError } from "../utils/AppError.js";

export function requireRole(...roleNames: string[]) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const user = req.user;
    if (!user) {
      next(new AppError(401, "Authentication required"));
      return;
    }
    if (!user.roleIds || user.roleIds.length === 0) {
      next(new AppError(403, "Insufficient permissions"));
      return;
    }
    const matchingRoles = await prisma.roles.findMany({
      where: {
        id: { in: user.roleIds },
        nombre: { in: roleNames },
      },
      select: { id: true },
    });
    if (matchingRoles.length === 0) {
      next(new AppError(403, "Insufficient permissions"));
      return;
    }
    next();
  };
}
