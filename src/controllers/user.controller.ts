import type { Context } from "hono";
import { UserService } from "../services/user.service.ts";
import { createUserSchema, updateUserSchema } from "../schemas/user.schema.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class UserController {
  static async create(c: Context) {
    const user = c.get("user") as any;
    const body = await c.req.json();
    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const created = await UserService.create(user.companyId, parsed.data);
    return ApiResponse.created(c, created, "User created successfully");
  }

  static async getAll(c: Context) {
    const user = c.get("user") as any;
    const page = Number(c.req.query("page")) || 1;
    const limit = Number(c.req.query("limit")) || 10;
    const result = await UserService.getAll(user.companyId, page, limit);
    return ApiResponse.success(c, result);
  }

  static async getById(c: Context) {
    const user = c.get("user") as any;
    const id = c.req.param("id")!;
    const result = await UserService.getById(user.companyId, id);
    return ApiResponse.success(c, result);
  }

  static async getMe(c: Context) {
    const user = c.get("user") as any;
    const result = await UserService.getById(user.companyId, user.id);
    return ApiResponse.success(c, result);
  }

  static async update(c: Context) {
    const user = c.get("user") as any;
    const id = c.req.param("id")!;
    const body = await c.req.json();
    const parsed = updateUserSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const updated = await UserService.update(user.companyId, id, parsed.data);
    return ApiResponse.success(c, updated, "User updated successfully");
  }

  static async reassignPassword(c: Context) {
    const user = c.get("user") as any;
    const id = c.req.param("id")!;
    
    // Import schema dynamically or add to top
    // actually, let's just parse it directly since we need the schema from imports
    const { reassignPasswordSchema } = await import("../schemas/user.schema.ts");
    
    const body = await c.req.json();
    const parsed = reassignPasswordSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    await UserService.reassignPassword(user.companyId, id, parsed.data.password);
    return ApiResponse.success(c, null, "Password reassigned successfully");
  }
}
