import { defineConfig } from "drizzle-kit";

// Since drizzle.config.ts shouldn't directly map env if it requires process to exit on failure,
// using process.env directly is sometimes preferred to avoid execution issues during CLI.
export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
