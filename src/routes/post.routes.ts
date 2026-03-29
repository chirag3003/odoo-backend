import { Hono } from "hono";
import { PostController } from "../controllers/post.controller.ts";

const postRoutes = new Hono();

postRoutes.get("/", PostController.getAll);
postRoutes.get("/:id", PostController.getById);
postRoutes.post("/", PostController.create);
postRoutes.put("/:id", PostController.update);
postRoutes.delete("/:id", PostController.delete);

export { postRoutes };
