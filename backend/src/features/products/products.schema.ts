import { z } from "zod";

export const CreateProductSchema = z.object({
  nombre: z.string().min(1),
  descripcion: z.string().optional(),
  precio: z.number().positive(),
  stock: z.number().int().min(0),
  categoria: z.string().optional(),
  tienda_id: z.string().uuid(),
  es_premium: z.boolean().default(false),
});

export const UpdateProductSchema = z.object({
  nombre: z.string().min(1).optional(),
  descripcion: z.string().optional(),
  precio: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  categoria: z.string().optional(),
  tienda_id: z.string().uuid().optional(),
  es_premium: z.boolean().optional(),
});

export type CreateProductDtoType = z.infer<typeof CreateProductSchema>;
export type UpdateProductDtoType = z.infer<typeof UpdateProductSchema>;
