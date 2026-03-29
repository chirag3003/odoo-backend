import type { Context } from "hono";
import { WorkflowService } from "../services/workflow.service.ts";
import { createWorkflowSchema } from "../schemas/workflow.schema.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class WorkflowController {
  /** POST /api/workflows */
  static async create(c: Context) {
    const user = c.get("user") as any;
    const body = await c.req.json();
    const parsed = createWorkflowSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const workflow = await WorkflowService.create(user.companyId, parsed.data);
    return ApiResponse.created(c, workflow, "Workflow created successfully");
  }

  /** GET /api/workflows */
  static async getAll(c: Context) {
    const user = c.get("user") as any;
    const workflows = await WorkflowService.getAll(user.companyId);
    return ApiResponse.success(c, workflows);
  }

  /** GET /api/workflows/:id */
  static async getById(c: Context) {
    const id = c.req.param("id")!;
    const workflow = await WorkflowService.getById(id);
    return ApiResponse.success(c, workflow);
  }
}
