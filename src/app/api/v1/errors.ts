import { fail } from "@/server/listings/create";

export function apiError(status: number, code: string, message: string): Response {
  return Response.json(fail(status, code, message).error, { status });
}

export const notFound = () => apiError(404, "not_found", "We could not find that.");
