import { db } from "../db/connection.ts";
import { posts } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreatePostInput, UpdatePostInput } from "../schemas/post.schema.ts";
import { eq, desc, sql } from "drizzle-orm";

export class PostService {
  static async create(data: CreatePostInput) {
    const [post] = await db.insert(posts).values(data).returning();
    return post;
  }

  static async getAll(page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;
    
    const [countResult] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(posts);
    const total = countResult?.count || 0;

    const items = await db.query.posts.findMany({
      orderBy: [desc(posts.createdAt)],
      limit,
      offset,
      with: {
        author: {
          columns: {
            name: true,
            email: true,
          }
        }
      }
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getById(id: string) {
    const post = await db.query.posts.findFirst({
      where: eq(posts.id, id),
      with: {
        author: {
          columns: {
            name: true,
            email: true,
          }
        }
      }
    });
    
    if (!post) {
      throw ApiError.notFound("Post not found");
    }
    return post;
  }

  static async update(id: string, data: UpdatePostInput) {
    const [updatedPost] = await db.update(posts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
      
    if (!updatedPost) {
      throw ApiError.notFound("Post not found");
    }
    
    // Fetch with author
    return await this.getById(id);
  }

  static async delete(id: string) {
    const [post] = await db.delete(posts).where(eq(posts.id, id)).returning();
    if (!post) {
      throw ApiError.notFound("Post not found");
    }
    return post;
  }
}
