import { jwt } from "hono/jwt";
import { createMiddleware } from "hono/factory";
import { env } from "../config/env.ts";
import { db } from "../db/connection.ts";
import { users, roles } from "../db/schema/index.ts";
import { eq } from "drizzle-orm";
import { ApiError } from "../lib/api-error.ts";

/**
 * JWT Authentication middleware using hono/jwt.
 * Validates the Bearer token and sets the JWT payload on the context.
 */
export const authMiddleware = jwt({ secret: env.JWT_SECRET, alg: "HS256" });

/**
 * Middleware that loads the full user record (with role) onto the context
 * after JWT authentication. Must be used AFTER authMiddleware.
 */
export const loadUser = createMiddleware(async (c, next) => {
  const payload = c.get("jwtPayload") as { sub?: string };
  if (!payload?.sub) {
    throw ApiError.unauthorized("Invalid token payload");
  }

  const [user] = await db
    .select({
      id: users.id,
      companyId: users.companyId,
      name: users.name,
      email: users.email,
      roleId: users.roleId,
      roleName: roles.name,
      managerId: users.managerId,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, payload.sub));

  if (!user) {
    throw ApiError.unauthorized("User not found");
  }

  c.set("user", user);
  await next();
});

/**
 * Dynamic role-based authorization middleware.
 * Accepts one or more role names (strings) and only allows access
 * if the authenticated user's role matches one of them.
 *
 * Usage: requireRole("ADMIN", "MANAGER")
 */
export const requireRole = (...allowedRoles: string[]) => {
  return createMiddleware(async (c, next) => {
    const user = c.get("user") as any;
    if (!user) {
      throw ApiError.unauthorized("Authentication required");
    }

    const userRoleName = (user.roleName as string).toUpperCase();
    const allowed = allowedRoles.map((r) => r.toUpperCase());

    if (!allowed.includes(userRoleName)) {
      throw ApiError.forbidden(`Access denied. Required role(s): ${allowedRoles.join(", ")}`);
    }

    await next();
  });
};
