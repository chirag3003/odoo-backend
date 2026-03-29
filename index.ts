import { app } from "./src/app.ts";
import { connectDB } from "./src/db/connection.ts";
import { env } from "./src/config/env.ts";
import { RateCacherService } from "./src/services/rate-cacher.service.ts";

// Connect to PostgreSQL, then start the server
await connectDB();

// Warm the exchange rate cache on startup
await RateCacherService.warmCache("USD");

console.log(`🚀 Server running at http://localhost:${env.PORT}`);

export default {
  port: env.PORT,
  fetch: app.fetch,
};