import { db } from "../db/connection.ts";
import { workflows, approvalSteps, approvalRules } from "../db/schema/index.ts";
import { ApiError } from "../lib/api-error.ts";
import type { CreateWorkflowInput } from "../schemas/workflow.schema.ts";
import { eq } from "drizzle-orm";

export class WorkflowService {
  /**
   * Create a new workflow with steps and rules (Admin only).
   */
  static async create(companyId: string, data: CreateWorkflowInput) {
    // Create the workflow
    const [workflow] = await db
      .insert(workflows)
      .values({
        companyId,
        name: data.name,
        isManagerApprover: data.isManagerApprover,
        isActive: data.isActive,
      })
      .returning();

    // Create steps and rules
    for (const stepData of data.steps) {
      const [step] = await db
        .insert(approvalSteps)
        .values({
          workflowId: workflow!.id,
          sequenceOrder: stepData.sequenceOrder,
        })
        .returning();

      // Create rules for this step
      if (stepData.rules && stepData.rules.length > 0) {
        await db.insert(approvalRules).values(
          stepData.rules.map((rule) => ({
            stepId: step!.id,
            ruleType: rule.ruleType,
            threshold: rule.threshold || null,
            targetRoleId: rule.targetRoleId || null,
            approverIds: rule.approverIds || null,
          })),
        );
      }
    }

    // Return the full workflow with steps + rules
    return WorkflowService.getById(workflow!.id);
  }

  /**
   * Get a workflow by ID with steps and rules.
   */
  static async getById(workflowId: string) {
    const [workflow] = await db.select().from(workflows).where(eq(workflows.id, workflowId));

    if (!workflow) {
      throw ApiError.notFound("Workflow not found");
    }

    const steps = await db
      .select()
      .from(approvalSteps)
      .where(eq(approvalSteps.workflowId, workflowId))
      .orderBy(approvalSteps.sequenceOrder);

    const stepsWithRules = await Promise.all(
      steps.map(async (step) => {
        const rules = await db
          .select()
          .from(approvalRules)
          .where(eq(approvalRules.stepId, step.id));

        return { ...step, rules };
      }),
    );

    return { ...workflow, steps: stepsWithRules };
  }

  /**
   * List all workflows for a company.
   */
  static async getAll(companyId: string) {
    return db.select().from(workflows).where(eq(workflows.companyId, companyId));
  }
}
