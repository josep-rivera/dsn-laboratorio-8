import { z } from "zod";

export const CreateRoleDto = z.object({
  nombre: z.string().min(1).max(100),
  descripcion: z.string().max(500).optional(),
});

export const UpdateRoleDto = z.object({
  nombre: z.string().min(1).max(100).optional(),
  descripcion: z.string().max(500).optional(),
});

export type CreateRoleDtoType = z.infer<typeof CreateRoleDto>;
export type UpdateRoleDtoType = z.infer<typeof UpdateRoleDto>;
