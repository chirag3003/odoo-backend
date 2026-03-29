import type { ErrorHandler } from "hono";
import { ApiError } from "../lib/api-error.ts";
import { StatusCodes } from "http-status-codes";

export const errorHandler: ErrorHandler = (err, c) => {
  console.error(`[ERROR] ${err.message}`, err.stack);

  // Handle our custom ApiError
  if (err instanceof ApiError) {
    return c.json(
      {
        success: false,
        message: err.message,
        data: null,
        errors: err.errors,
      },
      err.statusCode as any,
    );
  }

  // Handle Drizzle / PostgreSQL unique constraint violations
  if ((err as any).code === "23505") {
    return c.json(
      {
        success: false,
        message: "Duplicate key error",
        data: null,
        errors: [],
      },
      StatusCodes.CONFLICT as any,
    );
  }

  // Handle Drizzle / PostgreSQL foreign key violations
  if ((err as any).code === "23503") {
    return c.json(
      {
        success: false,
        message: "Foreign key constraint violation",
        data: null,
        errors: [],
      },
      StatusCodes.BAD_REQUEST as any,
    );
  }

  // Handle JWT errors from hono/jwt
  if (err.name === "JwtTokenInvalid" || err.message?.includes("jwt")) {
    return c.json(
      {
        success: false,
        message: "Invalid or expired token",
        data: null,
        errors: [],
      },
      StatusCodes.UNAUTHORIZED as any,
    );
  }

  // Fallback — generic internal server error
  return c.json(
    {
      success: false,
      message: "Internal server error",
      data: null,
      errors: [],
    },
    StatusCodes.INTERNAL_SERVER_ERROR as any,
  );
};
