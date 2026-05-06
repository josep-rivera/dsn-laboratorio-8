// Client-side ABAC matrix — mirrors server abac.ts for UI visibility only.
// Server always re-enforces; this is purely for showing/hiding buttons.

type Operation = 'read' | 'create' | 'update' | 'delete';

interface Product {
  tiendaId?: string;
}

const MATRIX: Record<string, Record<Operation, boolean | 'own'>> = {
  Admin: {
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  Gerente: {
    read: true,
    create: true,
    update: 'own',
    delete: 'own',
  },
  Empleado: {
    read: true,
    create: false,
    update: false,
    delete: false,
  },
};

export function canPerform(
  roleName: string,
  operation: Operation,
  product?: Product,
  tiendaId?: string,
): boolean {
  const roleMatrix = MATRIX[roleName];
  if (!roleMatrix) return false;

  const permission = roleMatrix[operation];
  if (permission === true) return true;
  if (permission === false) return false;

  // 'own' — can only operate on products from same tienda
  if (permission === 'own') {
    if (!product || !tiendaId) return false;
    return product.tiendaId === tiendaId;
  }

  return false;
}

export function canPerformAny(roleNames: string[], operation: Operation): boolean {
  return roleNames.some((r) => canPerform(r, operation));
}
