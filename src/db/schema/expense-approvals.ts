import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { expenses } from "./expenses";
import { approvalSteps } from "./workflows";
import { users } from "./users";

export const approvalActionEnum = pgEnum("approval_action", [
  "pending",
  "approved",
  "rejected",
]);

export const expenseApprovals = pgTable("expense_approvals", {
  id: uuid("id").primaryKey().defaultRandom(),
  expenseId: uuid("expense_id").notNull().references(() => expenses.id, { onDelete: "cascade" }),
  stepId: uuid("step_id").notNull().references(() => approvalSteps.id, { onDelete: "cascade" }),
  approverId: uuid("approver_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  action: approvalActionEnum("action").notNull().default("pending"),
  comment: text("comment"),
  actedAt: timestamp("acted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenseApprovalsRelations = relations(expenseApprovals, ({ one }) => ({
  expense: one(expenses, {
    fields: [expenseApprovals.expenseId],
    references: [expenses.id],
  }),
  step: one(approvalSteps, {
    fields: [expenseApprovals.stepId],
    references: [approvalSteps.id],
  }),
  approver: one(users, {
    fields: [expenseApprovals.approverId],
    references: [users.id],
  }),
}));
