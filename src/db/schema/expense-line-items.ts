import { pgTable, uuid, varchar, text, decimal, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { expenses } from "./expenses.ts";

export const expenseLineItems = pgTable("expense_line_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  expenseId: uuid("expense_id").notNull().references(() => expenses.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  type: varchar("type", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenseLineItemsRelations = relations(expenseLineItems, ({ one }) => ({
  expense: one(expenses, {
    fields: [expenseLineItems.expenseId],
    references: [expenses.id],
  }),
}));
