import { db } from "../db/connection.ts";
import { expenses, expenseLineItems, expenseLogs, users, expenseApprovals, approvalSteps } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreateExpenseInput } from "../schemas/expense.schema.ts";
import { eq, desc, sql, and } from "drizzle-orm";
import { WorkflowEngineService } from "./workflow-engine.service.ts";

export class ExpenseService {
  /**
   * Submit a new expense (Employee).
   * Creates the expense, any line items, and an audit log entry.
   * Sets currentStep to "pending_approval" and initiates workflow.
   */
  static async create(userId: string, data: CreateExpenseInput) {
    const [expense] = await db
      .insert(expenses)
      .values({
        userId,
        amount: data.amount,
        currency: data.currency,
        category: data.category,
        merchant: data.merchant,
        description: data.description,
        receiptUrl: data.receiptUrl,
        currentStep: "pending_approval",
      })
      .returning();

    // Insert line items if provided
    if (data.lineItems && data.lineItems.length > 0) {
      await db.insert(expenseLineItems).values(
        data.lineItems.map((item) => ({
          expenseId: expense!.id,
          description: item.description,
          amount: item.amount,
          type: item.type,
        })),
      );
    }

    // Add audit log
    await db.insert(expenseLogs).values({
      expenseId: expense!.id,
      actorId: userId,
      action: "SUBMITTED",
      comment: "Expense submitted for approval",
    });

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (user?.companyId) {
      await WorkflowEngineService.assignWorkflow(expense!.id, user.companyId, userId);
    }

    return expense;
  }

  /**
   * Get all expenses for the authenticated user.
   */
  static async getByUser(userId: string, page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const [countResult] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(expenses)
      .where(eq(expenses.userId, userId));
    const total = countResult?.count || 0;

    const items = await db
      .select({
        id: expenses.id,
        amount: expenses.amount,
        currency: expenses.currency,
        merchant: expenses.merchant,
        description: expenses.description,
        currentStep: expenses.currentStep,
        createdAt: expenses.createdAt,
        currentStepSequence: approvalSteps.sequenceOrder
      })
      .from(expenses)
      .leftJoin(approvalSteps, eq(expenses.currentStepId, approvalSteps.id))
      .where(eq(expenses.userId, userId))
      .orderBy(desc(expenses.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get a single expense by ID with line items and audit logs.
   */
  static async getById(expenseId: string) {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, expenseId));

    if (!expense) {
      throw ApiError.notFound("Expense not found");
    }

    const lineItems = await db
      .select()
      .from(expenseLineItems)
      .where(eq(expenseLineItems.expenseId, expenseId));

    const logs = await db
      .select()
      .from(expenseLogs)
      .where(eq(expenseLogs.expenseId, expenseId))
      .orderBy(desc(expenseLogs.createdAt));

    return { ...expense, lineItems, logs };
  }

  /**
   * Approve or reject an expense (Manager/Admin action) in the workflow engine.
   */
  static async processAction(
    expenseId: string,
    actorId: string,
    action: "APPROVE" | "REJECT",
    comment?: string,
  ) {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, expenseId));

    if (!expense) {
      throw ApiError.notFound("Expense not found");
    }

    if (expense.currentStep !== "pending_approval") {
      throw ApiError.badRequest(`Cannot ${action.toLowerCase()} an expense that is not pending approval`);
    }

    // Check if this actor is eligible for the current step
    const [pendingApproval] = await db
      .select()
      .from(expenseApprovals)
      .where(and(
        eq(expenseApprovals.expenseId, expenseId),
        eq(expenseApprovals.stepId, expense.currentStepId!),
        eq(expenseApprovals.approverId, actorId),
        eq(expenseApprovals.action, "pending")
      ));

    if (!pendingApproval) {
      throw ApiError.forbidden("You are not an eligible approver for this expense's current workflow step");
    }

    // Record action
    await db.update(expenseApprovals)
      .set({ 
        action: action === "APPROVE" ? "approved" : "rejected",
        comment: comment || null,
        actedAt: new Date()
      })
      .where(eq(expenseApprovals.id, pendingApproval.id));

    // Add audit log
    await db.insert(expenseLogs).values({
      expenseId,
      actorId,
      action,
      comment: comment || null,
    });

