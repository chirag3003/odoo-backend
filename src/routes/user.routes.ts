import { Hono } from "hono";
import { UserController } from "../controllers/user.controller.ts";
import { authMiddleware, loadUser, requireRole } from "../middlewares/auth.middleware.ts";

const userRoutes = new Hono();

// All user routes require authentication
userRoutes.use("*", authMiddleware, loadUser);

userRoutes.get("/", requireRole("ADMIN", "MANAGER"), UserController.getAll);
userRoutes.get("/me", UserController.getMe);
userRoutes.get("/:id", requireRole("ADMIN", "MANAGER"), UserController.getById);
userRoutes.post("/", requireRole("ADMIN"), UserController.create);
userRoutes.put("/:id", requireRole("ADMIN"), UserController.update);
userRoutes.put("/:id/password", requireRole("ADMIN"), UserController.reassignPassword);

export { userRoutes };
