import type { Context } from "hono";
import { UserService } from "../services/user.service.ts";
import { createUserSchema, updateUserSchema } from "../schemas/user.schema.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class UserController {
  static async create(c: Context) {
    const body = await c.req.json();
    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const user = await UserService.create(parsed.data);
    return ApiResponse.created(c, user);
  }

  static async getAll(c: Context) {
    const page = Number(c.req.query("page")) || 1;
    const limit = Number(c.req.query("limit")) || 10;
    const result = await UserService.getAll(page, limit);
    return ApiResponse.success(c, result);
  }

  static async getById(c: Context) {
    const id = c.req.param("id")!;
    const user = await UserService.getById(id);
    return ApiResponse.success(c, user);
  }

  static async update(c: Context) {
    const id = c.req.param("id")!;
    const body = await c.req.json();
    const parsed = updateUserSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const user = await UserService.update(id, parsed.data);
    return ApiResponse.success(c, user, "User updated successfully");
  }

  static async delete(c: Context) {
    const id = c.req.param("id")!;
    await UserService.delete(id);
    return ApiResponse.success(c, null, "User deleted successfully");
  }
}
