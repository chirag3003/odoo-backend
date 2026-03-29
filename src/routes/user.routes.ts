import { Hono } from "hono";
import { UserController } from "../controllers/user.controller.ts";

const userRoutes = new Hono();

userRoutes.get("/", UserController.getAll);
userRoutes.get("/:id", UserController.getById);
userRoutes.post("/", UserController.create);
userRoutes.put("/:id", UserController.update);
userRoutes.delete("/:id", UserController.delete);

export { userRoutes };
