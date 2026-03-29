import { Hono } from "hono";
import { ExpenseController } from "../controllers/expense.controller.ts";
import { authMiddleware, loadUser, requireRole } from "../middlewares/auth.middleware.ts";

const expenseRoutes = new Hono();

// All expense routes require authentication
expenseRoutes.use("*", authMiddleware, loadUser);

// Employee endpoints
expenseRoutes.post("/", ExpenseController.create);
expenseRoutes.get("/", ExpenseController.getAll);
expenseRoutes.get("/:id", ExpenseController.getById);
expenseRoutes.post("/ocr", ExpenseController.ocrParse);

// Admin override
expenseRoutes.post("/:id/override", requireRole("ADMIN"), ExpenseController.override);

export { expenseRoutes };
