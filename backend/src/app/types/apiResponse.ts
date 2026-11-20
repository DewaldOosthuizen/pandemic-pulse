/**
 * @fileoverview Defines the standard API response shape for all endpoints.
 */

export interface ApiResponse<T> {
  status: number;
  message: string;
  payload?: T;
  error?: boolean;
}
