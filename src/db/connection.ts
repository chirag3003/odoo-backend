import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../config/env.ts";
import * as schema from "./schema/index.ts";

// Set config for postgres.js
export const sql = postgres(env.DATABASE_URL, { max: 10 });

// Export the drizzle instance
export const db = drizzle(sql, { schema });

export async function connectDB(): Promise<void> {
  try {
    // A simple query to test connection
    await sql`SELECT 1`;
    console.log(`✅ PostgreSQL connected`);
  } catch (error) {
    console.error("❌ PostgreSQL connection failed:", error);
    process.exit(1);
  }
}
