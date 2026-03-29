import type { Context } from "hono";
import { RoleService } from "../services/role.service.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class RoleController {
  /** GET /api/roles */
  static async getAll(c: Context) {
    const user = c.get("user") as any;
    const roles = await RoleService.getAll(user.companyId);
    return ApiResponse.success(c, roles);
  }

  /** POST /api/roles */
  static async create(c: Context) {
    const user = c.get("user") as any;
    const body = await c.req.json();

    if (!body.name || typeof body.name !== "string" || body.name.trim().length === 0) {
      throw ApiError.badRequest("Role name is required");
    }

    const role = await RoleService.create(user.companyId, body.name.trim());
    return ApiResponse.created(c, role, "Role created successfully");
  }

  /** DELETE /api/roles/:id */
  static async delete(c: Context) {
    const user = c.get("user") as any;
    const id = c.req.param("id")!;
    const role = await RoleService.delete(user.companyId, id);
    return ApiResponse.success(c, role, "Role deleted successfully");
  }
}
