/** Opt-in server-side timing. Do not pass identifiers, URLs or user data. */
export async function timeServerStep<T>(
  operation: string,
  step: string,
  action: () => Promise<T>,
): Promise<T> {
  if (process.env.YACARE_PERF_LOGS !== "1") return action();
  const started = performance.now();
  try {
    return await action();
  } finally {
    console.info(`[PERF] ${operation} ${step}=${Math.round(performance.now() - started)}ms`);
  }
}
