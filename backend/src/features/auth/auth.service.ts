import { prisma } from "../../db/client.js";
import { AppError } from "../../utils/AppError.js";
import { comparePassword, hashPassword } from "../../utils/password.js";
import { signPartialJwt } from "../../utils/jwt.js";
import { logAction } from "../../utils/audit.js";
import type { RegisterDtoType, LoginDtoType } from "./auth.schema.js";

const MAX_FAILED_ATTEMPTS = 5;

export async function registerUser(dto: RegisterDtoType) {
  const existing = await prisma.usuarios.findUnique({ where: { email: dto.email } });
  if (existing) {
    throw new AppError(409, "Email already in use");
  }
  const password_hash = await hashPassword(dto.password);
  const user = await prisma.usuarios.create({
    data: {
      email: dto.email,
      password_hash,
      nombre_completo: dto.nombre_completo,
      tienda_id: dto.tienda_id ?? "",
    },
    select: { id: true, email: true, nombre_completo: true, fecha_creacion: true },
  });
  logAction({ userId: user.id, action: "register", recursoTipo: "Usuarios", recursoId: user.id, resultado: "success" });
  return user;
}

export async function loginUser(dto: LoginDtoType) {
  const user = await prisma.usuarios.findUnique({ where: { email: dto.email } });
  if (!user) {
    throw new AppError(401, "Invalid credentials");
  }
  if (!user.activo) {
    throw new AppError(403, "Account is locked or inactive");
  }

  const valid = await comparePassword(dto.password, user.password_hash);
  if (!valid) {
    const newAttempts = user.failed_attempts + 1;
    if (newAttempts >= MAX_FAILED_ATTEMPTS) {
      await prisma.usuarios.update({
        where: { id: user.id },
        data: { failed_attempts: newAttempts, activo: false },
      });
      logAction({ userId: user.id, action: "login-lockout", recursoTipo: "Usuarios", recursoId: user.id, resultado: "failure" });
      throw new AppError(403, "Account locked due to too many failed attempts");
    }
    await prisma.usuarios.update({
      where: { id: user.id },
      data: { failed_attempts: newAttempts },
    });
    logAction({ userId: user.id, action: "login-fail", recursoTipo: "Usuarios", recursoId: user.id, resultado: "failure" });
    throw new AppError(401, "Invalid credentials");
  }

  await prisma.usuarios.update({
    where: { id: user.id },
    data: { failed_attempts: 0 },
  });

  const token = await signPartialJwt(user.id, user.tienda_id);
  logAction({ userId: user.id, action: "login", recursoTipo: "Usuarios", recursoId: user.id, resultado: "success" });
  return { token, mfaRequired: true };
}

export async function reactivateUser(userId: string, requesterId?: string) {
  const user = await prisma.usuarios.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  await prisma.usuarios.update({
    where: { id: userId },
    data: { activo: true, failed_attempts: 0 },
  });
  logAction({ userId: requesterId, action: "reactivateUser", recursoTipo: "Usuarios", recursoId: userId, resultado: "success" });
  return { message: "User reactivated successfully" };
}
