import type { Context } from "hono";
import { ExpenseService } from "../services/expense.service.ts";
import { OcrService } from "../services/ocr.service.ts";
import { createExpenseSchema, approvalActionSchema, overrideActionSchema } from "../schemas/expense.schema.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";

export class ExpenseController {
  /** POST /api/expenses */
  static async create(c: Context) {
    const user = c.get("user") as any;
    const body = await c.req.json();
    const parsed = createExpenseSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const expense = await ExpenseService.create(user.id, parsed.data);
    return ApiResponse.created(c, expense, "Expense submitted successfully");
  }

  /** GET /api/expenses */
  static async getAll(c: Context) {
    const user = c.get("user") as any;
    const page = Number(c.req.query("page")) || 1;
    const limit = Number(c.req.query("limit")) || 10;
    const result = await ExpenseService.getByUser(user.id, page, limit);
    return ApiResponse.success(c, result);
  }

  /** GET /api/expenses/:id */
  static async getById(c: Context) {
    const id = c.req.param("id")!;
    const result = await ExpenseService.getById(id);
    return ApiResponse.success(c, result);
  }

  /** POST /api/expenses/ocr (mock) */
  static async ocrParse(c: Context) {
    const body = await c.req.json().catch(() => ({}));
    const result = await OcrService.parseReceipt(body?.receiptUrl);
    return ApiResponse.success(c, result, "Receipt parsed successfully");
  }

  /** POST /api/upload (mock) */
  static async upload(c: Context) {
    // Mock file upload — in production, accept multipart/form-data and store in S3/GCS
    return ApiResponse.success(
      c,
      { receiptUrl: `https://storage.example.com/receipts/${crypto.randomUUID()}.pdf` },
      "File uploaded successfully",
    );
  }

  /** GET /api/dashboard/stats */
  static async dashboardStats(c: Context) {
    const user = c.get("user") as any;
    const stats = await ExpenseService.getDashboardStats(user.companyId);
    return ApiResponse.success(c, stats);
  }

  /** GET /api/approvals/pending */
  static async getPending(c: Context) {
    const user = c.get("user") as any;
    const page = Number(c.req.query("page")) || 1;
    const limit = Number(c.req.query("limit")) || 10;
    const result = await ExpenseService.getPending(user.companyId, page, limit);
    return ApiResponse.success(c, result);
  }

  /** GET /api/approvals/team */
  static async getTeam(c: Context) {
    const user = c.get("user") as any;
    const page = Number(c.req.query("page")) || 1;
    const limit = Number(c.req.query("limit")) || 10;
    const result = await ExpenseService.getTeamExpenses(user.id, page, limit);
    return ApiResponse.success(c, result);
  }

  /** POST /api/approvals/:id/action */
  static async processAction(c: Context) {
    const user = c.get("user") as any;
    const id = c.req.param("id")!;
    const body = await c.req.json();
    const parsed = approvalActionSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const result = await ExpenseService.processAction(id, user.id, parsed.data.action, parsed.data.comment);
    return ApiResponse.success(c, result, `Expense ${parsed.data.action.toLowerCase()}d successfully`);
  }

  /** POST /api/expenses/:id/override */
  static async override(c: Context) {
    const user = c.get("user") as any;
    const id = c.req.param("id")!;
    const body = await c.req.json();
    const parsed = overrideActionSchema.safeParse(body);

    if (!parsed.success) {
      throw ApiError.badRequest("Validation failed", parsed.error.issues);
    }

    const result = await ExpenseService.override(id, user.id, parsed.data.action, parsed.data.comment);
    return ApiResponse.success(c, result, "Expense overridden successfully");
  }
}
