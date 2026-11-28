import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  // `prisma generate` does not need a database connection, so don't fail
  // config loading when DATABASE_URL is absent (e.g. during CI/Netlify builds).
  // Commands that do connect (migrate, db push, studio) still require it.
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
