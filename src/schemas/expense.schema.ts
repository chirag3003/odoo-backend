import { z } from "zod";

const lineItemSchema = z.object({
  description: z.string().min(1, "Description is required"),
  amount: z.string().or(z.number()).transform(String),
  type: z.string().max(100).optional(),
});

export const createExpenseSchema = z.object({
  amount: z.string().or(z.number()).transform(String),
  currency: z.string().max(10, "Currency code too long"),
  category: z.string().max(100).optional(),
  merchant: z.string().max(255).optional(),
  description: z.string().optional(),
  receiptUrl: z.string().url().optional(),
  lineItems: z.array(lineItemSchema).optional(),
});

export const approvalActionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  comment: z.string().optional(),
});

export const overrideActionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  comment: z.string().optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ApprovalActionInput = z.infer<typeof approvalActionSchema>;
export type OverrideActionInput = z.infer<typeof overrideActionSchema>;
