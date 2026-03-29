import { Hono } from "hono";
import { authRoutes } from "./auth.routes.ts";
import { userRoutes } from "./user.routes.ts";
import { roleRoutes } from "./role.routes.ts";
import { expenseRoutes } from "./expense.routes.ts";
import { approvalRoutes, workflowRoutes } from "./approval.routes.ts";
import { currencyRoutes } from "./currency.routes.ts";
import { ExpenseController } from "../controllers/expense.controller.ts";
import { authMiddleware, loadUser, requireRole } from "../middlewares/auth.middleware.ts";
import { ApiResponse } from "../lib/api-response.ts";

const routes = new Hono();

// Health check
routes.get("/health", (c) => {
  return ApiResponse.success(c, { status: "ok", timestamp: new Date().toISOString() }, "Server is healthy");
});

// ── Public routes ──
routes.route("/auth", authRoutes);

// ── Protected routes ──
routes.route("/users", userRoutes);
routes.route("/roles", roleRoutes);
routes.route("/expenses", expenseRoutes);
routes.route("/approvals", approvalRoutes);
routes.route("/workflows", workflowRoutes);
routes.route("/currencies", currencyRoutes);

// Upload (protected, any authenticated user)
routes.post("/upload", authMiddleware, loadUser, ExpenseController.upload);

// Dashboard (protected, Admin/Manager only)
routes.get(
  "/dashboard/stats",
  authMiddleware,
  loadUser,
  requireRole("ADMIN", "MANAGER"),
  ExpenseController.dashboardStats,
);

export { routes };
