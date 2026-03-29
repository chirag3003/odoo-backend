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
