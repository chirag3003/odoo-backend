import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { routes } from "./routes/index.ts";
import { errorHandler } from "./middlewares/error-handler.ts";
import { notFoundHandler } from "./middlewares/not-found.ts";

const app = new Hono();

// ── Global Middleware ──
app.use("*", logger());
app.use("*", cors());

// ── Routes ──
app.route("/api", routes);

// ── Error Handling ──
app.onError(errorHandler);
app.notFound(notFoundHandler);

export { app };
