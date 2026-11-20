export interface ApiResponse<T = unknown> {
  status: number;
  message?: string;
  payload?: T;
  error?: boolean;
}
