import { db } from "../db/connection.ts";
import { workflows, approvalSteps, approvalRules, expenseApprovals, expenses, users } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import { eq, and, sql } from "drizzle-orm";

export class WorkflowEngineService {
  /**
   * Called on expense submission to start the workflow.
   */
  static async assignWorkflow(expenseId: string, companyId: string, submitterId: string) {
    // 1. Find active workflow
    const [workflow] = await db
      .select()
      .from(workflows)
      .where(and(eq(workflows.companyId, companyId), eq(workflows.isActive, true)))
      .limit(1);

    if (!workflow) return; // Legacy behavior: remains "pending_approval"

    // 2. Link expense to workflow
    await db.update(expenses).set({ workflowId: workflow.id }).where(eq(expenses.id, expenseId));

    // 3. Find step 1
    const [firstStep] = await db
      .select()
      .from(approvalSteps)
      .where(eq(approvalSteps.workflowId, workflow.id))
      .orderBy(approvalSteps.sequenceOrder)
      .limit(1);

    if (!firstStep) {
      await this.finalizeApproval(expenseId);
      return;
    }

    await db.update(expenses).set({ currentStepId: firstStep.id }).where(eq(expenses.id, expenseId));

    // 4. Setup approvals for step 1
    await this.setupApprovalsForStep(expenseId, firstStep.id, submitterId, workflow.isManagerApprover);
  }

  static async setupApprovalsForStep(expenseId: string, stepId: string, submitterId: string, isManagerApprover: boolean) {
    const rules = await db.select().from(approvalRules).where(eq(approvalRules.stepId, stepId));
    const [submitter] = await db.select().from(users).where(eq(users.id, submitterId));
    const approverIdsToCreate = new Set<string>();

    if (isManagerApprover && submitter?.managerId) {
      approverIdsToCreate.add(submitter.managerId);
    }

    for (const rule of rules) {
      if (rule.approverIds) {
        rule.approverIds.forEach(id => approverIdsToCreate.add(id));
      }
      if (rule.targetRoleId) {
        const roleUsers = await db
          .select()
          .from(users)
          .where(and(eq(users.roleId, rule.targetRoleId), eq(users.companyId, submitter!.companyId)));
        roleUsers.forEach(u => approverIdsToCreate.add(u.id));
      }
    }

    if (approverIdsToCreate.size > 0) {
      const values = Array.from(approverIdsToCreate).map(approverId => ({
        expenseId,
        stepId,
        approverId,
        action: "pending" as const,
      }));
      await db.insert(expenseApprovals).values(values);
    } else {
      // No approvers needed for this step, auto-advance
      await this.advanceOrFinalize(expenseId);
    }
  }

  static async evaluateStep(expenseId: string) {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, expenseId));
    if (!expense || !expense.currentStepId) return;

    const approvals = await db
      .select()
      .from(expenseApprovals)
      .where(and(eq(expenseApprovals.expenseId, expenseId), eq(expenseApprovals.stepId, expense.currentStepId)));

    // Rejection immediately fails workflow
    if (approvals.some(a => a.action === "rejected")) {
      await db.update(expenses).set({ currentStep: "rejected", currentStepId: null }).where(eq(expenses.id, expenseId));
      return;
    }

    const rules = await db.select().from(approvalRules).where(eq(approvalRules.stepId, expense.currentStepId));

    // Determine if manager approval is missing
    const workflow = await db.select().from(workflows).where(eq(workflows.id, expense.workflowId!));
    const [submitter] = await db.select().from(users).where(eq(users.id, expense.userId));
    
    // isManagerApprover applies only if workflow sets it AND this is the first step
    const [currentStep] = await db.select().from(approvalSteps).where(eq(approvalSteps.id, expense.currentStepId));
    const [firstStep] = await db.select().from(approvalSteps).where(eq(approvalSteps.workflowId, expense.workflowId!)).orderBy(approvalSteps.sequenceOrder).limit(1);
    
    if (workflow[0]?.isManagerApprover && submitter?.managerId && currentStep!.id === firstStep?.id) {
      const managerApproval = approvals.find(a => a.approverId === submitter!.managerId);
      if (managerApproval?.action !== "approved") return; // still pending manager approval
    }

    // Evaluate rules
    let allSatisfied = true;
    for (const rule of rules) {
      const eligibleIds = new Set<string>();
      if (rule.approverIds) rule.approverIds.forEach(id => eligibleIds.add(id));
      if (rule.targetRoleId) {
        const roleUsers = await db.select().from(users).where(and(eq(users.roleId, rule.targetRoleId), eq(users.companyId, submitter!.companyId)));
        roleUsers.forEach(u => eligibleIds.add(u.id));
      }

      const relevant = approvals.filter(a => eligibleIds.has(a.approverId));
      const approvedCount = relevant.filter(a => a.action === "approved").length;
      const totalEligible = relevant.length;

      if (totalEligible === 0) continue; // implicitly satisfied if no eligible users found

      let satisfied = false;
      const pct = (approvedCount / totalEligible) * 100;

      if (rule.ruleType === "specific") {
        satisfied = approvedCount >= 1; // At least 1 specific approver is sufficient
      } else if (rule.ruleType === "percentage") {
        satisfied = pct >= (Number(rule.threshold) || 100);
      } else if (rule.ruleType === "hybrid") {
        satisfied = approvedCount >= 1 || pct >= (Number(rule.threshold) || 100);
      }

      if (!satisfied) {
        allSatisfied = false;
        break;
      }
    }

    if (allSatisfied) {
      await this.advanceOrFinalize(expenseId);
    }
  }

  static async advanceOrFinalize(expenseId: string) {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, expenseId));
    if (!expense || !expense.currentStepId || !expense.workflowId) return;

    const [currentStep] = await db.select().from(approvalSteps).where(eq(approvalSteps.id, expense.currentStepId));
    
    // Find next step
    const [nextStep] = await db
      .select()
      .from(approvalSteps)
      .where(and(
         eq(approvalSteps.workflowId, expense.workflowId),
         sql`${approvalSteps.sequenceOrder} > ${currentStep!.sequenceOrder}`
      ))
      .orderBy(approvalSteps.sequenceOrder)
      .limit(1);

    if (nextStep) {
      // Move to next step
      await db.update(expenses).set({ currentStepId: nextStep.id }).where(eq(expenses.id, expenseId));
      
      // Setup approvals for the new step (manager approver logic only applies to step 1)
      await this.setupApprovalsForStep(expenseId, nextStep.id, expense.userId, false);
      
      // Auto-evaluate in case the new step needs zero approvals
      await this.evaluateStep(expenseId);
    } else {
      await this.finalizeApproval(expenseId);
    }
  }

  static async finalizeApproval(expenseId: string) {
    await db.update(expenses).set({ currentStep: "approved", currentStepId: null }).where(eq(expenses.id, expenseId));
  }
}
