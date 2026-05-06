import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth.js";
import { requireFullAuth } from "../../middlewares/requireFullAuth.js";
import {
  listProductsHandler,
  getProductHandler,
  createProductHandler,
  updateProductHandler,
  deleteProductHandler,
} from "./products.controller.js";

export const productsRouter = Router();

productsRouter.use(requireAuth, requireFullAuth);

productsRouter.get("/", listProductsHandler);
productsRouter.get("/:id", getProductHandler);
productsRouter.post("/", createProductHandler);
productsRouter.put("/:id", updateProductHandler);
productsRouter.delete("/:id", deleteProductHandler);
