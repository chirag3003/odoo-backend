import { db } from "../db/connection.ts";
import { users } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreateUserInput, UpdateUserInput } from "../schemas/user.schema.ts";
import { eq, desc, sql } from "drizzle-orm";
import postgres from "postgres";

export class UserService {
  static async create(data: CreateUserInput) {
    try {
      const [user] = await db.insert(users).values(data).returning();
      return user;
    } catch (error) {
      if (error instanceof postgres.PostgresError && error.code === "23505") {
        throw ApiError.conflict("A user with this email already exists");
      }
      throw error;
    }
  }

  static async getAll(page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;
    
    // Get total count
    const [countResult] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(users);
    const total = countResult?.count || 0;

    const items = await db.select().from(users).orderBy(desc(users.createdAt)).limit(limit).offset(offset);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getById(id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  }

  static async update(id: string, data: UpdateUserInput) {
    try {
      const [user] = await db.update(users)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();
        
      if (!user) {
        throw ApiError.notFound("User not found");
      }
      return user;
    } catch (error) {
      if (error instanceof postgres.PostgresError && error.code === "23505") {
        throw ApiError.conflict("A user with this email already exists");
      }
      throw error;
    }
  }

  static async delete(id: string) {
    const [user] = await db.delete(users).where(eq(users.id, id)).returning();
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  }
}
