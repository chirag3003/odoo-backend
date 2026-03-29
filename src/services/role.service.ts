import { db } from "../db/connection.ts";
import { roles } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import { eq, and } from "drizzle-orm";

export class RoleService {
  /**
   * List all roles for a company.
   */
  static async getAll(companyId: string) {
    return db
      .select()
      .from(roles)
      .where(eq(roles.companyId, companyId));
  }

  /**
   * Create a custom role for a company.
   */
  static async create(companyId: string, name: string) {
    try {
      const [role] = await db
        .insert(roles)
        .values({ companyId, name: name.toUpperCase() })
        .returning();
      return role;
    } catch (error: any) {
      if (error?.code === "23505") {
        throw ApiError.conflict(`Role "${name}" already exists for this company`);
      }
      throw error;
    }
  }

  /**
   * Delete a role. Protected roles (ADMIN) cannot be deleted.
   */
  static async delete(companyId: string, roleId: string) {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(eq(roles.id, roleId), eq(roles.companyId, companyId)));

    if (!role) {
      throw ApiError.notFound("Role not found");
    }

    if (role.isProtected) {
      throw ApiError.forbidden(`The "${role.name}" role is protected and cannot be deleted`);
    }

    await db.delete(roles).where(eq(roles.id, roleId));
    return role;
  }
}
