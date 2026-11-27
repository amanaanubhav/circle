export function apiError(status: number, code: string, message: string, extra?: object): Response {
  return Response.json({ code, message, ...extra }, { status });
}

export const notFound = () => apiError(404, "not_found", "We could not find that.");
