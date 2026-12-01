import { healthSchema, type Health } from '@utka/shared';

export async function fetchHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch('/api/v1/health', { signal: signal ?? null });
  // 503 still carries a health body; anything else is a real failure
  if (!res.ok && res.status !== 503) throw new Error(`HTTP ${res.status}`);
  return healthSchema.parse(await res.json());
}
