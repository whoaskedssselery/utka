import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string({ error: 'DATABASE_URL is required' }).min(1, 'DATABASE_URL is required'),
  PORT: z.coerce.number().int().min(0).default(3000),
  /** 0 switches the collection off */
  INGEST_INTERVAL_MINUTES: z.coerce.number().int().min(0).default(15),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
  throw new Error(`Invalid environment. ${problems}`);
}

export const ENV = Symbol('ENV');
