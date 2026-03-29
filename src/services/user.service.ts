import { User } from "../models/user.model.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreateUserInput, UpdateUserInput } from "../schemas/user.schema.ts";

export class UserService {
  static async create(data: CreateUserInput) {
    const existing = await User.findOne({ email: data.email });
    if (existing) {
      throw ApiError.conflict("A user with this email already exists");
    }
    return User.create(data);
  }

  static async getAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      User.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(),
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
    const user = await User.findById(id);
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  }

  static async update(id: string, data: UpdateUserInput) {
    if (data.email) {
      const existing = await User.findOne({ email: data.email, _id: { $ne: id } });
      if (existing) {
        throw ApiError.conflict("A user with this email already exists");
      }
    }
    const user = await User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  }

  static async delete(id: string) {
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  }
}
