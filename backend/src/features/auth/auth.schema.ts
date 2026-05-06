import { z } from "zod";

const passwordPolicy = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine((v) => /[A-Z]/.test(v), "Password must contain at least one uppercase letter")
  .refine((v) => /[0-9]/.test(v), "Password must contain at least one number")
  .refine(
    (v) => /[^A-Za-z0-9]/.test(v),
    "Password must contain at least one special character"
  );

export const RegisterDto = z.object({
  email: z.string().email(),
  password: passwordPolicy,
  nombre_completo: z.string().min(1),
  tienda_id: z.string().uuid().optional(),
});

export const LoginDto = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterDtoType = z.infer<typeof RegisterDto>;
export type LoginDtoType = z.infer<typeof LoginDto>;
