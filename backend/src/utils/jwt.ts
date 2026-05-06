import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

export interface JWTPayload {
  sub: string;
  tiendaId: string | null;
  roleIds?: string[];
  mfaVerified: boolean;
}

const secret = new TextEncoder().encode(env.JWT_SECRET);
const alg = "HS256";

export async function signPartialJwt(userId: string, tiendaId: string | null): Promise<string> {
  return new SignJWT({ tiendaId, mfaVerified: false })
    .setProtectedHeader({ alg })
    .setSubject(userId)
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(secret);
}

export async function signFullJwt(
  userId: string,
  tiendaId: string | null,
  roleIds: string[]
): Promise<string> {
  return new SignJWT({ tiendaId, roleIds, mfaVerified: true })
    .setProtectedHeader({ alg })
    .setSubject(userId)
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(secret);
}

export async function verifyJwt(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, secret, { algorithms: [alg] });
  const p = payload as Record<string, unknown>;
  const roleIds = p["roleIds"] as string[] | undefined;
  const result: JWTPayload = {
    sub: payload.sub as string,
    tiendaId: (p["tiendaId"] as string | null) ?? null,
    mfaVerified: (p["mfaVerified"] as boolean) ?? false,
  };
  if (roleIds !== undefined) {
    result.roleIds = roleIds;
  }
  return result;
}
