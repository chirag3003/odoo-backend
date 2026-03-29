import { db } from "../db/connection.ts";
import { users, companies, roles } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import { env } from "../config/env.ts";
import { sign } from "hono/jwt";
import type { RegisterInput, LoginInput } from "../schemas/auth.schema.ts";
import { eq, and } from "drizzle-orm";

export class AuthService {
  /**
   * Register a new user.
   * Creates a new company, seeds default roles (ADMIN, MANAGER, EMPLOYEE),
   * and assigns the registering user the ADMIN role.
   */
  static async register(data: RegisterInput) {
    const hashedPassword = await Bun.password.hash(data.password, { algorithm: "bcrypt" });

    if (!data.companyName || !data.countryCode) {
      throw ApiError.badRequest("Company name and country code are required for registration");
    }

    // 1. Create the company
    const [company] = await db
      .insert(companies)
      .values({
        name: data.companyName,
        defaultCurrency: data.defaultCurrency || "USD",
        countryCode: data.countryCode,
      })
      .returning();
    const companyId = company!.id;

    // 2. Seed company-scoped roles — ADMIN is protected
    const [adminRole] = await db
      .insert(roles)
      .values({ companyId, name: "ADMIN", isProtected: true })
      .returning();

    await db.insert(roles).values([
      { companyId, name: "MANAGER", isProtected: true },
      { companyId, name: "EMPLOYEE", isProtected: true },
    ]);

    // 3. Create the user with ADMIN role
    try {
      const [user] = await db
        .insert(users)
        .values({
          companyId,
          name: data.name,
          email: data.email,
          password: hashedPassword,
          roleId: adminRole!.id,
        })
        .returning({
          id: users.id,
          companyId: users.companyId,
          name: users.name,
          email: users.email,
          roleId: users.roleId,
          createdAt: users.createdAt,
        });

      const token = await sign(
        { sub: user!.id, companyId: user!.companyId, role: "ADMIN" },
        env.JWT_SECRET,
      );

      return { user, token };
    } catch (error: any) {
      if (error?.code === "23505") {
        throw ApiError.conflict("A user with this email already exists");
      }
      throw error;
    }
  }

  /**
   * Login an existing user.
   */
  static async login(data: LoginInput) {
    const [user] = await db
      .select({
        id: users.id,
        companyId: users.companyId,
        name: users.name,
        email: users.email,
        password: users.password,
        roleId: users.roleId,
        roleName: roles.name,
        createdAt: users.createdAt
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, data.email));

    if (!user) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    const isValid = await Bun.password.verify(data.password, user.password);
    if (!isValid) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    const token = await sign(
      { sub: user.id, companyId: user.companyId, role: user.roleName },
      env.JWT_SECRET,
    );

    return {
      user: {
        id: user.id,
        companyId: user.companyId,
        name: user.name,
        email: user.email,
        roleName: user.roleName,
        roleId: user.roleId,
        createdAt: user.createdAt,
      },
      token,
    };
  }
}
