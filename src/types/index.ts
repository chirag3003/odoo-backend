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
 * Authenticated user payload set on Hono context.
 */
export interface AuthUser {
  id: string;
  companyId: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  managerId: string | null;
}
