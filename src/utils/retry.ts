export type RetryOptions = {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
};

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

function isRetryableError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: number }).status;

    return (
      status === 429 ||
      status === 500 ||
      status === 502 ||
      status === 503 ||
      status === 504
    );
  }

  return false;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  {
    maxRetries = 3,
    initialDelayMs = 1000,
    maxDelayMs = 8000,
  }: RetryOptions = {}
): Promise<T> {
  let attempt = 0;

  while (true) {
    try {
      return await operation();
    } catch (error) {
      if (!isRetryableError(error) || attempt >= maxRetries) {
        throw error;
      }

      attempt++;

      const delay = Math.min(initialDelayMs * 2 ** (attempt - 1), maxDelayMs);

      console.log(
        `Transient model error. Retrying in ${delay}ms ` +
          `(attempt ${attempt}/${maxRetries})...`
      );

      await sleep(delay);
    }
  }
}
