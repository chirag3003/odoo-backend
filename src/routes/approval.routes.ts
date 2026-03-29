import { Hono } from "hono";
import { ExpenseController } from "../controllers/expense.controller.ts";
import { WorkflowController } from "../controllers/workflow.controller.ts";
import { authMiddleware, loadUser, requireRole } from "../middlewares/auth.middleware.ts";

const approvalRoutes = new Hono();

// All approval/workflow routes require authentication
approvalRoutes.use("*", authMiddleware, loadUser);

// Approval endpoints (Manager / Admin)
approvalRoutes.get("/pending", requireRole("ADMIN", "MANAGER"), ExpenseController.getPending);
approvalRoutes.get("/team", requireRole("MANAGER"), ExpenseController.getTeam);
approvalRoutes.post("/:id/action", requireRole("ADMIN", "MANAGER"), ExpenseController.processAction);

export { approvalRoutes };

// ── Workflow routes ──
const workflowRoutes = new Hono();
workflowRoutes.use("*", authMiddleware, loadUser);

workflowRoutes.post("/", requireRole("ADMIN"), WorkflowController.create);
workflowRoutes.get("/", requireRole("ADMIN"), WorkflowController.getAll);
workflowRoutes.get("/:id", requireRole("ADMIN"), WorkflowController.getById);

export { workflowRoutes };
