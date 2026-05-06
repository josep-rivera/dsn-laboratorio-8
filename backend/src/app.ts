import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { jwtDecode } from "./middlewares/jwtDecode.js";
import { authRouter } from "./features/auth/auth.router.js";
import { mfaRouter } from "./features/auth/mfa.router.js";
import { rolesRouter } from "./features/roles/roles.router.js";
import { usersRouter } from "./features/users/users.router.js";
import { productsRouter } from "./features/products/products.router.js";
import { auditRouter } from "./features/audit/audit.router.js";

export const app = express();

app.use(express.json());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});
app.use(jwtDecode);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
app.use("/auth", mfaRouter);
app.use("/roles", rolesRouter);
app.use("/users", usersRouter);
app.use("/products", productsRouter);
app.use("/audit", auditRouter);

app.use(errorHandler);
