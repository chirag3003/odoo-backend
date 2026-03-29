import { pgTable, uuid, varchar, text, timestamp, decimal, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";
import { expenseLineItems } from "./expense-line-items";
import { expenseLogs } from "./expense-logs";
import { workflows, approvalSteps } from "./workflows";
import { expenseApprovals } from "./expense-approvals";

export const currentStepEnum = pgEnum("current_step", [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
]);

export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  workflowId: uuid("workflow_id").references(() => workflows.id, { onDelete: "set null" }),
  currentStepId: uuid("current_step_id").references(() => approvalSteps.id, { onDelete: "set null" }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).notNull(),
  category: varchar("category", { length: 100 }),
  merchant: varchar("merchant", { length: 255 }),
  description: text("description"),
  receiptUrl: text("receipt_url"),
  currentStep: currentStepEnum("current_step").notNull().default("draft"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const expensesRelations = relations(expenses, ({ one, many }) => ({
  user: one(users, {
    fields: [expenses.userId],
    references: [users.id],
  }),
  workflow: one(workflows, {
    fields: [expenses.workflowId],
    references: [workflows.id],
  }),
  currentStepConfig: one(approvalSteps, {
    fields: [expenses.currentStepId],
    references: [approvalSteps.id],
  }),
  lineItems: many(expenseLineItems),
  logs: many(expenseLogs),
  approvals: many(expenseApprovals),
}));
