import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string({ error: 'DATABASE_URL is required' }).min(1, 'DATABASE_URL is required'),
  PORT: z.coerce.number().int().min(0).default(3000),
  /** 0 switches the collection off */
  INGEST_INTERVAL_MINUTES: z.coerce.number().int().min(0).default(15),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET is required' })
    .min(32, 'JWT_SECRET must be at least 32 characters'),
  /** How long public lists are cached; 0 switches the cache off */
  CACHE_SECONDS: z.coerce.number().int().min(0).default(30),
  /** Sign-in and sign-up attempts per minute from one address */
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(10),
  /** production: the cookie is sent over HTTPS only and the proxy address is trusted */
  NODE_ENV: z.string().default('development'),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
  throw new Error(`Invalid environment. ${problems}`);
}

export const ENV = Symbol('ENV');
