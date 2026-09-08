import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:3000/api/v1",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      const body = error.response.data as { error?: string } | undefined;
      const message = body?.error ?? `Erreur ${error.response.status}`;
      return Promise.reject(new ApiError(error.response.status, message));
    }
    return Promise.reject(error);
  },
);
