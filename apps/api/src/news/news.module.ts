import { Module } from '@nestjs/common';
import { fetchFeed, FETCH_FEED } from './feeds.js';
import { IngestScheduler, IngestService } from './ingest.service.js';
import { NewsController } from './news.controller.js';
import { NewsService } from './news.service.js';

@Module({
  controllers: [NewsController],
  providers: [NewsService, IngestService, IngestScheduler, { provide: FETCH_FEED, useValue: fetchFeed }],
})
export class NewsModule {}
