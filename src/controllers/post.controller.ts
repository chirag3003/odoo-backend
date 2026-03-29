import type { Context } from "hono";
import { PostService } from "../services/post.service.ts";
import { createPostSchema, updatePostSchema } from "../schemas/post.schema.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class PostController {
  static async create(c: Context) {
    const body = await c.req.json();
    const parsed = createPostSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const post = await PostService.create(parsed.data);
    return ApiResponse.created(c, post);
  }

  static async getAll(c: Context) {
    const page = Number(c.req.query("page")) || 1;
    const limit = Number(c.req.query("limit")) || 10;
    const result = await PostService.getAll(page, limit);
    return ApiResponse.success(c, result);
  }

  static async getById(c: Context) {
    const id = c.req.param("id")!;
    const post = await PostService.getById(id);
    return ApiResponse.success(c, post);
  }

  static async update(c: Context) {
    const id = c.req.param("id")!;
    const body = await c.req.json();
    const parsed = updatePostSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const post = await PostService.update(id, parsed.data);
    return ApiResponse.success(c, post, "Post updated successfully");
  }

  static async delete(c: Context) {
    const id = c.req.param("id")!;
    await PostService.delete(id);
    return ApiResponse.success(c, null, "Post deleted successfully");
  }
}
