import { generate, verify, generateSecret as genSecret } from "otplib";

const PERIOD = 3600; // 1 hour — for testing

export function generateSecret(): string {
  return genSecret();
}

export function generateOtpauthUrl(email: string, secret: string): string {
  const label = encodeURIComponent(`TechStore:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=TechStore&period=${PERIOD}`;
}

export async function verifyToken(secret: string, token: string): Promise<boolean> {
  const result = await verify({ secret, token, algorithm: "sha1", digits: 6, period: PERIOD });
  return result.valid;
}
