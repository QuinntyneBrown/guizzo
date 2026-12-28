/** A refused or unanswered request. `status` 0 means the API could not be reached. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    title: string,
    readonly errors: Record<string, string> = {},
    readonly current: unknown = null,
  ) {
    super(title);
  }
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api' + path, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Guizzo can’t be reached. Your text is kept.');
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;
  const errors = Object.fromEntries(
    Object.entries((data?.errors ?? {}) as Record<string, string[]>).map(([field, messages]) => [field, messages[0]]),
  );
  const title = [data?.title, data?.detail].filter(Boolean).join(' ') || 'Could not complete the request';
  throw new ApiError(response.status, title, errors, data?.current ?? null);
}
