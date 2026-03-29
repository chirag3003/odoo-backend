import { pgTable, uuid, varchar, boolean, timestamp, integer, decimal, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "./companies.ts";
import { roles } from "./roles.ts";

// ── Workflow ──
export const workflows = pgTable("workflows", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  isManagerApprover: boolean("is_manager_approver").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const workflowsRelations = relations(workflows, ({ one, many }) => ({
  company: one(companies, {
    fields: [workflows.companyId],
    references: [companies.id],
  }),
  approvalSteps: many(approvalSteps),
}));

// ── Approval Steps ──
export const approvalSteps = pgTable("approval_steps", {
  id: uuid("id").primaryKey().defaultRandom(),
  workflowId: uuid("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  sequenceOrder: integer("sequence_order").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const approvalStepsRelations = relations(approvalSteps, ({ one, many }) => ({
  workflow: one(workflows, {
    fields: [approvalSteps.workflowId],
    references: [workflows.id],
  }),
  rules: many(approvalRules),
}));

// ── Approval Rules ──
export const ruleTypeEnum = pgEnum("rule_type", [
  "percentage",
  "specific",
  "hybrid",
]);

export const approvalRules = pgTable("approval_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  stepId: uuid("step_id").notNull().references(() => approvalSteps.id, { onDelete: "cascade" }),
  ruleType: ruleTypeEnum("rule_type").notNull(),
  threshold: decimal("threshold", { precision: 5, scale: 2 }),
  targetRoleId: uuid("target_role_id").references(() => roles.id),
  approverIds: uuid("approver_ids").array(), // For specific users
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const approvalRulesRelations = relations(approvalRules, ({ one }) => ({
  step: one(approvalSteps, {
    fields: [approvalRules.stepId],
    references: [approvalSteps.id],
  }),
  targetRole: one(roles, {
    fields: [approvalRules.targetRoleId],
    references: [roles.id],
  }),
}));
