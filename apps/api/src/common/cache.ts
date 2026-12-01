import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../env.js';

const MAX_ENTRIES = 500;

/** A small in-memory cache for answers that many visitors ask for. One server instance only. */
@Injectable()
export class Cache {
  private readonly entries = new Map<string, { until: number; value: Promise<unknown> }>();

  constructor(@Inject(ENV) private readonly env: Env) {}

  get<T>(key: string, load: () => Promise<T>): Promise<T> {
    if (!this.env.CACHE_SECONDS) return load();

    const hit = this.entries.get(key);
    if (hit && hit.until > Date.now()) return hit.value as Promise<T>;

    // the keys include what visitors type, so the size has to be bounded
    if (this.entries.size >= MAX_ENTRIES) this.entries.clear();
    const value = load();
    this.entries.set(key, { until: Date.now() + this.env.CACHE_SECONDS * 1000, value });
    value.catch(() => this.entries.delete(key));
    return value;
  }

  clear(): void {
    this.entries.clear();
  }
}
