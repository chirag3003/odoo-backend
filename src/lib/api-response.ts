import type { Context } from "hono";
import { StatusCodes } from "http-status-codes";

interface ApiResponseBody<T> {
  success: boolean;
  message: string;
  data: T | null;
}

export class ApiResponse {
  static success<T>(c: Context, data: T, message: string = "Success", statusCode: number = StatusCodes.OK) {
    return c.json<ApiResponseBody<T>>(
      { success: true, message, data },
      statusCode as any,
    );
  }

  static created<T>(c: Context, data: T, message: string = "Created successfully") {
    return ApiResponse.success(c, data, message, StatusCodes.CREATED);
  }

  static noContent(c: Context) {
    return c.body(null, StatusCodes.NO_CONTENT as any);
  }

  static error(c: Context, message: string, statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR, errors: unknown[] = []) {
    return c.json<ApiResponseBody<null> & { errors?: unknown[] }>(
      { success: false, message, data: null, errors },
      statusCode as any,
    );
  }
}
