import type { Context } from "hono";
import { AuthService } from "../services/auth.service.ts";
import { registerSchema, loginSchema } from "../schemas/auth.schema.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class AuthController {
  static async register(c: Context) {
    const body = await c.req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const result = await AuthService.register(parsed.data);
    return ApiResponse.created(c, result, "Registration successful");
  }

  static async login(c: Context) {
    const body = await c.req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const result = await AuthService.login(parsed.data);
    return ApiResponse.success(c, result, "Login successful");
  }
}
