import { z } from "zod";

const approvalRuleSchema = z.object({
  ruleType: z.enum(["percentage", "specific", "hybrid"]),
  threshold: z.string().or(z.number()).transform(String).optional(),
  targetRoleId: z.string().uuid().optional(),
  approverIds: z.array(z.string().uuid()).optional(),
});

const approvalStepSchema = z.object({
  sequenceOrder: z.number().int().min(1),
  rules: z.array(approvalRuleSchema).min(1, "At least one rule per step"),
});

export const createWorkflowSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  isManagerApprover: z.boolean().default(false),
  isActive: z.boolean().default(true),
  steps: z.array(approvalStepSchema).min(1, "At least one approval step required"),
});

export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
