import type { NotFoundHandler } from "hono";
import { StatusCodes } from "http-status-codes";

export const notFoundHandler: NotFoundHandler = (c) => {
  return c.json(
    {
      success: false,
      message: `Route not found: ${c.req.method} ${c.req.path}`,
      data: null,
    },
    StatusCodes.NOT_FOUND as any,
  );
};
