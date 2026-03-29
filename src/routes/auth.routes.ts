import { Hono } from "hono";
import { AuthController } from "../controllers/auth.controller.ts";

const authRoutes = new Hono();

authRoutes.post("/register", AuthController.register);
authRoutes.post("/login", AuthController.login);

export { authRoutes };
