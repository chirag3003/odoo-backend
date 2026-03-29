import { pgTable, uuid, varchar, text, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { expenses } from "./expenses.ts";
import { users } from "./users.ts";

export const expenseLogs = pgTable("expense_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  expenseId: uuid("expense_id").notNull().references(() => expenses.id, { onDelete: "cascade" }),
  actorId: uuid("actor_id").notNull().references(() => users.id),
  action: varchar("action", { length: 50 }).notNull(), // SUBMITTED, APPROVED, REJECTED, OVERRIDDEN
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenseLogsRelations = relations(expenseLogs, ({ one }) => ({
  expense: one(expenses, {
    fields: [expenseLogs.expenseId],
    references: [expenses.id],
  }),
  actor: one(users, {
    fields: [expenseLogs.actorId],
    references: [users.id],
  }),
}));
