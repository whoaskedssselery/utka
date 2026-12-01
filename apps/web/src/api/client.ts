import type { z } from 'zod';

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  keepalive?: boolean;
}

async function send(path: string, { method = 'GET', body, signal, keepalive = false }: Options): Promise<Response> {
  const res = await fetch(`/api/v1${path}`, {
    method,
    signal: signal ?? null,
    keepalive,
    ...(body !== undefined && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  });
  if (!res.ok) throw new ApiError(res.status);
  return res;
}

/** A request whose answer is checked against the shared schema. */
export async function api<T>(path: string, schema: z.ZodType<T>, options: Options = {}): Promise<T> {
  return schema.parse(await (await send(path, options)).json());
}

/** A request with nothing to read back. */
export async function apiVoid(path: string, options: Options): Promise<void> {
  await send(path, options);
}
