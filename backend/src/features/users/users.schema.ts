import { z } from "zod";

export const UpdateUserDto = z.object({
  nombre_completo: z.string().min(1).max(200).optional(),
  activo: z.boolean().optional(),
});

export const AssignRoleDto = z.object({
  rolId: z.string().uuid(),
});

export type UpdateUserDtoType = z.infer<typeof UpdateUserDto>;
export type AssignRoleDtoType = z.infer<typeof AssignRoleDto>;
