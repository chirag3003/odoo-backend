import { db } from "../db/connection.ts";
import { users, companies, roles } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import { env } from "../config/env.ts";
import { sign } from "hono/jwt";
import type { RegisterInput, LoginInput } from "../schemas/auth.schema.ts";
import { eq } from "drizzle-orm";

export class AuthService {
  /**
   * Register a new user.
   * If companyName is provided and no company exists, creates one.
   * First user of a company gets the ADMIN role; subsequent users get EMPLOYEE.
   */
  static async register(data: RegisterInput) {
    // Hash password
    const hashedPassword = await Bun.password.hash(data.password, { algorithm: "bcrypt" });

    let companyId: string;

    if (data.companyName && data.countryCode) {
      // Create a new company
      const [company] = await db
        .insert(companies)
        .values({
          name: data.companyName,
          defaultCurrency: data.defaultCurrency || "USD",
          countryCode: data.countryCode,
        })
        .returning();
      companyId = company!.id;
    } else {
      throw ApiError.badRequest("Error during company registration");
    }

    // Get or create the ADMIN role (first user of a company)
    let [adminRole] = await db.select().from(roles).where(eq(roles.name, "ADMIN"));
    if (!adminRole) {
      [adminRole] = await db.insert(roles).values({ name: "ADMIN" }).returning();
    }

    // Also ensure EMPLOYEE and MANAGER roles exist
    const [existingEmployee] = await db.select().from(roles).where(eq(roles.name, "EMPLOYEE"));
    if (!existingEmployee) {
      await db.insert(roles).values({ name: "EMPLOYEE" }).returning();
    }
    const [existingManager] = await db.select().from(roles).where(eq(roles.name, "MANAGER"));
    if (!existingManager) {
      await db.insert(roles).values({ name: "MANAGER" }).returning();
    }

    // Create the user with ADMIN role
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

      // Generate JWT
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
    // Find user with role
    const [user] = await db
      .select({
        id: users.id,
        companyId: users.companyId,
        name: users.name,
        email: users.email,
        password: users.password,
        roleId: users.roleId,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, data.email));

    if (!user) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    // Verify password
    const isValid = await Bun.password.verify(data.password, user.password);
    if (!isValid) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    // Generate JWT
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
      },
      token,
    };
  }
}
