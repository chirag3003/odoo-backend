import { z } from "zod";

export const createPostSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .min(1, "Title cannot be empty")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  content: z
    .string({ error: "Content is required" })
    .min(1, "Content cannot be empty"),
  author: z
    .string({ error: "Author is required" })
    .regex(/^[a-f\d]{24}$/i, "Invalid author ID"),
});

export const updatePostSchema = z.object({
  title: z
    .string()
    .min(1, "Title cannot be empty")
    .max(200, "Title cannot exceed 200 characters")
    .trim()
    .optional(),
  content: z
    .string()
    .min(1, "Content cannot be empty")
    .optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