    // Let the engine evaluate the step
    await WorkflowEngineService.evaluateStep(expenseId);

    // Return the updated expense
    const [updated] = await db.select().from(expenses).where(eq(expenses.id, expenseId));
    return updated;
  }

  /**
   * Admin override: force approve/reject.
   */
  static async override(
    expenseId: string,
    actorId: string,
    action: "APPROVE" | "REJECT",
    comment?: string,
  ) {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, expenseId));

    if (!expense) {
      throw ApiError.notFound("Expense not found");
    }

    const newStep = action === "APPROVE" ? "approved" : "rejected";

    const [updated] = await db
      .update(expenses)
      .set({ currentStep: newStep, updatedAt: new Date() })
      .where(eq(expenses.id, expenseId))
      .returning();

    await db.insert(expenseLogs).values({
      expenseId,
      actorId,
      action: `OVERRIDDEN_${action}`,
      comment: comment || "Admin override",
    });

    return updated;
  }

  /**
   * Get pending approvals (expenses pending the caller's action).
   * Returns all expenses assigned to the specific user in the current workflow step
   * or ones they have already actioned.
   */
  static async getPending(userId: string, page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const [countResult] = await db
      .select({ count: sql<number>`cast(count(distinct ${expenses.id}) as int)` })
      .from(expenses)
      .innerJoin(users, eq(expenses.userId, users.id))
      .innerJoin(expenseApprovals, eq(expenseApprovals.expenseId, expenses.id))
      .where(eq(expenseApprovals.approverId, userId));
    const total = countResult?.count || 0;

    const items = await db
      .select({
        id: expenses.id,
        userId: expenses.userId,
        amount: expenses.amount,
        currency: expenses.currency,
        category: expenses.category,
        merchant: expenses.merchant,
        description: expenses.description,
        receiptUrl: expenses.receiptUrl,
        currentStep: expenses.currentStep,
        createdAt: expenses.createdAt,
        updatedAt: expenses.updatedAt,
        submitterName: users.name,
        submitterEmail: users.email,
        myApprovalAction: expenseApprovals.action,
        approvalRequestedAt: expenseApprovals.createdAt,
      })
      .from(expenses)
      .innerJoin(users, eq(expenses.userId, users.id))
      .innerJoin(expenseApprovals, eq(expenseApprovals.expenseId, expenses.id))
      .where(eq(expenseApprovals.approverId, userId))
      .orderBy(desc(expenseApprovals.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get all expenses from the caller's team (direct reports).
   */
  static async getTeamExpenses(managerId: string, page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const [countResult] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(expenses)
      .innerJoin(users, eq(expenses.userId, users.id))
      .where(eq(users.managerId, managerId));
    const total = countResult?.count || 0;

    const items = await db
      .select({
        id: expenses.id,
        userId: expenses.userId,
        amount: expenses.amount,
        currency: expenses.currency,
        category: expenses.category,
        merchant: expenses.merchant,
        description: expenses.description,
        receiptUrl: expenses.receiptUrl,
        currentStep: expenses.currentStep,
        createdAt: expenses.createdAt,
        updatedAt: expenses.updatedAt,
        submitterName: users.name,
        submitterEmail: users.email,
      })
      .from(expenses)
      .innerJoin(users, eq(expenses.userId, users.id))
      .where(eq(users.managerId, managerId))
      .orderBy(desc(expenses.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Dashboard stats for Admin/Manager.
   */
  static async getDashboardStats(companyId: string) {
    const [stats] = await db
      .select({
        totalPending: sql<number>`cast(count(*) filter (where ${expenses.currentStep} = 'pending_approval') as int)`,
        totalApproved: sql<number>`cast(count(*) filter (where ${expenses.currentStep} = 'approved') as int)`,
        totalRejected: sql<number>`cast(count(*) filter (where ${expenses.currentStep} = 'rejected') as int)`,
        totalReimbursed: sql<number>`coalesce(sum(${expenses.amount}) filter (where ${expenses.currentStep} = 'approved'), 0)`,
      })
      .from(expenses)
      .innerJoin(users, eq(expenses.userId, users.id))
      .where(eq(users.companyId, companyId));

    return stats || { totalPending: 0, totalApproved: 0, totalRejected: 0, totalReimbursed: 0 };
  }
}
