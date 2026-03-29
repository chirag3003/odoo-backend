import { Hono } from "hono";
import { userRoutes } from "./user.routes.ts";
import { postRoutes } from "./post.routes.ts";
import { ApiResponse } from "../lib/api-response.ts";

const routes = new Hono();

// Health check
routes.get("/health", (c) => {
  return ApiResponse.success(c, { status: "ok", timestamp: new Date().toISOString() }, "Server is healthy");
});

// Register resource routes
routes.route("/users", userRoutes);
routes.route("/posts", postRoutes);

export { routes };
