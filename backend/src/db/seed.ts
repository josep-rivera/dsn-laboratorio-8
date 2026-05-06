import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import bcrypt from "bcrypt";

const pool = new Pool({ connectionString: process.env["DATABASE_URL"] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  // Tiendas
  const tiendaLima = await prisma.tiendas.upsert({
    where: { nombre: "TechStore Lima" },
    update: {},
    create: { nombre: "TechStore Lima", descripcion: "Sucursal Lima" },
  });

  const tiendaArequipa = await prisma.tiendas.upsert({
    where: { nombre: "TechStore Arequipa" },
    update: {},
    create: { nombre: "TechStore Arequipa", descripcion: "Sucursal Arequipa" },
  });

  // Roles
  const roleAdmin = await prisma.roles.upsert({
    where: { nombre: "Admin" },
    update: {},
    create: { nombre: "Admin", descripcion: "Administrador del sistema" },
  });

  const roleGerente = await prisma.roles.upsert({
    where: { nombre: "Gerente" },
    update: {},
    create: { nombre: "Gerente", descripcion: "Gerente de tienda" },
  });

  const roleEmpleado = await prisma.roles.upsert({
    where: { nombre: "Empleado" },
    update: {},
    create: { nombre: "Empleado", descripcion: "Empleado de tienda" },
  });

  const roleAuditor = await prisma.roles.upsert({
    where: { nombre: "Auditor" },
    update: {},
    create: { nombre: "Auditor", descripcion: "Auditor de sistema" },
  });

  // Users
  const SALT_ROUNDS = 10;

  const adminHash = await bcrypt.hash("Admin123!", SALT_ROUNDS);
  const admin = await prisma.usuarios.upsert({
    where: { email: "admin@techstore.com" },
    update: {},
    create: {
      email: "admin@techstore.com",
      password_hash: adminHash,
      nombre_completo: "Admin Principal",
      tienda_id: tiendaLima.id,
    },
  });

  const gerenteHash = await bcrypt.hash("Gerente123!", SALT_ROUNDS);
  const gerente = await prisma.usuarios.upsert({
    where: { email: "gerente@techstore.com" },
    update: {},
    create: {
      email: "gerente@techstore.com",
      password_hash: gerenteHash,
      nombre_completo: "Gerente Lima",
      tienda_id: tiendaLima.id,
    },
  });

  const empleadoHash = await bcrypt.hash("Empleado123!", SALT_ROUNDS);
  const empleado = await prisma.usuarios.upsert({
    where: { email: "empleado@techstore.com" },
    update: {},
    create: {
      email: "empleado@techstore.com",
      password_hash: empleadoHash,
      nombre_completo: "Empleado Lima",
      tienda_id: tiendaLima.id,
    },
  });

  const auditorHash = await bcrypt.hash("Auditor123!", SALT_ROUNDS);
  const auditor = await prisma.usuarios.upsert({
    where: { email: "auditor@techstore.com" },
    update: {},
    create: {
      email: "auditor@techstore.com",
      password_hash: auditorHash,
      nombre_completo: "Auditor Sistema",
      tienda_id: tiendaArequipa.id,
    },
  });

  // Role assignments (idempotent via @@unique constraint)
  const roleAssignments = [
    { usuario_id: admin.id, rol_id: roleAdmin.id, asignado_por: admin.id },
    { usuario_id: gerente.id, rol_id: roleGerente.id, asignado_por: admin.id },
    { usuario_id: empleado.id, rol_id: roleEmpleado.id, asignado_por: admin.id },
    { usuario_id: auditor.id, rol_id: roleAuditor.id, asignado_por: admin.id },
  ];

  for (const assignment of roleAssignments) {
    await prisma.usuarioRoles.upsert({
      where: { usuario_id_rol_id: { usuario_id: assignment.usuario_id, rol_id: assignment.rol_id } },
      update: {},
      create: assignment,
    });
  }

  // Sample products
  const products = [
    {
      nombre: "MacBook Pro M3",
      descripcion: "Laptop premium Apple",
      precio: 6999.99,
      stock: 5,
      categoria: "Laptops",
      tienda_id: tiendaLima.id,
      es_premium: true,
      creado_por: admin.id,
    },
    {
      nombre: "iPhone 15 Pro",
      descripcion: "Smartphone premium Apple",
      precio: 4299.99,
      stock: 10,
      categoria: "Smartphones",
      tienda_id: tiendaLima.id,
      es_premium: true,
      creado_por: admin.id,
    },
    {
      nombre: "Logitech MX Master 3",
      descripcion: "Mouse ergonómico profesional",
      precio: 349.99,
      stock: 25,
      categoria: "Periféricos",
      tienda_id: tiendaLima.id,
      es_premium: false,
      creado_por: gerente.id,
    },
    {
      nombre: "Samsung Galaxy Tab S9",
      descripcion: "Tablet Android premium",
      precio: 2499.99,
      stock: 8,
      categoria: "Tablets",
      tienda_id: tiendaArequipa.id,
      es_premium: true,
      creado_por: admin.id,
    },
    {
      nombre: "Cable USB-C 2m",
      descripcion: "Cable de datos y carga",
      precio: 29.99,
      stock: 100,
      categoria: "Accesorios",
      tienda_id: tiendaArequipa.id,
      es_premium: false,
      creado_por: admin.id,
    },
  ];

  for (const product of products) {
    const existing = await prisma.productos.findFirst({
      where: { nombre: product.nombre, tienda_id: product.tienda_id },
    });
    if (!existing) {
      await prisma.productos.create({ data: product });
    }
  }

  console.log("Seed completed successfully");
  console.log(`  Tiendas: ${tiendaLima.nombre}, ${tiendaArequipa.nombre}`);
  console.log(`  Roles: Admin, Gerente, Empleado, Auditor`);
  console.log(`  Users: admin@techstore.com, gerente@techstore.com, empleado@techstore.com, auditor@techstore.com`);
  console.log(`  Products: 5 sample products created`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
