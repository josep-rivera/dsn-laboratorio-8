import type { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./products.service.js";
import { CreateProductSchema, UpdateProductSchema } from "./products.schema.js";
import { AppError } from "../../utils/AppError.js";

const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listProductsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");
  const { page, limit } = PaginationSchema.parse(req.query);
  const result = await listProducts(req.user, page, limit);
  res.json(result);
});

export const getProductHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");
  const product = await getProduct(req.params["id"] as string, req.user);
  res.json(product);
});

export const createProductHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");
  const dto = CreateProductSchema.parse(req.body);
  const product = await createProduct(dto, req.user);
  res.status(201).json(product);
});

export const updateProductHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");
  const dto = UpdateProductSchema.parse(req.body);
  const product = await updateProduct(req.params["id"] as string, dto, req.user);
  res.json(product);
});

export const deleteProductHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");
  const result = await deleteProduct(req.params["id"] as string, req.user);
  res.json(result);
});
