/*
 * ABAC Policy Matrix
 *
 * SELECT:
 *   Admin    → all products
 *   Gerente  → only tienda_id === user.tiendaId
 *   Empleado → only tienda_id === user.tiendaId
 *   Auditor  → all products (read-only)
 *
 * INSERT:
 *   Admin    → any tienda, any es_premium
 *   Gerente  → only user.tiendaId, any es_premium
 *   Empleado → only user.tiendaId, es_premium must be false
 *   Auditor  → denied
 *
 * UPDATE:
 *   Admin    → all fields, any tienda
 *   Gerente  → all fields EXCEPT categoria, only own tienda
 *   Empleado → ONLY stock field, only own tienda
 *   Auditor  → denied
 *
 * DELETE:
 *   Admin    → any product
 *   Gerente  → only own tienda, only es_premium=false products
 *   Empleado → denied
 *   Auditor  → denied
 */

export interface ProductContext {
  tienda_id: string;
  es_premium: boolean;
}

export interface UserContext {
  tiendaId: string | null;
  roleName: string;
}

export interface EvaluateAbacParams {
  roleName: string;
  operation: "SELECT" | "INSERT" | "UPDATE" | "DELETE";
  product?: ProductContext;
  user: UserContext;
  updateFields?: string[];
}

export function evaluateAbac(params: EvaluateAbacParams): boolean {
  const { roleName, operation, product, user, updateFields } = params;

  switch (operation) {
    case "SELECT": {
      if (roleName === "Admin" || roleName === "Auditor") return true;
      if (roleName === "Gerente" || roleName === "Empleado") {
        return product?.tienda_id === user.tiendaId;
      }
      return false;
    }

    case "INSERT": {
      if (roleName === "Admin") return true;
      if (roleName === "Gerente") {
        return product?.tienda_id === user.tiendaId;
      }
      if (roleName === "Empleado") {
        return product?.tienda_id === user.tiendaId && product?.es_premium === false;
      }
      return false;
    }

    case "UPDATE": {
      if (roleName === "Admin") return true;
      if (roleName === "Gerente") {
        if (product?.tienda_id !== user.tiendaId) return false;
        if (updateFields && updateFields.includes("categoria")) return false;
        return true;
      }
      if (roleName === "Empleado") {
        if (product?.tienda_id !== user.tiendaId) return false;
        if (updateFields && updateFields.some((f) => f !== "stock")) return false;
        return true;
      }
      return false;
    }

    case "DELETE": {
      if (roleName === "Admin") return true;
      if (roleName === "Gerente") {
        return product?.tienda_id === user.tiendaId && product?.es_premium === false;
      }
      return false;
    }
  }
}
