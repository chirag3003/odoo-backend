import { Hono } from "hono";
import { RoleController } from "../controllers/role.controller.ts";
import { authMiddleware, loadUser, requireRole } from "../middlewares/auth.middleware.ts";

const roleRoutes = new Hono();

roleRoutes.use("*", authMiddleware, loadUser);

roleRoutes.get("/", requireRole("ADMIN"), RoleController.getAll);
roleRoutes.post("/", requireRole("ADMIN"), RoleController.create);
roleRoutes.delete("/:id", requireRole("ADMIN"), RoleController.delete);

export { roleRoutes };
