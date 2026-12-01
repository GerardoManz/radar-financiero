import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { PrismaClient } from "../src/generated/prisma/client";

const DEMO_USER_ID = "demo-user-radar-financiero";

function required(value: string | undefined): string {
  if (!value) throw new Error("Faltan datos obligatorios para crear el propietario.");
  return value;
}

const connectionString = required(process.env.DATABASE_URL);
const email = required(process.env.BOOTSTRAP_EMAIL?.trim().toLowerCase());
const name = required(process.env.BOOTSTRAP_NAME?.trim());
const password = required(process.env.BOOTSTRAP_PASSWORD);

if (password.length < 12 || password.length > 128) {
  throw new Error("La contraseña debe tener entre 12 y 128 caracteres.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const bootstrapAuth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: false,
    autoSignIn: false,
    minPasswordLength: 12,
  },
});

async function main() {
  const existingOwner = await db.user.findFirst({
    where: { id: { not: DEMO_USER_ID } },
    select: { id: true },
  });

  if (existingOwner) {
    throw new Error("Ya existe un propietario real; el bootstrap fue cancelado.");
  }

  const result = await bootstrapAuth.api.signUpEmail({
    body: { email, name, password },
  });

  try {
    await db.userSettings.create({ data: { userId: result.user.id } });
  } catch (error) {
    await db.user.delete({ where: { id: result.user.id } });
    throw error;
  }

  console.log("Propietario creado. El registro público permanece cerrado.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "No fue posible crear el propietario.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
