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

  // Handle Mongoose validation errors
  if (err.name === "ValidationError") {
    return c.json(
      {
        success: false,
        message: "Validation failed",
        data: null,
        errors: Object.values((err as any).errors).map((e: any) => e.message),
      },
      StatusCodes.BAD_REQUEST as any,
    );
  }

  // Handle Mongoose cast errors (invalid ObjectId, etc.)
  if (err.name === "CastError") {
    return c.json(
      {
        success: false,
        message: "Invalid ID format",
        data: null,
        errors: [],
      },
      StatusCodes.BAD_REQUEST as any,
    );
  }

  // Handle duplicate key errors (MongoDB E11000)
  if ((err as any).code === 11000) {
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
