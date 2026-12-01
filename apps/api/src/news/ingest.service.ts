import { Inject, Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { SOURCES, type Source } from '@utka/shared';
import { Cache } from '../common/cache.js';
import { ENV, type Env } from '../env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FETCH_FEED, type FetchFeed } from './feeds.js';
import { parseFeed } from './parse-feed.js';

export interface IngestResult {
  added: number;
  failed: Source[];
}

@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(FETCH_FEED) private readonly fetchFeed: FetchFeed,
    private readonly cache?: Cache,
  ) {}

  /** Collects every feed; one broken source does not stop the others. */
  async run(): Promise<IngestResult> {
    const result: IngestResult = { added: 0, failed: [] };

    await Promise.all(
      SOURCES.map(async (source) => {
        try {
          const items = await parseFeed(await this.fetchFeed(source), source);
          // the unique url makes repeated runs harmless
          const { count } = await this.prisma.news.createMany({ data: items, skipDuplicates: true });
          result.added += count;
        } catch (error) {
          result.failed.push(source);
          this.logger.warn(`Feed ${source} failed: ${error instanceof Error ? error.message : error}`);
        }
      }),
    );

    if (result.added) this.cache?.clear();
    this.logger.log(`Collected ${result.added} new items, ${result.failed.length} feeds failed`);
    return result;
  }
}

/** Runs the collection at start and then on a timer. */
@Injectable()
export class IngestScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private timer: NodeJS.Timeout | undefined;
  private running = false;

  constructor(
    private readonly ingest: IngestService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onApplicationBootstrap(): void {
    const minutes = this.env.INGEST_INTERVAL_MINUTES;
    if (minutes === 0) return;

    void this.tick();
    this.timer = setInterval(() => void this.tick(), minutes * 60_000);
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.ingest.run();
    } finally {
      this.running = false;
    }
  }
}
