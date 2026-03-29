import { app } from "./src/app.ts";
import { connectDB } from "./src/db/connection.ts";
import { env } from "./src/config/env.ts";

// Connect to MongoDB, then start the server
await connectDB();

console.log(`🚀 Server running at http://localhost:${env.PORT}`);

export default {
  port: env.PORT,
  fetch: app.fetch,
};