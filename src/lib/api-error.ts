export type HttpAwareError = Error & { status?: number; code?: string };

export function apiErrorResponse(error: unknown, fallbackMessage: string, fallbackStatus = 400) {
  const known = error instanceof Error ? (error as HttpAwareError) : null;
  const status = typeof known?.status === "number" ? known.status : fallbackStatus;
  const message = known?.message || fallbackMessage;
  return Response.json(
    {
      error: message,
      ...(known?.code ? { code: known.code } : {}),
    },
    { status },
  );
}
