import { db } from "../db/connection.ts";
import { users, roles } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreateUserInput, UpdateUserInput } from "../schemas/user.schema.ts";
import { eq, desc, sql, and } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { transporter } from "../lib/nodemailer.ts";

export class UserService {
  /**
   * Create a new user within a company (Admin only).
   */
  static async create(companyId: string, data: CreateUserInput) {
    const hashedPassword = await Bun.password.hash(data.password, { algorithm: "bcrypt" });

    try {
      const [user] = await db
        .insert(users)
        .values({
          companyId,
          name: data.name,
          email: data.email,
          password: hashedPassword,
          roleId: data.roleId,
          managerId: data.managerId || null,
        })
        .returning({
          id: users.id,
          companyId: users.companyId,
          name: users.name,
          email: users.email,
          roleId: users.roleId,
          managerId: users.managerId,
          createdAt: users.createdAt,
        });

      // Send welcome email with password
      await transporter.sendMail({
        from: process.env.GMAIL_USERNAME,
        to: data.email,
        subject: "Welcome! Your account has been created",
        text: `Hello ${data.name},\n\nYour account has been created. Your temporary password is: ${data.password}\n\nPlease log in and change it as soon as possible.`,
      });

      return user;
    } catch (error: any) {
      if (error?.code === "23505") {
        throw ApiError.conflict("A user with this email already exists");
      }
      throw error;
    }
  }

  /**
   * List all users within the caller's company.
   */
  static async getAll(companyId: string, page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const [countResult] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(users)
      .where(eq(users.companyId, companyId));
    const total = countResult?.count || 0;

    const managers = alias(users, "managers");

    const items = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        companyId: users.companyId,
        roleId: users.roleId,
        roleName: roles.name,
        managerId: users.managerId,
        managerName: managers.name,
        createdAt: users.createdAt,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(managers, eq(users.managerId, managers.id))
      .where(eq(users.companyId, companyId))
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get user by ID (scoped to company).
   */
  static async getById(companyId: string, userId: string) {
    const managers = alias(users, "managers");

    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        companyId: users.companyId,
        roleId: users.roleId,
        roleName: roles.name,
        managerId: users.managerId,
        managerName: managers.name,
        createdAt: users.createdAt,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(managers, eq(users.managerId, managers.id))
      .where(and(eq(users.id, userId), eq(users.companyId, companyId)));

    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  }

  /**
   * Update a user (Admin only).
   */
  static async update(companyId: string, userId: string, data: UpdateUserInput) {
    try {
      const [user] = await db
        .update(users)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(users.id, userId), eq(users.companyId, companyId)))
        .returning();

      if (!user) {
        throw ApiError.notFound("User not found");
      }
      return user;
    } catch (error: any) {
      if (error?.code === "23505") {
        throw ApiError.conflict("A user with this email already exists");
      }
      throw error;
    }
  }

  /**
   * Reassign a user's password (Admin only).
   */
  static async reassignPassword(companyId: string, userId: string, newPasswordRaw: string) {
    const hashedPassword = await Bun.password.hash(newPasswordRaw, { algorithm: "bcrypt" });
    
    const [user] = await db
      .update(users)
      .set({ password: hashedPassword, updatedAt: new Date() })
      .where(and(eq(users.id, userId), eq(users.companyId, companyId)))
      .returning();

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    // Send email with new password
    await transporter.sendMail({
      from: process.env.GMAIL_USERNAME,
      to: user.email,
      subject: "Your password has been reset",
      text: `Hello ${user.name},\n\nYour password has been reset by an administrator. Your new temporary password is: ${newPasswordRaw}\n\nPlease log in and change it as soon as possible.`,
    });
  }
}
