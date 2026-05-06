import { prisma } from "../../db/client.js";
import { AppError } from "../../utils/AppError.js";
import { encryptSecret, decryptSecret } from "../../utils/crypto.js";
import { generateSecret, generateOtpauthUrl, verifyToken } from "../../utils/totp.js";
import { signFullJwt } from "../../utils/jwt.js";
import { logAction } from "../../utils/audit.js";

const MAX_MFA_ATTEMPTS = 3;

export async function setupMfa(userId: string) {
  const user = await prisma.usuarios.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  const secret = generateSecret();
  const encrypted = encryptSecret(secret);
  await prisma.usuarios.update({
    where: { id: userId },
    data: { mfa_secret: encrypted, mfa_habilitado: true },
  });
  logAction({ userId, action: "mfa-setup", recursoTipo: "Usuarios", recursoId: userId, resultado: "success" });
  const otpauthUrl = generateOtpauthUrl(user.email, secret);
  return { otpauthUrl };
}

export async function verifyMfa(userId: string, token: string) {
  const user = await prisma.usuarios.findUnique({
    where: { id: userId },
    include: { usuario_roles: { select: { rol_id: true } } },
  });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  if (!user.activo) {
    throw new AppError(403, "Account is locked");
  }
  if (!user.mfa_secret) {
    throw new AppError(400, "MFA not configured");
  }

  const secret = decryptSecret(user.mfa_secret);
  const valid = await verifyToken(secret, token);

  if (!valid) {
    const newAttempts = user.failed_attempts + 1;
    if (newAttempts >= MAX_MFA_ATTEMPTS) {
      await prisma.usuarios.update({
        where: { id: userId },
        data: { failed_attempts: newAttempts, activo: false },
      });
      logAction({ userId, action: "mfa-verify-fail-lockout", recursoTipo: "Usuarios", recursoId: userId, resultado: "failure" });
      throw new AppError(403, "Account locked due to too many failed MFA attempts");
    }
    await prisma.usuarios.update({
      where: { id: userId },
      data: { failed_attempts: newAttempts },
    });
    logAction({ userId, action: "mfa-verify-fail", recursoTipo: "Usuarios", recursoId: userId, resultado: "failure" });
    throw new AppError(401, "Invalid TOTP token");
  }

  await prisma.usuarios.update({
    where: { id: userId },
    data: { failed_attempts: 0 },
  });

  const roleIds = user.usuario_roles.map((r) => r.rol_id);
  const jwtToken = await signFullJwt(userId, user.tienda_id, roleIds);
  logAction({ userId, action: "mfa-verify", recursoTipo: "Usuarios", recursoId: userId, resultado: "success" });
  return { token: jwtToken };
}
