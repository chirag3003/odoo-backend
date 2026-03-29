import { StatusCodes } from "http-status-codes";

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errors: unknown[];

  constructor(
    statusCode: number,
    message: string = "Something went wrong",
    errors: unknown[] = [],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.name = "ApiError";
  }

  static badRequest(message: string, errors: unknown[] = []) {
    return new ApiError(StatusCodes.BAD_REQUEST, message, errors);
  }

  static notFound(message: string = "Resource not found") {
    return new ApiError(StatusCodes.NOT_FOUND, message);
  }

  static unauthorized(message: string = "Unauthorized") {
    return new ApiError(StatusCodes.UNAUTHORIZED, message);
  }

  static forbidden(message: string = "Forbidden") {
    return new ApiError(StatusCodes.FORBIDDEN, message);
  }

  static internal(message: string = "Internal server error") {
    return new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, message);
  }

  static conflict(message: string = "Conflict") {
    return new ApiError(StatusCodes.CONFLICT, message);
  }
}
