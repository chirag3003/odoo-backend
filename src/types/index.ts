import type { Types } from "mongoose";

/**
 * Pagination query parameters.
 */
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

/**
 * Paginated result wrapper.
 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Generic MongoDB document with an _id field.
 */
export interface MongoDocument {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
