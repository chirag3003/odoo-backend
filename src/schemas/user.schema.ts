import { z } from "zod";

export const createUserSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .min(1, "Name cannot be empty")
    .max(100, "Name cannot exceed 100 characters")
    .trim(),
  email: z
    .string({ error: "Email is required" })
    .email("Invalid email address")
    .toLowerCase()
    .trim(),
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
  roleId: z.string().uuid("Invalid role ID"),
  managerId: z.string().uuid("Invalid manager ID").optional().nullable(),
});

export const updateUserSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  email: z.string().email().toLowerCase().trim().optional(),
  roleId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional().nullable(),
});

export const reassignPasswordSchema = z.object({
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ReassignPasswordInput = z.infer<typeof reassignPasswordSchema>;
