import { Post } from "../models/post.model.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreatePostInput, UpdatePostInput } from "../schemas/post.schema.ts";

export class PostService {
  static async create(data: CreatePostInput) {
    return Post.create(data);
  }

  static async getAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Post.find().populate("author", "name email").skip(skip).limit(limit).sort({ createdAt: -1 }),
      Post.countDocuments(),
    ]);
    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getById(id: string) {
    const post = await Post.findById(id).populate("author", "name email");
    if (!post) {
      throw ApiError.notFound("Post not found");
    }
    return post;
  }

  static async update(id: string, data: UpdatePostInput) {
    const post = await Post.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate("author", "name email");
    if (!post) {
      throw ApiError.notFound("Post not found");
    }
    return post;
  }

  static async delete(id: string) {
    const post = await Post.findByIdAndDelete(id);
    if (!post) {
      throw ApiError.notFound("Post not found");
    }
    return post;
  }
}
